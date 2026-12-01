// T-0246: counts live GL objects per WebGL context over title -> story -> Exit to title cycles.
// Usage: node tools/qa/probes/glCount.ts [--chrome <path>] [--cycles 3] [--out <dir>]
// Needs a VITE_E2E=1 build (window.__tjProbe). Builds one into <out>/dist, serves it with
// vite preview on a free port, launches its OWN headless Chrome (tools/qa/chrome.ts), and
// kills only the PIDs it spawned. Prints a JSON array, one row per checkpoint and context.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectToPage, type Cdp } from '../cdp.ts';
import { launchChrome, resolveChromePath } from '../chrome.ts';

/** Injected before any page script: tags every WebGL context and counts create/delete calls. */
export const HOOK = `(() => {
  const kinds = ['Program','Shader','Buffer','Texture','Framebuffer','Renderbuffer','VertexArray'];
  const ctxs = [];
  window.__glCtxs = ctxs;
  for (const proto of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
    for (const k of kinds) {
      const mk = proto['create' + k], del = proto['delete' + k];
      if (!mk || !del) continue;
      proto['create' + k] = function (...a) {
        let rec = ctxs.find((c) => c.gl === this);
        if (!rec) { rec = { gl: this, made: {}, freed: {} }; ctxs.push(rec); }
        const o = mk.apply(this, a);
        if (o) rec.made[k] = (rec.made[k] || 0) + 1;
        return o;
      };
      proto['delete' + k] = function (o) {
        const rec = ctxs.find((c) => c.gl === this);
        if (rec && o) rec.freed[k] = (rec.freed[k] || 0) + 1;
        return del.call(this, o);
      };
    }
  }
  window.__glSnap = () => ctxs.map((c, i) => {
    const live = {};
    for (const k of Object.keys(c.made)) live[k] = c.made[k] - (c.freed[k] || 0);
    const p = c.gl.canvas && c.gl.canvas.parentElement;
    return { index: i, owner: p ? (p.id || p.className || p.tagName) : 'detached', lost: c.gl.isContextLost(), live, made: c.made };
  });
})();`;

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const flag = (n: string): string | undefined => {
  const i = process.argv.indexOf(n);
  return i >= 0 ? process.argv[i + 1] : undefined;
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

async function ev<T>(cdp: Cdp, expression: string): Promise<T> {
  const r = (await cdp.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  })) as { result: { value: T }; exceptionDetails?: unknown };
  if (r.exceptionDetails) throw new Error(`evaluate failed: ${expression}`);
  return r.result.value;
}

async function waitFor(cdp: Cdp, expression: string, what: string, ms = 30_000): Promise<void> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await ev<boolean>(cdp, expression)) return;
    await sleep(200);
  }
  const state = await ev<string>(
    cdp,
    `JSON.stringify({ scenes: window.__tjProbe.scenes().filter((s) => s.active).map((s) => s.key), text: document.body.innerText.slice(0, 300), buttons: [...document.querySelectorAll('button')].map((b) => b.textContent.trim()) })`,
  );
  throw new Error(`timeout waiting for ${what}: ${state}`);
}

const click = (label: string): string =>
  `(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === ${JSON.stringify(label)} && !x.hidden && x.offsetParent !== null); if (b) { b.click(); return true; } return false; })()`;
const active = (key: string): string =>
  `window.__tjProbe.scenes().some((s) => s.key === ${JSON.stringify(key)} && s.active)`;

async function main(): Promise<number> {
  const cycles = Number(flag('--cycles') ?? 3);
  const out = resolve(flag('--out') ?? join(homedir(), '.scratch', 't0246'));
  mkdirSync(out, { recursive: true });
  const dist = join(out, 'dist');
  const b = spawnSync('corepack', ['pnpm', 'exec', 'vite', 'build', '--outDir', dist, '--emptyOutDir'], {
    stdio: 'inherit',
    env: { ...process.env, VITE_E2E: '1' },
  });
  if (b.status !== 0) return 2;
  const port = await freePort();
  const vite = spawn(
    'corepack',
    ['pnpm', 'exec', 'vite', 'preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1'],
    { stdio: 'ignore', detached: true },
  );
  const stopVite = (): void => {
    if (vite.exitCode === null && vite.pid) {
      try {
        process.kill(-vite.pid, 'SIGTERM');
      } catch {
        /* gone */
      }
    }
  };
  process.once('exit', stopVite);
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(url)).ok) break;
    } catch {
      await sleep(200);
    }
  }
  const chrome = await launchChrome({ chromePath: resolveChromePath(flag('--chrome')), outDir: out });
  const rows: unknown[] = [];
  try {
    const cdp = await connectToPage(chrome.port);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    cdp.on('Runtime.exceptionThrown', (p) => console.error('pageerror', (p['exceptionDetails'] as { exception?: { description?: string } }).exception?.description));
    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p['type'] === 'error') console.error('console.error', JSON.stringify(p['args']).slice(0, 600));
    });
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: HOOK });
    // Seed a save at chapter 2 step 0 (a story beat) so the run skips the Big Bang set piece:
    // its shutdown currently throws in a headless build (see docs/qa/gl-programs.md).
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `localStorage.setItem('tachyons-journey.save', JSON.stringify({ version: 1, chapterId: 'ch02-lost-and-alone', stepIndex: 0, completedChapters: ['ch01-she-said-yes'], ending: null, settings: {} }));`,
    });
    await cdp.send('Page.navigate', { url });
    await waitFor(cdp, `!!window.__tjProbe && ${active('title')}`, 'title');
    await sleep(2000);
    const snap = async (label: string): Promise<void> => {
      const contexts = await ev<unknown>(cdp, 'window.__glSnap()');
      const memory = await ev<unknown>(cdp, 'window.__tjProbe.memory()');
      const canvases = await ev<number>(cdp, 'window.__tjProbe.contexts()');
      const scenes = await ev<string[]>(
        cdp,
        'window.__tjProbe.scenes().filter((s) => s.active).map((s) => s.key)',
      );
      rows.push({ label, canvases, memory, scenes, contexts });
    };
    await snap('boot-title');
    for (let c = 1; c <= cycles; c++) {
      await waitFor(cdp, `(${click('Continue')})`, 'Continue button');
      await waitFor(cdp, active('story'), 'story');
      await sleep(2500);
      await snap(`cycle${c}-story`);
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' });
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape' });
      await waitFor(cdp, `(${click('Exit to title')})`, 'Exit to title');
      // a confirm dialog may follow
      await sleep(500);
      await ev<boolean>(cdp, click('Yes, go back')).catch(() => false);
      await waitFor(cdp, active('title'), 'title again');
      await sleep(2500);
      await snap(`cycle${c}-title`);
    }
    cdp.close();
  } finally {
    await chrome.close();
    stopVite();
  }
  writeFileSync(join(out, 'glcount.json'), JSON.stringify(rows, null, 2));
  console.log(JSON.stringify(rows, null, 2));
  return 0;
}

// Only run when executed directly, so tests can import HOOK.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(await main());
}
