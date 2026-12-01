// Minimal Chrome DevTools Protocol client over Node's built-in WebSocket. No dependencies.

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
export async function connectToPage(port: number): Promise<Cdp> {
  const targets = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as {
    type: string;
    webSocketDebuggerUrl: string;
  }[];
  const page = targets.find((t) => t.type === 'page');
  if (!page) throw new Error('no page target');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise<void>((res, rej) => {
    ws.onopen = () => res();
    ws.onerror = () => rej(new Error('websocket error'));
  });
  let nextId = 1;
  const pending = new Map<number, { res: (v: CdpParams) => void; rej: (e: Error) => void }>();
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
      if (msg.error) p.rej(new Error(JSON.stringify(msg.error)));
      else p.res(msg.result ?? {});
    } else if (msg.method) {
      for (const fn of listeners.get(msg.method) ?? []) fn(msg.params ?? {});
    }
  };
  return {
    send: (method, params = {}) =>
      new Promise((res, rej) => {
        const id = nextId++;
        pending.set(id, { res, rej });
        ws.send(JSON.stringify({ id, method, params }));
      }),
    on: (method, fn) => {
      listeners.set(method, [...(listeners.get(method) ?? []), fn]);
    },
    close: () => ws.close(),
  };
}
