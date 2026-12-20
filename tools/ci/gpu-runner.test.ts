import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { runCli } from '../gpu/cli.ts';
import { isSafeRelPath, jobId, safeJoin, validateSpec, type JobSpec } from '../gpu/job.ts';
import { GPU_LANE_LOCK, LANE_MAX_HOLD_S } from '../gpu/pc-lock.ts';
import { drain, readState, runJob, submit, type RunnerDeps } from '../gpu/runner.ts';
import {
  transportError,
  type ExecOpts,
  type ExecResult,
  type Transport,
} from '../gpu/transport.ts';

const sha = (b: Uint8Array): string => createHash('sha256').update(b).digest('hex');
const spec: JobSpec = {
  stage: 'upscale',
  command: ['python3', 'run.py', '--steps', '4'],
  inputs: [{ path: 'run.py', content: 'print(1)' }],
  outputs: ['out/result/a.png'],
};

/** A fake PC: a file store plus the handful of commands the runner and preflight use. */
class FakePc implements Transport {
  readonly files = new Map<string, Uint8Array>();
  readonly calls: string[] = [];
  readonly pueueArgv: string[][] = [];
  readonly directArgv: string[][] = [];
  hasPueue = true;
  up = true;
  jobExit: number | undefined = 0; // undefined: the job never finishes
  corruptGets = 0;
  failStart = false;
  readonly directOpts: (ExecOpts | undefined)[] = [];
  attachedCode = 0;
  async exec(argv: readonly string[], opts?: ExecOpts): Promise<ExecResult> {
    this.calls.push(argv[0] as string);
    if (!this.up) throw transportError('UNREACHABLE');
    const ok = (stdout = ''): ExecResult => ({ code: 0, stdout, stderr: '' });
    switch (argv[0]) {
      case 'true':
        return ok();
      case 'uname':
        return ok('Linux\n');
      case 'nvidia-smi':
        return ok('NVIDIA GeForce RTX 4060, 8188, 7900\n');
      case 'df':
        return ok('F 1 1 99999999999 1% /\nF 1 1 99999999999 1% /\n');
      case 'python3':
        return ok('Python 3.11.4\n');
      case 'ls':
        return { code: 2, stdout: '', stderr: '' };
      case 'pueue': {
        if (this.failStart) throw transportError('UNREACHABLE');
        this.pueueArgv.push([...argv]);
        const dir = `tj-art/${argv[argv.indexOf('--label') + 1]}`;
        if (this.jobExit !== undefined)
          this.files.set(`${dir}/exit`, Buffer.from(`${this.jobExit}\n`));
        return ok();
      }
      case 'sh': {
        const text = argv[2] ?? '';
        if (text === 'command -v pueue')
          return this.hasPueue ? ok('/usr/bin/pueue\n') : { code: 1, stdout: '', stderr: '' };
        if (text.startsWith('flock -o ')) {
          if (this.failStart) throw transportError('UNREACHABLE');
          this.directArgv.push([...argv]);
          this.directOpts.push(opts);
          if (this.attachedCode !== 0) return { code: this.attachedCode, stdout: '', stderr: '' };
          const m = /tj-art\/([^/ ]+)\//.exec(text);
          if (this.jobExit !== undefined && m)
            this.files.set(`tj-art/${m[1]}/exit`, Buffer.from(`${this.jobExit}\n`));
          return ok();
        }
        return { code: 127, stdout: '', stderr: '' };
      }
      case 'cat': {
        const f = this.files.get(argv[1] as string);
        return f ? ok(Buffer.from(f).toString()) : { code: 1, stdout: '', stderr: '' };
      }
      case 'sha256sum': {
        const f = this.files.get(argv[1] as string);
        return f ? ok(`${sha(f)}  ${argv[1]}\n`) : { code: 1, stdout: '', stderr: '' };
      }
      default:
        return { code: 127, stdout: '', stderr: '' };
    }
  }
  async put(p: string, data: Uint8Array): Promise<void> {
    this.calls.push('put');
    this.files.set(p, data);
  }
  async get(p: string): Promise<Uint8Array> {
    this.calls.push('get');
    const f = this.files.get(p);
    if (!f) throw new Error('missing');
    if (this.corruptGets > 0) {
      this.corruptGets--;
      return Buffer.from('garbage');
    }
    return f;
  }
}

