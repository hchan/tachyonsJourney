// Shared QA helpers (T-0223): flags, a free port, an E2E build served by vite preview,
// page evaluation, polling, and pointer/keyboard input over CDP. No dependencies.
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { join } from 'node:path';
import type { Cdp } from './cdp.ts';
import { REPO_ROOT } from './chrome.ts';

export const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export function flag(name: string, argv = process.argv): string | undefined {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
}

export function freePort(): Promise<number> {
  return new Promise((res, rej) => {
    const s = createServer();
    s.once('error', rej);
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address() as { port: number };
      s.close(() => res(port));
    });
  });
}

export interface Served {
  url: string;
  stop(): void;
}

export interface ReadyDeps {
  fetchFn?: (url: string) => Promise<{ ok: boolean }>;
  sleepFn?: (ms: number) => Promise<void>;
}

/** Poll url until it answers ok; sleeps between tries after a throw or a non-ok response. */
export async function waitUntilReady(
  url: string,
  { fetchFn = fetch, sleepFn = sleep }: ReadyDeps = {},
  tries = 100,
): Promise<boolean> {
  for (let i = 0; i < tries; i++) {
    try {
      if ((await fetchFn(url)).ok) return true;
    } catch {
      /* not up yet */
    }
    if (i < tries - 1) await sleepFn(200);
  }
  return false;
}

export interface SignalProc {
  once(event: 'SIGINT' | 'SIGTERM', fn: () => void): unknown;
  exit(code: number): unknown;
}

export interface SignalCleanup {
  /** 130 or 143 once a signal arrived, else null. Callers check it before writing a report. */
  interrupted(): number | null;
}

/**
 * On SIGINT or SIGTERM run every closer once, then exit 130 (SIGINT) or 143 (SIGTERM). The
 * closers array is read when the signal arrives, so callers may push to it later. The returned
 * handle records the code at once so a main() that is still running can stand down.
 */
export function installSignalCleanup(
  closers: (() => unknown)[],
  proc: SignalProc = process as unknown as SignalProc,
): SignalCleanup {
  let done = false;
  let code0: number | null = null;
  for (const [sig, code] of [
    ['SIGINT', 130],
    ['SIGTERM', 143],
  ] as const) {
    proc.once(sig, () => {
      if (done) return;
      done = true;
      code0 = code;
      void (async () => {
        for (const c of closers) {
          try {
            await c();
          } catch {
            /* best effort */
          }
        }
        proc.exit(code);
      })();
    });
  }
  return { interrupted: () => code0 };
}

export interface Child {
  pid?: number;
  exitCode: number | null;
  signalCode: string | null;
}

/**
 * An idempotent stopper: signals the child's process group at most once, and even after
 * the wrapper has exited (vite may outlive it); ESRCH is fine. corepack and pnpm wrap vite, so the whole group is hit.
 */
export function groupStop(
  child: Child,
  kill: (pid: number, sig: 'SIGTERM') => unknown = (p, s) => process.kill(p, s),
): () => void {
  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    // The child is the detached corepack wrapper: it can exit while vite lives on in its group,
    // so gate on the pid only. ESRCH means the group is already gone.
    if (child.pid) {
      try {
        kill(-child.pid, 'SIGTERM');
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'ESRCH') throw e;
      }
    }
  };
}

