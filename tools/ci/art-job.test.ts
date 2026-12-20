import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { buildJob, loadStageScripts, runArtCli } from './art-job.ts';
import { commandLine, runJob } from '../gpu/runner.ts';
import { validateSpec } from '../gpu/job.ts';
import { MockTransport } from '../gpu/transport-mock.ts';
import { jobId, sha256Hex } from '../gpu/job.ts';

const REV = 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678';
const sdxl = { id: 'sdxl-base-1.0', revision: REV };
const FAKE = {
  TJ_GPU_HOST: 'fakealias-xyz',
  TJ_GPU_DISTRO: 'FakeDistro-xyz',
  // TJ_GPU_MODE is a real, common word: not leak-checked (stage scripts may contain it).
  TJ_GPU_MODE: 'direct',
};

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'art-job-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('buildJob', () => {
  it('builds a concept job with pinned models, seeds and input hashes', () => {
    const spec = buildJob({
      stage: 'concept',
      prompt: 'a friendly acorn',
      seeds: [7],
      inputs: [{ path: 'ref.txt', content: 'hello' }],
      models: [sdxl],
    });
    const job = JSON.parse(spec.inputs.find((i) => i.path === 'job.json')?.content ?? '{}');
    assert.deepEqual(job.seeds, [7]);
    assert.deepEqual(job.models, [sdxl]);
    assert.equal(job.inputs[0].sha256, sha256Hex(Buffer.from('hello')));
    assert.equal(jobId(spec), jobId(structuredClone(spec)));
  });
  it('refuses an unknown stage, a denied model and an unpinned revision', () => {
    assert.throws(() => buildJob({ stage: 'upscale', inputs: [], models: [] }), /unknown stage/);
    assert.throws(
      () =>
        buildJob({
          stage: 'concept',
          prompt: 'x',
          inputs: [],
          models: [{ id: 'flux-1-dev', revision: REV }],
        }),
      /denied/,
    );
    assert.throws(
      () =>
        buildJob({
          stage: 'concept',
          prompt: 'x',
          inputs: [],
          models: [{ id: 'sdxl-base-1.0', revision: 'main' }],
        }),
      /pinned/,
    );
  });
  it('allows the three models only on their own stage', () => {
    buildJob({ stage: 'cutout', inputs: [], models: [{ id: 'rembg-u2net', revision: REV }] });
    buildJob({ stage: 'mesh', inputs: [], models: [{ id: 'triposr', revision: REV }] });
    assert.throws(() => buildJob({ stage: 'mesh', inputs: [], models: [sdxl] }), /not used/);
    buildJob({ stage: 'cleanup', inputs: [], models: [] });
  });
});

describe('binary inputs (T-1694)', () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0xff, 0xfe, 0x80]);
  it('sends a PNG as a base64 input with a raw-bytes sha256', async () => {
    const f = join(dir, 'pick.png');
    writeFileSync(f, png);
    writeFileSync(join(dir, 'note.txt'), 'hello');
    const lines: string[] = [];
    const code = await runArtCli(
      [
        '--stage',
        'cutout',
        '--model',
        `rembg-u2net:${REV}`,
        '--input',
        f,
        '--input',
        join(dir, 'note.txt'),
        '--dry-run',
      ],
      { env: FAKE, out: (l) => lines.push(l) },
    );
    assert.equal(code, 0);
    const spec = JSON.parse(lines.join('\n').split('\n')[1] ?? '');
    const inp = spec.inputs.find((i: { path: string }) => i.path === 'in/pick.png');
    assert.equal(inp.encoding, 'base64');
    assert.deepEqual(Buffer.from(inp.content, 'base64'), png);
    const job = JSON.parse(
      spec.inputs.find((i: { path: string }) => i.path === 'job.json').content,
    );
    assert.equal(
      job.inputs.find((i: { path: string }) => i.path === 'in/pick.png').sha256,
      sha256Hex(png),
    );
    const txt = spec.inputs.find((i: { path: string }) => i.path === 'in/note.txt');
    assert.equal(txt.encoding, undefined);
    assert.equal(txt.content, 'hello');
  });
  it('refuses an input over 16 MiB with exit 2', async () => {
    const f = join(dir, 'big.bin');
    writeFileSync(f, Buffer.alloc(16 * 1024 * 1024 + 1, 0));
    const lines: string[] = [];
    const code = await runArtCli(['--stage', 'cleanup', '--input', f, '--dry-run'], {
      env: FAKE,
      out: (l) => lines.push(l),
    });
    assert.equal(code, 2);
    assert.match(lines.join('\n'), /16 MiB/);
  });
});

