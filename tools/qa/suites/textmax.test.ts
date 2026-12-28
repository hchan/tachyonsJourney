import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { Chapter } from '../../../src/story/types.ts';
import type { Cdp } from '../cdp.ts';
import * as textmaxModule from './textmax.ts';
import {
  COLLECT,
  GAMES,
  KNOWN,
  LONGEST_CAPTION,
  LONGEST_WIN_CAPTION,
  PANELS,
  SMALL_VIEWPORTS,
  VIEWPORTS,
  captionFor,
  collectFor,
  knownTicket,
  layoutProblems,
  measureExpr,
  measurePin,
  panelProblems,
  saveShot,
  seedMax,
  triage,
  type Box,
  type Known,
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

/** Runs a seedMax expression against a fake localStorage and returns the save it leaves. */
function savedBy(expression: string): Record<string, unknown> {
  const items = new Map<string, string>();
  new Function('localStorage', expression)({
    setItem: (k: string, v: string) => items.set(k, v),
    getItem: (k: string) => items.get(k) ?? null,
  });
  return JSON.parse(items.get('tachyons-journey.save')!) as Record<string, unknown>;
}

test('seedMax adds the ch12 unlocks only for ch12', () => {
  const finished = savedBy(seedMax('ch12-you-found-me', 0));
  assert.equal(finished.version, 2);
  assert.deepEqual(finished.endingsFound, ['big-freeze']);
  const earlier = savedBy(seedMax('ch11-war-within-the-universe', 0));
  assert.equal(earlier.version, 1);
  assert.equal(earlier.endingsFound, undefined);
});

test('the ch12 seed completes all eleven earlier chapters, chapter 9 among them', () => {
  const done = savedBy(seedMax('ch12-you-found-me', 0)).completedChapters as string[];
  assert.equal(done.length, 11);
  assert.ok(done.includes('ch09-smartest-man'), done.join(', '));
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

test('text under a button is named either way round', () => {
  const t = text('words', box(0, 0, 100, 40));
  const b = button('Hint', box(50, 10, 150, 60));
  const expected = ['text "words" under button "Hint"'];
  assert.deepEqual(problems(t, b), expected);
  assert.deepEqual(problems(b, t), expected);
});

test('a button over a button is a problem; touching ones and parent and child are not', () => {
  const hint = button('Hint', box(50, 10, 150, 60), { path: '1.0.' });
  assert.deepEqual(problems(hint, button('Menu', box(60, 20, 160, 70))), [
    'button "Hint" overlaps button "Menu"',
  ]);
  assert.deepEqual(problems(hint, button('Menu', box(150, 10, 250, 60))), []);
  assert.deepEqual(problems(hint, button('Inner', box(60, 20, 90, 40), { path: '1.0.0.' })), []);
});

test('buttons keep the scroll, sticky and open panel exemptions', () => {
  const view = box(0, 0, 400, 300);
  const menu = button('Menu', box(0, 0, 100, 50));
  const at = box(0, 10, 100, 60);
  const row = (more: Partial<ScrollBox>): LayoutItem =>
    button('row', at, { scroll: scroller(view, more) });
  assert.equal(problems(menu, row({})).length, 1);
  assert.deepEqual(problems(menu, row({ maxDy: 60 })), []);
  const bar = button('bar', box(0, 250, 100, 300), {
    scroll: scroller(view, { minDy: -200 }),
    pin: { minDy: -30, maxDy: 0, lag: -170 },
  });
  const under = button('row', box(0, 260, 100, 290), { scroll: scroller(view, { minDy: -200 }) });
  assert.deepEqual(problems(bar, under), []);
  const covered = button('Jump', box(0, 0, 100, 50), { underPanel: true });
  assert.deepEqual(problems(covered, button('Try again', at, { panel: true })), []);
});

test('text that cannot be scrolled into view is a problem', () => {
  assert.deepEqual(problems(text('You found Garry!', box(0, 730, 200, 770))), [
    'text "You found Garry!" cannot be scrolled into view',
  ]);
  assert.equal(problems(text('wide', box(1200, 0, 1400, 40))).length, 1);
  // Scrolls, but not far enough.
  const short = scroller(box(0, 0, 1280, 720), { minDy: -20 });
  assert.equal(problems(text('low', box(0, 730, 200, 770), { scroll: short })).length, 1);
});

test('text that can be scrolled into view passes', () => {
  const scroll = scroller(box(0, 0, 1280, 720), { minDy: -100 });
  assert.deepEqual(problems(text('later', box(0, 730, 200, 770), { scroll })), []);
});

test('the reach rule skips words in a button, under the panel, or parked far off screen', () => {
  const low = box(0, 730, 200, 770);
  assert.deepEqual(problems(text('label', low, { inControl: true })), []);
  assert.deepEqual(problems(text('covered', low, { underPanel: true })), []);
  assert.deepEqual(problems(text('for readers', box(-9999, 0, -9899, 40))), []);
  assert.deepEqual(problems(text('for readers', box(0, -10000, 100, -9960))), []);
});

/** One more element of the fake page: `is` lists the selectors it matches, one by one. */
interface FakeNode {
  words: string;
  at: Box;
  is: string[];
  label?: string;
  inside?: FakeNode;
}

/** A page with some lines of text, the sound caption and any other nodes, as COLLECT reads it. */
function fakePage(
  captionWords: string,
  lines: Record<string, Box>,
  source = COLLECT,
  nodes: FakeNode[] = [],
) {
  const element = (rect: Box, textContent: string, is: string[] = [], label = '') => ({
    textContent,
    is,
    getAttribute: () => label || null,
    parentElement: null as unknown,
    children: [] as unknown[],
    // A button named by its label has no text of its own, and is still seen.
    style: { opacity: textContent || label ? '1' : '0' },
    clientLeft: 0,
    clientTop: 0,
    getBoundingClientRect: () => ({
      ...rect,
      width: rect.right - rect.left,
      height: rect.bottom - rect.top,
    }),
    checkVisibility() {
      return this.style.opacity !== '0';
    },
    matches(selector: string): boolean {
      return selector.split(',').some((s) => this.is.includes(s.trim()));
    },
    closest(selector: string): unknown {
      if (this.matches(selector)) return this;
      const parent = this.parentElement as { closest(s: string): unknown } | null;
      return parent?.closest(selector) ?? null;
    },
  });
  const caption = element(box(440, 12, 840, 60), captionWords, ['.sound-caption']);
  const els = [caption, ...Object.entries(lines).map(([words, at]) => element(at, words))];
  const body = element(box(0, 0, 1280, 720), '');
  const all = [...els];
  for (const node of nodes) {
    const el = element(node.at, node.words, node.is, node.label);
    els.push(el);
    all.push(el);
    if (!node.inside) continue;
    const child = element(node.inside.at, node.inside.words, node.inside.is);
    child.parentElement = el;
    el.children = [child];
    all.push(child);
  }
  body.children = els;
  for (const el of els) el.parentElement = body;
  const document = {
    body,
    querySelector: (selector: string) => (selector === '.sound-caption' ? caption : null),
    querySelectorAll: (selector: string) => all.filter((el) => el.matches(selector)),
    createTreeWalker: () => {
      const texts = all.filter((el) => el.textContent);
      let at = 0;
      return {
        nextNode: () => {
          const el = texts[at++];
          return el ? { textContent: el.textContent, parentElement: el } : null;
        },
      };
    },
    createRange: () => {
      let node: { parentElement: ReturnType<typeof element> };
      return {
        selectNodeContents: (t: typeof node) => (node = t),
        getClientRects: () => [node.parentElement.getBoundingClientRect()],
      };
    },
  };
  const style = () => ({
    clip: 'auto',
    overflow: 'visible',
    overflowX: 'visible',
    overflowY: 'visible',
    position: 'static',
  });
  const run = new Function('document', 'getComputedStyle', 'NodeFilter', `return ${source}`) as (
    d: unknown,
    s: unknown,
    f: unknown,
  ) => LayoutItem[];
  return { caption, collect: () => run(document, style, { SHOW_TEXT: 4 }) };
}

test('the longest sound caption is measured over words, then put back as it was', () => {
  const page = fakePage('', { Score: box(500, 40, 600, 80) });
  assert.deepEqual(layoutProblems(page.collect(), VP), [
    `text "${LONGEST_CAPTION}" over text "Score"`,
  ]);
  assert.equal(page.caption.textContent, '');
  assert.equal(page.caption.style.opacity, '0');
});

test('a caption already showing is swapped for the longest one and put back, counted once', () => {
  const page = fakePage('A soft click', { Score: box(0, 200, 100, 240) });
  const names = page.collect().map((i) => i.name);
  assert.deepEqual(names.sort(), [LONGEST_CAPTION, 'Score'].sort());
  assert.equal(page.caption.textContent, 'A soft click');
  assert.equal(page.caption.style.opacity, '1');
});

const AUDIO = new URL('../../../src/core/audio/', import.meta.url);
/** The captions of the cue data in src/core/audio, leaving out the files named. */
const captionData = (...leftOut: string[]): string[] =>
  readdirSync(AUDIO)
    .filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts') && !leftOut.includes(f))
    .flatMap((f) => [...readFileSync(new URL(f, AUDIO), 'utf8').matchAll(/caption: '([^']+)'/g)])
    .map((m) => m[1]!);

test('after a win the caption measured is the longest one a mini-game can still show', () => {
  for (const state of ['toast', 'won']) {
    assert.equal(captionFor(state), LONGEST_WIN_CAPTION);
    const page = fakePage('', { Score: box(500, 40, 600, 80) }, collectFor(state));
    assert.deepEqual(layoutProblems(page.collect(), VP), [
      `text "${LONGEST_WIN_CAPTION}" over text "Score"`,
    ]);
  }
  for (const state of ['open', 'hint', 'miss', 'panel'])
    assert.equal(captionFor(state), LONGEST_CAPTION);
});

test('LONGEST_WIN_CAPTION is as long as any caption a mini-game can show after a win', () => {
  // What is left out by name: the boom is for set pieces, and skipping leaves the game. A new cue
  // or caption file counts until it is left out here.
  const elsewhere = ['A deep, rumbling boom', 'A quick, neutral blip'];
  const captions = captionData('bigbangCue.ts', 'wormholeCue.ts').filter(
    (c) => !elsewhere.includes(c),
  );
  const counted = [
    'A bright rising chime',
    'A soft click',
    'A soft, gentle sigh. Try again!',
    'Soft rising note',
    'Soft string note',
  ];
  for (const c of counted) assert.ok(captions.includes(c), `"${c}" is counted`);
  assert.ok(captions.includes(LONGEST_WIN_CAPTION), 'it is one of the captions');
  assert.equal(LONGEST_WIN_CAPTION.length, Math.max(...captions.map((c) => c.length)));
});

test('LONGEST_CAPTION is as long as any caption the game can show', () => {
  const captions = captionData();
  assert.ok(captions.length >= 8);
  assert.ok(captions.includes(LONGEST_CAPTION), 'it is one of the captions');
  assert.equal(LONGEST_CAPTION.length, Math.max(...captions.map((c) => c.length)));
});

// T-1914: with no empty room, the game lets the win line lie over a greyed-out control (T-1867).
const UP = box(0, 0, 100, 40);
const ACROSS = box(0, 10, 150, 60);
const winLine = (): LayoutItem => text('You did it!', UP, { winLine: true });

test('the win line may lie over a greyed-out control and the words in it', () => {
  const card = button('card', ACROSS, { path: '9.0.', greyed: true });
  const words = text('galaxy', ACROSS, { path: '9.0.0.', greyed: true, inControl: true });
  assert.deepEqual(problems(winLine(), card, words), []);
  assert.deepEqual(problems(card, words, winLine()), []);
  // Greyed out as readScreen counts it: whatever sits in a greyed-out element.
  assert.deepEqual(problems(winLine(), text('spent', ACROSS, { greyed: true })), []);
});

test('the win line over live text or a live control is still a problem', () => {
  assert.deepEqual(problems(winLine(), button('Keep going', ACROSS)), [
    'text "You did it!" under button "Keep going"',
  ]);
  assert.deepEqual(problems(winLine(), text('Score', ACROSS)), [
    'text "You did it!" over text "Score"',
  ]);
});

test('other text under a greyed-out control is still a problem', () => {
  const card = button('card', ACROSS, { greyed: true });
  assert.deepEqual(problems(text('message', UP), card), ['text "message" under button "card"']);
  assert.deepEqual(problems(text('faded', UP, { greyed: true }), card), [
    'text "faded" under button "card"',
  ]);
});

test('COLLECT marks the win line and what is greyed out, both ways of greying', () => {
  const at = (left: number): Box => box(left, 200, left + 100, 260);
  const page = fakePage('', {}, collectFor('toast'), [
    {
      words: '',
      label: 'Position 5 of 5',
      at: at(0),
      is: ['button', ':disabled'],
      inside: { words: 'galaxy', at: at(0), is: [] },
    },
    { words: 'Fossil: T. rex', at: at(110), is: ['button', '[aria-disabled="true"]'] },
    { words: 'Keep going', at: at(220), is: ['button'] },
    { words: 'You did it!', at: box(0, 210, 320, 250), is: ['.win-moment'] },
  ]);
  assert.deepEqual(layoutProblems(page.collect(), VP), [
    'text "You did it!" under button "Keep going"',
  ]);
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

test('every known failure names a ticket that is still open, and one problem only', () => {
  // Files directly in tickets/: finished ones have moved to tickets/done/.
  const open = readdirSync(new URL('../../../tickets/', import.meta.url));
  for (const k of KNOWN) {
    assert.match(k.ticket, /^T-(\d{4}|new-[a-z0-9-]+)$/);
    // Landing renumbers T-new-<slug>.md and keeps the slug, so a new ticket is found by its slug.
    const slug = /^T-new-(.+)$/.exec(k.ticket)?.[1];
    const file = slug
      ? new RegExp(`^T-(new|\\d{4})-${slug}\\.md$`)
      : new RegExp(`^${k.ticket}-.+\\.md$`);
    assert.ok(
      open.some((f) => file.test(f)),
      `${k.ticket} has no open ticket; delete its line`,
    );
    assert.ok(!k.problem.test('any problem at all'), `${k.ticket} hides every problem of its game`);
  }
});

test('the fossil miss stacks the cards in deck order, which is never already solved', async () => {
  let expression = '';
  const cdp = {
    send: async (_method: string, params: { expression: string }) => {
      expression = params.expression;
      return { result: {} };
    },
  } as unknown as Cdp;
  await GAMES.find((g) => g.id === 'ch08.fossils')!.miss!(cdp);
  // A stand-in for the game: card buttons in deck order, layer buttons listed top first.
  const stack: (number | null)[] = [null, null, null, null, null];
  let held: number | null = null;
  const cards = stack.map((_, i) => ({
    get textContent() {
      return stack.includes(i) ? 'card (placed)' : 'card';
    },
    click() {
      if (!stack.includes(i)) held = i;
    },
  }));
  const layers = stack
    .map((_, slot) => ({
      click() {
        stack[slot] = held;
        held = null;
      },
    }))
    .reverse();
  const page = {
    querySelectorAll: (selector: string) => (selector.includes('Fossil') ? cards : layers),
  };
  const run = new Function('document', `return ${expression}`) as (d: unknown) => void;
  run(page);
  // Bottom layer first. dealFossils never deals a deck that is solved in this order.
  assert.deepEqual(stack, [0, 1, 2, 3, 4]);
  run(page);
  assert.deepEqual(stack, [0, 1, 2, 3, 4], 'a later miss re-seats one card');
});

test('knownTicket takes the first entry matching both the game and the problem', () => {
  const known = [{ ticket: 'T-0001', game: /ch01/, problem: /Menu/ }];
  assert.equal(knownTicket('ch01.spin', 'text "a" under button "Menu"', known), 'T-0001');
  assert.equal(knownTicket('ch02.game', 'text "a" under button "Menu"', known), undefined);
  assert.equal(knownTicket('ch01.spin', 'button "Go" cannot be reached', known), undefined);
});

// A sticky line in a 300px tall scrolling list: it sits at 220..260 and pins at the top after 220px.
const listView = box(0, 0, 400, 300);
const list = scroller(listView, { minDy: -260 });
const stickyLine = (): LayoutItem =>
  text('message', box(0, 220, 400, 260), {
    scroll: list,
    pin: { minDy: -220, maxDy: 0, lag: 0 },
  });
const row = (name: string, top: number, bottom: number): LayoutItem =>
  button(name, box(0, top, 100, bottom), { scroll: list });

test('a sticky line moves with its list, so rows the pinned line clears are no finding', () => {
  // Above the line in flow, just under it, and last: each can be shown whole and clear of it.
  const rows = [row('above', 40, 100), row('below', 270, 330), row('last', 500, 560)];
  assert.deepEqual(problems(stickyLine(), ...rows), []);
  assert.deepEqual(problems(...rows, stickyLine()), []);
});

test('a sticky line that really covers a row is still a finding', () => {
  // Too tall to fit under the pinned line, though it fits the view.
  assert.deepEqual(problems(stickyLine(), row('tall', 270, 550)), [
    'text "message" under button "tall"',
  ]);
  // Laid out over the line: wherever the list is scrolled, one is on the other.
  assert.deepEqual(problems(stickyLine(), row('tucked', 250, 310)), [
    'text "message" under button "tucked"',
  ]);
  assert.deepEqual(problems(stickyLine(), text('words', box(0, 250, 100, 310), { scroll: list })), [
    'text "message" over text "words"',
  ]);
});

test('what is beside a sticky line is never under it, even when too tall to show whole', () => {
  const beside = text('aside', box(400, 0, 500, 400), { scroll: list });
  // It is outside the list's view, so it is out of reach; it is still not under the line.
  assert.deepEqual(problems(stickyLine(), beside), ['text "aside" cannot be scrolled into view']);
});

test('a row under a pinned line is a finding only when it cannot be scrolled out from under it', () => {
  const pinned = (pin: LayoutItem['pin'], scroll: ScrollBox): LayoutItem[] => [
    text('message', box(0, 0, 400, 40), { scroll, pin }),
    button('row', box(0, 10, 100, 40), { scroll }),
  ];
  // Scrolled 100px past where the line pinned, with 200px to scroll back.
  const back = scroller(listView, { minDy: -100, maxDy: 200 });
  assert.deepEqual(problems(...pinned({ minDy: 0, maxDy: 100, lag: 100 }, back)), []);
  // A line that starts at the top has no way to go, and the row cannot be scrolled back.
  const start = scroller(listView, { minDy: -100 });
  assert.equal(problems(...pinned({ minDy: 0, maxDy: 0, lag: 0 }, start)).length, 1);
});

test('a row under a sticky bottom bar can be scrolled up out of it', () => {
  const bar = (scroll: ScrollBox): LayoutItem =>
    text('bar', box(0, 250, 400, 300), { scroll, pin: { minDy: -30, maxDy: 0, lag: -170 } });
  const under = (scroll: ScrollBox): LayoutItem => button('row', box(0, 260, 100, 290), { scroll });
  const long = scroller(listView, { minDy: -200 });
  assert.deepEqual(problems(bar(long), under(long)), []);
  const short = scroller(listView);
  assert.equal(problems(bar(short), under(short)).length, 1);
});

test('lines of one sticky block move together, so lines that overlap stay a problem', () => {
  const pin = { minDy: -220, maxDy: 0, lag: 0 };
  const a = text('one', box(0, 220, 100, 250), { scroll: list, pin });
  const b = text('two', box(0, 230, 100, 260), { scroll: list, pin: { ...pin } });
  assert.deepEqual(problems(a, b), ['text "one" over text "two"']);
});

test('a sticky button is reachable only as far as it travels', () => {
  const at = box(0, 320, 100, 370);
  const go = (minDy: number): LayoutItem =>
    button('Go', at, { scroll: list, pin: { minDy, maxDy: 0, lag: 0 } });
  assert.deepEqual(problems(go(-260)), []);
  assert.deepEqual(problems(go(-20)), ['button "Go" cannot be reached']);
});

/** A sticky element in a 300px scroller, as the browser would place it at each scroll position. */
function fakeSticky(o: {
  natural: number;
  height: number;
  at: number;
  end: number;
  edge: 'top' | 'bottom';
  /** Where the sticky element's own block ends, which pushes it out past its pin position. */
  blockEnd?: number;
}) {
  const scroller = {
    clientTop: 0,
    clientHeight: 300,
    scrollTop: o.at,
    getBoundingClientRect: () => ({ top: 100, bottom: 400 }),
    scrollTo({ top }: { top: number }) {
      this.scrollTop = Math.max(0, Math.min(o.end, top));
    },
  };
  const el = {
    getBoundingClientRect() {
      let y = o.natural - scroller.scrollTop;
      y = o.edge === 'top' ? Math.max(y, 0) : Math.min(y, 300 - o.height);
      if (o.blockEnd !== undefined) y = Math.min(y, o.blockEnd - scroller.scrollTop - o.height);
      return { top: 100 + y, bottom: 100 + y + o.height };
    },
  };
  const inset = o.edge === 'top' ? { top: 0, bottom: NaN } : { top: NaN, bottom: 0 };
  return { pin: measurePin(el, scroller, inset), scroller };
}

test('measurePin reads how far a sticky element travels and puts the scroll back', () => {
  const low = fakeSticky({ natural: 220, height: 40, at: 0, end: 260, edge: 'top' });
  assert.deepEqual(low.pin, { minDy: -220, maxDy: 0, lag: 0 });
  assert.equal(low.scroller.scrollTop, 0);
  // Already pinned: it stays put for the first 100px scrolled back.
  const pinned = fakeSticky({ natural: 50, height: 40, at: 150, end: 400, edge: 'top' });
  assert.deepEqual(pinned.pin, { minDy: 0, maxDy: 50, lag: 100 });
  assert.equal(pinned.scroller.scrollTop, 150);
  const foot = fakeSticky({ natural: 400, height: 50, at: 0, end: 200, edge: 'bottom' });
  assert.deepEqual(foot.pin, { minDy: -50, maxDy: 0, lag: -150 });
});

test('measurePin gives up on a sticky element its block pushes past the pin position', () => {
  const gone = fakeSticky({
    natural: 20,
    height: 40,
    at: 0,
    end: 260,
    edge: 'top',
    blockEnd: 100,
  });
  assert.equal(gone.pin, null);
  assert.equal(gone.scroller.scrollTop, 0);
});

const sized: Known[] = [{ ticket: 'T-0001', game: /^ch01/, problem: /Menu/, size: '640x360' }];
const UNDER_MENU = 'text "a" under button "Menu"';

test('a known entry with a window size holds only in that window', () => {
  assert.equal(knownTicket('ch01.spin', UNDER_MENU, sized, '640x360'), 'T-0001');
  assert.equal(knownTicket('ch01.spin', UNDER_MENU, sized, '1280x720'), undefined);
  assert.equal(knownTicket('ch01.spin', UNDER_MENU, sized), undefined);
});

test('a known fault prints with its ticket id, and one that is not listed fails the run', () => {
  const found = [UNDER_MENU, 'button "Go" cannot be reached'];
  const small = triage('ch01.spin', '640x360', 'hint', found, sized);
  assert.deepEqual(small.known, [`known (T-0001) ch01.spin @ 640x360 hint: ${UNDER_MENU}`]);
  assert.deepEqual(small.unlisted, ['ch01.spin @ 640x360 hint: button "Go" cannot be reached']);
  assert.deepEqual(small.used, [sized[0]]);
  const large = triage('ch01.spin', '1280x720', 'hint', found, sized);
  assert.deepEqual(large.known, []);
  assert.equal(large.unlisted.length, 2);
});

test('a screenshot is saved for a failing state, and for every state with --shots', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'textmax-shot-'));
  const cdp = {
    send: async () => ({ data: Buffer.from('png').toString('base64') }),
  } as unknown as Cdp;
  try {
    assert.equal(await saveShot(cdp, dir, 'pass.png', false, false), false);
    assert.equal(await saveShot(cdp, dir, 'fail.png', true, false), true);
    assert.equal(await saveShot(cdp, dir, 'shots.png', false, true), true);
    assert.deepEqual(readdirSync(dir).sort(), ['fail.png', 'shots.png']);
    assert.equal(readFileSync(join(dir, 'fail.png'), 'utf8'), 'png');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the small suite has its own two window sizes, and every game can be won in it', () => {
  assert.deepEqual(SMALL_VIEWPORTS, [
    { width: 640, height: 360 },
    { width: 900, height: 506 },
  ]);
  assert.deepEqual(VIEWPORTS, [
    { width: 1280, height: 720 },
    { width: 1024, height: 768 },
  ]);
  for (const g of GAMES) assert.equal(typeof g.win, 'function', g.id);
});

test('every known window size is one a suite runs', () => {
  const run = [...VIEWPORTS, ...SMALL_VIEWPORTS].map((v) => `${v.width}x${v.height}`);
  for (const k of KNOWN) if (k.size) assert.ok(run.includes(k.size), `${k.ticket}: ${k.size}`);
});

/** Runs the real page expression on a fake page with one button at the given edges. */
function reachable(button: Box): boolean {
  const rect = (b: Box) => () => b;
  const b = { parentElement: null, scrollIntoView() {}, getBoundingClientRect: rect(button) };
  const panel = {
    getBoundingClientRect: rect({ left: 0, top: 0, right: 10, bottom: 10 }),
    querySelectorAll: () => [b],
  };
  const run = new Function(
    'document',
    '__qa',
    'innerWidth',
    'innerHeight',
    `return ${measureExpr('.panel')};`,
  ) as (...a: unknown[]) => { scroll: { buttonsReachable: boolean } };
  const doc = { querySelector: () => panel };
  return run(doc, { vis: () => true }, VP.width, VP.height).scroll.buttonsReachable;
}

test('a button under 1 px past the window is reachable (T-2113)', () => {
  const inside = { left: 10, top: 10, right: 600, bottom: 500 };
  assert.equal(reachable(inside), true);
  // Chrome snaps scroll offsets to whole pixels: ch12's third choice rests at 720.08 px.
  assert.equal(reachable({ ...inside, bottom: 720.08 }), true);
  assert.equal(reachable({ ...inside, right: 1280.08 }), true);
  assert.equal(reachable({ ...inside, left: -0.08 }), true);
  assert.equal(reachable({ ...inside, top: -0.08 }), true);
});

test('a button 1 px or more past the window, on any side, is not reachable', () => {
  const inside = { left: 10, top: 10, right: 600, bottom: 500 };
  for (const out of [{ left: -1 }, { top: -1 }, { right: 1281 }, { bottom: 721 }])
    assert.equal(reachable({ ...inside, ...out }), false, JSON.stringify(out));
  assert.equal(reachable({ ...inside, bottom: 760 }), false);
});
