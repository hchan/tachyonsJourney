import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

const base = join(homedir(), '.scratch');
let tmp = '';
before(() => {
  mkdirSync(base, { recursive: true });
  tmp = mkdtempSync(join(base, 'dist-refs-'));
});
after(() => rmSync(tmp, { recursive: true, force: true }));

const script = join(import.meta.dirname, 'dist-refs.ts');
const run = (dir: string, b = '/repo/') =>
  spawnSync(process.execPath, [script, dir, b], { encoding: 'utf8' });

const fixture = (name: string, files: Record<string, string>): string => {
  const dir = join(tmp, name);
  for (const [f, body] of Object.entries(files)) {
    const p = join(dir, f);
    mkdirSync(join(p, '..'), { recursive: true });
    writeFileSync(p, body);
  }
  return dir;
};

describe('dist-refs', () => {
  it('exits 0 for a good fixture', () => {
    const d = fixture('good', {
      'index.html':
        '<link href="/repo/assets/a.css"><script src="/repo/assets/a.js"></script><img src="data:image/png;base64,AA"><a href="/repo/privacy.html">p</a>',
      'privacy.html': '<a href="/repo/">home</a>',
      'assets/a.css': '',
      'assets/a.js': '',
    });
    assert.equal(run(d).status, 0);
  });
  it('exits 1 for a path outside the base', () => {
    const d = fixture('badbase', {
      'index.html': '<script src="/assets/a.js"></script>',
      'assets/a.js': '',
    });
    const r = run(d);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /\/assets\/a\.js/);
  });
  it('exits 1 for a missing file', () => {
    const d = fixture('missing', { 'index.html': '<script src="/repo/assets/gone.js"></script>' });
    assert.equal(run(d).status, 1);
  });
  it('exits 1 for a bad ref in privacy.html', () => {
    const d = fixture('privacy', { 'index.html': '', 'privacy.html': '<a href="/x.css">x</a>' });
    assert.equal(run(d).status, 1);
  });
  it('exits 2 when dist is missing', () => {
    assert.equal(run(join(tmp, 'nope')).status, 2);
  });
});
