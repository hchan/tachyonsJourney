// Minimal Chrome DevTools Protocol client over Node's built-in WebSocket. No dependencies.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** First line of <profile>/DevToolsActivePort is the debugging port. Returns null if not ready. */
export function parseDevToolsActivePort(text: string): number | null {
  const first = (text.split('\n')[0] ?? '').trim();
  if (!/^\d+$/.test(first)) return null;
  const port = Number(first);
  return port > 0 && port < 65536 ? port : null;
}

export type CdpParams = Record<string, unknown>;
type Handler = (params: CdpParams) => void;

export interface Cdp {
  send(method: string, params?: CdpParams): Promise<CdpParams>;
  on(method: string, fn: Handler): void;
  close(): void;
}

export interface PageTarget {
  type: string;
  url?: string;
  webSocketDebuggerUrl: string;
}

/**
 * Pick the page to drive: type `page`, never `devtools://` or `chrome-extension://`, preferring
 * `about:blank` or the app's origin (`origin`), else the first remaining page. Null when none fits.
 */
export function pickPageTarget<T extends { type: string; url?: string }>(
  targets: readonly T[],
  origin?: string,
): T | null {
  const pages = targets.filter(
    (t) =>
      t.type === 'page' &&
      !(t.url ?? '').startsWith('devtools://') &&
      !(t.url ?? '').startsWith('chrome-extension://'),
  );
  const preferred = pages.find((t) => {
    const u = t.url ?? '';
    return u === 'about:blank' || (origin !== undefined && u.startsWith(origin));
  });
  return preferred ?? pages[0] ?? null;
}

/** Connect once to the best page target of the browser listening on 127.0.0.1:<port>. */
async function openPage(
  port: number,
  timeoutMs: number,
  origin: string | undefined,
  debug: ProbeDebug | undefined,
): Promise<Cdp> {
  const targets = (await (
    await fetch(`http://127.0.0.1:${port}/json/list`)
  ).json()) as PageTarget[];
  if (debug)
    writeDebug(
      debug.dir,
      'targets.json',
      targets.map((t) => ({ type: t.type, url: t.url ?? '' })),
    );
  const page = pickPageTarget(targets, origin);
  if (!page) throw new Error('no page target');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise<void>((res, rej) => {
    ws.onopen = () => res();
    ws.onerror = () => rej(new Error('websocket error'));
  });
  return createCdp(ws as unknown as WsLike, timeoutMs);
}

/** A connected page, with how long it took to answer its first probe. */
export type ReadyCdp = Cdp & { pageReadyMs: number };

export interface ConnectOpts {
  /** Total time to wait for the page to answer. Default: local 10 s. */
  deadlineMs?: number;
  /** Prefer a page whose URL starts with this origin. */
  origin?: string;
  debug?: ProbeDebug;
}

/** Wait for the page to answer, by deadline. Remote starts slower than local (cold GPU process). */
export const REMOTE_DEADLINE_MS = 60_000;
export const LOCAL_DEADLINE_MS = 10_000;

/** Connect to the page of the browser on 127.0.0.1:<port> and wait until it answers a probe. */
export async function connectToPage(
  port: number,
  timeoutMs = DEFAULT_SEND_TIMEOUT_MS,
  opts: ConnectOpts = {},
): Promise<ReadyCdp> {
  return probeUntil(() => openPage(port, timeoutMs, opts.origin, opts.debug), {
    deadlineMs: opts.deadlineMs ?? LOCAL_DEADLINE_MS,
    ...(opts.debug ? { debug: opts.debug } : {}),
  });
}

/** The page target connected but never answered `Runtime.evaluate`. `--remote` fails; auto falls back. */
export class PageUnresponsiveError extends Error {
  readonly code = 'CHROME_FAILED';
  /** What the last probe try hit: refused, wrong-target, timeout or unknown. Never a host. */
  readonly lastKind: ProbeFailKind;
  constructor(lastError?: string) {
    const kind = lastError === undefined ? 'unknown' : classifyProbeError(lastError);
    super(
      `The browser page did not answer a probe.${lastError === undefined ? '' : ` Last try: ${kind}.`}`,
    );
    this.name = 'PageUnresponsiveError';
    this.lastKind = kind;
  }
}

