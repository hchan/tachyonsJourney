// QA runner: node tools/qa/run.ts <suite...> [--chrome <path>] [--out <dir>] [--update]
// Starts `vite preview` on a free port, launches its own headless Chrome, runs the suites,
// writes report.json to the out dir. Exit 0 all green, 1 a suite failed, 2 usage or setup error.
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { connectToPage, type Cdp } from './cdp.ts';
import { REPO_ROOT, launchChrome, resolveChromePath } from './chrome.ts';
import { contextLoss } from './suites/context-loss.ts';
import { playthrough } from './suites/playthrough.ts';
import { visual } from './suites/visual.ts';

interface Result {
  suite: string;
  ok: boolean;
  problems: string[];
}
type Suite = (cdp: Cdp, url: string, out: string) => Promise<string[]>;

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
  const valueFlags = new Set(['--chrome', '--out', '--seed-save', '--cycles', '--max-ms']);
  const suites = argv.filter((a, i) => !a.startsWith('--') && !valueFlags.has(argv[i - 1] ?? ''));
  const unknown = suites.filter((s) => !(s in SUITES));
  if (suites.length === 0 || unknown.length > 0) {
    console.error(
      `usage: qa <${Object.keys(SUITES).join('|')}>... [--chrome <path>] [--out <dir>] [--update]\n  play: [--reduced] [--seed-save <chapterId>:<step>] [--cycles <n>] [--max-ms <n>]`,
    );
    return 2;
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const out = resolve(
    flag('--out') ?? join(homedir(), '.scratch', 'qa', `${suites.join('+')}-${stamp}`),
  );
  mkdirSync(out, { recursive: true });

  // Handlers first, so a signal at any later point still cleans up whatever exists by then.
  let vite: ChildProcess | null = null;
  let chromeCleanup: (() => void) | null = null;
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
    chromeCleanup?.();
  });
  for (const sig of ['SIGINT', 'SIGTERM'] as const)
    process.once(sig, () => process.exit(sig === 'SIGINT' ? 130 : 143));

  // Always build: smoke must test the current source, not a stale dist.
  // The play and context-loss suites need window.__tjProbe, so it gets its own VITE_E2E=1 build in the out dir;
  // the other suites keep testing the production build in dist.
  const e2e = suites.includes('play') || suites.includes('context-loss');
  const distArgs = e2e ? ['--outDir', join(out, 'dist'), '--emptyOutDir'] : [];
  const b = spawnSync(
    'corepack',
    e2e ? ['pnpm', 'exec', 'vite', 'build', ...distArgs] : ['pnpm', 'build'],
    {
      stdio: 'inherit',
      cwd: REPO_ROOT,
      env: e2e ? { ...process.env, VITE_E2E: '1' } : process.env,
    },
  );
  if (b.status !== 0) return 2;
  const vitePort = await freePort();
  vite = spawn(
    'corepack',
    [
      'pnpm',
      'exec',
      'vite',
      'preview',
      ...(e2e ? ['--outDir', join(out, 'dist')] : []),
      '--port',
      String(vitePort),
      '--strictPort',
      '--host',
      '127.0.0.1',
    ],
    { stdio: 'ignore', detached: true, cwd: REPO_ROOT },
  );
  const url = `http://127.0.0.1:${vitePort}/`;
  let up = false;
  for (let i = 0; i < 100 && !up; i++) {
    try {
      up = (await fetch(url)).ok;
    } catch {
      await sleep(200);
    }
  }
  if (!up) {
    console.error('vite preview did not start');
    return 2;
  }

  const chrome = await launchChrome({
    chromePath: resolveChromePath(flag('--chrome')),
    outDir: out,
  });
  chromeCleanup = chrome.cleanup;
  const results: Result[] = [];
  try {
    for (const name of suites) {
      const cdp = await connectToPage(chrome.port);
      try {
        const problems = await SUITES[name]!(cdp, url, out);
        results.push({ suite: name, ok: problems.length === 0, problems });
      } finally {
        cdp.close();
      }
      console.log(`${name}: ${results.at(-1)!.ok ? 'ok' : 'FAIL'}`);
      for (const p of results.at(-1)!.problems) console.log(`  ${p}`);
    }
  } finally {
    await chrome.close();
    stopVite();
  }
  writeFileSync(join(out, 'report.json'), JSON.stringify({ url, results }, null, 2));
  console.log(`report: ${join(out, 'report.json')}`);
  return results.every((r) => r.ok) ? 0 : 1;
}

process.exit(await main());
