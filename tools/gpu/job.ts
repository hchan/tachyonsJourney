// JobSpec: what to run on the GPU PC. Validated against a deny-list, then given a stable id
// (stage + 12 hex of the sha256 of the canonical spec) so a rerun resumes instead of starting over.
// A spec holds only relative paths and inline text, so it is safe to park in a local queue.
import { createHash } from 'node:crypto';
import { isAbsolute, relative, resolve } from 'node:path';
import { GpuError } from './errors.ts';

export interface JobInput {
  /** Relative path under the job's input directory. */
  readonly path: string;
  /** Text by default; `base64` means `content` is base64 of the raw bytes (a PNG, a GLB). */
  readonly content: string;
  readonly encoding?: 'base64';
}
export interface JobSpec {
  readonly stage: string;
  /** argv, no shell. argv[0] must not be on the deny-list. */
  readonly command: readonly string[];
  readonly inputs: readonly JobInput[];
  /** Relative paths (under the job folder) of files to pull back, e.g. `out/concept.png`. */
  readonly outputs: readonly string[];
  /**
   * `art-venv`: the runner runs `command[0]` (a relative `.py` script) with its own fixed
   * `$HOME/tj-art/venv/bin/python -I`. No interpreter path ever comes from the spec.
   */
  readonly python?: PythonKind;
  /** Allow-listed environment names; the runner supplies the fixed values. Not a free map. */
  readonly env?: readonly EnvName[];
}
export type PythonKind = 'art-venv';
export type EnvName = 'HF_HOME';
export const PYTHON_KINDS: readonly PythonKind[] = ['art-venv'];
export const ENV_NAMES: readonly EnvName[] = ['HF_HOME'];

const STAGE = /^[a-z][a-z0-9]{0,23}$/;
export const DENIED_PROGRAMS: ReadonlySet<string> = new Set([
  'sh',
  'bash',
  'zsh',
  'dash',
  'fish',
  'eval',
  'exec',
  'env',
  'sudo',
  'su',
  'doas',
  'rm',
  'rmdir',
  'mv',
  'dd',
  'mkfs',
  'chmod',
  'chown',
  'kill',
  'pkill',
  'killall',
  'shutdown',
  'reboot',
  'halt',
  'poweroff',
  'mount',
  'umount',
  'curl',
  'wget',
  'nc',
  'ncat',
  'ssh',
  'scp',
  'sftp',
  'rsync',
  'ftp',
  'git',
]);
const SHELL_CHARS = /[;|&$`<>\\\n\r\0*?"'(){}[\]!#~]/;

/** A relative path that stays inside its base: no absolute, drive, `..`, NUL or shell characters. */
export function isSafeRelPath(p: string): boolean {
  if (p === '' || p.length > 200 || isAbsolute(p) || /^[A-Za-z]:/.test(p)) return false;
  if (/[\\\0\n\r]/.test(p) || p.startsWith('~')) return false;
  return p.split('/').every((seg) => seg !== '' && seg !== '.' && seg !== '..');
}

/** Join a relative path onto a base, refusing anything that escapes the base. */
export function safeJoin(base: string, rel: string): string {
  if (!isSafeRelPath(rel)) throw new GpuError('BAD_CONFIG', 'job path escapes its directory');
  const full = resolve(base, rel);
  const back = relative(resolve(base), full);
  if (back === '' || back.startsWith('..') || isAbsolute(back))
    throw new GpuError('BAD_CONFIG', 'job path escapes its directory');
  return full;
}

function bad(msg: string): never {
  throw new GpuError('BAD_CONFIG', msg);
}

export function validateSpec(spec: JobSpec): void {
  if (typeof spec.stage !== 'string' || !STAGE.test(spec.stage))
    bad('job "stage" must be lowercase letters and digits');
  if (!Array.isArray(spec.command) || spec.command.length === 0) bad('job "command" is empty');
  spec.command.forEach((a, i) => {
    if (typeof a !== 'string' || a === '') bad('job "command" has a bad argument');
    if (SHELL_CHARS.test(a)) bad('job "command" has a shell character');
    if (i > 0 && a.startsWith('-')) return; // a flag
    if (isAbsolute(a) || a.split('/').includes('..')) bad('job "command" has an unsafe path');
  });
  const prog = (spec.command[0] as string).split('/').pop() as string;
  if (DENIED_PROGRAMS.has(prog)) bad('job "command" program is on the deny-list');
  if (spec.python !== undefined) {
    if (!PYTHON_KINDS.includes(spec.python)) bad('job "python" is not a known interpreter');
    const script = spec.command[0] as string;
    if (!isSafeRelPath(script) || !script.endsWith('.py')) bad('job script must be a relative .py');
  }
  if (spec.env !== undefined) {
    if (!Array.isArray(spec.env) || spec.env.some((e) => !ENV_NAMES.includes(e)))
      bad('job "env" has a name that is not allowed');
  }
  if (!Array.isArray(spec.inputs)) bad('job "inputs" must be a list');
  for (const i of spec.inputs) {
    if (!isSafeRelPath(i.path) || typeof i.content !== 'string') bad('job input path is unsafe');
    if (i.encoding !== undefined) {
      if (i.encoding !== 'base64') bad('job input "encoding" must be base64 or absent');
      if (Buffer.from(i.content, 'base64').toString('base64') !== i.content)
        bad('job input is not valid base64');
    }
  }
  if (!Array.isArray(spec.outputs) || spec.outputs.length === 0) bad('job "outputs" is empty');
  for (const o of spec.outputs) if (!isSafeRelPath(o)) bad('job output path is unsafe');
}

/** Canonical JSON: fixed key order, lists in the order given (order is meaningful). */
export function canonicalSpec(spec: JobSpec): string {
  return JSON.stringify({
    stage: spec.stage,
    command: spec.command,
    inputs: spec.inputs.map((i) => ({
      path: i.path,
      content: i.content,
      ...(i.encoding === undefined ? {} : { encoding: i.encoding }),
    })),
    outputs: spec.outputs,
    ...(spec.python === undefined ? {} : { python: spec.python }),
    ...(spec.env === undefined ? {} : { env: spec.env }),
  });
}

export function jobId(spec: JobSpec): string {
  validateSpec(spec);
  const hex = createHash('sha256').update(canonicalSpec(spec)).digest('hex').slice(0, 12);
  return `${spec.stage}-${hex}`;
}

export function sha256Hex(data: Uint8Array): string {
  return createHash('sha256').update(data).digest('hex');
}

/** Parse a spec from JSON text, picking only the known keys. */
export function parseSpec(text: string): JobSpec {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return bad('job spec is not valid JSON');
  }
  if (!raw || typeof raw !== 'object') return bad('job spec is not an object');
  const r = raw as Record<string, unknown>;
  const spec = {
    stage: r['stage'],
    command: r['command'],
    inputs: r['inputs'] ?? [],
    outputs: r['outputs'],
    ...(r['python'] === undefined ? {} : { python: r['python'] }),
    ...(r['env'] === undefined ? {} : { env: r['env'] }),
  } as JobSpec;
  validateSpec(spec);
  return spec;
}
