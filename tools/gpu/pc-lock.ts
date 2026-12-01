// Shares the GPU PC with tamingTheElements through its existing lane locks and host guards.
// Pure: builds a bash script and classifies its exit codes; nothing here connects anywhere.
import { GpuError } from './errors.ts';

export const EXIT_PC_BUSY = 75;
export const EXIT_QUIET_HOURS = 76;
export const LOCKED_MARKER = 'TJ_LOCKED';
/** Their floor for one worker: (2048 + 1536) MiB in kB. */
export const MEM_FLOOR_KB = 3670016;
export const LOAD_CEILING = 10;

export interface LockOptions {
  /** Bound for the guard wait and for each flock, in seconds. */
  waitS?: number;
  runId: string;
  /** Test hook: use this hour (0-23) instead of the PC's clock for the quiet-hours check. */
  hour?: number;
  /** Test hook: directory holding loadavg and meminfo (default /proc). */
  procDir?: string;
}

export type LockExit = { kind: 'PC_BUSY' | 'QUIET_HOURS'; message: string };

const RUN_ID_RE = /^[A-Za-z0-9._-]+$/;

/** `$HOME/tj-qa/<runId>`: outside tte-offload, whose cleanup pkills by profile path. */
export function profileDir(runId: string): string {
  if (!RUN_ID_RE.test(runId) || runId === '.' || runId === '..')
    throw new GpuError('BAD_CONFIG', 'run id has bad characters');
  return `$HOME/tj-qa/${runId}`;
}

/** One bash script: quiet-hours check, guard wait, both flocks, TJ_LOCKED, then `inner`. */
export function lockedScript(inner: string, opts: LockOptions): string {
  const waitS = opts.waitS ?? 600;
  if (!Number.isInteger(waitS) || waitS < 0) throw new GpuError('BAD_CONFIG', 'bad waitS');
  profileDir(opts.runId);
  const proc = opts.procDir ?? '/proc';
  if (!/^[A-Za-z0-9._/-]+$/.test(proc)) throw new GpuError('BAD_CONFIG', 'bad procDir');
  const hourExpr = opts.hour === undefined ? '$(date +%H)' : String(Math.trunc(opts.hour));
  return `set -u
H=${hourExpr}
H=$((10#$H))
if [ "$H" -ge 23 ] || [ "$H" -lt 7 ]; then echo "quiet hours (23:00-07:00)" >&2; exit ${EXIT_QUIET_HOURS}; fi
T=$((SECONDS + ${waitS}))
while :; do
  L=$(cut -d' ' -f1 ${proc}/loadavg)
  M=$(awk '/^MemAvailable:/ {print $2}' ${proc}/meminfo)
  if awk -v l="$L" 'BEGIN { exit !(l <= ${LOAD_CEILING}) }' && [ "\${M:-0}" -ge ${MEM_FLOOR_KB} ]; then break; fi
  if [ "$SECONDS" -ge "$T" ]; then echo "PC busy: load or memory guard timed out" >&2; exit ${EXIT_PC_BUSY}; fi
  sleep 5
done
mkdir -p "$HOME/tte-offload/locks"
exec 8>"$HOME/tte-offload/locks/short.lock"
exec 9>"$HOME/tte-offload/locks/full.lock"
flock -w ${waitS} 8 && flock -w ${waitS} 9 || { echo "PC busy: lane lock timed out" >&2; exit ${EXIT_PC_BUSY}; }
echo ${LOCKED_MARKER}
${inner}
`;
}

/** Map a lockedScript exit code to a kind and fixed message, or null for any other code. */
export function classifyLockExit(code: number): LockExit | null {
  if (code === EXIT_PC_BUSY)
    return { kind: 'PC_BUSY', message: 'The GPU PC is busy with another run; try again later.' };
  if (code === EXIT_QUIET_HOURS)
    return { kind: 'QUIET_HOURS', message: 'The GPU PC is reserved from 23:00 to 07:00.' };
  return null;
}