export type ProbeFailKind = 'refused' | 'wrong-target' | 'timeout' | 'unknown';

/** Sorts a probe error string (as recorded in probe.json) into a short kind; the text itself is dropped. */
export function classifyProbeError(text: string): ProbeFailKind {
  if (/no page target/i.test(text)) return 'wrong-target';
  if (/timed out|no answer/i.test(text)) return 'timeout';
  if (/refused|ECONN|fetch failed|websocket error|closed/i.test(text)) return 'refused';
  return 'unknown';
}

export const PROBE_TIMEOUT_MS = 5_000;

/** `qa --debug`: where to write evidence. */
export interface ProbeDebug {
  dir: string;
}

function writeDebug(dir: string, name: string, data: unknown): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, name), JSON.stringify(data, null, 2) + '\n');
}

async function askOnce(cdp: Pick<Cdp, 'send'>, probeTimeoutMs: number): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      cdp.send('Runtime.evaluate', { expression: '1', returnByValue: true }),
      new Promise<never>((_, rej) => {
        timer = setTimeout(() => rej(new Error('probe timed out')), probeTimeoutMs);
      }),
    ]);
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** Debug only: which protocol calls does a page that ignores `Runtime.evaluate` still answer? */
export const DIAG_STEPS: ReadonlyArray<readonly [string, CdpParams]> = [
  ['Browser.getVersion', {}],
  ['Target.getTargets', {}],
  ['Page.getFrameTree', {}],
  ['Runtime.evaluate', { expression: '1', returnByValue: true }],
  ['Runtime.enable', {}],
  ['Runtime.evaluate', { expression: '1', returnByValue: true }],
  ['Page.enable', {}],
  ['Page.navigate', { url: 'about:blank' }],
  ['Runtime.evaluate', { expression: '1', returnByValue: true }],
];

export interface DiagResult {
  method: string;
  ok: boolean;
  ms: number;
  error?: string;
}

/** Run DIAG_STEPS in order on one connection, each with its own timeout. */
export async function diagnosePage(cdp: Pick<Cdp, 'send'>, stepMs = 3_000): Promise<DiagResult[]> {
  const out: DiagResult[] = [];
  for (const [method, params] of DIAG_STEPS) {
    const t = Date.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        cdp.send(method, params),
        new Promise<never>((_, rej) => {
          timer = setTimeout(() => rej(new Error('no answer')), stepMs);
        }),
      ]);
      out.push({ method, ok: true, ms: Date.now() - t });
    } catch (e) {
      out.push({
        method,
        ok: false,
        ms: Date.now() - t,
        error: e instanceof Error ? e.message : String(e),
      });
    } finally {
      clearTimeout(timer);
    }
  }
  return out;
}

/**
 * Open the page and probe it with `Runtime.evaluate("1")` until `deadlineMs`, `tryMs` per try,
 * reconnecting between tries. Resolves with the live connection and `pageReadyMs`; throws
 * PageUnresponsiveError at the deadline. With `debug`, writes probe.json (a timestamp per try).
 */
