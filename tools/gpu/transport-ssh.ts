// SshTransport: builds the ssh argv and runs it through an injectable runner (default: spawn).
// Only the ssh ALIAS from config is passed; the real host, user and key live in ~/.ssh/config.
// sshArgs shape and option list ported from tamingTheElements@2ff2ca5e7 (tools/ci/pc-remote.ts),
// with IdentitiesOnly added.
import { spawn } from 'node:child_process';
import type { GpuConfig } from './config.ts';
import { GpuError } from './errors.ts';
import {
  classifyExit,
  transportError,
  type ExecOpts,
  type ExecResult,
  type Transport,
} from './transport.ts';
import { buildWslCommand, decodeWslOutput } from './wsl.ts';

export const SSH_OPTS = [
  '-o',
  'BatchMode=yes',
  '-o',
  'IdentitiesOnly=yes',
  '-o',
  'ConnectTimeout=15',
  '-o',
  'ServerAliveInterval=15',
  '-o',
  'ServerAliveCountMax=8',
];

export function sshArgs(
  cfg: Pick<GpuConfig, 'alias' | 'distro'>,
  argv: readonly string[],
): string[] {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(cfg.alias))
    throw new GpuError('BAD_CONFIG', 'GPU config "alias" has bad characters');
  return [...SSH_OPTS, cfg.alias, buildWslCommand(argv, cfg)];
}

export interface RunResult {
  readonly code: number;
  readonly stdout: Uint8Array;
  readonly stderr: Uint8Array;
  readonly timedOut: boolean;
}
export type Runner = (
  args: readonly string[],
  stdin: Uint8Array | undefined,
  timeoutMs: number,
) => Promise<RunResult>;

export type SpawnFn = typeof spawn;

export const makeSpawnRunner =
  (spawnFn: SpawnFn): Runner =>
  (args, stdin, timeoutMs) =>
    new Promise((resolve) => {
      const p = spawnFn('ssh', [...args], { stdio: [stdin ? 'pipe' : 'ignore', 'pipe', 'pipe'] });
      const out: Buffer[] = [];
      const err: Buffer[] = [];
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        p.kill('SIGKILL');
      }, timeoutMs);
      p.stdout?.on('data', (d: Buffer) => out.push(d));
      p.stderr?.on('data', (d: Buffer) => err.push(d));
      let finished = false;
      const done = (code: number): void => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        resolve({ code, stdout: Buffer.concat(out), stderr: Buffer.concat(err), timedOut });
      };
      p.on('error', () => done(255));
      p.on('close', (code) => done(code ?? 255));
      // An early ssh exit closes the pipe: report a failed run, never an uncaught EPIPE.
      p.stdin?.on('error', () => done(255));
      if (stdin) p.stdin?.end(stdin);
    });

export const spawnRunner: Runner = makeSpawnRunner(spawn);

export type Sleep = (ms: number) => Promise<void>;
export const timerSleep: Sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const RETRY_WAITS_MS: readonly number[] = [1000, 2000, 4000];
const RESET_RE =
  /kex_exchange_identification|Connection reset by peer|Connection closed by remote host/;

export class SshTransport implements Transport {
  private readonly cfg: Pick<GpuConfig, 'alias' | 'distro'>;
  private readonly run: Runner;
  private readonly defaultTimeoutMs: number;
  private readonly sleep: Sleep;
  constructor(
    cfg: Pick<GpuConfig, 'alias' | 'distro'>,
    run: Runner = spawnRunner,
    defaultTimeoutMs = 120_000,
    sleep: Sleep = timerSleep,
  ) {
    this.sleep = sleep;
    this.cfg = cfg;
    this.run = run;
    this.defaultTimeoutMs = defaultTimeoutMs;
  }

  private async go(
    argv: readonly string[],
    stdin: Uint8Array | undefined,
    timeoutMs?: number,
  ): Promise<RunResult> {
    let r = await this.run(sshArgs(this.cfg, argv), stdin, timeoutMs ?? this.defaultTimeoutMs);
    // A reset during kex is transient: retry with 1 s, 2 s, 4 s waits. Nothing else is retried.
    for (const wait of RETRY_WAITS_MS) {
      if (r.code !== 255 || r.timedOut || !RESET_RE.test(decodeWslOutput(r.stderr))) break;
      await this.sleep(wait);
      r = await this.run(sshArgs(this.cfg, argv), stdin, timeoutMs ?? this.defaultTimeoutMs);
    }
    const bad = classifyExit(r.code, decodeWslOutput(r.stderr), r.timedOut);
    if (bad) throw transportError(bad);
    return r;
  }

  async exec(argv: readonly string[], opts: ExecOpts = {}): Promise<ExecResult> {
    const r = await this.go(
      argv,
      opts.stdin === undefined ? undefined : Buffer.from(opts.stdin),
      opts.timeoutMs,
    );
    return { code: r.code, stdout: decodeWslOutput(r.stdout), stderr: decodeWslOutput(r.stderr) };
  }

  async put(remotePath: string, data: Uint8Array): Promise<void> {
    // The path is an argv word, never part of the script text. Create the parent first: the
    // first upload of a job (tj-art/<job-id>/in/<path>) has no directory yet.
    if (remotePath.includes('\0') || remotePath.split('/').includes('..'))
      throw new GpuError('BAD_CONFIG', 'remote path escapes its directory');
    const script = 'mkdir -p -- "$(dirname -- "$1")" && cat > "$1"';
    const r = await this.go(['bash', '-c', script, '_', remotePath], data);
    if (r.code !== 0) throw new GpuError('BAD_CONFIG', 'upload failed');
  }

  async get(remotePath: string): Promise<Uint8Array> {
    const r = await this.go(['cat', remotePath], undefined);
    if (r.code !== 0) throw new GpuError('BAD_CONFIG', 'download failed');
    return r.stdout;
  }
}