let root: string;
let pc: FakePc;
let clock: number;
const deps = (extra: Partial<RunnerDeps> = {}): RunnerDeps => ({
  transport: pc,
  cfg: { mode: 'direct' },
  stateRoot: root,
  now: () => clock,
  sleep: async (ms) => {
    clock += ms;
  },
  ...extra,
});
const outFile = (id: string): string => `tj-art/${id}/out/result/a.png`;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'tj-gpu-runner-'));
  pc = new FakePc();
  clock = 1_000_000;
  pc.files.set(outFile(jobId(spec)), Buffer.from('PNGDATA'));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('job spec', () => {
  it('has a stable id of stage plus 12 hex', () => {
    assert.match(jobId(spec), /^upscale-[0-9a-f]{12}$/);
    assert.equal(jobId(spec), jobId({ ...spec }));
    assert.notEqual(jobId(spec), jobId({ ...spec, command: ['python3', 'run.py'] }));
  });
  it('refuses denied programs, shell characters, and bad paths', () => {
    for (const command of [
      ['rm', 'x'],
      ['bash', '-c', 'x'],
      ['python3', 'a;b'],
      ['python3', '/etc/x'],
      ['python3', '../x'],
      ['python3', '$HOME'],
    ])
      assert.throws(() => validateSpec({ ...spec, command }), /job/);
    assert.throws(() => validateSpec({ ...spec, outputs: ['../escape'] }), /escapes|unsafe/);
    assert.throws(() => validateSpec({ ...spec, outputs: ['/abs'] }), /unsafe/);
  });
  it('refuses ../ paths in safeJoin', () => {
    assert.equal(isSafeRelPath('a/b.png'), true);
    assert.equal(isSafeRelPath('a/../b'), false);
    assert.throws(() => safeJoin(root, '../x'), /escapes/);
    assert.throws(() => safeJoin(root, 'a/../../x'), /escapes/);
    assert.ok(safeJoin(root, 'a/b').startsWith(root));
  });
});

describe('base64 inputs (T-1694)', () => {
  it('keeps the id of a text-only spec, and encoding changes the id', () => {
    assert.equal(jobId(spec), 'upscale-d9f42241e587');
    const b64 = (e?: 'base64'): JobSpec => ({
      ...spec,
      inputs: [{ path: 'a.bin', content: 'aGk=', ...(e ? { encoding: e } : {}) }],
    });
    assert.notEqual(jobId(b64()), jobId(b64('base64')));
  });
  it('rejects another encoding and bad base64', () => {
    const one = (extra: object, content = 'aGk='): JobSpec => ({
      ...spec,
      inputs: [{ path: 'a.bin', content, ...extra } as never],
    });
    assert.throws(() => validateSpec(one({ encoding: 'hex' })), /encoding/);
    assert.throws(() => validateSpec(one({ encoding: 'base64' }, 'not base64!')), /base64/);
    assert.throws(() => validateSpec(one({ encoding: 'base64' }, 'aGk')), /base64/);
    validateSpec(one({ encoding: 'base64' }));
  });
  it('puts a base64 input as decoded bytes and a text input unchanged', async () => {
    const bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0xff, 0xfe]);
    const s: JobSpec = {
      ...spec,
      inputs: [
        { path: 'run.py', content: 'print(1)' },
        { path: 'in/x.png', content: bytes.toString('base64'), encoding: 'base64' },
      ],
    };
    pc.files.set(outFile(jobId(s)), Buffer.from('PNGDATA'));
    const r = await runJob(deps(), s);
    assert.deepEqual(Buffer.from(pc.files.get(`tj-art/${r.id}/in/x.png`) as Uint8Array), bytes);
    assert.equal(
      Buffer.from(pc.files.get(`tj-art/${r.id}/run.py`) as Uint8Array).toString(),
      'print(1)',
    );
  });
});

