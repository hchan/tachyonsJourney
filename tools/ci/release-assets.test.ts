import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

const script = join(import.meta.dirname, 'release-assets.ts');
const base = join(homedir(), '.scratch');
let tmp = '';

before(() => {
  mkdirSync(base, { recursive: true });
  tmp = mkdtempSync(join(base, 'release-assets-'));
});
after(() => rmSync(tmp, { recursive: true, force: true }));

function run(files: string[], rows: Record<string, string>, makeDist = true, source = 'src', prov: string[] = []) {
  const d = mkdtempSync(join(tmp, 'c-'));
  const dist = join(d, 'dist');
  if (makeDist) {
    mkdirSync(join(dist, 'assets'), { recursive: true });
    for (const f of [...files, 'index-abc123.js']) {
      mkdirSync(join(dist, 'assets', f, '..'), { recursive: true });
      writeFileSync(join(dist, 'assets', f), 'x');
    }
  }
  const lic = join(d, 'LICENSES.md');
  const table = Object.entries(rows).map(([f, s]) => `| \`${f}\` | ${source} | a | l | ${s} |`);
  writeFileSync(lic, ['| File | Source | Author | Licence | Status |', '|---|---|---|---|---|', ...table].join('\n'));
  const pd = join(d, 'prov');
  for (const f of prov) {
    mkdirSync(join(pd, f, '..'), { recursive: true });
    writeFileSync(join(pd, `${f}.json`), '{}');
  }
  const r = spawnSync(process.execPath, [script, dist, lic, pd], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}

describe('release-assets', () => {
  it('exits 0 when every shipped file is cleared (Vite js is ignored)', () => {
    assert.equal(run(['img/a.png'], { 'img/a.png': 'cleared' }).code, 0);
  });
  it('exits 1 and names an UNKNOWN file', () => {
    const r = run(['fonts/x.ttf'], { 'fonts/x.ttf': 'UNKNOWN' });
    assert.equal(r.code, 1);
    assert.match(r.out, /fonts\/x\.ttf/);
  });
  it('exits 1 for owner-made-unconfirmed', () => {
    assert.equal(run(['img/a.png'], { 'img/a.png': 'owner-made-unconfirmed' }).code, 1);
  });
  it('exits 0 for a shipped owner-made file', () => {
    assert.equal(run(['img/a.png'], { 'img/a.png': 'owner-made' }).code, 0);
  });
  it('exits 1 for a blocked file and names it', () => {
    const r = run(['img/a.png'], { 'img/a.png': 'blocked' });
    assert.equal(r.code, 1);
    assert.match(r.out, /img\/a\.png/);
    assert.match(r.out, /blocked/);
    assert.doesNotMatch(r.out, /bad status/);
  });
  it('matches status case-insensitively: Owner-Made passes, BLOCKED fails with the blocked message', () => {
    assert.equal(run(['img/a.png'], { 'img/a.png': 'Owner-Made' }).code, 0);
    const r = run(['img/a.png'], { 'img/a.png': 'BLOCKED' });
    assert.equal(r.code, 1);
    assert.match(r.out, /img\/a\.png: status is blocked and can never ship/);
  });
  it('exits 1 for a blocked row even when the file is not shipped', () => {
    const r = run([], { 'img/z.png': 'blocked' });
    assert.equal(r.code, 1);
    assert.match(r.out, /img\/z\.png/);
  });
  it('exits 1 for a file without a row', () => {
    const r = run(['img/a.png', 'img/b.png'], { 'img/a.png': 'cleared' });
    assert.equal(r.code, 1);
    assert.match(r.out, /img\/b\.png/);
  });
  it('exits 2 when dist is missing', () => {
    assert.equal(run([], {}, false).code, 2);
  });
  it('exits 1 for a status outside the allowed list', () => {
    const r = run(['img/a.png'], { 'img/a.png': 'probably-fine' });
    assert.equal(r.code, 1);
    assert.match(r.out, /bad status/);
  });
  it('exits 1 for a 3d row with no provenance file', () => {
    const r = run(['3d/a.glb'], { '3d/a.glb': 'cleared' }, true, 'AI-generated; prompt p1');
    assert.equal(r.code, 1);
    assert.match(r.out, /no provenance file/);
  });
  it('exits 1 for a 3d row with no prompt id', () => {
    const r = run(['3d/a.glb'], { '3d/a.glb': 'cleared' }, true, 'AI-generated', ['3d/a.glb']);
    assert.equal(r.code, 1);
    assert.match(r.out, /no prompt id/);
  });
  it('exits 0 for a cleared 3d row with prompt id and provenance', () => {
    assert.equal(run(['3d/a.glb'], { '3d/a.glb': 'cleared' }, true, 'AI-generated; prompt p1', ['3d/a.glb']).code, 0);
  });
});
