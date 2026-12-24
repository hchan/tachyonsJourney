import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Chapter } from '../../../src/story/types.ts';
import * as textmaxModule from './textmax.ts';
import {
  GAMES,
  KNOWN,
  PANELS,
  knownTicket,
  layoutProblems,
  panelProblems,
  seedMax,
  type Box,
  type LayoutItem,
  type ScrollBox,
} from './textmax.ts';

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

const SCREEN = { left: -1e6, top: -1e6, right: 1e6, bottom: 1e6 };
const box = (left: number, top: number, right: number, bottom: number): Box => ({
  left,
  top,
  right,
  bottom,
});
let next = 0;
const item = (
  kind: LayoutItem['kind'],
  name: string,
  at: Box,
  extra: Partial<LayoutItem> = {},
): LayoutItem => ({
  kind,
  name,
  path: `${next++}.`,
  box: at,
  clip: SCREEN,
  scroll: null,
  inControl: false,
  panel: false,
  underPanel: false,
  ...extra,
});
const text = (name: string, at: Box, extra: Partial<LayoutItem> = {}): LayoutItem =>
  item('text', name, at, extra);
const button = (name: string, at: Box, extra: Partial<LayoutItem> = {}): LayoutItem =>
  item('control', name, at, extra);
const scroller = (view: Box, more: Partial<ScrollBox> = {}): ScrollBox => ({
  id: 1,
  view,
  minDx: 0,
  maxDx: 0,
  minDy: 0,
  maxDy: 0,
  ...more,
});
const problems = (...items: LayoutItem[]): string[] => layoutProblems(items, VP);

test('text over text is a problem; touching lines are not', () => {
  const a = text('one', box(0, 0, 100, 40));
  assert.deepEqual(problems(a, text('two', box(50, 20, 150, 60))), ['text "one" over text "two"']);
  assert.deepEqual(problems(a, text('two', box(0, 38, 100, 78))), []);
});

test('text under a button is named either way round; two buttons are not compared', () => {
  const t = text('words', box(0, 0, 100, 40));
  const b = button('Hint', box(50, 10, 150, 60));
  const expected = ['text "words" under button "Hint"'];
  assert.deepEqual(problems(t, b), expected);
  assert.deepEqual(problems(b, t), expected);
  assert.deepEqual(problems(b, button('Menu', box(60, 20, 160, 70))), []);
});

test('parents of each other and a button and its own words are not overlaps', () => {
  const b = button('Go', box(0, 0, 100, 40), { path: '1.0.' });
  const own = text('Go', box(10, 5, 90, 35), { path: '1.0.0.', inControl: true });
  const label = text('Go again', box(10, 5, 90, 35), { inControl: true });
  assert.deepEqual(problems(b, own), []);
  assert.deepEqual(problems(own, label), []);
});

test('a button off screen cannot be reached unless it can be scrolled to', () => {
  const at = box(0, 700, 100, 780);
  assert.deepEqual(problems(button('Go', at)), ['button "Go" cannot be reached']);
  const view = box(0, 0, 1280, 720);
  assert.deepEqual(problems(button('Go', at, { scroll: scroller(view, { minDy: -100 }) })), []);
  assert.equal(problems(button('Go', at, { scroll: scroller(view, { minDy: -20 }) })).length, 1);
});

test('a button cut off by a non-scrolling ancestor cannot be reached', () => {
  const b = button('Go', box(0, 0, 100, 40), { clip: box(0, 0, 100, 20) });
  assert.equal(problems(b).length, 1);
});

test('text in a scrolling box fails only when it cannot be scrolled clear', () => {
  const view = box(0, 0, 400, 300);
  const fixed = button('Hint', box(0, 0, 100, 50));
  const at = box(0, 10, 100, 40);
  const stuck = text('words', at, { scroll: scroller(view) });
  assert.deepEqual(problems(fixed, stuck), ['text "words" under button "Hint"']);
  // Scrolled down by 60: scrolling back moves the words below the button.
  const free = text('words', at, { scroll: scroller(view, { maxDy: 60 }) });
  assert.deepEqual(problems(fixed, free), []);
});

