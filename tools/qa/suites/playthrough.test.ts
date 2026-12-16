import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ChapterMemory } from '../helpers.ts';
import { fallbackClick, zonePushShoot } from './playthrough.ts';

// T-1385: no symlink-launch test for playthrough.ts. Its main() has no usage or bad-arg
// exit: it builds the E2E bundle and starts Chrome straight away, which tests must not do.

test('fallbackClick looks up Try again unscoped: the attempt panel is outside the game root', () => {
  assert.deepEqual(fallbackClick('mg-spin', 'Try again'), { re: '^Try again$', scope: null });
});

test('fallbackClick clicks the first button in the game root when there is no retry', () => {
  assert.deepEqual(fallbackClick('mg-spin', undefined), { re: '', scope: '[data-spin-ui]' });
  assert.deepEqual(fallbackClick('mg-redshift', undefined), {
    re: '',
    scope: '[data-redshift-ui]',
  });
});

test("ChapterMemory does not call the next chapter's bigger backdrop a leak (T-0811)", () => {
  const m = new ChapterMemory();
  m.enter('ch01', { geometries: 4, textures: 3 });
  m.sample({ geometries: 4, textures: 3 });
  assert.equal(m.leak(), null);
  // ch02 mounts with 5 geometries: a new baseline, not growth of ch01.
  m.enter('ch02', { geometries: 5, textures: 3 });
  assert.equal(m.leak(), null);
  assert.equal(m.current, 'ch02');
});

test('ChapterMemory still reports growth inside one chapter', () => {
  const m = new ChapterMemory();
  m.enter('ch03', { geometries: 4, textures: 3 });
  m.sample({ geometries: 6, textures: 5 });
  assert.equal(m.leak(), 'geometries 4 -> 6, textures 3 -> 5');
});

test('the zone-push bot shoots by clicking the Shoot button, not by a focus-bound Space key', () => {
  assert.equal(zonePushShoot(), '^Shoot$');
});
