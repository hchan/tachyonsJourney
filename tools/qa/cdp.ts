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

/** Connect to the first page target of the browser listening on 127.0.0.1:<port>. */
export async function connectToPage(
  port: number,
  timeoutMs = DEFAULT_SEND_TIMEOUT_MS,
  debug?: ProbeDebug,
): Promise<Cdp> {
  const targets = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as {
    type: string;
    webSocketDebuggerUrl: string;
  }[];
  if (debug)
    writeDebug(
      debug.dir,
      'targets.json',
      targets.map((t) => ({ type: t.type, url: (t as { url?: string }).url ?? '' })),
    );
  const page = targets.find((t) => t.type === 'page');
  if (!page) throw new Error('no page target');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise<void>((res, rej) => {
    ws.onopen = () => res();
    ws.onerror = () => rej(new Error('websocket error'));
  });
  const cdp = createCdp(ws as unknown as WsLike, timeoutMs);
  try {
    await probePage(cdp, PROBE_TIMEOUT_MS, debug);
  } catch (e) {
    cdp.close();
    throw e;
  }
  return cdp;
}

/** The page target connected but never answered `Runtime.evaluate`; the runner falls back to the laptop. */
export class PageUnresponsiveError extends Error {
  readonly code = 'CHROME_FAILED';
  constructor() {
    super('The browser page did not answer a probe.');
    this.name = 'PageUnresponsiveError';
  }
}

export const PROBE_TIMEOUT_MS = 5_000;

/** `qa --debug`: where to write evidence, and how long to keep polling after a failed probe. */
export interface ProbeDebug {
  dir: string;
  /** How long to keep asking after a probe failure. Default 60 s. */
  recoverWindowMs?: number;
  /** Pause between recovery asks. Default 1 s. */
  pollMs?: number;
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

/**
 * Probe a connected page with `Runtime.evaluate("1")`; one retry, then PageUnresponsiveError.
 * With `debug`, writes probe.json (a timestamp per try) and, after a failure, keeps asking for up to
 * the recover window and records the time to the first answer (or null), to tell slow from hung.
 */
export async function probePage(
  cdp: Pick<Cdp, 'send'>,
  probeTimeoutMs = PROBE_TIMEOUT_MS,
  debug?: ProbeDebug,
): Promise<void> {
  const tries: string[] = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    tries.push(new Date().toISOString());
    if (await askOnce(cdp, probeTimeoutMs)) {
      if (debug) writeDebug(debug.dir, 'probe.json', { tries, ok: true, recoveredAfterMs: null });
      return;
    }
  }
  if (debug) {
    const windowMs = debug.recoverWindowMs ?? 60_000;
    const pollMs = debug.pollMs ?? 1_000;
    const t0 = Date.now();
    let recoveredAfterMs: number | null = null;
    while (Date.now() - t0 < windowMs) {
      if (await askOnce(cdp, probeTimeoutMs)) {
        recoveredAfterMs = Date.now() - t0;
        break;
      }
      await new Promise((r) => setTimeout(r, pollMs));
    }
    writeDebug(debug.dir, 'probe.json', {
      tries,
      ok: false,
      recoveredAfterMs: recoveredAfterMs ?? 'none',
    });
  }
  throw new PageUnresponsiveError();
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
