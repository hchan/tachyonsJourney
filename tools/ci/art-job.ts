// Art job spec builder on tools/gpu/job.ts. Turns a stage, inputs, a prompt, seeds and pinned
// models into a JobSpec: every input gets a sha256, the models must be on the allow-list, and the
// run is reproducible (seeds and model revisions are written into job.json). Pure apart from the
// CLI at the bottom. No host, user, key or token is read here; the CLI loads the GPU config only
// for a real submit, and `--dry-run` never touches config or transport.
import { readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGpuConfig, type Env, type GpuConfig } from '../gpu/config.ts';
import { GpuError } from '../gpu/errors.ts';
import { canonicalSpec, jobId, sha256Hex, validateSpec, type JobSpec } from '../gpu/job.ts';
import { safeMessage } from '../gpu/redact.ts';
import { submit } from '../gpu/runner.ts';
import type { Transport } from '../gpu/transport.ts';
import { SshTransport } from '../gpu/transport-ssh.ts';

export const STAGES = ['concept', 'cutout', 'mesh', 'cleanup', 'sprites'] as const;
export type ArtStage = (typeof STAGES)[number];

/** The only models a job may use. Everything else is denied. */
export const ALLOWED_MODELS: ReadonlySet<string> = new Set([
  'sdxl-base-1.0',
  'triposr',
  'rembg-u2net',
]);
/** Which allowed model each stage uses (cleanup and sprites are headless Blender: no model). */
export const STAGE_MODEL: Readonly<Record<ArtStage, string | null>> = {
  concept: 'sdxl-base-1.0',
  cutout: 'rembg-u2net',
  mesh: 'triposr',
  cleanup: null,
  sprites: null,
};
const STAGE_OUTPUT: Readonly<Record<ArtStage, string>> = {
  concept: 'out/concept.png',
  cutout: 'out/cutout.png',
  mesh: 'out/mesh.glb',
  cleanup: 'out/clean.glb',
  sprites: 'out/sprites.png',
};
const STAGES_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../gpu/stages');
/** Every `tools/gpu/stages/*.py` except the Python tests, by glob so new stages ship automatically. */
export function loadStageScripts(dir: string = STAGES_DIR): ArtJobInput[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.py') && !f.startsWith('test_'))
    .sort()
    .map((f) => ({ path: `stages/${f}`, content: readFileSync(resolve(dir, f), 'utf8') }));
}
/** Files to pull back: the stage output, its manifest, and one image per extra seed. */
function stageOutputs(stage: ArtStage, seedCount: number): string[] {
  const outs = [STAGE_OUTPUT[stage], `out/${stage}.manifest.json`];
  if (stage === 'concept') for (let i = 1; i < seedCount; i++) outs.push(`out/concept-${i}.png`);
  return outs;
}
const REVISION = /^[0-9a-f]{7,64}$/;
const MAX_SEED = 0xffffffff;

export interface ModelPin {
  readonly id: string;
  /** Commit or file hash, lowercase hex. A moving name such as "main" is refused. */
  readonly revision: string;
}
export interface ArtJobInput {
  /** Relative path; it lands under `in/` on the PC. */
  readonly path: string;
  /** Text, or base64 of the raw bytes when `encoding` is `base64`. */
  readonly content: string;
  readonly encoding?: 'base64';
}
/** Largest single `--input` file (raw bytes). */
export const MAX_INPUT_BYTES = 16 * 1024 * 1024;

/** Read a file as bytes: valid UTF-8 without NUL stays text, anything else becomes base64. */
export function readInput(file: string, path: string): ArtJobInput {
  const bytes = readFileSync(file);
  if (bytes.length > MAX_INPUT_BYTES) bad(`input "${path}" is over the 16 MiB limit`);
  if (!bytes.includes(0)) {
    try {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      if (Buffer.from(text, 'utf8').equals(bytes)) return { path, content: text };
    } catch {
      // not UTF-8: fall through to base64
    }
  }
  return { path, content: bytes.toString('base64'), encoding: 'base64' };
}
export interface ArtJobRequest {
  readonly stage: string;
  readonly inputs: readonly ArtJobInput[];
  readonly prompt?: string;
  readonly seeds?: readonly number[];
  readonly models: readonly ModelPin[];
  /** Stage scripts to upload as `stages/<name>.py`; default: the `tools/gpu/stages/*.py` glob. */
  readonly stageScripts?: readonly ArtJobInput[];
}

function bad(msg: string): never {
  throw new GpuError('BAD_CONFIG', msg);
}

export function isArtStage(s: string): s is ArtStage {
  return (STAGES as readonly string[]).includes(s);
}

