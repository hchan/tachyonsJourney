import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as textmaxModule from './textmax.ts';
import { PANELS, panelProblems, seedMax } from './textmax.ts';

const VP = { width: 1280, height: 720 };
const noScroll = { buttonsReachable: false };

test('a panel inside the viewport is fine', () => {
  const box = { left: 10, top: 10, right: 600, bottom: 500 };
  assert.deepEqual(panelProblems(box, VP, noScroll), []);
});

test('a panel poking out of the viewport with no scrolling is a problem', () => {
  const box = { left: 10, top: 10, right: 600, bottom: 900 };
  const p = panelProblems(box, VP, noScroll);
  assert.equal(p.length, 1);
  assert.match(p[0]!, /bottom/);
});

test('a panel poking out is fine when an ancestor scrolls its buttons into view', () => {
  const box = { left: 0, top: 208, right: 1280, bottom: 928 };
  assert.deepEqual(panelProblems(box, VP, { buttonsReachable: true }), []);
});

test('a panel poking out whose buttons stay out of reach is a problem', () => {
  const box = { left: 0, top: 208, right: 1280, bottom: 928 };
  assert.equal(panelProblems(box, VP, { buttonsReachable: false }).length, 1);
});

test('PANELS covers the Title-screen dialogs, each with a unique selector', () => {
  const names = PANELS.map((p) => p.name);
  for (const n of [
    'Pause',
    'Settings',
    'EndingChoice',
    'BonusGames',
    'Explore',
    'ChapterSelect',
    'FactBook',
    'RecapQuiz',
    'TagQuiz',
  ])
    assert.ok(names.includes(n), `${n} is in PANELS`);
  const selectors = PANELS.map((p) => p.selector);
  assert.equal(new Set(selectors).size, selectors.length);
  assert.equal(new Set(names).size, names.length);
});

test('no panel is left unseedable', () => {
  const left = (textmaxModule as Record<string, unknown>)['UNSEEDABLE'];
  assert.ok(left === undefined || (Array.isArray(left) && left.length === 0));
});

test('seedMax builds a self-calling expression that sets textSize max', () => {
  const e = seedMax('ch01-she-said-yes', 0);
  assert.ok(e.startsWith('(() => {'));
  assert.ok(e.endsWith('})()'));
  assert.ok(e.includes('"tachyons-journey.save"'));
  assert.ok(e.includes("textSize: 'max'"));
});

test('seedMax adds the ch12 unlocks only through the ch12 branch', () => {
  const e = seedMax('ch12-you-found-me', 0);
  assert.ok(e.includes("s.chapterId === 'ch12-you-found-me'"));
  assert.ok(e.includes('"ch11-war-within-the-universe"'));
  assert.ok(e.includes('big-freeze'));
});
