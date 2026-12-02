import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SCREENS, seedExpression } from './suites/visual.ts';

test('screen names are unique and cover title, story, mini-game intro and attempt panel', () => {
  const names = SCREENS.map((s) => s.name);
  assert.equal(new Set(names).size, names.length);
  for (const n of ['title', 'story-ch02', 'minigame-ch06', 'attempt-ch06'])
    assert.ok(names.includes(n), `missing screen ${n}`);
});

test('the seeded save is a v1 save at the chapter step with earlier chapters done', () => {
  const m = /setItem\("([^"]+)", (".*")\)$/.exec(seedExpression('ch06-circle-of-life', 4));
  assert.ok(m);
  assert.equal(m[1], 'tachyons-journey.save');
  const save = JSON.parse(JSON.parse(m[2] as string) as string) as Record<string, unknown>;
  assert.equal(save['chapterId'], 'ch06-circle-of-life');
  assert.equal(save['stepIndex'], 4);
  assert.equal((save['completedChapters'] as string[]).length, 5);
});