/** Wraps a stopper so it never throws (for exit handlers, finally blocks and failure paths); logs instead. */
export function quietStop(
  stop: () => void,
  log: (msg: string) => void = (m) => console.error(m),
): () => void {
  return () => {
    try {
      stop();
    } catch (e) {
      log(`stop failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  };
}

/** The run.ts exit handler: stop vite, then clean up every browser handle; one throwing never skips the rest. */
export function exitCleanup(
  stopVite: () => void,
  handles: { cleanup(): unknown }[],
  log: (msg: string) => void = (m) => console.error(m),
): void {
  quietStop(stopVite, log)();
  for (const h of handles) quietStop(() => void h.cleanup(), log)();
}

export interface ViteChild {
  exitCode: number | null;
  signalCode: string | null;
  on(event: 'error', fn: (e: Error) => void): unknown;
}

/**
 * Wait until url answers ok. Rejects at once when the child errors ("could not start") or exits
 * early, and with "did not start" when the tries run out.
 */
export async function waitForVite(
  child: ViteChild,
  url: string,
  deps: ReadyDeps & { tries?: number } = {},
): Promise<void> {
  let spawnError: Error | null = null;
  child.on('error', (e) => {
    spawnError = e;
  });
  const gone = (): boolean => child.exitCode !== null || child.signalCode !== null;
  const { sleepFn = sleep, tries = 100 } = deps;
  const couldNot = (e: Error, cause?: unknown): Error =>
    new Error(`vite preview could not start: ${e.message}`, { cause });
  let up: boolean;
  try {
    up = await waitUntilReady(
      url,
      {
        ...(deps.fetchFn ? { fetchFn: deps.fetchFn } : {}),
        sleepFn: async (ms) => {
          if (spawnError || gone()) throw new Error('vite preview exited early');
          await sleepFn(ms);
        },
      },
      tries,
    );
  } catch (e) {
    if (spawnError) throw couldNot(spawnError, e);
    throw e;
  }
  if (spawnError) throw couldNot(spawnError);
  if (!up) throw new Error('vite preview did not start');
}

/** Builds with VITE_E2E=1 (so window.__tjProbe exists) into <out>/dist and serves it. Null if the build fails. */
export async function buildAndServeE2E(
  out: string,
  /** Called as soon as vite is spawned, so a signal during waitUntilReady still stops it. */
  onSpawn?: (stop: () => void) => void,
  /** Test seams: replace the build, the vite spawn, the readiness poll and the exit hook. */
  deps: {
    build?: () => number | null;
    spawnVite?: (dist: string, port: number) => Child;
    ready?: (url: string) => Promise<boolean>;
    kill?: (pid: number, sig: 'SIGTERM') => unknown;
    onExit?: (fn: () => void) => void;
  } = {},
): Promise<Served | null> {
  const dist = join(out, 'dist');
  const build =
    deps.build ??
    ((): number | null =>
      spawnSync('corepack', ['pnpm', 'exec', 'vite', 'build', '--outDir', dist, '--emptyOutDir'], {
        stdio: 'inherit',
        cwd: REPO_ROOT,
        env: { ...process.env, VITE_E2E: '1' },
      }).status);
  if (build() !== 0) return null;
  const port = await freePort();
  const spawnVite =
    deps.spawnVite ??
    ((d: string, p: number): Child =>
      spawn(
        'corepack',
        [
          'pnpm',
          'exec',
          'vite',
          'preview',
          '--outDir',
          d,
          '--port',
          String(p),
          '--strictPort',
          '--host',
          '127.0.0.1',
        ],
        { stdio: 'ignore', detached: true, cwd: REPO_ROOT },
      ));
  const vite = spawnVite(dist, port);
  const stop = quietStop(groupStop(vite, deps.kill));
  (deps.onExit ?? ((fn) => process.once('exit', fn)))(stop);
  onSpawn?.(stop);
  const url = `http://127.0.0.1:${port}/`;
  if (await (deps.ready ?? waitUntilReady)(url)) return { url, stop };
  stop();
  return null;
}

/** Evaluate an expression in the page and return its value. Throws if the page throws. */
export async function ev<T>(cdp: Cdp, expression: string): Promise<T> {
  const r = (await cdp.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  })) as { result: { value: T }; exceptionDetails?: unknown };
  if (r.exceptionDetails)
    throw new Error(`evaluate failed: ${JSON.stringify(r.exceptionDetails).slice(0, 300)}`);
  return r.result.value;
}

/** Poll a page expression until truthy; resolves false on timeout. */
export async function pollTrue(cdp: Cdp, expression: string, ms = 30_000): Promise<boolean> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await ev<boolean>(cdp, expression).catch(() => false)) return true;
    await sleep(200);
  }
  return false;
}

