// Shares the GPU PC through one GPU-lane lock (also taken by our art jobs) and the host guards.
// Pure: builds a bash script and classifies its exit codes; nothing here connects anywhere.
import { GpuError } from './errors.ts';

export const EXIT_PC_BUSY = 75;
export const EXIT_QUIET_HOURS = 76;
export const EXIT_LANE_BUSY = 77;
/** Lock file in the WSL home, shared by remote QA and art jobs. Expanded by a shell on the PC. */
export const GPU_LANE_LOCK = '$HOME/.tj-gpu-lane.lock';
/** Longest a QA session holds the lane; an art job waiting behind it must allow this much. */
export const LANE_MAX_HOLD_S = 1800;
export const LOCKED_MARKER = 'TJ_LOCKED';
/** Least free memory (kB) the PC needs before we start: (2048 + 1536) MiB. */
export const MEM_FLOOR_KB = 3670016;
export const LOAD_CEILING = 20;

export interface LockOptions {
  /** Bound for the guard wait and for each flock, in seconds. */
  waitS?: number;
  runId: string;
  /** Test hook: use this hour (0-23) instead of the PC's clock for the quiet-hours check. */
  hour?: number;
  /** Test hook: directory holding loadavg and meminfo (default /proc). */
  procDir?: string;
}

export type LockExit = {
  kind: 'PC_BUSY' | 'QUIET_HOURS';
  message: string;
  guard?: 'load' | 'memory' | 'lane';
  detail?: string;
};

const RUN_ID_RE = /^[A-Za-z0-9._-]+$/;

/** `$HOME/tj-qa/<runId>`: a private directory that other tools' cleanup never touches. */
export function profileDir(runId: string): string {
  if (!RUN_ID_RE.test(runId) || runId === '.' || runId === '..')
    throw new GpuError('BAD_CONFIG', 'run id has bad characters');
  return `$HOME/tj-qa/${runId}`;
}

/** One bash script: quiet-hours check, guard wait, the lane flock, TJ_LOCKED, then `inner`. */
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
  if [ "$SECONDS" -ge "$T" ]; then echo "TJ_BUSY $L \${M:-0}"; echo "PC busy: load or memory guard timed out" >&2; exit ${EXIT_PC_BUSY}; fi
  sleep 5
done
exec 9>"${GPU_LANE_LOCK}"
flock -w ${waitS} 9 || { echo "PC busy: GPU lane lock timed out" >&2; exit ${EXIT_LANE_BUSY}; }
echo ${LOCKED_MARKER}
${inner}
`;
}

/** Whole numbers plain, otherwise one decimal place. */
const fmtNum = (n: number): string => (Number.isInteger(n) ? String(n) : n.toFixed(1));

const BUSY_RE = /^TJ_BUSY ([0-9.]+) ([0-9]+)$/;

/** Map a lockedScript exit code to a kind and fixed message, or null for any other code. */
export function classifyLockExit(code: number, lines: readonly string[] = []): LockExit | null {
  if (code === EXIT_PC_BUSY) {
    const message = 'The GPU PC is busy with another run; try again later.';
    for (const l of lines) {
      const m = BUSY_RE.exec(l.trim());
      if (!m) continue;
      const load = Number(m[1]);
      const mem = Number(m[2]);
      if (Number.isFinite(load) && load > LOAD_CEILING)
        return {
          kind: 'PC_BUSY',
          message,
          guard: 'load',
          detail: `load ${fmtNum(load)} > ${LOAD_CEILING}`,
        };
      if (mem < MEM_FLOOR_KB)
        return {
          kind: 'PC_BUSY',
          message,
          guard: 'memory',
          detail: `memory ${m[2]} kB < ${MEM_FLOOR_KB} kB`,
        };
    }
    return { kind: 'PC_BUSY', message, detail: 'GPU PC guard busy' };
  }
  if (code === EXIT_LANE_BUSY)
    return {
      kind: 'PC_BUSY',
      message: 'The GPU PC is busy with another run; try again later.',
      guard: 'lane',
      detail: 'GPU lane held by another job',
    };
  if (code === EXIT_QUIET_HOURS)
    return { kind: 'QUIET_HOURS', message: 'The GPU PC is reserved from 23:00 to 07:00.' };
  return null;
}
