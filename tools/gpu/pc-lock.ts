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
/** Least free memory (kB) the PC needs before we start, for every lane: 4096 MiB. */
export const MEM_FLOOR_KB = 4194304;
/** CPU load ceiling: only a fallback when the PC has no nvidia-smi; otherwise load is information. */
export const LOAD_CEILING = 20;
/** Highest GPU utilisation (percent) at which we still start. */
export const GPU_UTIL_CEILING = 30;
/** Least free VRAM (MiB) the GPU needs before we start. */
export const VRAM_FREE_FLOOR_MIB = 2048;
/** Where nvidia-smi lives on the PC, tried in order (the WSL one is not on PATH). */
export const NVIDIA_SMI_CANDIDATES = ['nvidia-smi', '/usr/lib/wsl/lib/nvidia-smi'] as const;

export interface LockOptions {
  /** Bound for the guard wait and for each flock, in seconds. */
  waitS?: number;
  runId: string;
  /** Test hook: use this hour (0-23) instead of the PC's clock for the quiet-hours check. */
  hour?: number;
  /** Test hook: minute (0-59) paired with `hour`. */
  minute?: number;
  /** Test hook: directory holding loadavg and meminfo (default /proc). */
  procDir?: string;
  /** Test hook: path of a stand-in nvidia-smi, used instead of the candidates ('' = none found). */
  smiBin?: string;
  /**
   * Opt-in CPU guard (browser QA only): also wait until the 1-minute load is at most
   * `nproc` x this fraction (0 < f <= 1). Absent means no CPU check (art jobs).
   */
  cpuFraction?: number;
  /** Test hook: core count instead of `nproc`. */
  cores?: number;
  /** Lock file to flock (default GPU_LANE_LOCK). Must match `$HOME/.<name>.lock`. */
  lockPath?: string;
  /** Least free memory (kB) before starting (default MEM_FLOOR_KB). */
  memFloorKb?: number;
}

const LOCK_PATH_RE = /^\$HOME\/\.[a-z0-9.-]+\.lock$/;

export type LockExit = {
  kind: 'PC_BUSY' | 'QUIET_HOURS';
  message: string;
  guard?: 'gpu' | 'load' | 'cpu' | 'memory' | 'lane';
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
  const smi = opts.smiBin ?? NVIDIA_SMI_CANDIDATES.join(' ');
  if (!/^[A-Za-z0-9._/ -]*$/.test(smi)) throw new GpuError('BAD_CONFIG', 'bad smiBin');
  const f = opts.cpuFraction;
  if (f !== undefined && !(Number.isFinite(f) && f > 0 && f <= 1))
    throw new GpuError('BAD_CONFIG', 'bad cpuFraction');
  if (opts.cores !== undefined && !(Number.isInteger(opts.cores) && opts.cores > 0))
    throw new GpuError('BAD_CONFIG', 'bad cores');
  const lockPath = opts.lockPath ?? GPU_LANE_LOCK;
  if (!LOCK_PATH_RE.test(lockPath)) throw new GpuError('BAD_CONFIG', 'bad lockPath');
  const memFloor = opts.memFloorKb ?? MEM_FLOOR_KB;
  if (!Number.isInteger(memFloor) || memFloor <= 0)
    throw new GpuError('BAD_CONFIG', 'bad memFloorKb');
  const coresExpr =
    opts.cores === undefined ? '$(nproc 2>/dev/null || echo 1)' : String(opts.cores);
  const cpuInit = f === undefined ? '' : `\nC=${coresExpr}`;
  const cpuOk =
    f === undefined ? '' : `\n  awk -v l="$L" -v c="$C" 'BEGIN { exit !(l <= c * ${f}) }' || OK=0`;
  const cpuTail = f === undefined ? '' : ` cpu $C ${f}`;
  // Browser QA (CPU guard on the shared GPU lane) stops earlier than art jobs and the remote gate.
  const isQa = f !== undefined && lockPath === GPU_LANE_LOCK;
  const quietLabel = isQa ? '22:30' : '23:00';
  // QA also stops at 22:30: hours alone cannot say that, so it adds a minutes clause.
  const qaClause = isQa ? ` || { [ "$H" -eq 22 ] && [ "$M" -ge 30 ]; }` : '';
  const minute = opts.minute === undefined ? 0 : Math.trunc(opts.minute);
  if (opts.minute !== undefined && !(minute >= 0 && minute <= 59))
    throw new GpuError('BAD_CONFIG', 'bad minute');
  const clockExpr =
    opts.hour === undefined
      ? '$(date +%H:%M)'
      : `${Math.trunc(opts.hour)}:${String(minute).padStart(2, '0')}`;
  return `set -u
HM=${clockExpr}
H=$((10#\${HM%:*}))
M=$((10#\${HM#*:}))
if [ "$H" -ge 23 ] || [ "$H" -lt 7 ]${qaClause}; then echo "quiet hours (${quietLabel}-07:00)" >&2; exit ${EXIT_QUIET_HOURS}; fi
S=""
for C in ${smi}; do if command -v "$C" >/dev/null 2>&1; then S=$C; break; fi; done
T=$((SECONDS + ${waitS}))${cpuInit}
while :; do
  L=$(cut -d' ' -f1 ${proc}/loadavg)
  M=$(awk '/^MemAvailable:/ {print $2}' ${proc}/meminfo)
  U=-; F=-
  if [ -n "$S" ]; then
    GI=$("$S" --query-gpu=utilization.gpu,memory.used,memory.total --format=csv,noheader,nounits 2>/dev/null | head -n1 | awk -F, 'NF>=3 && $1 ~ /^ *[0-9]+ *$/ && $2 ~ /^ *[0-9]+ *$/ && $3 ~ /^ *[0-9]+ *$/ { print int($1), int($3) - int($2) }')
    if [ -n "$GI" ]; then U=\${GI% *}; F=\${GI#* }; fi
  fi
  OK=0
  if [ "$U" = - ]; then
    awk -v l="$L" 'BEGIN { exit !(l <= ${LOAD_CEILING}) }' && OK=1
  else
    [ "$U" -le ${GPU_UTIL_CEILING} ] && [ "$F" -ge ${VRAM_FREE_FLOOR_MIB} ] && OK=1
  fi${cpuOk}
  if [ "$OK" = 1 ] && [ "\${M:-0}" -ge ${memFloor} ]; then break; fi
  if [ "$SECONDS" -ge "$T" ]; then echo "TJ_BUSY $L \${M:-0} $U $F${cpuTail}"; echo "PC busy: GPU or memory guard timed out" >&2; exit ${EXIT_PC_BUSY}; fi
  sleep 5
done
exec 9>"${lockPath}"
flock -w ${waitS} 9 || { echo "PC busy: GPU lane lock timed out" >&2; exit ${EXIT_LANE_BUSY}; }
echo ${LOCKED_MARKER}
${inner}
`;
}

