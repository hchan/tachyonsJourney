// Launches the QA browser inside WSL on the GPU PC and returns a ChromeHandle-shaped handle.
// Everything that touches the network or the disk is injectable; tests use fakes only.
// Wiring into `qa` and the laptop fallback belong to T-0355. No host, user or key is named here.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { GpuConfig } from '../gpu/config.ts';
import { classifyLockExit, lockedScript, profileDir } from '../gpu/pc-lock.ts';
import { redact } from '../gpu/redact.ts';
import { TransportError, type Transport } from '../gpu/transport.ts';
import type { SpawnFn } from '../gpu/transport-ssh.ts';
import { openSession as realOpenSession, sessionArgs, type Session } from '../gpu/tunnel.ts';
import { chromeArgs, GPU_ENV } from './chrome-flags.ts';
import type { ChromeHandle } from './chrome.ts';

export type RemoteChromeCode =
  | 'PC_BUSY'
  | 'QUIET_HOURS'
  | 'UNREACHABLE'
  | 'TIMEOUT'
  | 'CHROME_FAILED';

export class RemoteChromeError extends Error {
  readonly code: RemoteChromeCode;
  constructor(code: RemoteChromeCode, message: string) {
    super(redact(message));
    this.name = 'RemoteChromeError';
    this.code = code;
  }
}

export interface RemoteChromeHandle extends ChromeHandle {
  pageUrl: string;
  host: 'pc';
}

export type OpenSessionFn = (
  spawnFn: SpawnFn,
  args: readonly string[],
  opts: { marker?: string; timeoutMs: number },
) => Session;

export interface RemoteChromeOpts {
  transport: Transport;
  cfg: Pick<GpuConfig, 'alias' | 'distro'>;
  openSession?: OpenSessionFn;
  spawnFn: SpawnFn;
  /** Local production build folder. */
  distDir: string;
  runId: string;
  freePort?: () => Promise<number>;
  /** Packs distDir into tarball bytes. Default: `tar` into ~/.scratch/. */
  pack?: (distDir: string, runId: string) => Promise<Uint8Array>;
  /** Port of the static server on the PC (loopback only). */
  httpPort?: number;
  /** Bound for the lock wait on the PC, in seconds. */
  lockWaitS?: number;
  /** Bound for the lock session to reach TJ_READY. */
  timeoutMs?: number;
}

const MESSAGES: Record<RemoteChromeCode, string> = {
  PC_BUSY: 'The GPU PC is busy with another run; try again later.',
  QUIET_HOURS: 'The GPU PC is reserved from 23:00 to 07:00.',
  UNREACHABLE: 'The GPU PC is unreachable.',
  TIMEOUT: 'The GPU PC did not answer in time.',
  CHROME_FAILED: 'The browser on the GPU PC did not start.',
};
const fail = (code: RemoteChromeCode): RemoteChromeError =>
  new RemoteChromeError(code, MESSAGES[code]);

const sh = (s: string): string => `'${s.replace(/'/g, `'\\''`)}'`;

/** The bash that runs under the lock: serve dist, start Chrome on the GPU, hold, clean up. */
export function innerScript(runId: string, httpPort: number): string {
  const P = profileDir(runId);
  if (!Number.isInteger(httpPort) || httpPort < 1024 || httpPort > 65535)
    throw new RemoteChromeError('CHROME_FAILED', 'bad http port');
  const args = chromeArgs({ profile: '$P/profile', gl: 'gpu' })
    .map((a) => (a.includes('$P') ? `"${a}"` : sh(a)))
    .join(' ');
  const env = Object.entries(GPU_ENV)
    .map(([k, v]) => `${k}=${sh(v)}`)
    .join(' ');
  return `P="${P}"
HP=""
CP=""
trap 'c=$?; [ -n "\${HP:-}" ] && kill "$HP" 2>/dev/null; [ -n "\${CP:-}" ] && kill "$CP" 2>/dev/null; rm -rf "$P"; echo "TJ_EXIT $c"' EXIT
trap 'exit 143' TERM HUP INT
mkdir -p "$P/site" "$P/profile"
tar -xzf "$P/dist.tgz" -C "$P/site"
(cd "$P/site" && exec python3 -m http.server ${httpPort} --bind 127.0.0.1 >/dev/null 2>&1) &
HP=$!
${env} google-chrome ${args} >"$P/chrome.log" 2>&1 &
CP=$!
for _ in $(seq 1 120); do
  [ -s "$P/profile/DevToolsActivePort" ] && break
  sleep 0.5
