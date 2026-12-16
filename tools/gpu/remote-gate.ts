// Remote gate core: run `pnpm gate` on the PC under its own CPU lock, with a user-local Node 22.18 or newer.
// Pure apart from an injected Transport and an injected packer; nothing here connects anywhere.
// No GPU guards (the gate does not use the GPU), no sudo, no shell-rc edits.
import { GpuError } from './errors.ts';
import {
  classifyLockExit,
  EXIT_LANE_BUSY,
  EXIT_PC_BUSY,
  EXIT_QUIET_HOURS,
  lockedScript,
} from './pc-lock.ts';
import { redact, safeMessage } from './redact.ts';
import { EXIT_UNREACHABLE, TransportError, type Transport } from './transport.ts';

/** A separate lock from the GPU lane: a gate run never blocks art jobs. */
export const GATE_LOCK = '$HOME/.tj-cpu-gate.lock';
/** 4 GiB free memory, the other project's request. */
export const GATE_MEM_FLOOR_KB = 4194304;
/** PC load must be at most this fraction of its cores. */
export const GATE_CPU_FRACTION = 0.75;
/** Newest v22.x on nodejs.org/dist when this was written. */
export const NODE_VERSION = '22.23.5';
export const NODE_MIN_MAJOR = 22;
/** Minimum minor on NODE_MIN_MAJOR; matches engines.node >=22.18. */
export const NODE_MIN_MINOR = 18;
/** Exit code when the PC's Node is older than 22.18 and setup was not asked for. */
export const EXIT_NODE_OLD = 78;
/** Exit code when the explicit Node setup failed. */
export const EXIT_SETUP_FAILED = 79;
export const GATE_EXIT_MARKER = 'TJ_GATE_EXIT';

/** Never sent to the PC: secrets, local config and bulky or private directories. */
export const GATE_TAR_EXCLUDES = [
  '.env*',
  'tools/gpu/local.json',
  '.claude/settings.local.json',
  '.git',
  'node_modules',
  '.scratch',
  '.claude/worktrees',
] as const;

const KEY_RE = /^[A-Za-z0-9._-]+$/;
const VERSION_RE = /^\d+\.\d+\.\d+$/;

function checkKey(key: string): void {
  if (!KEY_RE.test(key) || key === '.' || key === '..')
    throw new GpuError('BAD_CONFIG', 'gate key has bad characters');
}

