// Long-lived ssh session with optional port forwards (for the remote QA browser).
// Only the ssh ALIAS is used; nothing here knows a host, user or key.
import type { ChildProcess } from 'node:child_process';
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

export function openSession(
  spawnFn: SpawnFn,
  args: readonly string[],
  opts: { marker?: string; timeoutMs: number },
): Session {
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
  const ok = (): void => {
    if (settled) return;
    settled = true;
    clearTimeout(timerRef.t);
    resolveReady();
  };
  const fail = (code: TransportErrorCode): void => {
    if (settled) return;
    settled = true;
    clearTimeout(timerRef.t);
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
  if (opts.marker === undefined) child.on('spawn', ok);
  child.on('error', () => fail('UNREACHABLE'));
  child.on('close', (code: number | null) => {
    fail(classifyExit(code ?? 255, errChunks.join('')) ?? 'UNREACHABLE');
  });
  // Ready is awaited by callers; a rejection nobody awaited must not crash the process.
  ready.catch(() => undefined);

  return {
    ready,
    lines,
    close(): void {
      clearTimeout(timerRef.t);
      child.stdin?.end();
      child.kill('SIGTERM');
    },
  };
}
