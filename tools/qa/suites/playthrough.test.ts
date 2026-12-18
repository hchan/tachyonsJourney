import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ChapterMemory } from '../helpers.ts';
import { barcodeMove, fallbackClick, fossilMove, kitchenTileLabel, kitchenTilePair, miniGameOverCap, zonePushShoot } from './playthrough.ts';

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

test('kitchenTilePair prefers helium-3 twins that touch', () => {
  const labels = Array.from({ length: 25 }, () => '● H');
  labels[7] = '▲ He-3';
  labels[12] = '▲ He-3';
  assert.deepEqual(kitchenTilePair(labels), [7, 12]);
});

test('kitchenTilePair takes D beside H when no helium-3 pair touches', () => {
  const labels: string[] = Array.from({ length: 25 }, () => '■ D');
  labels[0] = '● H';
  assert.deepEqual(kitchenTilePair(labels), [0, 1]);
});

test('kitchenTilePair never pairs the end of one row with the start of the next', () => {
  // Two H at the end of row 1 and the start of row 2, walled in by helium-3 and D.
  const labels: string[] = Array.from({ length: 25 }, () => '■ D');
  labels[4] = '● H';
  labels[5] = '● H';
  labels[3] = '▲ He-3';
  labels[9] = '▲ He-3';
  labels[0] = '▲ He-3';
  labels[6] = '▲ He-3';
  labels[10] = '▲ He-3';
  assert.equal(kitchenTilePair(labels), null);
});

test('miniGameOverCap trips only after the cap and never for an unset start', () => {
  assert.equal(miniGameOverCap(0, 999_999, 240_000), false);
  assert.equal(miniGameOverCap(1000, 241_000, 240_000), false);
  assert.equal(miniGameOverCap(1000, 241_001, 240_000), true);
});

test('kitchenTileLabel matches the tile aria-label "row R, column C, name"', () => {
  assert.equal(kitchenTileLabel(0), '^row 1, column 1,');
  assert.equal(kitchenTileLabel(24), '^row 5, column 5,');
  assert.equal(kitchenTileLabel(7), '^row 2, column 3,');
  assert.ok(new RegExp(kitchenTileLabel(7)).test('row 2, column 3, hydrogen'));
  assert.ok(!new RegExp(kitchenTileLabel(1)).test('row 2, column 3, hydrogen'));
});

test('barcodeMove picks hydrogen first, then presses Check', () => {
  assert.equal(barcodeMove([false, false, false, false]), '^1 Hydrogen$');
  assert.equal(barcodeMove([true, false, false, false]), '^Check$');
});

test('fossilMove picks the first unplaced card, then puts a picked card in its age layer', () => {
  const deck = ['Woolly mammoth', 'Trilobite', 'T. rex'];
  assert.equal(fossilMove(deck), '^Fossil: Woolly mammoth$');
  assert.equal(fossilMove(['Woolly mammoth (picked)', 'Trilobite', 'T. rex']), '^Layer 3 of ');
  assert.equal(
    fossilMove(['Woolly mammoth (placed)', 'Trilobite (picked)', 'T. rex (placed)']),
    '^Layer 1 of ',
  );
  assert.equal(fossilMove(['Woolly mammoth', 'Trilobite (placed)', 'T. rex']), '^Fossil: Woolly mammoth$');
  assert.equal(
    fossilMove(['Woolly mammoth (placed)', 'Trilobite (placed)', 'T. rex']),
    '^Fossil: T\\. rex$',
  );
  assert.equal(fossilMove(['Trilobite (placed)', 'T. rex (placed)']), null);
});
