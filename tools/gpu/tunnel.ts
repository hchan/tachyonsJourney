// Long-lived ssh session with optional port forwards (for the remote QA browser).
// Only the ssh ALIAS is used; nothing here knows a host, user or key.
import type { ChildProcess } from 'node:child_process';
import { connect } from 'node:net';
import type { GpuConfig } from './config.ts';
import { GpuError } from './errors.ts';
import { redact } from './redact.ts';
import {
  classifyExit,
  transportError,
  TransportError,
  type TransportErrorCode,
} from './transport.ts';
import { SSH_OPTS, type SpawnFn } from './transport-ssh.ts';
import { buildWslCommand } from './wsl.ts';

export interface SessionOpts {
  readonly forwards?: readonly (readonly [number, number])[];
  readonly argv?: readonly string[];
}

/** True when 127.0.0.1:<port> accepts a TCP connection. */
export function tcpProbe(p: number, timeoutMs = 400): Promise<boolean> {
  return new Promise((res) => {
    const sock = connect({ host: '127.0.0.1', port: p });
    const done = (v: boolean): void => {
      sock.destroy();
      res(v);
    };
    sock.setTimeout(timeoutMs, () => done(false));
    sock.once('connect', () => done(true));
    sock.once('error', () => done(false));
  });
}

const port = (n: number): boolean => Number.isInteger(n) && n > 0 && n < 65536;

export function sessionArgs(
  cfg: Pick<GpuConfig, 'alias' | 'distro'>,
  opts: SessionOpts = {},
): string[] {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(cfg.alias))
    throw new GpuError('BAD_CONFIG', 'GPU config "alias" has bad characters');
  const fwd: string[] = [];
  for (const [l, r] of opts.forwards ?? []) {
    if (!port(l) || !port(r)) throw new GpuError('BAD_CONFIG', 'bad port in a forward');
    fwd.push('-L', `127.0.0.1:${l}:127.0.0.1:${r}`);
  }
  const argv = opts.argv;
  const tail = argv && argv.length > 0 ? [buildWslCommand(argv, cfg)] : ['-N'];
  return [...SSH_OPTS, '-o', 'ExitOnForwardFailure=yes', ...fwd, cfg.alias, ...tail];
}

export interface Session {
  readonly ready: Promise<void>;
  readonly lines: string[];
  close(): void;
}

/** What openSession returns: a Session whose close is graceful. */
export interface TunnelSession extends Session {
  /** Resolves when the ssh child ends (any time, also after ready). */
  readonly exited: Promise<SessionExit>;
  /** Ends stdin, waits up to graceMs, then SIGTERM, then SIGKILL after killMs. */
  close(): Promise<void>;
  /** Synchronous: ends stdin and sends SIGTERM at once (for exit handlers). */
  closeNow(): void;
}

export interface SessionExit {
  readonly code: number | null;
  readonly reason: 'exit' | 'error';
}

