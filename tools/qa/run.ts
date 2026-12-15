// QA runner: node tools/qa/run.ts <suite...> [--local | --remote] [--base <path>] [--dist <dir>] [--chrome <path>] [--out <dir>] [--update]
// Builds into <out>/dist (or, with --dist, serves that existing build without building), then runs the browser on the GPU PC when it can (auto), or only on the laptop
// (--local), or only on the PC (--remote). On the laptop it starts `vite preview` and its own headless Chrome.
// Writes report.json to the out dir. Exit 0 all green, 1 a suite failed, 2 usage or setup error.
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SshTransport } from '../gpu/transport-ssh.ts';
import { loadGpuConfig, type GpuConfig } from '../gpu/config.ts';
import { safeMessage } from '../gpu/redact.ts';
import { connectToPage, LOCAL_DEADLINE_MS, REMOTE_DEADLINE_MS, type Cdp } from './cdp.ts';
import { REPO_ROOT, launchChrome, resolveChromePath } from './chrome.ts';
import { launchRemoteChrome } from './remote-chrome.ts';
import {
  acquireBrowser,
  browserLine,
  buildFailureReport,
  buildReport,
  cdpReadRenderer,
  MODE_USAGE,
  parseMode,
  runWithDropFallback,
  type Browser,
  type RemoteLaunchOpts,
} from './remote.ts';
import { contextLoss } from './suites/context-loss.ts';
import { matrix } from './suites/matrix.ts';
import { perf } from './suites/perf.ts';
import { playthrough } from './suites/playthrough.ts';
import { textmax } from './suites/textmax.ts';
import { visual } from './suites/visual.ts';

interface Result {
  suite: string;
  ok: boolean;
  problems: string[];
}
type Suite = (cdp: Cdp, url: string, out: string) => Promise<string[]>;

/** A --base value must look like a Vite base: starts and ends with a slash. */
export function validBase(base: string): boolean {
  return /^\/([^/\s]+\/)*$/.test(base);
}

/** Env for `vite build` and `vite preview`: VITE_BASE only when a base is given. */
export function buildEnv(
  env: NodeJS.ProcessEnv,
  opts: { e2e: boolean; base?: string | undefined },
): NodeJS.ProcessEnv {
  return {
    ...env,
    ...(opts.e2e ? { VITE_E2E: '1' } : {}),
    ...(opts.base !== undefined ? { VITE_BASE: opts.base } : {}),
  };
}

/** True when this file is the launched script, even through a symlink. */
export function isMainEntry(argv1: string | undefined, metaUrl: string): boolean {
  if (!argv1) return false;
  try {
    return realpathSync(argv1) === realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}

/** The page URL the browser opens: the preview origin plus the base (default "/"). */
export function pageUrlFor(port: number, base = '/'): string {
  return `http://127.0.0.1:${port}${base}`;
}

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** smoke: load Title; no pageerror, console.error, off-origin request or 404. */
const smoke: Suite = async (cdp, url, out) => {
  const origin = new URL(url).origin;
  const problems: string[] = [];
  cdp.on('Runtime.exceptionThrown', (p) => {
    const d = p['exceptionDetails'] as { text?: string; exception?: { description?: string } };
    problems.push(`pageerror: ${d.exception?.description ?? d.text ?? '?'}`);
  });
  cdp.on('Runtime.consoleAPICalled', (p) => {
    if (p['type'] !== 'error') return;
    const args = (p['args'] as { value?: unknown; description?: string }[]) ?? [];
    problems.push(`console.error: ${args.map((a) => a.value ?? a.description).join(' ')}`);
  });
  cdp.on('Network.requestWillBeSent', (p) => {
    const u = (p['request'] as { url: string }).url;
    if (
      !u.startsWith(origin) &&
      !u.startsWith('data:') &&
      !u.startsWith('blob:') &&
      u !== 'about:blank'
    )
      problems.push(`off-origin request: ${u}`);
  });
  cdp.on('Network.responseReceived', (p) => {
    const r = p['response'] as { url: string; status: number };
    if (r.status >= 400) problems.push(`HTTP ${r.status}: ${r.url}`);
  });
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Page.enable');
  await cdp.send('Page.navigate', { url });
  await sleep(4000);
  if (new URL(url).pathname !== '/') {
    // A non-root base (--base): the static pages must be served under it too.
    const r = await fetch(new URL('privacy.html', url));
    if (r.status !== 200)
      problems.push(`--base: HTTP ${r.status}: ${new URL('privacy.html', url).href}`);
  }
  const title = (await cdp.send('Runtime.evaluate', {
    expression: 'document.title',
    returnByValue: true,
  })) as { result: { value: string } };
  const shot = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
  writeFileSync(join(out, 'smoke-title.png'), Buffer.from(shot.data, 'base64'));
  if (!title.result.value) problems.push('page has no title');
  return problems;
};

const SUITES: Record<string, Suite> = {
  smoke,
  visual,
  play: playthrough,
  'context-loss': contextLoss,
  matrix,
  perf,
  textmax,
};

function freePort(): Promise<number> {
  return new Promise((res, rej) => {
    const s = createServer();
    s.once('error', rej);
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address() as { port: number };
      s.close(() => res(port));
    });
  });
}

