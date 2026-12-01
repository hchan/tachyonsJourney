// Loads the GPU config. Precedence: env TJ_GPU_HOST / TJ_GPU_DISTRO / TJ_GPU_MODE,
// then the file named by TJ_GPU_CONFIG, then tools/gpu/local.json in the main checkout.
// The file holds only an ssh alias, a WSL distro and a mode; the real host, user and key
// stay in ~/.ssh/config. Errors name keys only, never values.
import { spawnSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
// @ts-expect-error TS5097: node needs the .ts extension; tsconfig does not allow it (see tickets/T-new-tools-ts-extensions.md)
import { GpuError } from './errors.ts';

export type GpuMode = 'direct' | 'queued';
export interface GpuConfig {
  readonly alias: string;
  readonly distro: string;
  readonly mode: GpuMode;
}
export type Env = Readonly<Record<string, string | undefined>>;
export interface LoadOpts {
  /** Any directory inside the repo or one of its worktrees. Default: process.cwd(). */
  readonly cwd?: string;
}

export const LOCAL_CONFIG = 'tools/gpu/local.json';
const KEYS = [
  ['alias', 'TJ_GPU_HOST'],
  ['distro', 'TJ_GPU_DISTRO'],
  ['mode', 'TJ_GPU_MODE'],
] as const;

function git(cwd: string, args: string[]): { ok: boolean; out: string } {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  return { ok: r.status === 0, out: r.stdout.trim() };
}

/** Main checkout root, found through --git-common-dir so worktrees share one file. */
export function mainCheckout(cwd: string): string {
  const common = git(cwd, ['rev-parse', '--path-format=absolute', '--git-common-dir']);
  if (!common.ok || !common.out) throw new GpuError('BAD_CONFIG', 'not inside a git checkout');
  return dirname(resolve(common.out));
}

function assertSafeFile(root: string, file: string): void {
  const mode = statSync(file).mode & 0o777;
  if ((mode & 0o077) !== 0) throw new GpuError('UNSAFE_CONFIG', 'config file mode is looser than 600');
  if (git(root, ['ls-files', '--error-unmatch', '--', file]).ok) {
    throw new GpuError('UNSAFE_CONFIG', 'config file is tracked by git');
  }
  if (!git(root, ['check-ignore', '-q', '--', file]).ok) {
    throw new GpuError('UNSAFE_CONFIG', 'config file is not gitignored');
  }
}

function readFile(env: Env, cwd: string): Record<string, unknown> | undefined {
  const root = mainCheckout(cwd);
  const explicit = env['TJ_GPU_CONFIG']?.trim();
  const file = explicit ? resolve(explicit) : join(root, LOCAL_CONFIG);
  let found = true;
  try {
    statSync(file);
  } catch {
    found = false;
  }
  if (!found) return undefined;
  // An explicit path outside the repo is the owner's choice: only the mode is enforced there.
  if (explicit && !resolve(file).startsWith(root)) {
    if ((statSync(file).mode & 0o077) !== 0) throw new GpuError('UNSAFE_CONFIG', 'config file mode is looser than 600');
  } else {
    assertSafeFile(root, file);
  }
  try {
    const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
  } catch {
    // fall through: never echo parser output, it can quote file content
  }
  throw new GpuError('BAD_CONFIG', 'config file is not a JSON object');
}

export function loadGpuConfig(env: Env, opts: LoadOpts = {}): GpuConfig {
  const cwd = opts.cwd ?? process.cwd();
  const needFile = KEYS.some(([, e]) => !env[e]?.trim());
  const file = needFile ? readFile(env, cwd) : undefined;
  const got: Record<string, string> = {};
  for (const [key, envName] of KEYS) {
    const fromEnv = env[envName]?.trim();
    const fromFile = file?.[key];
    const v = fromEnv || (typeof fromFile === 'string' ? fromFile.trim() : '');
    if (!v) throw new GpuError('NOT_SET_UP', `GPU config "${key}" is not set (env ${envName} or ${LOCAL_CONFIG})`);
    got[key] = v;
  }
  const mode = got['mode'];
  if (mode !== 'direct' && mode !== 'queued') throw new GpuError('BAD_CONFIG', 'GPU config "mode" must be direct or queued');
  return { alias: got['alias'] as string, distro: got['distro'] as string, mode };
}
