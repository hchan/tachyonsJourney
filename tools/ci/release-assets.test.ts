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

function run(files: string[], rows: Record<string, string>, makeDist = true) {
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
  const table = Object.entries(rows).map(([f, s]) => `| \`${f}\` | src | a | l | ${s} |`);
  writeFileSync(lic, ['| File | Source | Author | Licence | Status |', '|---|---|---|---|---|', ...table].join('\n'));
  const r = spawnSync(process.execPath, [script, dist, lic], { encoding: 'utf8' });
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
  it('exits 1 for a file without a row', () => {
    const r = run(['img/a.png', 'img/b.png'], { 'img/a.png': 'cleared' });
    assert.equal(r.code, 1);
    assert.match(r.out, /img\/b\.png/);
  });
  it('exits 2 when dist is missing', () => {
    assert.equal(run([], {}, false).code, 2);
  });
});