export function openSession(
  spawnFn: SpawnFn,
  args: readonly string[],
  opts: {
    marker?: string;
    timeoutMs: number;
    graceMs?: number;
    killMs?: number;
    readyAfterMs?: number;
    /** Ready only when 127.0.0.1:<probePort> accepts a connection (polled). */
    probePort?: number;
    /** Injectable probe (tests); defaults to a TCP connect. */
    probe?: (port: number) => Promise<boolean>;
    /** Poll interval for the probe; default 200 ms. */
    probeEveryMs?: number;
  },
): TunnelSession {
  const child: ChildProcess = spawnFn('ssh', [...args], { stdio: ['pipe', 'pipe', 'pipe'] });
  const lines: string[] = [];
  const errChunks: string[] = [];
  let settled = false;
  const timerRef: { t?: ReturnType<typeof setTimeout> } = {};
  let resolveReady: () => void = () => undefined;
  let rejectReady: (e: unknown) => void = () => undefined;
  const ready = new Promise<void>((res, rej) => {
    resolveReady = res;
    rejectReady = rej;
  });
  const settleRef: { t?: ReturnType<typeof setTimeout> } = {};
  let probing = false;
  let hasExited = false;
  let resolveExited: (e: SessionExit) => void = () => undefined;
  const exited = new Promise<SessionExit>((res) => {
    resolveExited = res;
  });
  const gone = (e: SessionExit): void => {
    if (hasExited) return;
    hasExited = true;
    resolveExited(e);
  };
  const ok = (): void => {
    if (settled) return;
    settled = true;
    probing = false;
    clearTimeout(timerRef.t);
    clearTimeout(settleRef.t);
    resolveReady();
  };
  const fail = (code: TransportErrorCode): void => {
    if (settled) return;
    settled = true;
    probing = false;
    clearTimeout(timerRef.t);
    clearTimeout(settleRef.t);
    rejectReady(new TransportError(code, redact(transportError(code).message)));
  };
  timerRef.t = setTimeout(() => {
    fail('TIMEOUT');
    child.kill('SIGTERM');
  }, opts.timeoutMs);

  let partial = '';
  child.stdout?.on('data', (d: Buffer | string) => {
    partial += d.toString();
    const parts = partial.split('\n');
    partial = parts.pop() ?? '';
    for (const raw of parts) {
      const line = redact(raw.replace(/\r$/, ''));
      lines.push(line);
      if (opts.marker !== undefined && line.includes(opts.marker)) ok();
    }
  });
  child.stderr?.on('data', (d: Buffer | string) => errChunks.push(d.toString()));
  const startProbe = (p: number): void => {
    const probe = opts.probe ?? tcpProbe;
    probing = true;
    const poll = (): void => {
      if (!probing) return;
      probe(p).then(
        (up) => {
          if (!probing) return;
          if (up) ok();
          else settleRef.t = setTimeout(poll, opts.probeEveryMs ?? 200);
        },
        () => {
          if (probing) settleRef.t = setTimeout(poll, opts.probeEveryMs ?? 200);
        },
      );
    };
    poll();
  };
  if (opts.marker === undefined && opts.probePort !== undefined)
    child.on('spawn', () => startProbe(opts.probePort as number));
  else if (opts.marker === undefined)
    child.on('spawn', () => {
      const wait = opts.readyAfterMs ?? 500;
      if (wait <= 0) ok();
      else settleRef.t = setTimeout(ok, wait);
    });
  child.on('error', () => {
    gone({ code: null, reason: 'error' });
    fail('UNREACHABLE');
  });
  child.on('close', (code: number | null) => {
    gone({ code, reason: 'exit' });
    fail(classifyExit(code ?? 255, errChunks.join('')) ?? 'UNREACHABLE');
  });
  // Ready is awaited by callers; a rejection nobody awaited must not crash the process.
  ready.catch(() => undefined);

  const closeNow = (): void => {
    probing = false;
    clearTimeout(timerRef.t);
    clearTimeout(settleRef.t);
    child.stdin?.end();
    child.kill('SIGTERM');
  };
  const waitFor = (ms: number): Promise<boolean> =>
    new Promise((res) => {
      const t = setTimeout(() => res(false), ms);
      t.unref();
      void exited.then(() => {
        clearTimeout(t);
        res(true);
      });
    });
  let closing: Promise<void> | undefined;
  return {
    ready,
    lines,
    exited,
    closeNow,
    close(): Promise<void> {
      closing ??= (async () => {
        probing = false;
        clearTimeout(timerRef.t);
        clearTimeout(settleRef.t);
        if (hasExited) return;
        child.stdin?.end();
        if (await waitFor(opts.graceMs ?? 10000)) return;
        child.kill('SIGTERM');
        if (await waitFor(opts.killMs ?? 2000)) return;
        child.kill('SIGKILL');
      })();
      return closing;
    },
  };
}
