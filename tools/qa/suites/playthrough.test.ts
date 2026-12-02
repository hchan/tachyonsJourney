import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fallbackClick } from './playthrough.ts';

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