describe('runner', () => {
  it('runs push, start, wait, pull', async () => {
    const r = await runJob(deps(), spec);
    assert.equal(r.exitCode, 0);
    assert.equal(readFileSync(join(root, r.id, 'out/result/a.png'), 'utf8'), 'PNGDATA');
    assert.deepEqual(readState(deps(), r.id), {
      pushed: true,
      started: true,
      exited: 0,
      pulled: true,
    });
    assert.ok(pc.files.has(`tj-art/${r.id}/run.py`));
  });

  it('wraps the job in the per-job lock, then the shared GPU-lane lock', async () => {
    const r = await runJob(deps(), spec);
    const argv = (pc.pueueArgv[0] ?? []).join(' ');
    assert.ok(argv.includes(`flock -o tj-art/${r.id}/lock sh -c`), argv);
    assert.ok(argv.includes(`exec flock -o "${GPU_LANE_LOCK}" sh -c "$0"`), argv);
    assert.equal(GPU_LANE_LOCK, '$HOME/.tj-gpu-lane.lock');
  });

  it('runs attached, with no nohup or setsid, when the PC has no pueue', async () => {
    pc.hasPueue = false;
    const lines: string[] = [];
    const r = await runJob({ ...deps(), out: (l) => lines.push(l) }, spec);
    assert.equal(r.exitCode, 0);
    assert.equal(pc.pueueArgv.length, 0);
    assert.equal(pc.directArgv.length, 1);
    const text = (pc.directArgv[0] ?? []).join(' ');
    assert.ok(!/nohup|setsid|&\s*$/.test(text), text);
    assert.ok(text.includes(`flock -o tj-art/${r.id}/lock sh -c`), text);
    assert.ok(text.includes(`exec flock -o "${GPU_LANE_LOCK}" sh -c "$0"`), text);
    assert.ok(text.includes(`tee tj-art/${r.id}/run.log`), text);
    assert.ok((pc.directOpts[0]?.timeoutMs ?? 0) >= 2 * 3600 * 1000 + LANE_MAX_HOLD_S * 1000);
    assert.ok(lines.includes('lane: attached (no pueue)'), lines.join('|'));
  });

  it('reports failure without a retry when the attached exec exits 255 with no exit file', async () => {
    pc.hasPueue = false;
    pc.attachedCode = 255;
    pc.jobExit = undefined;
    const r = await runJob(deps(), spec);
    assert.equal(r.exitCode, 2);
    assert.match(r.message, /attached run/);
    assert.equal(pc.directArgv.length, 1);
  });

  it('keeps the pueue add argv when pueue is present', async () => {
    const r = await runJob(deps(), spec);
    assert.equal(pc.directArgv.length, 0);
    const a = pc.pueueArgv[0] ?? [];
    assert.deepEqual(a.slice(0, 6), ['pueue', 'add', '--group', 'gpu', '--label', r.id]);
  });

  it('resumes after a crash without uploading again', async () => {
    pc.failStart = true;
    const first = await runJob(deps(), spec);
    assert.equal(first.exitCode, 94);
    assert.equal(readState(deps(), first.id).pushed, true);
    const puts = pc.calls.filter((c) => c === 'put').length;
    pc.failStart = false;
    const second = await runJob(deps(), spec);
    assert.equal(second.exitCode, 0);
    assert.equal(pc.calls.filter((c) => c === 'put').length, puts);
  });

  it('re-pulls after a hash mismatch, and fails after too many', async () => {
    pc.corruptGets = 1;
    assert.equal((await runJob(deps(), spec)).exitCode, 0);
    assert.equal(pc.calls.filter((c) => c === 'get').length, 2);
    rmSync(root, { recursive: true });
    pc.corruptGets = 99;
    const bad = await runJob(deps(), spec);
    assert.equal(bad.exitCode, 2);
    assert.equal(existsSync(join(root, bad.id, 'out/result/a.png')), false);
  });

  it('gives 124 when the job never finishes', async () => {
    pc.jobExit = undefined;
    const t0 = clock;
    const r = await runJob(deps({ timeouts: { runMs: 20_000, pollMs: 5_000 } }), spec);
    assert.equal(r.exitCode, 124);
    // The deadline covers the longest QA hold on top of the run time.
    assert.ok(clock - t0 >= 20_000 + LANE_MAX_HOLD_S * 1000);
    assert.equal(readState(deps(), r.id).exited, null);
  });

  it('reports a failing job as 2 and does not pull', async () => {
    pc.jobExit = 3;
    const r = await runJob(deps(), spec);
    assert.equal(r.exitCode, 2);
    assert.equal(pc.calls.includes('get'), false);
  });
});

describe('queue and drain', () => {
  it('queues when unreachable and drains later, once', async () => {
    pc.up = false;
    const q = await submit(deps(), spec);
    assert.equal(q.queued, true);
    assert.equal(q.exitCode, 0);
    const qdir = join(root, 'queue');
    assert.deepEqual(readdirSync(qdir), [`${q.id}.json`]);
    assert.doesNotMatch(readFileSync(join(qdir, `${q.id}.json`), 'utf8'), /\/Users|\/home/);

    const still = await drain(deps());
    assert.equal(still.exitCode, 94);
    assert.deepEqual(still.left, [q.id]);

    pc.up = true;
    const done = await drain(deps());
    assert.deepEqual(done.ran, [q.id]);
    assert.equal(readdirSync(qdir).length, 0);
    const puts = pc.calls.filter((c) => c === 'put').length;
    assert.deepEqual((await drain(deps())).ran, []);
    assert.equal(pc.calls.filter((c) => c === 'put').length, puts);
  });

  it('expires old queue entries', async () => {
    pc.up = false;
    const q = await submit(deps(), spec);
    clock += 8 * 24 * 3600 * 1000;
    pc.up = true;
    const r = await drain(deps());
    assert.deepEqual(r.expired, [q.id]);
    assert.equal(r.ran.length, 0);
  });
});

describe('cli', () => {
  it('run and drain verbs work through the mock', async () => {
    const lines: string[] = [];
    const file = join(root, 'spec.json');
    writeFileSync(file, JSON.stringify(spec));
    const env = { TJ_GPU_HOST: 'fake-alias', TJ_GPU_DISTRO: 'fake-distro', TJ_GPU_MODE: 'direct' };
    const base = {
      env,
      out: (l: string) => lines.push(l),
      makeTransport: () => pc,
      stateRoot: root,
      sleep: async () => {},
    };
    assert.equal(await runCli(['run', file], base), 0);
    assert.equal(await runCli(['drain'], base), 0);
    assert.ok(lines.some((l) => l.startsWith('drain:')));
    assert.equal(await runCli(['run'], base), 99);
  });
});