done
CDP=$(head -n 1 "$P/profile/DevToolsActivePort" 2>/dev/null || true)
if [ -z "$CDP" ]; then echo "chrome did not start" >&2; exit 1; fi
echo "TJ_CDP $CDP"
echo TJ_READY
cat >/dev/null`;
}

/** Full script sent to the PC: an exit reporter, then the lock, then the inner script. */
export function remoteScript(runId: string, httpPort: number, waitS?: number): string {
  const lock = lockedScript(innerScript(runId, httpPort), waitS === undefined ? { runId } : { runId, waitS });
  // The real Session has no exit code, so the script reports it; the inner trap replaces this one.
  return `trap 'echo "TJ_EXIT $?"' EXIT\n${lock}`;
}

function exitCodeOf(lines: readonly string[]): number | null {
  for (const l of lines) {
    const m = /TJ_EXIT (\d+)/.exec(l);
    if (m) return Number(m[1]);
  }
  return null;
}

function classifyFailure(e: unknown, lines: readonly string[]): RemoteChromeError {
  const code = exitCodeOf(lines);
  if (code !== null) {
    const lock = classifyLockExit(code);
    if (lock) return new RemoteChromeError(lock.kind, lock.message);
    return fail('CHROME_FAILED');
  }
  if (e instanceof TransportError && e.code === 'TIMEOUT') return fail('TIMEOUT');
  if (lines.some((l) => l.includes('TJ_LOCKED'))) return fail('CHROME_FAILED');
  return fail('UNREACHABLE');
}

function transportFailure(e: unknown): RemoteChromeError {
  if (e instanceof RemoteChromeError) return e;
  return e instanceof TransportError && e.code === 'TIMEOUT' ? fail('TIMEOUT') : fail('UNREACHABLE');
}

async function defaultPack(distDir: string, runId: string): Promise<Uint8Array> {
  const dir = join(homedir(), '.scratch');
  mkdirSync(dir, { recursive: true });
  const out = join(dir, `tj-dist-${runId}.tgz`);
  try {
    const r = spawnSync('tar', ['-czf', out, '-C', distDir, '.'], { stdio: 'ignore' });
    if (r.status !== 0) throw fail('CHROME_FAILED');
    return new Uint8Array(readFileSync(out));
  } finally {
    rmSync(out, { force: true });
  }
}

function defaultFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const n = typeof addr === 'object' && addr ? addr.port : 0;
      srv.close(() => (n > 0 ? resolve(n) : reject(new Error('no free port'))));
    });
  });
}

export async function launchRemoteChrome(opts: RemoteChromeOpts): Promise<RemoteChromeHandle> {
  const open = opts.openSession ?? realOpenSession;
  const httpPort = opts.httpPort ?? 18080;
  const dir = profileDir(opts.runId);
  const script = remoteScript(opts.runId, httpPort, opts.lockWaitS);

  let tarball: Uint8Array;
  try {
    tarball = await (opts.pack ?? defaultPack)(opts.distDir, opts.runId);
  } catch (e) {
    throw e instanceof RemoteChromeError ? e : fail('CHROME_FAILED');
  }
  try {
    // put() passes the path as a literal word (no $HOME expansion), and the shell starts in ~,
    // so the upload path is the profile dir relative to home.
    await opts.transport.put(`${dir.replace('$HOME/', '')}/dist.tgz`, tarball);
  } catch (e) {
    throw transportFailure(e);
  }

  const lock = open(
    opts.spawnFn,
    sessionArgs(opts.cfg, { argv: ['bash', '-c', script] }),
    { marker: 'TJ_READY', timeoutMs: opts.timeoutMs ?? 660_000 },
  );
  try {
    await lock.ready;
  } catch (e) {
    lock.close();
    throw classifyFailure(e, lock.lines);
  }
  const cdpLine = lock.lines.map((l) => /TJ_CDP (\d+)/.exec(l)).find((m) => m !== null);
  const cdpPort = cdpLine ? Number(cdpLine[1]) : 0;
  if (!(cdpPort > 0 && cdpPort < 65536)) {
    lock.close();
    throw fail('CHROME_FAILED');
  }

  let fwd: Session | undefined;
  let localPort: number;
  try {
    localPort = await (opts.freePort ?? defaultFreePort)();
    fwd = open(opts.spawnFn, sessionArgs(opts.cfg, { forwards: [[localPort, cdpPort]] }), {
      timeoutMs: 30_000,
    });
    await fwd.ready;
  } catch (e) {
    fwd?.close();
    lock.close();
    throw transportFailure(e);
  }

  const fwdSession = fwd;
  let closed = false;
  const shut = (): void => {
    if (closed) return;
    closed = true;
    fwdSession.close();
    lock.close();
  };
  return {
    pid: 0,
    port: localPort,
    profile: dir,
    pageUrl: `http://127.0.0.1:${httpPort}/`,
    host: 'pc',
    cleanup: shut,
    close: () => {
      shut();
      return Promise.resolve();
    },
  };
}
