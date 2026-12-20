// Resumable push, run, pull. State lives in <stateRoot>/<jobId>/state.json, so a crash after
// the upload resumes without uploading again. The job is submitted to the PC's GPU lane
// (pueue group "gpu"), which serialises jobs and guards VRAM; it writes its exit code to a file
// that Node timers poll (no shell sleep loop). Each job also holds the shared GPU-lane lock
// (GPU_LANE_LOCK, blocking, no timeout; the run deadline allows for LANE_MAX_HOLD_S) so a QA session and an art job never use the 4060 at once. When the PC is unreachable the spec goes to a
// local queue and `drain` runs it later. Remote paths are relative to the WSL home.
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import type { GpuConfig } from './config.ts';
import {
  jobId,
  parseSpec,
  safeJoin,
  sha256Hex,
  validateSpec,
  type EnvName,
  type JobSpec,
} from './job.ts';
import { GPU_LANE_LOCK, LANE_MAX_HOLD_S } from './pc-lock.ts';
import { preflight, PREFLIGHT_EXIT } from './preflight.ts';
import { TransportError, type Transport } from './transport.ts';

export const EXIT_OK = 0;
export const EXIT_FAILED = 2;
export const EXIT_QUEUED = 0;
export const EXIT_TIMEOUT = 124;
export const EXIT_UNREACHABLE = 94;
export const QUEUE_MAX_AGE_MS = 7 * 24 * 3600 * 1000;
export const MAX_PULL_TRIES = 3;

export interface JobState {
  pushed: boolean;
  started: boolean;
  exited: number | null;
  pulled: boolean;
}
export interface Timeouts {
  readonly pushMs: number;
  readonly runMs: number;
  readonly pullMs: number;
  readonly pollMs: number;
}
export const DEFAULT_TIMEOUTS: Timeouts = {
  pushMs: 5 * 60_000,
  runMs: 2 * 3600_000,
  pullMs: 10 * 60_000,
  pollMs: 5_000,
};

export interface RunnerDeps {
  readonly transport: Transport;
  readonly cfg: Pick<GpuConfig, 'mode'>;
  /** Default ~/.scratch/tj-art. */
  readonly stateRoot?: string;
  readonly timeouts?: Partial<Timeouts>;
  readonly sleep?: (ms: number) => Promise<void>;
  readonly now?: () => number;
  readonly out?: (line: string) => void;
}

export interface JobResult {
  readonly id: string;
  /** 0 done (or queued), 2 failed, 94 unreachable, 124 timeout. */
  readonly exitCode: number;
  readonly queued: boolean;
  readonly message: string;
}

export const defaultStateRoot = (): string => join(homedir(), '.scratch', 'tj-art');
const root = (d: RunnerDeps): string => d.stateRoot ?? defaultStateRoot();
const stateFile = (d: RunnerDeps, id: string): string => join(root(d), id, 'state.json');
const queueDir = (d: RunnerDeps): string => join(root(d), 'queue');
const remoteDir = (id: string): string => `tj-art/${id}`;

export function readState(d: RunnerDeps, id: string): JobState {
  try {
    const s = JSON.parse(readFileSync(stateFile(d, id), 'utf8')) as Partial<JobState>;
    return {
      pushed: s.pushed === true,
      started: s.started === true,
      exited: typeof s.exited === 'number' ? s.exited : null,
      pulled: s.pulled === true,
    };
  } catch {
    return { pushed: false, started: false, exited: null, pulled: false };
  }
}
function writeAtomic(file: string, text: string): void {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, text);
  renameSync(tmp, file);
}
function saveState(d: RunnerDeps, id: string, s: JobState): void {
  writeAtomic(stateFile(d, id), JSON.stringify(s));
}

class PhaseTimeout extends Error {}

async function within<T>(ms: number, work: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const limit = new Promise<never>((_, rej) => {
    timer = setTimeout(() => rej(new PhaseTimeout('phase timed out')), ms);
  });
  try {
    return await Promise.race([work, limit]);
  } finally {
    clearTimeout(timer);
  }
}

const quote = (a: string): string => `'${a}'`;

/** Fixed interpreter and env values; the spec only picks a name, and the inner shell expands $HOME. */
const ART_PYTHON = '"$HOME/tj-art/venv/bin/python" -I';
const ENV_VALUES: Readonly<Record<EnvName, string>> = { HF_HOME: '"$HOME/tj-art/hf"' };

/** The shell text for the job command (cwd is the job folder). */
export function commandLine(spec: JobSpec): string {
  const args = spec.command.map(quote).join(' ');
  const env = (spec.env ?? []).map((n) => `${n}=${ENV_VALUES[n]} `).join('');
  return `${env}${spec.python === 'art-venv' ? `${ART_PYTHON} ` : ''}${args}`;
}

