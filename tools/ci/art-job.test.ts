import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { buildJob, runArtCli } from './art-job.ts';
import { MockTransport } from '../gpu/transport-mock.ts';
import { jobId, sha256Hex } from '../gpu/job.ts';

const REV = 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678';
const sdxl = { id: 'sdxl-base-1.0', revision: REV };
const FAKE = {
  TJ_GPU_HOST: 'fakealias-xyz',
  TJ_GPU_DISTRO: 'FakeDistro-xyz',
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
    for (const v of Object.values(FAKE)) assert.ok(!text.includes(v));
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
    for (const v of Object.values(FAKE)) assert.ok(!text.includes(v), `leaked ${v}`);
    assert.equal(typeof code, 'number');
  });
});
