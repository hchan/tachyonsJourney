// PC preflight: is the GPU PC reachable, is WSL up, is there a GPU with enough VRAM, 40 GB of
// disk, a usable python, and no job lock. Fresh code. Every message is a fixed safe string:
// no remote output is ever echoed (it could hold a host, user or path).
import type { GpuConfig } from './config.ts';
import { TransportError, type Transport } from './transport.ts';

export const MIN_VRAM_MIB = 6144;
export const MIN_DISK_KB = 40 * 1024 * 1024;
export const MIN_PYTHON: readonly [number, number] = [3, 10];
export const LOCK_FILE = '.tj-gpu.lock';

export const PREFLIGHT_EXIT = {
  OK: 0,
  FAILED: 2,
  UNREACHABLE: 94,
  TIMEOUT: 124,
} as const;

export type CheckName = 'reachable' | 'wsl' | 'gpu' | 'disk' | 'python' | 'lock';
export interface Check {
  readonly name: CheckName;
  readonly ok: boolean;
  readonly message: string;
}
export interface PreflightResult {
  readonly ok: boolean;
  readonly checks: readonly Check[];
  /** 0 all good, 2 a check failed, 94 unreachable, 124 timeout. */
  readonly exitCode: number;
}

export interface GpuInfo {
  readonly name: string;
  readonly totalMiB: number;
  readonly freeMiB: number;
}

/** Parse `nvidia-smi --query-gpu=name,memory.total,memory.free --format=csv,noheader,nounits`. Best GPU by free memory. */
export function parseNvidiaSmi(out: string): GpuInfo | undefined {
  let best: GpuInfo | undefined;
  for (const line of out.split(/\r?\n/)) {
    const m = /^\s*(.+?)\s*,\s*(\d+)\s*,\s*(\d+)\s*$/.exec(line);
    if (!m) continue;
    const info = { name: m[1] as string, totalMiB: Number(m[2]), freeMiB: Number(m[3]) };
    if (!best || info.freeMiB > best.freeMiB) best = info;
  }
  return best;
}

/** Parse `df -Pk <dir>`: available KiB (4th column of the last row), or undefined. */
export function parseDfKb(out: string): number | undefined {
  const rows = out.split(/\r?\n/).filter((l) => l.trim() !== '');
  const last = rows.length > 1 ? rows[rows.length - 1] : undefined;
  if (!last) return undefined;
  const cols = last.trim().split(/\s+/);
  const avail = cols[3];
  return avail !== undefined && /^\d+$/.test(avail) ? Number(avail) : undefined;
}

/** Parse `python3 -V` ("Python 3.11.4"). */
export function parsePyProbe(out: string): { major: number; minor: number } | undefined {
  const m = /Python\s+(\d+)\.(\d+)/.exec(out);
  return m ? { major: Number(m[1]), minor: Number(m[2]) } : undefined;
}

type Run = (argv: readonly string[]) => Promise<{ code: number; stdout: string }>;

function fail(name: CheckName, message: string): Check {
  return { name, ok: false, message };
}
function pass(name: CheckName, message: string): Check {
  return { name, ok: true, message };
}

async function probes(run: Run, cfg: Pick<GpuConfig, 'mode'>): Promise<Check[]> {
  const checks: Check[] = [];

  const wsl = await run(['uname', '-s']);
  checks.push(
    wsl.code === 0 && /Linux/.test(wsl.stdout)
      ? pass('wsl', 'WSL answers')
      : fail('wsl', 'WSL did not answer'),
  );

  const smi = await run([
    'nvidia-smi',
    '--query-gpu=name,memory.total,memory.free',
    '--format=csv,noheader,nounits',
  ]);
  const gpu = smi.code === 0 ? parseNvidiaSmi(smi.stdout) : undefined;
  if (!gpu) checks.push(fail('gpu', 'nvidia-smi is missing or reports no GPU'));
  else if (gpu.freeMiB < MIN_VRAM_MIB)
    checks.push(fail('gpu', `free VRAM is ${gpu.freeMiB} MiB, below ${MIN_VRAM_MIB} MiB`));
  else checks.push(pass('gpu', `GPU has ${gpu.freeMiB} MiB free`));

  const df = await run(['df', '-Pk', '.']);
  const kb = df.code === 0 ? parseDfKb(df.stdout) : undefined;
  if (kb === undefined) checks.push(fail('disk', 'free disk space could not be read'));
  else if (kb < MIN_DISK_KB) checks.push(fail('disk', 'less than 40 GB of disk is free'));
  else checks.push(pass('disk', `${Math.floor(kb / 1024 / 1024)} GB of disk is free`));

  const py = await run(['python3', '-V']);
  const ver = py.code === 0 ? parsePyProbe(py.stdout) : undefined;
  if (!ver) checks.push(fail('python', 'python3 is missing'));
  else if (ver.major < MIN_PYTHON[0] || (ver.major === MIN_PYTHON[0] && ver.minor < MIN_PYTHON[1]))
    checks.push(fail('python', `python3 is older than ${MIN_PYTHON.join('.')}`));
  else checks.push(pass('python', `python ${ver.major}.${ver.minor}`));

  const lock = await run(['ls', '-1', LOCK_FILE]);
  checks.push(
    lock.code === 0 && cfg.mode === 'direct'
      ? fail('lock', 'another GPU job holds the lock')
      : pass('lock', lock.code === 0 ? 'queue holds the lock' : 'no job lock'),
  );
  return checks;
}

export async function preflight(
  transport: Transport,
  cfg: Pick<GpuConfig, 'mode'>,
): Promise<PreflightResult> {
  const run: Run = async (argv) => {
    const r = await transport.exec(argv, { timeoutMs: 30_000 });
    return { code: r.code, stdout: r.stdout };
  };
  try {
    if ((await transport.exec(['true'], { timeoutMs: 20_000 })).code !== 0) {
      return {
        ok: false,
        exitCode: PREFLIGHT_EXIT.UNREACHABLE,
        checks: [fail('reachable', 'the GPU PC is unreachable')],
      };
    }
    const checks = [pass('reachable', 'the GPU PC answers'), ...(await probes(run, cfg))];
    const ok = checks.every((c) => c.ok);
    return { ok, checks, exitCode: ok ? PREFLIGHT_EXIT.OK : PREFLIGHT_EXIT.FAILED };
  } catch (e) {
    if (e instanceof TransportError) {
      const exitCode =
        e.code === 'TIMEOUT'
          ? PREFLIGHT_EXIT.TIMEOUT
          : e.code === 'UNREACHABLE'
            ? PREFLIGHT_EXIT.UNREACHABLE
            : PREFLIGHT_EXIT.FAILED;
      return {
        ok: false,
        exitCode,
        checks: [fail('reachable', e.message)],
      };
    }
    throw e;
  }
}
