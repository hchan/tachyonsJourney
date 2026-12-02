// Launches the QA browser inside WSL on the GPU PC and returns a ChromeHandle-shaped handle.
// Everything that touches the network or the disk is injectable; tests use fakes only.
// Wiring into `qa` and the laptop fallback belong to T-0355. No host, user or key is named here.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { GpuConfig } from '../gpu/config.ts';
import { classifyLockExit, LANE_MAX_HOLD_S, lockedScript, profileDir } from '../gpu/pc-lock.ts';
import { redact } from '../gpu/redact.ts';
import { TransportError, type Transport } from '../gpu/transport.ts';
import type { SpawnFn } from '../gpu/transport-ssh.ts';
import { openSession as realOpenSession, sessionArgs, type TunnelSession } from '../gpu/tunnel.ts';
import { chromeArgs, GPU_ENV } from './chrome-flags.ts';
import type { ChromeHandle } from './chrome.ts';

export type RemoteChromeCode =
  'PC_BUSY' | 'QUIET_HOURS' | 'UNREACHABLE' | 'TIMEOUT' | 'CHROME_FAILED';

export class RemoteChromeError extends Error {
  readonly code: RemoteChromeCode;
  /** Which guard stopped the run, e.g. `gpu 85% > 30%`; set for PC_BUSY only. */
  readonly detail?: string;
  constructor(code: RemoteChromeCode, message: string, detail?: string) {
    super(redact(message));
    this.name = 'RemoteChromeError';
    this.code = code;
    if (detail !== undefined) this.detail = redact(detail);
  }
}

export interface RemoteChromeHandle extends ChromeHandle {
  pageUrl: string;
  host: 'pc';
  /** True once the lock or forward session exited before close() or cleanup() was called. */
  isDropped(): boolean;
}

export type OpenSessionFn = (
  spawnFn: SpawnFn,
  args: readonly string[],
  opts: { marker?: string; timeoutMs: number; probePort?: number },
) => TunnelSession;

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
  /** Longest the PC keeps Chrome and the locks after TJ_READY, in seconds (default 1800). */
  maxHoldS?: number;
  /** Bound for the lock session to reach TJ_READY. Default: derived from lockWaitS. */
  timeoutMs?: number;
  /** `qa --debug`: Chrome logs to stderr, the PC echoes its log tail, and it is saved to <debugDir>/session.log. */
  debugDir?: string;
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

export const DEFAULT_LOCK_WAIT_S = 600;
/** Lines of chrome.log the PC echoes as TJ_LOG under --debug. */
export const LOG_TAIL_LINES = 200;
export const DEFAULT_MAX_HOLD_S = LANE_MAX_HOLD_S;

/** Longest the inner script waits for Chrome's DevToolsActivePort (120 x 0.5 s). */
export const CHROME_START_S = 60;
/** Longest the server probe loop runs (20 x (5 s probe + 0.5 s sleep)). */
export const PROBE_LOOP_S = 110;
/** Allowance for unpacking the tarball on the PC. */
export const TAR_STEP_S = 60;

/** Two lock waits (GPU/memory guard, GPU lane), tar, Chrome start, the server probe loop, then 30 s margin. */
export function defaultTimeoutMs(
  lockWaitS: number = DEFAULT_LOCK_WAIT_S,
  gpu: GpuRetryTiming = DEFAULT_GPU_RETRY,
): number {
  // The retry adds a GPU-start wait, the reap and settle, the idle wait, a second Chrome start and a second GPU-start wait.
  const retryS = 2 * gpu.startS + gpu.waitS + GPU_SETTLE_S + CHROME_START_S;
  return (2 * lockWaitS + TAR_STEP_S + CHROME_START_S + PROBE_LOOP_S + retryS + 30) * 1000;
}

/** Polls (0.1 s each) the teardown waits for helpers that left Chrome's process group. */
export const REAP_POLLS = 50;
/** Seconds the teardown idles before the lane lock is released, so the next run's GPU process starts on a settled GPU (T-0748). */
export const GPU_SETTLE_S = 5;
/** Longest the script waits, after DevToolsActivePort, for Chrome's GPU process to appear (T-0770). */
export const GPU_START_S = 45;
/** Seconds the script idles, still holding the lane lock, before it starts Chrome a second time after the GPU process never started. */
export const GPU_RETRY_WAIT_S = 60;
/** Line the script prints when it retries; it also lands in session.log under --debug. */
export const GPU_RETRY_LINE = 'chrome: retry after GPU start failure';

