import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import { randomBytes } from 'node:crypto';
import { BUDGETS, NON_JS_BUDGET, classify, measure, measureNonJs } from './size-check.ts';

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
    assert.equal(classify('three.module-abc.js'), 'three');
    assert.equal(classify('DodgeGame-abc.js'), 'lazy');
    assert.equal(classify('phaser-abc.js'), 'phaser');
    assert.equal(classify('three-abc.js'), 'three');
    assert.equal(classify('three-extras-abc.js'), 'three-extras');
  });

  it('gives three-extras its own budget and fails a three-extras chunk that holds core', () => {
    assert.ok(BUDGETS['three-extras'] < BUDGETS.three);
    assert.notEqual(BUDGETS['three-extras'], BUDGETS.lazy);
    // incompressible bytes standing in for all of three landing in the extras chunk (T-0427 revert)
    const dist = fakeDist({ 'three-extras-a.js': randomBytes(BUDGETS['three-extras'] + 5000) });
    const r = run(dist);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /OVER three-extras three-extras-a\.js/);
  });

  it('gives the startup story chunk its own budget (T-0552)', () => {
    assert.equal(classify('story-abc.js'), 'story');
    assert.ok(BUDGETS.story < BUDGETS.lazy);
    const r = run(fakeDist({ 'story-a.js': randomBytes(BUDGETS.story + 5000) }));
    assert.equal(r.status, 1);
    assert.match(r.stdout, /OVER story\s+story-a\.js/);
  });

  it('passes a dist under budget and prints a table', () => {
    const r = run(
      fakeDist({ 'index-a.js': Buffer.from('x'.repeat(1000)), 'DodgeGame-a.js': Buffer.from('y') }),
    );
    assert.equal(r.status, 0);
    assert.match(r.stdout, /index-a\.js/);
  });

  it('fails a dist over budget', () => {
    // random bytes do not compress, so gzip size is about the raw size
    const dist = fakeDist({ 'index-a.js': randomBytes(BUDGETS.entry + 5000) });
    assert.equal(measure(dist)[0]?.ok, false);
    const r = run(dist);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /OVER/);
  });

  it('fails a dist whose non-JS assets are over the raw budget (T-1246)', () => {
    const dist = fakeDist({ 'index-a.js': Buffer.from('x') });
    mkdirSync(join(dist, 'assets', 'img'));
    writeFileSync(join(dist, 'assets', 'img', 'big.png'), randomBytes(NON_JS_BUDGET + 1000));
    writeFileSync(join(dist, 'assets', 'huge.glb'), randomBytes(NON_JS_BUDGET * 2)); // glb-budget's job
    const r = run(dist);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /OVER non-js/);
  });

  it('passes a small non-JS asset and prints its row (T-1246)', () => {
    const dist = fakeDist({ 'index-a.js': Buffer.from('x') });
    writeFileSync(join(dist, 'assets', 'a.png'), randomBytes(1000));
    const r = run(dist);
    assert.equal(r.status, 0);
    assert.match(r.stdout, /ok\s+non-js/);
  });

  it('measures .MJS and subfolder JS as chunks (T-1254)', () => {
    const over = randomBytes(BUDGETS.lazy + 5000);
    for (const name of ['a.MJS', 'sub/x.js']) {
      const dist = fakeDist({ 'index-a.js': Buffer.from('x'), [name]: over });
      assert.equal(measure(dist).find((r) => r.file === name)?.ok, false, name);
      assert.equal(run(dist).status, 1, name);
    }
  });

  it('ignores .map in both budgets and does not count .mjs as non-js (T-1254)', () => {
    const plain = fakeDist({ 'index-a.js': Buffer.from('x'), 'b.mjs': Buffer.from('y') });
    const withMap = fakeDist({
      'index-a.js': Buffer.from('x'),
      'b.mjs': Buffer.from('y'),
      'index-a.js.map': randomBytes(BUDGETS.lazy * 3),
    });
    assert.deepEqual(measure(withMap).map((r) => r.gzip), measure(plain).map((r) => r.gzip));
    assert.equal(measureNonJs(withMap).raw, 0);
    assert.equal(measureNonJs(withMap).files, 0);
    assert.equal(run(withMap).status, 0);
  });

  it('counts every exceeded budget on stderr (JS chunk plus non-JS)', () => {
    const dist = fakeDist({ 'index-a.js': randomBytes(BUDGETS.entry + 5000) });
    writeFileSync(join(dist, 'assets', 'big.png'), randomBytes(NON_JS_BUDGET + 1000));
    const r = run(dist);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /2 budget\(s\) exceeded/);
  });

  it('counts a lone non-JS overage as 1 budget on stderr', () => {
    const dist = fakeDist({ 'index-a.js': Buffer.from('x') });
    writeFileSync(join(dist, 'assets', 'big.png'), randomBytes(NON_JS_BUDGET + 1000));
    const r = run(dist);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /1 budget\(s\) exceeded/);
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