const KEYS: Record<string, [number, string, string?]> = {
  Enter: [13, 'Enter', '\r'],
  ' ': [32, 'Space', ' '],
  ArrowLeft: [37, 'ArrowLeft'],
  ArrowRight: [39, 'ArrowRight'],
  ArrowUp: [38, 'ArrowUp'],
  ArrowDown: [40, 'ArrowDown'],
  Escape: [27, 'Escape'],
  h: [72, 'KeyH', 'h'],
  l: [76, 'KeyL', 'l'],
};

export interface KeyOptions {
  /**
   * Send real browser input through `Input.dispatchKeyEvent`. Off by default: a key the page
   * does not preventDefault travels up the Cocoa responder chain and Chrome plays the system
   * alert beep (NSBeep) on macOS. Only set this if a test needs trusted (isTrusted) input.
   */
  trusted?: boolean;
}

/**
 * Press or release a key. By default this dispatches a DOM KeyboardEvent in the page, on the
 * focused element (or body), bubbling up to document and window. Phaser's keyboard plugin
 * listens on window and reads keyCode; the DOM UI listens on document or an element.
 */
export async function keyEvent(
  cdp: Cdp,
  type: 'down' | 'up',
  key: string,
  opts: KeyOptions = {},
): Promise<void> {
  const [vk, code, text] = KEYS[key] ?? [0, key];
  if (opts.trusted) {
    await cdp.send('Input.dispatchKeyEvent', {
      type: type === 'down' ? (text ? 'keyDown' : 'rawKeyDown') : 'keyUp',
      key,
      code,
      windowsVirtualKeyCode: vk,
      nativeVirtualKeyCode: vk,
      ...(type === 'down' && text ? { text } : {}),
    });
    return;
  }
  const init = JSON.stringify({
    key,
    code,
    keyCode: vk,
    which: vk,
    bubbles: true,
    cancelable: true,
    composed: true,
  });
  await ev<boolean>(
    cdp,
    `(document.activeElement || document.body).dispatchEvent(new KeyboardEvent(${JSON.stringify(
      type === 'down' ? 'keydown' : 'keyup',
    )}, ${init}))`,
  );
}

export async function press(
  cdp: Cdp,
  key: string,
  holdMs = 40,
  opts: KeyOptions = {},
): Promise<void> {
  await keyEvent(cdp, 'down', key, opts);
  await sleep(holdMs);
  await keyEvent(cdp, 'up', key, opts);
}

export async function mouseClick(cdp: Cdp, x: number, y: number): Promise<void> {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x,
    y,
    button: 'left',
    clickCount: 1,
  });
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x,
    y,
    button: 'left',
    clickCount: 1,
  });
}