/** Whole numbers plain, otherwise one decimal place. */
const fmtNum = (n: number): string => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** `TJ_BUSY <load> <memKB> <gpuUtil|-> <vramFreeMiB|->`; the last two are `-` without nvidia-smi. */
const BUSY_RE =
  /^TJ_BUSY ([0-9.]+) ([0-9]+)(?: ([0-9]+|-) (-?[0-9]+|-)(?: cpu ([0-9]+) ([0-9.]+))?)?$/;

/** Map a lockedScript exit code to a kind and fixed message, or null for any other code. */
export function classifyLockExit(code: number, lines: readonly string[] = []): LockExit | null {
  if (code === EXIT_PC_BUSY) {
    const message = 'The GPU PC is busy with another run; try again later.';
    for (const l of lines) {
      const m = BUSY_RE.exec(l.trim());
      if (!m) continue;
      const load = Number(m[1]);
      const mem = Number(m[2]);
      const util = m[3] === undefined || m[3] === '-' ? null : Number(m[3]);
      const free = m[4] === undefined || m[4] === '-' ? null : Number(m[4]);
      const cores = m[5] === undefined ? null : Number(m[5]);
      const frac = m[6] === undefined ? null : Number(m[6]);
      if (
        cores !== null &&
        frac !== null &&
        cores > 0 &&
        Number.isFinite(load) &&
        load > cores * frac
      )
        return {
          kind: 'PC_BUSY',
          message,
          guard: 'cpu',
          detail: `cpu load ${fmtNum(load)} of ${cores} cores`,
        };
      if (util !== null && util > GPU_UTIL_CEILING)
        return {
          kind: 'PC_BUSY',
          message,
          guard: 'gpu',
          detail: `gpu ${util}% > ${GPU_UTIL_CEILING}%`,
        };
      if (free !== null && free < VRAM_FREE_FLOOR_MIB)
        return {
          kind: 'PC_BUSY',
          message,
          guard: 'gpu',
          detail: `vram free ${free} MiB < ${VRAM_FREE_FLOOR_MIB} MiB`,
        };
      if (util === null && Number.isFinite(load) && load > LOAD_CEILING)
        return {
          kind: 'PC_BUSY',
          message,
          guard: 'load',
          detail: `load ${fmtNum(load)} > ${LOAD_CEILING} (no nvidia-smi, load fallback)`,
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
    return {
      kind: 'QUIET_HOURS',
      message:
        'The GPU PC is reserved overnight: no QA from 22:30, no art jobs from 23:00, until 07:00.',
    };
  return null;
}