export interface GpuRetryTiming {
  /** Seconds to wait for the GPU process after Chrome's DevTools port is up. */
  startS: number;
  /** Seconds to idle between tearing the first Chrome down and starting the second. */
  waitS: number;
}
export const DEFAULT_GPU_RETRY: GpuRetryTiming = { startS: GPU_START_S, waitS: GPU_RETRY_WAIT_S };

/** Browser QA also waits for the PC's 1-minute load to be at most this fraction of its cores. */
export const QA_CPU_FRACTION = 0.75;

/** The bash that runs under the lock: serve dist, start Chrome on the GPU, hold, clean up. */
export function innerScript(
  runId: string,
  httpPort: number,
  maxHoldS: number = DEFAULT_MAX_HOLD_S,
  debug = false,
  gpu: GpuRetryTiming = DEFAULT_GPU_RETRY,
): string {
  const P = profileDir(runId);
  if (
    !Number.isInteger(gpu.startS) ||
    gpu.startS < 1 ||
    !Number.isInteger(gpu.waitS) ||
    gpu.waitS < 0
  )
    throw new RemoteChromeError('CHROME_FAILED', 'bad gpu retry timing');
  if (!Number.isInteger(httpPort) || httpPort < 1024 || httpPort > 65535)
    throw new RemoteChromeError('CHROME_FAILED', 'bad http port');
  if (!Number.isInteger(maxHoldS) || maxHoldS < 10 || maxHoldS > 86400)
    throw new RemoteChromeError('CHROME_FAILED', 'bad max hold');
  const args = chromeArgs({
    profile: '$P/profile',
    gl: 'gpu',
    // Always logged to chrome.log: the GPU-start check reads it (T-0770). --debug only echoes the tail.
    extra: ['--enable-logging=stderr'],
  })
    .map((a) => (a.includes('$P') ? `"${a}"` : sh(a)))
    .join(' ');
  const env = Object.entries(GPU_ENV)
    .map(([k, v]) => `${k}=${sh(v)}`)
    .join(' ');
  // tj_mine: a child bash has already reaped is gone (its pid may be reused), so it is never signalled.
  // setsid gives each child its own process group, so one signal reaches its helpers too.
  // The hold runs in the background and is waited on, so a TERM or HUP trap runs at once.
  // 9>&- keeps the children off the lane lock fd (the only one held): only this shell holds it.
  return `P="${P}"
MAX_HOLD_S=${maxHoldS}
HP=""
CP=""
HOLD=""
tj_alive() { kill -0 -- -"$1" 2>/dev/null || kill -0 "$1" 2>/dev/null; }
tj_mine() { ps -o ppid= -p "$1" 2>/dev/null | grep -Eq "^ *$$ *\\$"; }
${debug ? `tj_log() { [ -f "$P/chrome.log" ] && tail -n ${LOG_TAIL_LINES} "$P/chrome.log" | sed 's/^/TJ_LOG /'; return 0; }\n` : ''}tj_reap() {
  for _ in $(seq 1 ${REAP_POLLS}); do pgrep -f -- "$P/" >/dev/null 2>&1 || break; sleep 0.1; done
  for p in $(pgrep -f -- "$P/" 2>/dev/null); do kill -KILL "$p" 2>/dev/null; done
  sleep ${GPU_SETTLE_S}
  return 0
}
tj_stop() {
  [ -n "$1" ] || return 0
  tj_mine "$1" || return 0
  kill -TERM -- -"$1" 2>/dev/null || kill -TERM "$1" 2>/dev/null
  for _ in $(seq 1 100); do tj_alive "$1" || return 0; sleep 0.1; done
  kill -KILL -- -"$1" 2>/dev/null || kill -KILL "$1" 2>/dev/null
  return 0
}
trap 'c=$?; [ -n "$HOLD" ] && kill "$HOLD" 2>/dev/null; tj_stop "$CP"; tj_stop "$HP"; tj_reap; ${debug ? 'tj_log; ' : ''}rm -rf "$P"; echo "TJ_EXIT $c"' EXIT
trap 'exec >/dev/null 2>&1; exit 141' PIPE
trap 'exit 143' TERM HUP INT
rm -rf "$P/profile" "$P/site"
mkdir -p "$P/site" "$P/profile"
tar -xzf "$P/dist.tgz" -C "$P/site" || { echo "tar failed" >&2; exit 1; }
(cd "$P/site" && exec setsid python3 -m http.server ${httpPort} --bind 127.0.0.1 9>&- >/dev/null 2>&1) &
HP=$!
tj_chrome() {
  rm -rf "$P/profile"; mkdir -p "$P/profile"
  ${env} setsid google-chrome ${args} 9>&- >"$P/chrome.log" 2>&1 &
  CP=$!
  for _ in $(seq 1 120); do
    [ -s "$P/profile/DevToolsActivePort" ] && break
    sleep 0.5
  done
  CDP=$(head -n 1 "$P/profile/DevToolsActivePort" 2>/dev/null || true)
}
tj_gpu_up() { grep -q 'process gpu-process' "$P/chrome.log" 2>/dev/null; }
tj_gpu_wait() {
  for _ in $(seq 1 ${gpu.startS * 2}); do tj_gpu_up && return 0; sleep 0.5; done
  tj_gpu_up
}
tj_chrome
if [ -z "$CDP" ]; then echo "chrome did not start" >&2; exit 1; fi
if ! tj_gpu_wait; then
  echo "${GPU_RETRY_LINE}"
  tj_stop "$CP"
  tj_reap
  sleep ${gpu.waitS}
  tj_chrome
  if [ -z "$CDP" ]; then echo "chrome did not start" >&2; exit 1; fi
  if ! tj_gpu_wait; then echo "GPU process did not start" >&2; exit 1; fi
fi
OKP=""
for _ in $(seq 1 20); do
  kill -0 "$HP" 2>/dev/null || break
  if timeout 5 python3 -c 'import urllib.request; urllib.request.urlopen("http://127.0.0.1:${httpPort}/", timeout=2)' 9>&- >/dev/null 2>&1; then OKP=1; break; fi
  sleep 0.5
done
sleep 1
if [ -z "$OKP" ] || ! kill -0 "$HP" 2>/dev/null || ! kill -0 "$CP" 2>/dev/null; then echo "server or chrome not up" >&2; exit 1; fi
if grep -q 'Exiting GPU process' "$P/chrome.log" 2>/dev/null; then echo "GPU process failed" >&2; exit 1; fi
echo "TJ_CDP $CDP"
echo TJ_READY
exec 3<&0
timeout "$MAX_HOLD_S" cat <&3 >/dev/null 9>&- &
HOLD=$!
wait "$HOLD"`;
}