test('text scrolled out of view is not under anything', () => {
  const s = scroller(box(0, 0, 400, 300), { minDy: -200 });
  const hidden = text('later', box(0, 320, 100, 350), { scroll: s });
  assert.deepEqual(problems(hidden, button('Menu', box(0, 310, 100, 360))), []);
});

test('two lines that scroll together and overlap stay a problem', () => {
  const s = scroller(box(0, 0, 400, 300), { minDy: -200, maxDy: 200 });
  const a = text('one', box(0, 10, 100, 40), { scroll: s });
  const b = text('two', box(0, 20, 100, 50), { scroll: s });
  assert.equal(problems(a, b).length, 1);
});

test('the miss panel may cover the game, not itself', () => {
  const under = text('game', box(0, 0, 100, 40), { underPanel: true });
  const panel = button('Try again', box(0, 0, 100, 40), { panel: true });
  assert.deepEqual(problems(under, panel), []);
  assert.deepEqual(problems(under, text('caption', box(0, 10, 100, 50))), []);
  const a = text('one', box(0, 0, 100, 40), { panel: true });
  assert.equal(problems(a, text('two', box(0, 10, 100, 50), { panel: true })).length, 1);
});

test('game content scrolled away behind the open panel is not under the panel buttons', () => {
  const view = box(0, 0, 1280, 720);
  const scroll = scroller(view, { minDy: -150 });
  const game = button('Out', box(0, 760, 100, 820), { path: '1.0.', scroll });
  const word = text('Out', box(10, 770, 90, 800), { path: '1.0.0.', scroll, inControl: true });
  const retry = button('Try again', box(0, 620, 100, 700), { panel: true });
  assert.deepEqual(problems(game, word, retry), []);
  // Painted above the panel, on screen: still a fault.
  const above = text('words', box(0, 630, 100, 660));
  assert.deepEqual(problems(above, retry), ['text "words" under button "Try again"']);
});

test('GAMES covers every mapped mini-game once', () => {
  const map = readFileSync(
    new URL('../../../src/game/scenes/minigameMap.ts', import.meta.url),
    'utf8',
  );
  const mapped = [...map.matchAll(/'(ch\d\d\.[a-z]+)'/g)].map((m) => m[1]!);
  assert.ok(mapped.length > 10);
  assert.deepEqual(GAMES.map((g) => g.id).sort(), [...new Set(mapped)].sort());
});

test('each GAMES step is that mini-game in the chapter file', async () => {
  for (const g of GAMES) {
    if (g.step === 'bonus') continue;
    const file = (await import(`../../../src/story/chapters/${g.chapter}.ts`)) as Record<
      string,
      unknown
    >;
    const chapter = Object.values(file)[0] as Chapter;
    const step = chapter.steps[g.step];
    assert.ok(step?.kind === 'minigame' && step.miniGameId === g.id, `${g.id} is step ${g.step}`);
  }
});

test('every known failure names a ticket', () => {
  for (const k of KNOWN) assert.match(k.ticket, /^T-(\d{4}|new-[a-z0-9-]+)$/);
});

test('knownTicket takes the first entry matching both the game and the problem', () => {
  const known = [{ ticket: 'T-0001', game: /ch01/, problem: /Menu/ }];
  assert.equal(knownTicket('ch01.spin', 'text "a" under button "Menu"', known), 'T-0001');
  assert.equal(knownTicket('ch02.game', 'text "a" under button "Menu"', known), undefined);
  assert.equal(knownTicket('ch01.spin', 'button "Go" cannot be reached', known), undefined);
});

test('the known list leaves the ratio and force games reporting their own overlaps', () => {
  const overlap = 'text "a" under button "+ Dark energy"';
  assert.equal(knownTicket('ch09.game', overlap), undefined);
  assert.equal(knownTicket('ch09.force', overlap), undefined);
  assert.equal(knownTicket('ch09.game', 'text "Mission: x" under button "Menu"'), 'T-1800');
});
