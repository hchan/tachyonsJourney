// GPU CLI. One verb so far: `preflight`. Exit codes: 0 ok, 2 a check failed, 94 unreachable,
// 97 not set up, 98 unsafe config, 99 bad config, 124 timeout. Output is redacted.
import { pathToFileURL } from 'node:url';
import { loadGpuConfig, type Env, type GpuConfig } from './config.ts';
import { GpuError } from './errors.ts';
import { preflight } from './preflight.ts';
import { safeMessage } from './redact.ts';
import type { Transport } from './transport.ts';
import { SshTransport } from './transport-ssh.ts';

export interface CliDeps {
  readonly env: Env;
  readonly cwd?: string;
  readonly out: (line: string) => void;
  readonly makeTransport?: (cfg: GpuConfig) => Transport;
}

export async function runCli(argv: readonly string[], deps: CliDeps): Promise<number> {
  const [verb] = argv;
  if (verb !== 'preflight') {
    deps.out('usage: cli.ts preflight');
    return 99;
  }
  let cfg: GpuConfig;
  try {
    cfg = loadGpuConfig(deps.env, deps.cwd === undefined ? {} : { cwd: deps.cwd });
  } catch (e) {
    deps.out(safeMessage(e));
    return e instanceof GpuError ? e.exitCode : 99;
  }
  const known = [cfg.alias, cfg.distro];
  const transport = deps.makeTransport ? deps.makeTransport(cfg) : new SshTransport(cfg);
  const r = await preflight(transport, cfg);
  for (const c of r.checks)
    deps.out(safeMessage(new Error(`${c.ok ? 'ok  ' : 'FAIL'} ${c.name}: ${c.message}`), known));
  return r.exitCode;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli(process.argv.slice(2), { env: process.env, out: (l) => console.log(l) }).then(
    (code) => process.exit(code),
    () => process.exit(99),
  );
}
