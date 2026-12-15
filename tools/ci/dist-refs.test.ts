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
  it('accepts the real relative links (privacy.html and ./)', () => {
    const d = fixture('rel', {
      'index.html': '<a href="privacy.html">p</a><script src="/repo/assets/a.js"></script>',
      'privacy.html': '<a href="./">home</a><a href="index.html#x">i</a>',
      'assets/a.js': '',
    });
    const r = run(d);
    assert.equal(r.status, 0, r.stderr);
  });
  it('rejects a relative link that escapes the base', () => {
    const d = fixture('escape', { 'index.html': '<a href="../x.html">x</a>', 'x.html': '' });
    assert.equal(run(d).status, 1);
  });
  it('rejects a missing relative file', () => {
    const d = fixture('relmiss', { 'index.html': '<a href="nope.html">x</a>' });
    assert.equal(run(d).status, 1);
  });
  it('resolves relative to a nested page and walks nested folders', () => {
    const ok = fixture('nested', {
      'index.html': '',
      'docs/a.html': '<a href="b.html">b</a><a href="../">up</a>',
      'docs/b.html': '',
    });
    assert.equal(run(ok).status, 0);
    const bad = fixture('nestedbad', { 'index.html': '', 'docs/a.html': '<a href="/x.css">x</a>' });
    assert.equal(run(bad).status, 1);
  });
  it('treats trailing-slash paths as index.html', () => {
    const d = fixture('slash', { 'index.html': '', 'docs/index.html': '<a href="/repo/docs/">d</a>' });
    assert.equal(run(d).status, 0);
    const bad = fixture('slashbad', { 'index.html': '<a href="/repo/docs/">d</a>', 'docs/x.html': '' });
    assert.equal(run(bad).status, 1);
  });
  it('parses srcset as a comma list', () => {
    const ok = fixture('srcset', {
      'index.html': '<img srcset="/repo/a.png 1x, /repo/b.png 2x">',
      'a.png': '',
      'b.png': '',
    });
    assert.equal(run(ok).status, 0);
    const bad = fixture('srcsetbad', { 'index.html': '<img srcset="/repo/a.png 1x, /repo/b.png 2x">', 'a.png': '' });
    assert.equal(run(bad).status, 1);
  });
  it('ignores data-src and xlink:href, and script/style bodies', () => {
    const d = fixture('ignore', {
      'index.html':
        '<div data-src="/nowhere.js"></div><use xlink:href="/nowhere.svg"/><script>var s=\'<a href="/nowhere">\';</script><style>a{background:url(x)} /* href="/n" */</style>',
    });
    assert.equal(run(d).status, 0);
  });
  it('allows mailto and tel, explains external urls', () => {
    const ok = fixture('mail', { 'index.html': '<a href="mailto:a@b.c">m</a><a href="tel:123">t</a>' });
    assert.equal(run(ok).status, 0);
    const bad = fixture('ext', { 'index.html': '<a href="https://example.com/x">e</a><a href="//cdn.x/y.js">c</a>' });
    const r = run(bad);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /external URL/);
    assert.equal(r.stderr.match(/external URL/g)?.length, 2);
  });
  it('decodes percent-encoded paths', () => {
    const d = fixture('pct', { 'index.html': '<a href="a%20b.html">x</a>', 'a b.html': '' });
    assert.equal(run(d).status, 0);
  });
  it('rejects a base not starting and ending with /', () => {
    const d = fixture('badb', { 'index.html': '' });
    assert.equal(run(d, 'repo').status, 2);
    assert.equal(run(d, '/repo').status, 2);
  });
  it('honours <base href>', () => {
    const d = fixture('basetag', {
      'index.html': '<base href="/repo/sub/"><a href="p.html">p</a>',
      'sub/p.html': '',
    });
    assert.equal(run(d).status, 0);
  });
});