/** Installed on every load: visibility, button lookup, and a screen classifier. */
export const PAGE_HELPERS = `
window.__qa = {
  vis(el) {
    if (!el || !el.isConnected || el.hidden || el.closest('[hidden]')) return false;
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
  },
  buttons() { return [...document.querySelectorAll('button')].filter((b) => this.vis(b) && !b.disabled); },
  find(re, scope) {
    const rx = new RegExp(re);
    return [...(scope ? document.querySelectorAll(scope) : [document])]
      .flatMap((s) => [...s.querySelectorAll('button,[role=button],input')])
      .find((b) => this.vis(b) && !b.disabled && (rx.test((b.textContent || '').trim()) || rx.test(b.getAttribute('aria-label') || '') || rx.test(b.value || '')));
  },
  centre(el) {
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const hit = document.elementFromPoint(x, y);
    return { x, y, hittable: !!hit && (hit === el || el.contains(hit)) };
  },
  screen() {
    const q = (s) => document.querySelector(s), has = (s) => this.vis(q(s));
    let kind = 'unknown';
    if (has('section[aria-label="The ending"]')) kind = 'ending';
    else if (has('section[aria-label="Title"]')) kind = 'title';
    else if ([...document.querySelectorAll('section h2')].some((h) => this.vis(h) && (h.textContent || '').trim() === 'Choose what happens next')) kind = 'choice';
    else if (has('[role=dialog]') || has('[aria-labelledby=pause-title]')) kind = 'dialog';
    else if (has('button[aria-label="Skip the Big Bang"]')) kind = 'bigbang';
    else if (has('section[aria-label="Fact card"]')) kind = 'facts';
    else if (has('.dialogue-box')) kind = 'story';
    else if (q('[data-placeholder-minigame]')) kind = 'mg-placeholder';
    else if (q('[data-dodge-ui]')) kind = 'mg-dodge';
    else if (q('[data-fusion-ui]')) kind = 'mg-fusion';
    else if (q('[data-colourpick]')) kind = 'mg-colourpick';
    else if (q('[data-timing-ui]')) kind = 'mg-timing';
    else if (q('[data-platformer-ui]')) kind = 'mg-platformer';
    else if (q('[data-string-ui]')) kind = 'mg-string';
    // Presence, not vis(): the stage frame starts 0x0 so these left:0;right:0 roots can measure zero.
    else if (q('[data-spin-ui]')) kind = 'mg-spin';
    else if (q('[data-barcode-ui]')) kind = 'mg-barcode';
    else if (q('[data-fossil-ui]')) kind = 'mg-fossil';
    else if (q('[data-kitchen-ui]')) kind = 'mg-kitchen';
    else if (q('[data-redshift-ui]')) kind = 'mg-redshift';
    else if (q('[data-force-ui]')) kind = 'mg-force';
    else if (q('[data-ratio-ui]') || this.find('^Mix it$')) kind = 'mg-ratio';
    else if (this.find('^(Toward star|Away from star)$')) kind = 'mg-zone-hold';
    else if (this.find('^Shoot$')) kind = 'mg-zone-push';
    const live = q('.dialogue-box__live');
    let save = null;
    try { save = JSON.parse(localStorage.getItem('tachyons-journey.save')); } catch {}
    return {
      kind, line: live ? live.textContent : null,
      text: (document.body.innerText || '').replace(/\\s+/g, ' ').slice(0, 300),
      buttons: this.buttons().map((b) => (b.textContent || '').trim() || b.getAttribute('aria-label')),
      save,
      scenes: window.__tjProbe ? window.__tjProbe.scenes().filter((s) => s.active).map((s) => s.key) : [],
    };
  },
};
true;`;

export interface Screen {
  kind: string;
  line: string | null;
  text: string;
  buttons: string[];
  save: {
    chapterId?: string;
    stepIndex?: number;
    completedChapters?: string[];
    ending?: unknown;
  } | null;
  scenes: string[];
}

export const screenOf = (cdp: Cdp): Promise<Screen> => ev<Screen>(cdp, '__qa.screen()');

/** The Title's Continue button: bare "Continue" or "Continue: Chapter N, Title" (T-0930), not "Continue reading". */
export const CONTINUE_RE = '^Continue(: |$)';

/** Click the first visible button matching a regex. Falls back to el.click() if a pointer cannot reach it. */
export async function clickEl(cdp: Cdp, re: string, scope: string | null = null): Promise<boolean> {
  const arg = `${JSON.stringify(re)}, ${JSON.stringify(scope)}`;
  const c = await ev<{ x: number; y: number; hittable: boolean } | null>(
    cdp,
    `(() => { const el = __qa.find(${arg}); return el ? __qa.centre(el) : null; })()`,
  );
  if (!c) return false;
  if (c.hittable) await mouseClick(cdp, c.x, c.y);
  else await ev(cdp, `__qa.find(${arg}).click()`);
  return true;
}

export interface Memory {
  geometries: number;
  textures: number;
}

export const memoryOf = (cdp: Cdp): Promise<Memory | null> =>
  ev<Memory | null>(cdp, 'window.__tjProbe.memory()');

/** Pure: why `after` is not back to `before`, or null when it is. A missing reading is a problem, not zero. */
export function memoryLeak(before: Memory | null, after: Memory | null): string | null {
  if (!before || !after) return 'no reading';
  const parts: string[] = [];
  if (after.geometries > before.geometries)
    parts.push(`geometries ${before.geometries} -> ${after.geometries}`);
  if (after.textures > before.textures)
    parts.push(`textures ${before.textures} -> ${after.textures}`);
  return parts.length ? parts.join(', ') : null;
}

