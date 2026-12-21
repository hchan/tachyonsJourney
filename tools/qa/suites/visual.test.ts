import assert from 'node:assert/strict';
import { test } from 'node:test';
import { seedExpression } from './visual.ts';

function seeded(expr: string): { key: string; save: Record<string, unknown> } {
  const m = /^localStorage\.setItem\((".*?"), (".*")\)$/s.exec(expr);
  assert.ok(m, expr);
  return {
    key: JSON.parse(m[1]!) as string,
    save: JSON.parse(JSON.parse(m[2]!) as string) as Record<string, unknown>,
  };
}

test('a valid chapter and step seed the earlier chapters as completed', () => {
  const { key, save } = seeded(seedExpression('ch03-birth-of-gamma-ray', 2));
  assert.equal(key, 'tachyons-journey.save');
  assert.equal(save.chapterId, 'ch03-birth-of-gamma-ray');
  assert.equal(save.stepIndex, 2);
  assert.deepEqual(save.completedChapters, ['ch01-she-said-yes', 'ch02-lost-and-alone']);
});

test('the first chapter has nothing completed', () => {
  const { save } = seeded(seedExpression('ch01-she-said-yes', 0));
  assert.deepEqual(save.completedChapters, []);
});

test('an unknown chapter completes nothing and does not throw', () => {
  const { save } = seeded(seedExpression('ch99-nope', 1));
  assert.equal(save.chapterId, 'ch99-nope');
  assert.deepEqual(save.completedChapters, []);
});