export async function probeUntil(
  open: () => Promise<Cdp>,
  opts: { deadlineMs: number; tryMs?: number; pauseMs?: number; debug?: ProbeDebug },
): Promise<ReadyCdp> {
  const tryMs = opts.tryMs ?? PROBE_TIMEOUT_MS;
  const pauseMs = opts.pauseMs ?? 500;
  const t0 = Date.now();
  const tries: string[] = [];
  const errors: string[] = [];
  let diag: DiagResult[] | undefined;
  const record = (ok: boolean, pageReadyMs: number | null): void => {
    if (opts.debug)
      writeDebug(opts.debug.dir, 'probe.json', { tries, errors, diag, ok, pageReadyMs });
  };
  for (;;) {
    const left = opts.deadlineMs - (Date.now() - t0);
    if (left <= 0) break;
    tries.push(new Date().toISOString());
    const budget = Math.min(tryMs, left);
    let cdp: Cdp | undefined;
    let opening: Promise<Cdp> | undefined;
    try {
      let timer: ReturnType<typeof setTimeout> | undefined;
      opening = open();
      cdp = await Promise.race([
        opening,
        new Promise<never>((_, rej) => {
          timer = setTimeout(() => rej(new Error('connect timed out')), budget);
        }),
      ]).finally(() => clearTimeout(timer));
      if (await askOnce(cdp, budget)) {
        const pageReadyMs = Date.now() - t0;
        record(true, pageReadyMs);
        return Object.assign(cdp, { pageReadyMs });
      }
      errors.push('probe: no answer');
      if (opts.debug && diag === undefined) diag = await diagnosePage(cdp);
    } catch (e) {
      /* no page yet, or the socket failed: try again; the reason goes to probe.json */
      errors.push(`open: ${e instanceof Error ? e.message : String(e)}`);
      // A connect that finishes after its budget must not leave a socket open.
      void opening?.then(
        (late) => late.close(),
        () => undefined,
      );
    }
    cdp?.close();
    const wait = Math.min(pauseMs, opts.deadlineMs - (Date.now() - t0));
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  }
  record(false, null);
  throw new PageUnresponsiveError(errors.at(-1));
}

/** The slice of WebSocket the client uses; lets tests pass a fake. */
export interface WsLike {
  send(data: string): void;
  close(): void;
  onmessage: ((ev: { data: unknown }) => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
}

export const DEFAULT_SEND_TIMEOUT_MS = 30_000;

/** Wrap a socket: sends time out, and every pending send rejects when the socket closes or errors. */
export function createCdp(ws: WsLike, timeoutMs = DEFAULT_SEND_TIMEOUT_MS): Cdp {
  let nextId = 1;
  const pending = new Map<
    number,
    { res: (v: CdpParams) => void; rej: (e: Error) => void; timer: ReturnType<typeof setTimeout> }
  >();
  let closed: Error | null = null;
  const failAll = (err: Error): void => {
    closed ??= err;
    for (const [id, p] of pending) {
      clearTimeout(p.timer);
      pending.delete(id);
      p.rej(err);
    }
  };
  ws.onclose = () => failAll(new Error('CDP connection closed'));
  ws.onerror = () => failAll(new Error('CDP websocket error'));
  const listeners = new Map<string, Handler[]>();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(String(ev.data)) as {
      id?: number;
      method?: string;
      params?: CdpParams;
      result?: CdpParams;
      error?: unknown;
    };
    if (msg.id !== undefined && pending.has(msg.id)) {
      const p = pending.get(msg.id)!;
      pending.delete(msg.id);
      clearTimeout(p.timer);
      if (msg.error) p.rej(new Error(JSON.stringify(msg.error)));
      else p.res(msg.result ?? {});
    } else if (msg.method) {
      for (const fn of listeners.get(msg.method) ?? []) fn(msg.params ?? {});
    }
  };
  return {
    send: (method, params = {}) =>
      new Promise((res, rej) => {
        if (closed) return rej(closed);
        const id = nextId++;
        const timer = setTimeout(() => {
          pending.delete(id);
          rej(new Error(`CDP ${method} timed out after ${timeoutMs}ms`));
        }, timeoutMs);
        pending.set(id, { res, rej, timer });
        try {
          ws.send(JSON.stringify({ id, method, params }));
        } catch (e) {
          clearTimeout(timer);
          pending.delete(id);
          rej(e as Error);
        }
      }),
    on: (method, fn) => {
      listeners.set(method, [...(listeners.get(method) ?? []), fn]);
    },
    close: () => ws.close(),
  };
}
