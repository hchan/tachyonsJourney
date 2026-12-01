// GPU CLI. Verbs: `preflight`, `run <spec.json>`, `drain`. Exit codes: 0 ok, 2 a check failed, 94 unreachable,
// 97 not set up, 98 unsafe config, 99 bad config, 124 timeout. Output is redacted.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadGpuConfig, type Env, type GpuConfig } from './config.ts';
import { GpuError } from './errors.ts';
import { parseSpec } from './job.ts';
import { preflight } from './preflight.ts';
import { safeMessage } from './redact.ts';
import { drain, submit, type RunnerDeps } from './runner.ts';
import type { Transport } from './transport.ts';
import { SshTransport } from './transport-ssh.ts';

export interface CliDeps {
  readonly env: Env;
  readonly cwd?: string;
  readonly out: (line: string) => void;
  readonly makeTransport?: (cfg: GpuConfig) => Transport;
  readonly stateRoot?: string;
  readonly sleep?: (ms: number) => Promise<void>;
  readonly now?: () => number;
}

export async function runCli(argv: readonly string[], deps: CliDeps): Promise<number> {
  const [verb, arg] = argv;
  if (verb !== 'preflight' && verb !== 'drain' && !(verb === 'run' && arg)) {
    deps.out('usage: cli.ts preflight | run <spec.json> | drain');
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
  if (verb !== 'preflight') return jobVerb(verb, arg, transport, cfg, known, deps);
  const r = await preflight(transport, cfg);
  for (const c of r.checks)
    deps.out(safeMessage(new Error(`${c.ok ? 'ok  ' : 'FAIL'} ${c.name}: ${c.message}`), known));
  return r.exitCode;
}

async function jobVerb(
  verb: string,
  arg: string | undefined,
  transport: Transport,
  cfg: GpuConfig,
  known: readonly string[],
  deps: CliDeps,
): Promise<number> {
  const say = (m: string): void => deps.out(safeMessage(new Error(m), known));
  const rd: RunnerDeps = {
    transport,
    cfg,
    out: say,
    ...(deps.stateRoot === undefined ? {} : { stateRoot: deps.stateRoot }),
    ...(deps.sleep ? { sleep: deps.sleep } : {}),
    ...(deps.now ? { now: deps.now } : {}),
  };
  try {
    if (verb === 'drain') {
      const r = await drain(rd);
      say(`drain: ran ${r.ran.length}, expired ${r.expired.length}, left ${r.left.length}`);
      return r.exitCode;
    }
    const spec = parseSpec(readFileSync(resolve(deps.cwd ?? process.cwd(), arg as string), 'utf8'));
    const r = await submit(rd, spec);
    say(`${r.id}: ${r.message}`);
    return r.exitCode;
  } catch (e) {
    say(safeMessage(e, known));
    return e instanceof GpuError ? e.exitCode : 99;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli(process.argv.slice(2), { env: process.env, out: (l) => console.log(l) }).then(
    (code) => process.exit(code),
    () => process.exit(99),
  );
}