/** Full script sent to the PC: an exit reporter, then the lock, then the inner script. */
export function remoteScript(
  runId: string,
  httpPort: number,
  waitS?: number,
  maxHoldS?: number,
  debug = false,
  gpu?: GpuRetryTiming,
): string {
  const P = profileDir(runId);
  const lock = lockedScript(
    innerScript(runId, httpPort, maxHoldS, debug, gpu),
    waitS === undefined
      ? { runId, cpuFraction: QA_CPU_FRACTION }
      : { runId, waitS, cpuFraction: QA_CPU_FRACTION },
  );
  // The real Session has no exit code, so the script reports it; the inner trap replaces this one.
  // It also removes the run folder, so a busy-PC or quiet-hours exit leaves nothing behind.
  // PIPE, TERM, HUP and INT turn into an exit, so a dropped laptop still runs the EXIT trap.
  // The PIPE trap first points stdout at /dev/null. tj_mine uses a pipeline, not $(...): text a
  // failed echo left buffered would leak into a capture.
  return `P="${P}"\ntrap 'c=$?; rm -rf "$P"; echo "TJ_EXIT $c"' EXIT\ntrap 'exec >/dev/null 2>&1; exit 141' PIPE\ntrap 'exit 143' TERM HUP INT\n${lock}`;
}