/** True when a repo-relative path must never be synced to the PC. */
export function isExcludedPath(path: string): boolean {
  const p = path.replace(/^\.\//, '');
  const parts = p.split('/');
  if (parts.some((s) => s.startsWith('.env'))) return true;
  if (p === 'tools/gpu/local.json' || p === '.claude/settings.local.json') return true;
  return (
    parts.includes('.git') ||
    parts.includes('node_modules') ||
    p === '.scratch' ||
    p.startsWith('.scratch/') ||
    p.startsWith('.claude/worktrees')
  );
}

/** Prints `TJ_NODE v<version>` (or `TJ_NODE `) using the user-local Node first, then PATH. */
export function nodeCheckScript(): string {
  return `P="$HOME/tj-gate/node/bin"
if [ -x "$P/node" ]; then PATH="$P:$PATH"; export PATH; fi
echo "TJ_NODE $(node -v 2>/dev/null)"
`;
}

/** Major and minor from nodeCheckScript output, or null when Node is missing or unparsable. */
export function parseNodeVersion(stdout: string): { major: number; minor: number } | null {
  const m = /^TJ_NODE v?(\d+)\.(\d+)\.\d+\s*$/m.exec(stdout);
  return m ? { major: Number(m[1]), minor: Number(m[2]) } : null;
}

/** True when the version is at least NODE_MIN_MAJOR.NODE_MIN_MINOR. */
export function nodeMeetsMin(v: { major: number; minor: number } | null): boolean {
  if (v === null) return false;
  return v.major > NODE_MIN_MAJOR || (v.major === NODE_MIN_MAJOR && v.minor >= NODE_MIN_MINOR);
}

/** Major version from nodeCheckScript output, or null when Node is missing or unparsable. */
export function parseNodeMajor(stdout: string): number | null {
  const m = /^TJ_NODE v?(\d+)\.\d+\.\d+\s*$/m.exec(stdout);
  return m ? Number(m[1]) : null;
}

/**
 * Explicit setup only: download the linux-x64 tarball and SHASUMS256.txt, verify the sum
 * BEFORE extracting, extract under $HOME/tj-gate and point the `node` symlink at it.
 */
export function nodeInstallScript(version: string): string {
  if (!VERSION_RE.test(version)) throw new GpuError('BAD_CONFIG', 'bad node version');
  return `set -eu
V=${version}
B="$HOME/tj-gate"
U="https://nodejs.org/dist/v$V"
F="node-v$V-linux-x64.tar.gz"
mkdir -p "$B/dl"
cd "$B/dl"
curl -fsSLO "$U/$F"
curl -fsSLO "$U/SHASUMS256.txt"
sha256sum -c --ignore-missing SHASUMS256.txt
mkdir -p "$B/node-v$V"
tar -xzf "$F" -C "$B/node-v$V" --strip-components=1
ln -sfn "$B/node-v$V" "$B/node"
echo TJ_NODE_INSTALLED
`;
}

/** Sync dir `$HOME/tj-gate/<key>`, install only when the lockfile hash changed, then gate. */
export function gateScript(key: string): string {
  checkKey(key);
  return `set -u
B="$HOME/tj-gate"
D="$B/${key}"
PATH="$B/node/bin:$PATH"; export PATH
mkdir -p "$D" && cd "$D" || exit 1
find . -mindepth 1 -maxdepth 1 ! -name node_modules ! -name .tj-lock-hash -exec rm -rf {} +
tar -xf "$B/${key}.tar" || { echo "${GATE_EXIT_MARKER} 1"; exit 0; }
H=$(sha256sum pnpm-lock.yaml | cut -d' ' -f1)
if [ ! -d node_modules ] || [ "$(cat .tj-lock-hash 2>/dev/null)" != "$H" ]; then
  nice -n 10 corepack pnpm install --frozen-lockfile --store-dir "$B/pnpm-store" || { echo "${GATE_EXIT_MARKER} $?"; exit 0; }
  echo "$H" > .tj-lock-hash
fi
nice -n 10 corepack pnpm gate
echo ${GATE_EXIT_MARKER} $?
`;
}

/** The gate's own exit code from stdout, or null when the marker is missing. */
export function parseGateExit(stdout: string): number | null {
  const m = new RegExp(`^${GATE_EXIT_MARKER} (\\d{1,3})\\s*$`, 'm').exec(stdout);
  return m ? Number(m[1]) : null;
}

export interface PackResult {
  data: Uint8Array;
  /** Repo-relative paths inside the tar; checked against the exclusions. */
  paths: readonly string[];
}
/** Builds the tar of the working tree, leaving out `excludes`. Injected so tests use fakes. */
export type Packer = (excludes: readonly string[]) => Promise<PackResult>;

export interface RemoteGateOpts {
  key: string;
  pack: Packer;
  /** Only true runs the Node install. */
  setupNode?: boolean;
  nodeVersion?: string;
  runId?: string;
  waitS?: number;
  /** Secrets (alias, host, user, key path) to hide from all output. */
  known?: readonly string[];
  /** Called with each redacted output line. */
  onLine?: (line: string) => void;
  /** Test hooks passed to lockedScript. */
  hour?: number;
  procDir?: string;
  cores?: number;
}

export type GateStatus =
  'passed' | 'failed' | 'busy' | 'quiet-hours' | 'unreachable' | 'node-old' | 'setup-failed';
export interface RemoteGateResult {
  status: GateStatus;
  /** Gate exit code, or 94, 75, 76, 77, 78 (node), 79 (setup). */
  code: number;
  message: string;
  output: readonly string[];
}

export async function runRemoteGate(t: Transport, opts: RemoteGateOpts): Promise<RemoteGateResult> {
  checkKey(opts.key);
  const known = opts.known ?? [];
  const output: string[] = [];
  const emit = (text: string): void => {
    for (const raw of text.split(/\r?\n/)) {
      if (raw === '') continue;
      const line = redact(raw, known);
      output.push(line);
      opts.onLine?.(line);
    }
  };
  const done = (status: GateStatus, code: number, message: string): RemoteGateResult => ({
    status,
    code,
    message,
    output,
  });
  try {
    const nodeOk = async (): Promise<boolean> => {
      const r = await t.exec(['bash', '-c', nodeCheckScript()], { timeoutMs: 30_000 });
      return nodeMeetsMin(parseNodeVersion(r.stdout));
    };
    if (!(await nodeOk())) {
      if (!opts.setupNode)
        return done(
          'node-old',
          EXIT_NODE_OLD,
          `The PC needs Node ${NODE_MIN_MAJOR}.${NODE_MIN_MINOR} or newer; run the explicit Node setup.`,
        );
      const s = await t.exec(['bash', '-c', nodeInstallScript(opts.nodeVersion ?? NODE_VERSION)], {
        timeoutMs: 600_000,
      });
      emit(s.stdout);
      emit(s.stderr);
      if (s.code !== 0 || !(await nodeOk()))
        return done('setup-failed', EXIT_SETUP_FAILED, 'Node setup on the PC failed.');
    }

    const packed = await opts.pack(GATE_TAR_EXCLUDES);
    const bad = packed.paths.find(isExcludedPath);
    if (bad !== undefined) throw new GpuError('UNSAFE_CONFIG', 'tar holds an excluded path');
    await t.put(`tj-gate/${opts.key}.tar`, packed.data);

    const script = lockedScript(gateScript(opts.key), {
      runId: opts.runId ?? opts.key,
      waitS: opts.waitS,
      lockPath: GATE_LOCK,
      memFloorKb: GATE_MEM_FLOOR_KB,
      cpuFraction: GATE_CPU_FRACTION,
      smiBin: '',
      hour: opts.hour,
      procDir: opts.procDir,
      cores: opts.cores,
    });
    const r = await t.exec(['bash', '-c', script], { timeoutMs: 3_600_000 });
    emit(r.stdout);
    emit(r.stderr);
    const lock = classifyLockExit(r.code, output);
    if (r.code === EXIT_QUIET_HOURS || lock?.kind === 'QUIET_HOURS')
      return done('quiet-hours', EXIT_QUIET_HOURS, 'The PC is reserved from 23:00 to 07:00.');
    if (r.code === EXIT_PC_BUSY || r.code === EXIT_LANE_BUSY)
      return done(
        'busy',
        r.code,
        `The PC is busy with another run; try again later.${lock?.detail ? ` (${lock.detail})` : ''}`,
      );
    const g = parseGateExit(r.stdout);
    if (r.code === 0 && g === 0) return done('passed', 0, 'The gate passed on the PC.');
    return done('failed', g ?? (r.code === 0 ? 1 : r.code), 'The gate failed on the PC.');
  } catch (e) {
    if (e instanceof TransportError)
      return done('unreachable', EXIT_UNREACHABLE, safeMessage(e, known));
    throw e;
  }
}
