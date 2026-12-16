import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

const script = join(import.meta.dirname, 'release-todo.ts');
const base = join(homedir(), '.scratch');
let tmp = '';

before(() => {
  mkdirSync(base, { recursive: true });
  tmp = mkdtempSync(join(base, 'release-todo-'));
});
after(() => rmSync(tmp, { recursive: true, force: true }));

function run(files: Record<string, string>) {
  const dist = mkdtempSync(join(tmp, 'd-'));
  for (const [f, text] of Object.entries(files)) {
    mkdirSync(join(dist, f, '..'), { recursive: true });
    writeFileSync(join(dist, f), text);
  }
  return spawnSync(process.execPath, [script, dist], { encoding: 'utf8' });
}

describe('release-todo', () => {
  it('passes on a clean folder', () => {
    assert.equal(run({ 'index.html': '<p>hi</p>', 'a/b.js': 'TODO(me)' }).status, 0);
  });
  it('fails and lists a file with a planted TODO(owner)', () => {
    const r = run({ 'index.html': 'ok', 'sub/privacy.html': '<p>TODO(owner): x</p>' });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /sub\/privacy\.html/);
  });
  it('exits 2 when the folder is missing', () => {
    assert.equal(spawnSync(process.execPath, [script, join(tmp, 'nope')]).status, 2);
  });
  it('exits 2 when the path is a file', () => {
    const f = join(tmp, 'plain.txt');
    writeFileSync(f, 'x');
    const r = spawnSync(process.execPath, [script, f], { encoding: 'utf8' });
    assert.equal(r.status, 2);
    assert.doesNotMatch(r.stderr, /ENOTDIR/);
  });
  it('skips a dangling symlink quietly', () => {
    const dist = mkdtempSync(join(tmp, 'l-'));
    writeFileSync(join(dist, 'ok.html'), 'ok');
    symlinkSync(join(dist, 'gone'), join(dist, 'dangling'));
    const r = spawnSync(process.execPath, [script, dist], { encoding: 'utf8' });
    assert.equal(r.status, 0);
    assert.doesNotMatch(r.stderr, /ENOENT/);
  });
});
