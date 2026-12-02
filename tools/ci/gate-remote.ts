// Gate runner: `node tools/ci/gate-remote.ts [--pc|--local|--auto] [--setup-node] [--dry-run]`.
// --auto (default) uses the PC when the 1-minute load is above 20 and falls back to the local gate
// when the PC is unreachable (94), busy (75, 77) or in quiet hours (76). Exits with the gate's code.
// 2 = usage. Output is redacted. --dry-run opens no transport and reads no config.
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { loadavg } from 'node:os';
import { pathToFileURL } from 'node:url';
import { loadGpuConfig, type Env, type GpuConfig } from '../gpu/config.ts';
import { GpuError } from '../gpu/errors.ts';
import { redact, safeMessage } from '../gpu/redact.ts';
import { runRemoteGate, type Packer, type RemoteGateResult } from '../gpu/remote-gate.ts';
import { EXIT_UNREACHABLE, type Transport } from '../gpu/transport.ts';
import { SshTransport } from '../gpu/transport-ssh.ts';

export const LOAD_THRESHOLD = 20;
export const EXIT_USAGE = 2;
const FALLBACK_CODES: ReadonlySet<number> = new Set([EXIT_UNREACHABLE, 75, 76, 77]);

export type Mode = 'pc' | 'local' | 'auto';
export interface Args {
  mode: Mode;
  setupNode: boolean;
  dryRun: boolean;
}

export function parseArgs(argv: readonly string[]): Args | null {
  let mode: Mode = 'auto';
  let setupNode = false;
  let dryRun = false;
  for (const a of argv) {
    if (a === '--pc') mode = 'pc';
    else if (a === '--local') mode = 'local';
    else if (a === '--auto') mode = 'auto';
    else if (a === '--setup-node') setupNode = true;
    else if (a === '--dry-run') dryRun = true;
    else return null;
  }
  return { mode, setupNode, dryRun };
}

export interface GateRemoteDeps {
  readonly env: Env;
  readonly cwd?: string;
  readonly out: (line: string) => void;
  /** 1-minute load average of this machine. */
  readonly load?: () => number;
  readonly makeTransport?: (cfg: GpuConfig) => Transport;
  readonly pack?: Packer;
  /** Runs `corepack pnpm gate` here and returns its exit code. */
  readonly runLocal?: () => Promise<number>;
  readonly runId?: string;
}

const defaultPack: Packer = (excludes) => {
  const ex = excludes.map((e) => `--exclude=${e}`);
  const tar = spawnSync('tar', ['-cf', '-', ...ex, '.'], { maxBuffer: 1 << 30 });
  if (tar.status !== 0) throw new GpuError('BAD_CONFIG', 'could not pack the working tree');
  const list = spawnSync('tar', ['-tf', '-'], {
    input: tar.stdout,
    encoding: 'utf8',
    maxBuffer: 1 << 28,
  });
  const paths = list.stdout.split('\n').filter((p) => p !== '' && p !== './');
  return Promise.resolve({ data: new Uint8Array(tar.stdout), paths });
};

const defaultLocal = (): Promise<number> =>
  Promise.resolve(spawnSync('corepack pnpm gate', { shell: true, stdio: 'inherit' }).status ?? 1);

export async function runGateRemote(
  argv: readonly string[],
  deps: GateRemoteDeps,
): Promise<number> {
  const args = parseArgs(argv);
  if (!args) {
    deps.out('usage: gate-remote.ts [--pc|--local|--auto] [--setup-node] [--dry-run]');
    return EXIT_USAGE;
  }
  const load = (deps.load ?? (() => loadavg()[0] ?? 0))();
  const runLocal = deps.runLocal ?? defaultLocal;
  const wantPc = args.mode === 'pc' || (args.mode === 'auto' && load > LOAD_THRESHOLD);
  if (args.dryRun) {
    const why =
      args.mode === 'auto' ? ` (load ${load.toFixed(1)}, threshold ${LOAD_THRESHOLD})` : '';
    deps.out(`dry run: would run the gate ${wantPc ? 'on the PC' : 'locally'}${why}`);
    return 0;
  }
  if (!wantPc) {
    if (args.mode === 'auto')
      deps.out(`gate: running locally (load ${load.toFixed(1)} is not above ${LOAD_THRESHOLD})`);
    return runLocal();
  }

  let cfg: GpuConfig;
  try {
    cfg = loadGpuConfig(deps.env, deps.cwd === undefined ? {} : { cwd: deps.cwd });
  } catch (e) {
    deps.out(safeMessage(e));
    if (args.mode === 'auto') {
      deps.out('gate: PC not configured, falling back to the local gate');
      return runLocal();
    }
    return e instanceof GpuError ? e.exitCode : 99;
  }
  const known = [cfg.alias, cfg.distro];
  const transport = deps.makeTransport ? deps.makeTransport(cfg) : new SshTransport(cfg);
  let r: RemoteGateResult;
  try {
    r = await runRemoteGate(transport, {
      key: deps.runId ?? `g${randomBytes(4).toString('hex')}`,
      pack: deps.pack ?? defaultPack,
      setupNode: args.setupNode,
      known,
      onLine: (l) => deps.out(l),
    });
  } catch (e) {
    deps.out(safeMessage(e, known));
    return e instanceof GpuError ? e.exitCode : 99;
  }
  deps.out(redact(r.message, known));
  if (
    args.mode === 'auto' &&
    FALLBACK_CODES.has(r.code) &&
    r.status !== 'passed' &&
    r.status !== 'failed'
  ) {
    deps.out(`gate: PC ${r.status} (exit ${r.code}), falling back to the local gate`);
    return runLocal();
  }
  return r.code;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runGateRemote(process.argv.slice(2), { env: process.env, out: (l) => console.log(l) }).then(
    (code) => process.exit(code),
    () => process.exit(99),
  );
}