async function push(d: RunnerDeps, id: string, spec: JobSpec, ms: number): Promise<void> {
  const dir = remoteDir(id);
  await within(
    ms,
    (async () => {
      for (const i of spec.inputs)
        await d.transport.put(
          `${dir}/${i.path}`,
          Buffer.from(i.content, i.encoding === 'base64' ? 'base64' : 'utf8'),
        );
    })(),
  );
}

async function start(
  d: RunnerDeps,
  id: string,
  spec: JobSpec,
  ms: number,
  runMs: number,
  out: (line: string) => void = () => {},
): Promise<string | undefined> {
  const dir = remoteDir(id);
  // The exit code lands in <dir>/exit; flock keeps two copies of one job from overlapping.
  const script = `cd ${dir} && ${commandLine(spec)}; echo $? > exit`;
  const probe = await within(
    ms,
    d.transport.exec(['sh', '-c', 'command -v pueue'], { timeoutMs: ms }),
  );
  if (probe.code !== 0) {
    out('lane: attached (no pueue)');
    // Attached: a detached start dies when the ssh session ends, so this one exec stays open for
    // the whole job (the laptop must stay awake and connected). The same two flock locks apply.
    const inner = `exec flock -o "${GPU_LANE_LOCK}" sh -c "$0"`;
    const text =
      `flock -o ${dir}/lock sh -c '${inner}' '${script.replace(/'/g, `'\\''`)}' ` +
      `2>&1 | tee ${dir}/run.log`;
    const attachedMs = runMs + LANE_MAX_HOLD_S * 1000;
    let reason = '';
    try {
      const rd = await within(
        attachedMs,
        d.transport.exec(['sh', '-c', text], { timeoutMs: attachedMs }),
      );
      // The pipe hides the job's code; the exit file is the truth. 255 is an ssh-level failure.
      if (rd.code !== 0) reason = `the attached run ended with code ${rd.code}`;
    } catch (e) {
      if (!(e instanceof TransportError || e instanceof PhaseTimeout)) throw e;
      reason =
        e instanceof PhaseTimeout || (e as TransportError).code === 'TIMEOUT'
          ? 'the attached run timed out'
          : 'the attached run lost its connection';
    }
    if (reason === '') return undefined;
    const ex = await d.transport
      .exec(['cat', `${dir}/exit`], { timeoutMs: 30_000 })
      .catch(() => ({ code: 1, stdout: '', stderr: '' }));
    if (ex.code === 0 && /^\s*\d+\s*$/.test(ex.stdout)) return undefined;
    return reason;
  }
  out('lane: pueue');
  const r = await within(
    ms,
    d.transport.exec(
      [
        'pueue',
        'add',
        '--group',
        'gpu',
        '--label',
        id,
        '--',
        'flock',
        '-o',
        `${dir}/lock`,
        'sh',
        '-c',
        // $0 is the job script; the shell expands $HOME for the lane lock. -o keeps the lock fd
        // out of the job's children.
        `exec flock -o "${GPU_LANE_LOCK}" sh -c "$0"`,
        script,
      ],
      { timeoutMs: ms },
    ),
  );
  return r.code === 0 ? undefined : 'the GPU lane refused the job';
}

async function waitForExit(d: RunnerDeps, id: string, t: Timeouts): Promise<number | undefined> {
  const now = d.now ?? Date.now;
  const sleep = d.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  // Waiting behind a QA hold is not the job's run time: allow for the longest hold.
  const deadline = now() + t.runMs + LANE_MAX_HOLD_S * 1000;
  for (;;) {
    const r = await d.transport.exec(['cat', `${remoteDir(id)}/exit`], { timeoutMs: 30_000 });
    if (r.code === 0 && /^\s*\d+\s*$/.test(r.stdout)) return Number(r.stdout.trim());
    if (now() >= deadline) return undefined;
    await sleep(t.pollMs);
  }
}

async function remoteHash(d: RunnerDeps, path: string): Promise<string | undefined> {
  const r = await d.transport.exec(['sha256sum', path], { timeoutMs: 60_000 });
  const m = /^([0-9a-f]{64})\b/i.exec(r.stdout.trim());
  return r.code === 0 && m ? (m[1] as string).toLowerCase() : undefined;
}

async function pull(d: RunnerDeps, id: string, spec: JobSpec, ms: number): Promise<boolean> {
  const dest = join(root(d), id);
  const rdir = remoteDir(id);
  return within(
    ms,
    (async () => {
      for (const o of spec.outputs) {
        const target = safeJoin(dest, o);
        const remote = `${rdir}/${o}`;
        let ok = false;
        for (let n = 0; n < MAX_PULL_TRIES && !ok; n++) {
          const want = await remoteHash(d, remote);
          if (want === undefined) return false;
          const data = await d.transport.get(remote);
          if (sha256Hex(data) === want) {
            mkdirSync(dirname(target), { recursive: true });
            writeFileSync(target, data);
            ok = true;
          }
        }
        if (!ok) return false;
      }
      return true;
    })(),
  );
}

/** Run one job through push, start, wait, pull. Resumes from state.json. Assumes the PC is reachable. */
export async function runJob(d: RunnerDeps, spec: JobSpec): Promise<JobResult> {
  const id = jobId(spec);
  const t: Timeouts = { ...DEFAULT_TIMEOUTS, ...d.timeouts };
  const out = d.out ?? (() => {});
  const st = readState(d, id);
  const result = (exitCode: number, message: string): JobResult => ({
    id,
    exitCode,
    queued: false,
    message,
  });
  try {
    if (!st.pushed) {
      out(`push ${id}`);
      await push(d, id, spec, t.pushMs);
      st.pushed = true;
      saveState(d, id, st);
    }
    if (!st.started) {
      out(`start ${id}`);
      const refused = await start(d, id, spec, t.pushMs, t.runMs, out);
      if (refused !== undefined) return result(EXIT_FAILED, refused);
      st.started = true;
      saveState(d, id, st);
    }
    if (st.exited === null) {
      out(`wait ${id}`);
      const code = await waitForExit(d, id, t);
      if (code === undefined) return result(EXIT_TIMEOUT, 'the job did not finish in time');
      st.exited = code;
      saveState(d, id, st);
    }
    if (st.exited !== 0) return result(EXIT_FAILED, `the job exited with code ${st.exited}`);
    if (!st.pulled) {
      out(`pull ${id}`);
      if (!(await pull(d, id, spec, t.pullMs)))
        return result(EXIT_FAILED, 'output failed its sha256 check');
      st.pulled = true;
      saveState(d, id, st);
    }
    return result(EXIT_OK, 'done');
  } catch (e) {
    if (e instanceof PhaseTimeout) return result(EXIT_TIMEOUT, 'a phase timed out');
    if (e instanceof TransportError)
      return result(
        e.code === 'TIMEOUT'
          ? EXIT_TIMEOUT
          : e.code === 'UNREACHABLE'
            ? EXIT_UNREACHABLE
            : EXIT_FAILED,
        e.message,
      );
    throw e;
  }
}

/** Preflight, then run directly; when the PC is unreachable, park the spec in the local queue. */
export async function submit(d: RunnerDeps, spec: JobSpec): Promise<JobResult> {
  validateSpec(spec);
  const id = jobId(spec);
  const pre = await preflight(d.transport, d.cfg);
  if (pre.exitCode === PREFLIGHT_EXIT.UNREACHABLE) {
    const file = join(queueDir(d), `${id}.json`);
    // Keep the first queuedAt so a failed drain does not make an old job live forever.
    if (!existsSync(file))
      writeAtomic(file, JSON.stringify({ queuedAt: (d.now ?? Date.now)(), spec }));
    return {
      id,
      exitCode: EXIT_QUEUED,
      queued: true,
      message: 'the GPU PC is unreachable; job queued',
    };
  }
  if (pre.exitCode !== PREFLIGHT_EXIT.OK)
    return { id, exitCode: pre.exitCode, queued: false, message: 'preflight failed' };
  const r = await runJob(d, spec);
  if (r.exitCode === EXIT_OK) rmSync(join(queueDir(d), `${id}.json`), { force: true });
  return r;
}

export interface DrainResult {
  readonly exitCode: number;
  readonly ran: readonly string[];
  readonly expired: readonly string[];
  readonly left: readonly string[];
}

/** Run every queued job. Same jobId means same state, so a second drain repeats nothing. */
export async function drain(d: RunnerDeps): Promise<DrainResult> {
  const now = d.now ?? Date.now;
  const ran: string[] = [];
  const expired: string[] = [];
  const left: string[] = [];
  let files: string[];
  try {
    files = readdirSync(queueDir(d))
      .filter((f) => f.endsWith('.json'))
      .sort();
  } catch {
    files = [];
  }
  let exitCode = EXIT_OK;
  for (const f of files) {
    const file = join(queueDir(d), f);
    const id = f.slice(0, -'.json'.length);
    let spec: JobSpec;
    let queuedAt: number;
    try {
      const raw = JSON.parse(readFileSync(file, 'utf8')) as { queuedAt?: unknown; spec?: unknown };
      spec = parseSpec(JSON.stringify(raw.spec));
      queuedAt = typeof raw.queuedAt === 'number' ? raw.queuedAt : 0;
    } catch {
      rmSync(file, { force: true });
      expired.push(id);
      continue;
    }
    if (now() - queuedAt > QUEUE_MAX_AGE_MS) {
      rmSync(file, { force: true });
      expired.push(id);
      continue;
    }
    if (exitCode === EXIT_UNREACHABLE) {
      left.push(id);
      continue;
    }
    const r = await submit(d, spec);
    if (r.queued) {
      exitCode = EXIT_UNREACHABLE;
      left.push(id);
    } else if (r.exitCode === EXIT_OK) {
      rmSync(file, { force: true });
      ran.push(id);
    } else {
      exitCode = r.exitCode;
      left.push(id);
    }
  }
  return { exitCode, ran, expired, left };
}