describe('stage scripts and the venv python', () => {
  const spec = buildJob({
    stage: 'concept',
    prompt: 'an acorn',
    seeds: [1, 2, 3],
    inputs: [],
    models: [sdxl],
  });
  it('uploads tools/gpu/stages/*.py with sha256s in job.json', () => {
    const up = spec.inputs.filter((i) => i.path.startsWith('stages/'));
    assert.ok(up.some((i) => i.path === 'stages/concept.py'));
    assert.ok(up.some((i) => i.path === 'stages/_manifest.py'));
    assert.ok(!up.some((i) => i.path.includes('test_')));
    assert.deepEqual(
      up.map((i) => i.path),
      loadStageScripts().map((i) => i.path),
    );
    const job = JSON.parse(spec.inputs.find((i) => i.path === 'job.json')?.content ?? '{}');
    for (const u of up)
      assert.equal(
        job.stages.find((s: { path: string }) => s.path === u.path).sha256,
        sha256Hex(Buffer.from(u.content)),
      );
  });
  it('runs with the venv python -I and HF_HOME, and still refuses $, .. and absolute paths', () => {
    assert.equal(spec.python, 'art-venv');
    const line = commandLine(spec);
    assert.ok(
      line.startsWith('HF_HOME="$HOME/tj-art/hf" "$HOME/tj-art/venv/bin/python" -I '),
      line,
    );
    assert.ok(line.includes("'stages/concept.py'"));
    for (const c of ['$HOME/x.py', '../x.py', '/usr/bin/python.py'])
      assert.throws(() => validateSpec({ ...spec, command: [c] }), /job/);
    assert.throws(() => validateSpec({ ...spec, env: ['PATH' as 'HF_HOME'] }), /env/);
    assert.throws(() => validateSpec({ ...spec, python: '/bin/python3' as 'art-venv' }), /python/);
  });
  it('fetches the manifest and extra seed images', () => {
    assert.deepEqual(spec.outputs, [
      'out/concept.png',
      'out/concept.manifest.json',
      'out/concept-1.png',
      'out/concept-2.png',
    ]);
  });
  it('end to end on the mock: stage out/ files are what pull() fetches', async () => {
    class Pc extends MockTransport {
      override async exec(argv: readonly string[]) {
        const f = this.files.get(argv[1] ?? '');
        if (argv[0] === 'cat')
          return f
            ? { code: 0, stdout: Buffer.from(f).toString(), stderr: '' }
            : { code: 1, stdout: '', stderr: '' };
        if (argv[0] === 'sha256sum' && f)
          return { code: 0, stdout: `${sha256Hex(f)}  ${argv[1]}\n`, stderr: '' };
        return { code: 0, stdout: '', stderr: '' };
      }
    }
    const mock = new Pc();
    const dirR = `tj-art/${jobId(spec)}`;
    for (const o of spec.outputs) mock.files.set(`${dirR}/${o}`, Buffer.from(`data ${o}`));
    mock.files.set(`${dirR}/exit`, Buffer.from('0\n'));
    const r = await runJob(
      { transport: mock, cfg: { mode: 'direct' }, stateRoot: dir, sleep: async () => {} },
      spec,
    );
    assert.equal(r.exitCode, 0, r.message);
    for (const o of spec.outputs)
      assert.equal(readFileSync(join(dir, r.id, o), 'utf8'), `data ${o}`);
    assert.ok(mock.files.has(`${dirR}/stages/concept.py`));
    assert.ok(mock.files.has(`${dirR}/job.json`));
  });
});

describe('runArtCli', () => {
  it('exits 2 for an unknown stage', async () => {
    const lines: string[] = [];
    const code = await runArtCli(['--stage', 'bogus', '--dry-run'], {
      env: {},
      out: (l) => lines.push(l),
    });
    assert.equal(code, 2);
  });
  it('--dry-run prints the spec and never touches config or transport', async () => {
    const lines: string[] = [];
    const code = await runArtCli(
      [
        '--stage',
        'concept',
        '--prompt',
        'an acorn',
        '--model',
        `sdxl-base-1.0:${REV}`,
        '--dry-run',
      ],
      {
        env: FAKE,
        out: (l) => lines.push(l),
        makeTransport: () => {
          throw new Error('no transport in dry run');
        },
      },
    );
    assert.equal(code, 0);
    const text = lines.join('\n');
    assert.match(text, /^concept-[0-9a-f]{12}/);
    for (const v of [FAKE.TJ_GPU_HOST, FAKE.TJ_GPU_DISTRO]) assert.ok(!text.includes(v));
  });
  it('a submit through the mock transport leaks no TJ_GPU value', async () => {
    const f = join(dir, 'ref.txt');
    writeFileSync(f, 'hello');
    const mock = new MockTransport();
    const lines: string[] = [];
    const code = await runArtCli(['--stage', 'cleanup', '--input', f], {
      env: FAKE,
      out: (l) => lines.push(l),
      makeTransport: () => mock,
      stateRoot: join(dir, 'state'),
    });
    assert.ok(mock.calls.length > 0);
    const text = lines.join('\n') + JSON.stringify(mock.calls);
    for (const v of [FAKE.TJ_GPU_HOST, FAKE.TJ_GPU_DISTRO])
      assert.ok(!text.includes(v), `leaked ${v}`);
    assert.equal(typeof code, 'number');
  });
});

describe('art-job launched through a symlink (T-1380)', () => {
  it('still runs and prints usage', () => {
    const base = join(homedir(), '.scratch');
    mkdirSync(base, { recursive: true });
    const dir = mkdtempSync(join(base, 'art-job-link-'));
    try {
      const link = join(dir, 'art-job.ts');
      symlinkSync(join(import.meta.dirname, 'art-job.ts'), link);
      const r = spawnSync(process.execPath, [link], {
        encoding: 'utf8',
        env: { PATH: process.env['PATH'] ?? '' },
      });
      assert.equal(r.status, 2);
      assert.match(r.stdout, /usage/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
