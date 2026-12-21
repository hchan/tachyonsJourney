import assert from 'node:assert/strict';
import { test } from 'node:test';
import { percentile, seedHasProgress, summarise } from './perf.ts';

test('percentile of an empty list is null', () => {
  assert.equal(percentile([], 50), null);
});

test('percentile p=0 gives the minimum and p=100 the maximum', () => {
  assert.equal(percentile([5, 1, 3], 0), 1);
  assert.equal(percentile([5, 1, 3], 100), 5);
});

test('percentile is nearest-rank, on a sorted copy', () => {
  const v = [40, 10, 30, 20];
  assert.equal(percentile(v, 50), 20);
  assert.equal(percentile(v, 75), 30);
  assert.equal(percentile(v, 95), 40);
  assert.deepEqual(v, [40, 10, 30, 20]);
});

test('summarise fills p50, p95, averaged calls and memory', () => {
  const s = summarise('title', [10, 20, 30, 40], 10, { geometries: 3, textures: 2 } as never);
  assert.equal(s.where, 'title');
  assert.equal(s.frames, 4);
  assert.equal(s.p50Ms, 20);
  assert.equal(s.p95Ms, 40);
  assert.equal(s.calls, 3);
  assert.equal(s.geometries, 3);
  assert.equal(s.textures, 2);
});

test('summarise with no frames or memory gives nulls', () => {
  const s = summarise('x', [], 5, null);
  assert.equal(s.frames, 0);
  assert.equal(s.p50Ms, null);
  assert.equal(s.p95Ms, null);
  assert.equal(s.calls, null);
  assert.equal(s.geometries, null);
  assert.equal(s.textures, null);
});

test('seedHasProgress is false only for chapter 1 step 0', () => {
  assert.equal(seedHasProgress('ch01-she-said-yes', 0), false);
  assert.equal(seedHasProgress('ch01-she-said-yes', 1), true);
  assert.equal(seedHasProgress('ch02-lost-and-alone', 0), true);
  assert.equal(seedHasProgress('ch12-you-found-me', 5), true);
});
