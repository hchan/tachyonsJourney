import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, describe, it } from 'node:test';

const script = join(import.meta.dirname, 'art-provenance.ts');
const repo = join(import.meta.dirname, '..', '..');
const asset = '3d/props/acorn.glb';
const bytes = Buffer.from('glb-bytes');
const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');
const base = join(homedir(), '.scratch');
let tmp = '';

before(() => {
  mkdirSync(base, { recursive: true });
  tmp = mkdtempSync(join(base, 'art-provenance-'));
});
after(() => rmSync(tmp, { recursive: true, force: true }));

type Obj = Record<string, unknown>;
const stage = (over: Obj = {}): Obj => ({
  stage: 'concept',
  tool: 'diffusers',
  model: 'stabilityai/stable-diffusion-xl-base-1.0',
  revision: 'abc123',
  licence: 'CreativeML Open RAIL++-M',
  licenceUrl: 'https://example.org/licence',
  checked: '2026-11-30',
  ...over,
});
const manifest = (over: Obj = {}): Obj => ({
  asset,
  sha256: sha(bytes),
  tier: 'prop',
  stages: [stage()],
  prompt: 'a friendly acorn',
  negativePrompt: 'text',
  seeds: [1],
  conceptSha256: sha('concept'),
  approvedBy: 'owner',
  approvedOn: '2026-11-30',
  ...over,
});

function run(m: Obj | null) {
  const d = mkdtempSync(join(tmp, 'c-'));
  const f = join(d, 'public', 'assets', asset);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, bytes);
  if (m) {
    const mf = join(d, 'art', 'provenance', `${asset}.json`);
    mkdirSync(dirname(mf), { recursive: true });
    writeFileSync(mf, JSON.stringify(m));
  }
  const r = spawnSync(process.execPath, [script, d], { encoding: 'utf8' });
  return { code: r.status, err: r.stderr };
}

describe('art-provenance', () => {
  it('still runs when launched through a symlink (T-1375)', () => {
    const link = join(mkdtempSync(join(tmp, 'l-')), 'art-provenance.ts');
    symlinkSync(script, link);
    const r = spawnSync(process.execPath, [link, 'a', 'b'], { encoding: 'utf8' });
    assert.equal(r.status, 2);
    assert.match(r.stderr, /usage/);
  });
  it('passes a valid manifest', () => {
    const r = run(manifest());
    assert.equal(r.code, 0, r.err);
  });
  it('fails a missing manifest', () => {
    const r = run(null);
    assert.equal(r.code, 1);
    assert.match(r.err, /missing manifest/);
  });
  it('fails a sha256 mismatch', () => {
    const r = run(manifest({ sha256: sha('other') }));
    assert.equal(r.code, 1);
    assert.match(r.err, /sha256 mismatch/);
  });
  it('fails a model not on the allow-list', () => {
    const r = run(manifest({ stages: [stage({ model: 'someone/random-model' })] }));
    assert.equal(r.code, 1);
    assert.match(r.err, /not on the allow-list/);
  });
  it('fails a licence that does not match the allow-list', () => {
    const r = run(manifest({ stages: [stage({ licence: 'MIT' })] }));
    assert.equal(r.code, 1);
    assert.match(r.err, /does not match/);
  });
  it('fails FLUX.1-dev', () => {
    const r = run(manifest({ stages: [stage({ model: 'black-forest-labs/FLUX.1-dev', licence: 'Apache-2.0' })] }));
    assert.equal(r.code, 1);
    assert.match(r.err, /denied/);
  });
  it('fails an empty approvedBy', () => {
    const r = run(manifest({ approvedBy: '' }));
    assert.equal(r.code, 1);
    assert.match(r.err, /approvedBy/);
  });
  it('fails a manifest holding a local path', () => {
    const r = run(manifest({ prompt: 'see /Users/someone/file' }));
    assert.equal(r.code, 1);
  });
  it('passes over the real repo', () => {
    const r = spawnSync(process.execPath, [script, repo], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
  });
});
