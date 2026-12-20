import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  END_WAIT_BOUND_MS,
  RUN_NAMES,
  TRAILER_BUTTON_TEXT,
  TRAILER_TOTAL_MS,
  emptyTagProblem,
  focusProblem,
  waitProblem,
} from './trailer.ts';

test('the button text and total length match the game data', () => {
  const scene = readFileSync(
    new URL('../../../src/game/scenes/TitleScene.ts', import.meta.url),
    'utf8',
  );
  assert.ok(scene.includes(`TRAILER_BUTTON_TEXT = '${TRAILER_BUTTON_TEXT}'`));
  const data = readFileSync(new URL('../../../src/story/trailer.ts', import.meta.url), 'utf8');
  const sum = [...data.matchAll(/holdMs:\s*(\d+)/g)].reduce((a, m) => a + Number(m[1]), 0);
  assert.equal(TRAILER_TOTAL_MS, sum);
});

test('the end wait is the trailer length plus 10 s', () => {
  assert.equal(END_WAIT_BOUND_MS, TRAILER_TOTAL_MS + 10_000);
});

test('a missed wait is a problem string naming the run and the step', () => {
  assert.equal(waitProblem('skip', 'Title after Skip', true), null);
  assert.match(waitProblem('skip', 'Title after Skip', false)!, /skip: .*Title after Skip/);
});

test('focus check names what has focus', () => {
  assert.equal(focusProblem('skip', TRAILER_BUTTON_TEXT), null);
  assert.match(focusProblem('skip', 'Skip')!, /Skip/);
  assert.match(focusProblem('end', null)!, /nothing/);
});

test('three runs: skip, end, reduced', () => {
  assert.deepEqual(RUN_NAMES, ['skip', 'end', 'reduced-motion']);
});

test('empty caption tags still displayed are a problem', () => {
  assert.equal(emptyTagProblem('end', 0), null);
  assert.match(emptyTagProblem('end', 1)!, /end: 1 empty caption tag/);
});