/**
 * Pure: why the memory read back at Title differs from the first Title reading, or null when
 * equal. Unlike memoryLeak, any difference counts (a stage that outlived its chapter shows as
 * extra counts; fewer would mean the baseline itself was wrong), and a null reading is "no reading".
 */
export function titleReturnLeak(baseline: Memory | null, after: Memory | null): string | null {
  if (!baseline || !after) return 'no reading';
  const parts: string[] = [];
  if (after.geometries !== baseline.geometries)
    parts.push(`geometries ${baseline.geometries} -> ${after.geometries}`);
  if (after.textures !== baseline.textures)
    parts.push(`textures ${baseline.textures} -> ${after.textures}`);
  return parts.length ? parts.join(', ') : null;
}

/**
 * Memory growth within one story beat (chapter plus step index). Each beat stages its own
 * backdrop, props and cast (`beatArt`, T-2046), so only readings from the same beat are
 * comparable. A stage that outlives its beat is caught by `titleReturnLeak` at the end.
 */
export class ChapterMemory {
  private beat: string | null = null;
  private before: Memory | null = null;
  private latest: Memory | null = null;

  /** The beat whose stage is being measured, or null before the first one. */
  get current(): string | null {
    return this.beat;
  }

  /**
   * One story-screen reading. In a new beat, `settle` runs first (the old stage must be gone)
   * and the reading is the baseline; it returns why the beat just left grew, else null.
   * In the same beat it is a later reading, and it returns null.
   */
  async read(
    chapter: string,
    step: number | undefined,
    reading: () => Promise<Memory | null>,
    settle: () => Promise<unknown>,
  ): Promise<string | null> {
    const beat = `${chapter} step ${step ?? '?'}`;
    if (beat === this.beat) {
      this.latest = await reading();
      return null;
    }
    const left = this.leak();
    await settle();
    this.beat = beat;
    this.before = this.latest = await reading();
    return left;
  }

  /** Why the current beat's memory grew while it was on screen, naming the beat, or null. */
  leak(): string | null {
    if (this.beat === null) return null;
    const why = memoryLeak(this.before, this.latest);
    return why && `${this.beat}: ${why}`;
  }
}

/**
 * What the mg-redshift bot clicks (T-0861): Try again when the attempt panel offers it, else
 * Check on the shuffled row (a miss on purpose), so the panel soon offers Skip for now.
 * Retry is looked up unscoped: the attempt panel is mounted beside the game root.
 */
export function redshiftClick(retry: string | undefined): { re: string; scope: string | null } {
  if (retry) return { re: `^${retry}$`, scope: null };
  return { re: '^Check$', scope: '[data-redshift-ui]' };
}

const FORCE_DIRS: Record<string, readonly [number, number, number]> = {
  right: [1, 0, 0],
  left: [-1, 0, 0],
  up: [0, 1, 0],
  down: [0, -1, 0],
  'out of the screen': [0, 0, 1],
  'into the screen': [0, 0, -1],
};
const FORCE_LABEL: Record<string, string> = {
  right: 'Right',
  left: 'Left',
  up: 'Up',
  down: 'Down',
  'out of the screen': 'Out of the screen',
  'into the screen': 'Into the screen',
};

/**
 * The button regex the mg-force bot clicks (T-1530): the push for the current and field named
 * in the question text (F = I x B, as in `src/core/force.ts`), or null when it cannot read it.
 */
export function forceAnswerButton(question: string): string | null {
  const m = /current flows (.+?)\. The magnetic field points (.+?)\./.exec(question);
  const a = m?.[1] ? FORCE_DIRS[m[1]] : undefined;
  const b = m?.[2] ? FORCE_DIRS[m[2]] : undefined;
  if (!a || !b) return null;
  const f = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const name = Object.keys(FORCE_DIRS).find((k) => {
    const v = FORCE_DIRS[k];
    return v !== undefined && v[0] === f[0] && v[1] === f[1] && v[2] === f[2];
  });
  return name ? `^${FORCE_LABEL[name]}$` : null;
}
