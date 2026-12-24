import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import { randomBytes } from 'node:crypto';
import { classify, measure, measureNonJs } from './size-check.ts';

const base = join(homedir(), '.scratch');
mkdirSync(base, { recursive: true });
const made: string[] = [];
function fakeDist(files: Record<string, Buffer>): string {
  const dist = mkdtempSync(join(base, 'size-check-'));
  made.push(dist);
  mkdirSync(join(dist, 'assets'));
  for (const [n, b] of Object.entries(files)) {
    mkdirSync(dirname(join(dist, 'assets', n)), { recursive: true });
    writeFileSync(join(dist, 'assets', n), b);
  }
  return dist;
}
after(() => {
  for (const d of made) rmSync(d, { recursive: true, force: true });
});
const run = (dist: string) =>
  spawnSync(process.execPath, [join(import.meta.dirname, 'size-check.ts'), dist], {
    encoding: 'utf8',
  });

describe('size-check', () => {
  it('still runs when launched through a symlink (T-1371)', () => {
    const dist = fakeDist({});
    const link = join(mkdtempSync(join(base, 'size-link-')), 'size-check.ts');
    made.push(dirname(link));
    symlinkSync(join(import.meta.dirname, 'size-check.ts'), link);
    const r = spawnSync(process.execPath, [link, dist], { encoding: 'utf8' });
    assert.equal(r.status, 2);
    assert.match(r.stderr, /no JS chunks/);
  });

  it('classifies chunks', () => {
    assert.equal(classify('index-abc.js'), 'entry');
    assert.equal(classify('story-abc.js'), 'story');
    assert.equal(classify('three.module-abc.js'), 'three');
    assert.equal(classify('DodgeGame-abc.js'), 'lazy');
    assert.equal(classify('phaser-abc.js'), 'phaser');
    assert.equal(classify('three-abc.js'), 'three');
    assert.equal(classify('three-extras-abc.js'), 'three-extras');
  });

  it('prints a table', () => {
    const r = run(
      fakeDist({ 'index-a.js': Buffer.from('x'.repeat(1000)), 'DodgeGame-a.js': Buffer.from('y') }),
    );
    assert.equal(r.status, 0);
    assert.match(r.stdout, /index-a\.js/);
  });

  it('has no size limit for code or other assets (T-1879)', () => {
    // random bytes do not compress, so gzip size is about the raw size
    const big = randomBytes(1_000_000);
    const r = run(
      fakeDist({
        'index-a.js': big,
        'story-a.js': big,
        'three-extras-a.js': big,
        'DodgeGame-a.js': big,
        'img/big.png': big,
      }),
    );
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stderr, '');
    assert.match(r.stdout, /entry\s+index-a\.js/);
    assert.match(r.stdout, /non-js\s+1 files/);
  });

  it('prints a row for non-JS assets, .glb left out (T-1246)', () => {
    const dist = fakeDist({ 'index-a.js': Buffer.from('x') });
    writeFileSync(join(dist, 'assets', 'a.png'), randomBytes(1000));
    writeFileSync(join(dist, 'assets', 'huge.glb'), randomBytes(5000)); // glb-budget's job
    const r = run(dist);
    assert.equal(r.status, 0);
    assert.match(r.stdout, /non-js\s+1 files/);
  });

  it('measures .MJS and subfolder JS as chunks (T-1254)', () => {
    for (const name of ['a.MJS', 'sub/x.js']) {
      const dist = fakeDist({ 'index-a.js': Buffer.from('x'), [name]: Buffer.from('y') });
      assert.ok(measure(dist).some((r) => r.file === name), name);
    }
  });

  it('ignores .map in both measures and does not count .mjs as non-js (T-1254)', () => {
    const plain = fakeDist({ 'index-a.js': Buffer.from('x'), 'b.mjs': Buffer.from('y') });
    const withMap = fakeDist({
      'index-a.js': Buffer.from('x'),
      'b.mjs': Buffer.from('y'),
      'index-a.js.map': randomBytes(5000),
    });
    assert.deepEqual(measure(withMap).map((r) => r.gzip), measure(plain).map((r) => r.gzip));
    assert.equal(measureNonJs(withMap).raw, 0);
    assert.equal(measureNonJs(withMap).files, 0);
    assert.equal(run(withMap).status, 0);
  });

  it('exits 2 when there is no dist', () => {
    const dist = mkdtempSync(join(base, 'size-check-'));
    made.push(dist);
    assert.equal(run(dist).status, 2);
  });
});

describe('vite story group (T-0612)', () => {
  const src = readFileSync(join(import.meta.dirname, '..', '..', 'vite.config.ts'), 'utf8');
  const m = /name: 'story',\s*test: (\/.*\/),/.exec(src);
  it('keeps panel-only data out of the startup story chunk', () => {
    assert.ok(m, 'story group found');
    const re = new RegExp((m[1] ?? '').slice(1, -1));
    assert.ok(re.test('/x/src/story/winLines.ts'));
    assert.ok(re.test('/x/src/story/chapters/ch01-she-said-yes.ts'));
    for (const f of ['glossary', 'discoveries', 'cosmicCalendar']) {
      assert.ok(!re.test(`/x/src/story/${f}.ts`), f);
    }
  });
});