function flag(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main(): Promise<number> {
  const argv = process.argv.slice(2);
  const valueFlags = new Set([
    '--chrome',
    '--out',
    '--seed-save',
    '--cycles',
    '--max-ms',
    '--base',
    '--dist',
  ]);
  const suites = argv.filter((a, i) => !a.startsWith('--') && !valueFlags.has(argv[i - 1] ?? ''));
  const unknown = suites.filter((s) => !(s in SUITES));
  const parsed = parseMode(argv);
  if ('error' in parsed) {
    console.error(`${parsed.error}\nusage: qa <suite>... ${MODE_USAGE}`);
    return 2;
  }
  const base = flag('--base');
  if (base !== undefined && !validBase(base)) {
    console.error('--base must start and end with a slash, for example /tachyonsJourney/');
    return 2;
  }
  if (base !== undefined && parsed.mode !== 'local') {
    console.error('--base needs --local (the GPU PC serves the build at /)');
    return 2;
  }
  const distArg = flag('--dist');
  if (argv.includes('--dist') && (distArg === undefined || distArg.startsWith('--'))) {
    console.error('--dist needs a directory');
    return 2;
  }
  if (distArg !== undefined && !existsSync(join(resolve(distArg), 'index.html'))) {
    console.error(`--dist ${distArg} has no index.html (build first)`);
    return 2;
  }
  if (suites.length === 0 || unknown.length > 0) {
    console.error(
      `usage: qa <${Object.keys(SUITES).join('|')}>... ${MODE_USAGE} [--base <path>] [--chrome <path>] [--out <dir>] [--update] [--debug]\n  --base <path>: build and serve under that base (needs --local), e.g. /tachyonsJourney/; smoke also fetches <base>privacy.html\n  --dist <dir>: serve that existing build (built with the same VITE_BASE and VITE_E2E as the suites need) instead of building into <out>/dist\n  --debug: write <out>/debug/ (targets, probe tries, PC browser log) for a failed remote run\n  --local: laptop browser only; --remote: GPU PC, never falls back (fails loudly); default: PC, else laptop\n  matrix: two-canvas alignment, buffer, overlays and 44 px buttons at 12 sizes (layout only)
  perf: frame time p50/p95, draw calls and memory at Title and each set piece (record only)
  textmax: Settings, Pause and the ch12 choice at Text size 200 % must fit 1280x720 and 1024x768 or scroll to their buttons
  play: [--reduced] [--seed-save <chapterId>:<step>] [--cycles <n>] [--max-ms <n>]`,
    );
    return 2;
  }
  const debugOn = argv.includes('--debug');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const out = resolve(
    flag('--out') ?? join(homedir(), '.scratch', 'qa', `${suites.join('+')}-${stamp}`),
  );
  mkdirSync(out, { recursive: true });

  // Handlers first, so a signal at any later point still cleans up whatever exists by then.
  let vite: ChildProcess | null = null;
  const handles: Browser['chrome'][] = [];
  const stopVite = (): void => {
    // corepack and pnpm wrap vite: signal our own process group so the server dies too.
    if (vite && vite.exitCode === null && vite.pid) {
      try {
        process.kill(-vite.pid, 'SIGTERM');
      } catch {
        /* already gone */
      }
    }
  };
  process.once('exit', () => {
    stopVite();
    for (const h of handles) h.cleanup();
  });
  for (const sig of ['SIGINT', 'SIGTERM'] as const)
    process.once(sig, () => {
      // Await the close so the PC side ends cleanly, then exit; the exit handler is the backstop.
      const code = sig === 'SIGINT' ? 130 : 143;
      void Promise.allSettled(handles.map((h) => h.close())).then(() => process.exit(code));
      setTimeout(() => process.exit(code), 10_000).unref();
    });

  // The PC serves a production build, so always build into <out>/dist.
  // The play, context-loss, matrix and perf suites need window.__tjProbe, so they get a VITE_E2E=1 build.
  const e2e =
    suites.includes('play') ||
    suites.includes('context-loss') ||
    suites.includes('matrix') ||
    suites.includes('perf');
  const distDir = distArg !== undefined ? resolve(distArg) : join(out, 'dist');
  const build = (): void => {
    if (distArg !== undefined) return; // serve the existing build as it is
    const b = spawnSync(
      'corepack',
      ['pnpm', 'exec', 'vite', 'build', '--outDir', distDir, '--emptyOutDir'],
      {
        stdio: 'inherit',
        cwd: REPO_ROOT,
        env: buildEnv(process.env, { e2e, base }),
      },
    );
    if (b.status !== 0) throw new Error('build failed');
  };
  const launchLocal = async (): Promise<{ chrome: Browser['chrome']; pageUrl: string }> => {
    const vitePort = await freePort();
    vite = spawn(
      'corepack',
      [
        'pnpm',
        'exec',
        'vite',
        'preview',
        '--outDir',
        distDir,
        '--port',
        String(vitePort),
        '--strictPort',
        '--host',
        '127.0.0.1',
      ],
      {
        stdio: 'ignore',
        detached: true,
        cwd: REPO_ROOT,
        env: buildEnv(process.env, { e2e: false, base }),
      },
    );
    let viteError: Error | null = null;
    vite.on('error', (e) => {
      viteError = e;
    });
    const pageUrl = pageUrlFor(vitePort, base);
    let up = false;
    for (let i = 0; i < 100 && !up && !viteError; i++) {
      try {
        up = (await fetch(pageUrl)).ok;
      } catch {
        await sleep(200);
      }
    }
    if (viteError) throw new Error(`vite preview could not start: ${(viteError as Error).message}`);
    if (!up) throw new Error('vite preview did not start');
    const chrome = await launchChrome({
      chromePath: resolveChromePath(flag('--chrome')),
      outDir: out,
    });
    return { chrome, pageUrl };
  };
  let stage = 'build';
  const partial: Result[] = [];
  const remotePorts = new Set<number>();
  const deps = {
    mode: parsed.mode,
    loadConfig: () => loadGpuConfig(process.env),
    build,
    launchRemote: async (cfg: GpuConfig, o?: RemoteLaunchOpts) => {
      const h = await launchRemoteChrome({
        ...(o?.lockWaitS !== undefined ? { lockWaitS: o.lockWaitS } : {}),
        transport: new SshTransport(cfg),
        cfg,
        spawnFn: spawn,
        distDir,
        ...(debugOn ? { debugDir: join(out, 'debug') } : {}),
        runId: `qa-${process.pid}-${Date.now().toString(36)}`,
      });
      remotePorts.add(h.port);
      return h;
    },
    launchLocal,
    readRenderer: (port: number) =>
      cdpReadRenderer(port, (p) =>
        connectToPage(p, undefined, {
          deadlineMs: remotePorts.has(p) ? REMOTE_DEADLINE_MS : LOCAL_DEADLINE_MS,
          ...(debugOn ? { debug: { dir: join(out, 'debug') } } : {}),
        }),
      ),
    log: (l: string) => console.log(l),
    onStage: (s: string) => {
      stage = s;
    },
  };

  const results: Result[] = [];
  let pageReadyMs: number | undefined;
  try {
    const first = await acquireBrowser(deps);
    handles.push(first.chrome);
    console.log(browserLine(first));
    const runAll = async (b: Browser): Promise<Result[]> => {
      pageReadyMs = undefined;
      const rs: Result[] = [];
      partial.length = 0;
      for (const name of suites) {
        stage = `suite:${name}`;
        const cdp = await connectToPage(b.chrome.port, undefined, {
          deadlineMs: remotePorts.has(b.chrome.port) ? REMOTE_DEADLINE_MS : LOCAL_DEADLINE_MS,
          origin: new URL(b.pageUrl).origin,
          ...(debugOn ? { debug: { dir: join(out, 'debug') } } : {}),
        });
        pageReadyMs ??= cdp.pageReadyMs;
        try {
          const problems = await SUITES[name]!(cdp, b.pageUrl, out);
          rs.push({ suite: name, ok: problems.length === 0, problems });
          partial.push(rs.at(-1)!);
        } finally {
          cdp.close();
        }
        console.log(`${name}: ${rs.at(-1)!.ok ? 'ok' : 'FAIL'}`);
        for (const p of rs.at(-1)!.problems) console.log(`  ${p}`);
      }
      return rs;
    };
    const ran = await runWithDropFallback(
      first,
      deps,
      runAll,
      (b) => {
        if (!handles.includes(b.chrome)) handles.push(b.chrome);
      },
      { rerun: !argv.includes('--update'), mode: parsed.mode },
    );
    results.push(...ran.value);
    if (ran.browser !== first) console.log(browserLine(ran.browser));
    writeFileSync(
      join(out, 'report.json'),
      JSON.stringify(buildReport(ran.browser.pageUrl, results, ran.browser, pageReadyMs), null, 2),
    );
  } catch (e) {
    console.error(safeMessage(e));
    try {
      writeFileSync(
        join(out, 'report.json'),
        JSON.stringify(buildFailureReport(parsed.mode, stage, e, partial), null, 2),
      );
      console.log(`report: ${join(out, 'report.json')}`);
    } catch {
      /* the original error is already printed */
    }
    return 2;
  } finally {
    await Promise.allSettled(handles.map((h) => h.close()));
    stopVite();
  }
  console.log(`report: ${join(out, 'report.json')}`);
  return results.every((r) => r.ok) ? 0 : 1;
}

if (isMainEntry(process.argv[1], import.meta.url)) {
  process.exit(await main());
}