/** Build and validate a JobSpec. Throws GpuError for an unknown stage, a denied model or bad data. */
export function buildJob(req: ArtJobRequest): JobSpec {
  if (!isArtStage(req.stage)) return bad(`unknown stage "${req.stage}"`);
  const stage = req.stage;
  const want = STAGE_MODEL[stage];
  for (const m of req.models) {
    if (!ALLOWED_MODELS.has(m.id)) bad(`model "${m.id}" is denied`);
    if (m.id !== want) bad(`model "${m.id}" is not used by stage "${stage}"`);
    if (!REVISION.test(m.revision)) bad(`model "${m.id}" needs a pinned hex revision`);
  }
  if (want !== null && req.models.length !== 1) bad(`stage "${stage}" needs model "${want}"`);
  if (want === null && req.models.length !== 0) bad(`stage "${stage}" takes no model`);
  if (stage === 'concept' && !req.prompt?.trim()) bad('stage "concept" needs a prompt');
  const seeds = req.seeds ?? [1];
  if (seeds.length === 0 || seeds.length > 16) bad('seeds must hold 1 to 16 values');
  for (const s of seeds)
    if (!Number.isInteger(s) || s < 0 || s > MAX_SEED) bad('a seed must be an integer 0 to 2^32-1');
  const seen = new Set<string>();
  const inputs = req.inputs.map((i) => {
    if (seen.has(i.path)) bad('duplicate input path');
    seen.add(i.path);
    return {
      path: `in/${i.path}`,
      content: i.content,
      ...(i.encoding === undefined ? {} : { encoding: i.encoding }),
      sha256: sha256Hex(Buffer.from(i.content, i.encoding === 'base64' ? 'base64' : 'utf8')),
    };
  });
  const scripts = (req.stageScripts ?? loadStageScripts()).map((i) => ({
    path: i.path,
    content: i.content,
    sha256: sha256Hex(Buffer.from(i.content)),
  }));
  const jobJson = JSON.stringify({
    stage,
    prompt: req.prompt ?? null,
    seeds,
    models: req.models.map((m) => ({ id: m.id, revision: m.revision })),
    inputs: inputs.map((i) => ({ path: i.path, sha256: i.sha256 })),
    stages: scripts.map((i) => ({ path: i.path, sha256: i.sha256 })),
  });
  const spec: JobSpec = {
    stage,
    command: [`stages/${stage}.py`, '--job', 'job.json'],
    python: 'art-venv',
    env: ['HF_HOME'],
    inputs: [
      { path: 'job.json', content: jobJson },
      ...scripts.map((i) => ({ path: i.path, content: i.content })),
      ...inputs.map((i) => ({
        path: i.path,
        content: i.content,
        ...(i.encoding === undefined ? {} : { encoding: i.encoding }),
      })),
    ],
    outputs: stageOutputs(stage, seeds.length),
  };
  validateSpec(spec);
  return spec;
}

export interface ArtCliDeps {
  readonly env: Env;
  readonly cwd?: string;
  readonly out: (line: string) => void;
  readonly makeTransport?: (cfg: GpuConfig) => Transport;
  readonly stateRoot?: string;
}

const USAGE =
  'usage: art-job.ts --stage <concept|cutout|mesh|cleanup|sprites> [--input <file>]... ' +
  '[--prompt <text>] [--seed <n>]... [--model <id>:<revision>]... [--dry-run]';

/** Exit codes: 0 ok, 2 usage or a refused spec, others from the GPU runner. */
export async function runArtCli(argv: readonly string[], deps: ArtCliDeps): Promise<number> {
  const base = deps.cwd ?? process.cwd();
  let stage = '';
  let prompt: string | undefined;
  let dry = false;
  const files: string[] = [];
  const seeds: number[] = [];
  const models: ModelPin[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] as string;
    const v = (): string => argv[++i] ?? '';
    if (a === '--dry-run') dry = true;
    else if (a === '--stage') stage = v();
    else if (a === '--prompt') prompt = v();
    else if (a === '--input') files.push(v());
    else if (a === '--seed') seeds.push(Number(v()));
    else if (a === '--model') {
      const [id = '', revision = ''] = v().split(':');
      models.push({ id, revision });
    } else {
      deps.out(USAGE);
      return 2;
    }
  }
  if (!isArtStage(stage)) {
    deps.out(`unknown or missing stage\n${USAGE}`);
    return 2;
  }
  let spec: JobSpec;
  try {
    const inputs = files.map((f) => readInput(resolve(base, f), basename(f)));
    spec = buildJob({
      stage,
      inputs,
      ...(prompt === undefined ? {} : { prompt }),
      ...(seeds.length ? { seeds } : {}),
      models,
    });
  } catch (e) {
    deps.out(safeMessage(e));
    return 2;
  }
  if (dry) {
    deps.out(`${jobId(spec)}\n${canonicalSpec(spec)}`);
    return 0;
  }
  try {
    const cfg = loadGpuConfig(deps.env, deps.cwd === undefined ? {} : { cwd: deps.cwd });
    const known = [cfg.alias, cfg.distro];
    const transport = deps.makeTransport ? deps.makeTransport(cfg) : new SshTransport(cfg);
    const r = await submit(
      {
        transport,
        cfg,
        out: (l) => deps.out(safeMessage(new Error(l), known)),
        ...(deps.stateRoot === undefined ? {} : { stateRoot: deps.stateRoot }),
      },
      spec,
    );
    deps.out(safeMessage(new Error(`${r.id}: ${r.message}`), known));
    return r.exitCode;
  } catch (e) {
    deps.out(safeMessage(e));
    return e instanceof GpuError ? e.exitCode : 99;
  }
}

if (import.meta.main) {
  runArtCli(process.argv.slice(2), { env: process.env, out: (l) => console.log(l) }).then(
    (code) => process.exit(code),
    () => process.exit(99),
  );
}