/** Saves the TJ_LOG lines (prefix stripped, redacted) to <dir>/session.log. */
export function saveSessionLog(dir: string, lines: readonly string[]): void {
  const log = lines
    .filter((l) => l.startsWith('TJ_LOG '))
    .map((l) => redact(l.slice('TJ_LOG '.length)));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'session.log'), log.join('\n') + (log.length ? '\n' : ''));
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
    const lock = classifyLockExit(code, lines);
    if (lock)
      return lock.detail === undefined
        ? new RemoteChromeError(lock.kind, lock.message)
        : new RemoteChromeError(lock.kind, `PC busy: ${lock.detail}`, lock.detail);
    return fail('CHROME_FAILED');
  }
  if (e instanceof TransportError && e.code === 'TIMEOUT') return fail('TIMEOUT');
  if (lines.some((l) => l.includes('TJ_LOCKED'))) return fail('CHROME_FAILED');
  return fail('UNREACHABLE');
}

function transportFailure(e: unknown): RemoteChromeError {
  if (e instanceof RemoteChromeError) return e;
  return e instanceof TransportError && e.code === 'TIMEOUT'
    ? fail('TIMEOUT')
    : fail('UNREACHABLE');
}

async function defaultPack(distDir: string, runId: string): Promise<Uint8Array> {
  const dir = join(homedir(), '.scratch');
  mkdirSync(dir, { recursive: true });
  const out = join(dir, `tj-dist-${runId}.tgz`);
  try {
    const r = spawnSync('tar', ['-czf', out, '-C', distDir, '.'], {
      stdio: 'ignore',
      timeout: 120_000,
    });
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
  let dir: string;
  let script: string;
  try {
    dir = profileDir(opts.runId);
    script = remoteScript(
      opts.runId,
      httpPort,
      opts.lockWaitS,
      opts.maxHoldS,
      opts.debugDir !== undefined,
    );
  } catch {
    throw fail('CHROME_FAILED');
  }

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

  const lock = open(opts.spawnFn, sessionArgs(opts.cfg, { argv: ['bash', '-c', script] }), {
    marker: 'TJ_READY',
    timeoutMs: opts.timeoutMs ?? defaultTimeoutMs(opts.lockWaitS),
  });
  try {
    await lock.ready;
  } catch (e) {
    await lock.close();
    if (opts.debugDir !== undefined) saveSessionLog(opts.debugDir, lock.lines);
    throw classifyFailure(e, lock.lines);
  }
  const cdpLine = lock.lines.map((l) => /TJ_CDP (\d+)/.exec(l)).find((m) => m !== null);
  const cdpPort = cdpLine ? Number(cdpLine[1]) : 0;
  if (!(cdpPort > 0 && cdpPort < 65536)) {
    await lock.close();
    throw fail('CHROME_FAILED');
  }

  let fwd: TunnelSession | undefined;
  let localPort: number;
  try {
    localPort = await (opts.freePort ?? defaultFreePort)();
    fwd = open(opts.spawnFn, sessionArgs(opts.cfg, { forwards: [[localPort, cdpPort]] }), {
      timeoutMs: 30_000,
      probePort: localPort,
    });
    await fwd.ready;
  } catch (e) {
    await Promise.all([fwd?.close(), lock.close()]);
    throw transportFailure(e);
  }

  const fwdSession = fwd;
  let closing: Promise<void> | undefined;
  let closedNow = false;
  let closeCalled = false;
  let dropped = false;
  const onExit = (): void => {
    if (!closeCalled && !closedNow) dropped = true;
  };
  void lock.exited.then(onExit);
  void fwdSession.exited.then(onExit);
  const close = (): Promise<void> => {
    closeCalled = true;
    if (closedNow) return Promise.resolve();
    closing ??= Promise.all([fwdSession.close(), lock.close()]).then(() => {
      if (opts.debugDir !== undefined) saveSessionLog(opts.debugDir, lock.lines);
    });
    return closing;
  };
  const cleanup = (): void => {
    if (closedNow) return;
    closedNow = true;
    closeCalled = true;
    fwdSession.closeNow();
    lock.closeNow();
  };
  return {
    pid: 0,
    port: localPort,
    profile: dir,
    pageUrl: `http://127.0.0.1:${httpPort}/`,
    host: 'pc',
    cleanup,
    close,
    isDropped: () => dropped,
  };
}
