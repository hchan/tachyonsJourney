import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  HEADING,
  MEASURE,
  TEXT_SIZES,
  TITLE_BUTTONS,
  TITLE_SIZES,
  UNDER_LINK,
  finishedSave,
  titleProblems,
  type TitleItem,
} from './title.ts';

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const rect = (left: number, top: number, width: number, height: number): Rect => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
});
const has = (r: Rect, x: number, y: number): boolean =>
  x >= r.left && x < r.right && y >= r.top && y < r.bottom;

/** A 640x360 window holding one Title section, `content` px tall, with one button and maybe a fixed link. */
function page(o: { button: Rect; content?: number; overflow?: string; cover?: Rect }) {
  const max = Math.max(0, (o.content ?? 360) - 360);
  let top = 0;
  const section = {
    tagName: 'SECTION',
    parentElement: null,
    clientLeft: 0,
    clientTop: 0,
    clientWidth: 640,
    clientHeight: 360,
    scrollLeft: 0,
    get scrollTop() {
      return top;
    },
    set scrollTop(v: number) {
      top = Math.min(max, Math.max(0, v));
    },
    getBoundingClientRect: () => rect(0, 0, 640, 360),
    querySelectorAll: () => [button],
  };
  const now = (): Rect => ({
    ...o.button,
    top: o.button.top - top,
    bottom: o.button.bottom - top,
  });
  const button = {
    tagName: 'BUTTON',
    textContent: 'Settings',
    parentElement: section,
    getBoundingClientRect: now,
    contains: () => false,
  };
  const link = { tagName: 'A', id: 'privacy-link' };
  const document = {
    querySelector: () => section,
    elementFromPoint: (x: number, y: number) => {
      if (x < 0 || y < 0 || x >= 640 || y >= 360) return null;
      if (o.cover && has(o.cover, x, y)) return link;
      return has(now(), x, y) ? button : section;
    },
  };
  const style = () => ({ overflowX: o.overflow ?? 'auto', overflowY: o.overflow ?? 'auto' });
  const run = new Function(
    'document',
    'getComputedStyle',
    'innerWidth',
    'innerHeight',
    `return ${MEASURE}`,
  ) as (...args: unknown[]) => TitleItem[];
  return { items: run(document, style, 640, 360), section };
}

/** The problems about the one real button (the fake page has no heading or other buttons). */
const found = (items: TitleItem[]): string[] =>
  titleProblems(items).filter((p) => !p.endsWith('is missing'));

test('a button that only needs scrolling passes', () => {
  const { items, section } = page({ button: rect(200, 500, 200, 60), content: 600 });
  assert.equal(section.scrollTop, 240);
  assert.deepEqual(found(items), []);
});

test('a cut-off button is a problem, and only what the player can scroll is scrolled', () => {
  const { items, section } = page({
    button: rect(200, 340, 200, 60),
    content: 600,
    overflow: 'hidden',
  });
  assert.equal(section.scrollTop, 0);
  assert.match(found(items)[0]!, /"Settings" button is cut off \(40px bottom\)/);
});

test('a covered button is a problem that names what covers it', () => {
  // The fixed link sits over the last row, which cannot scroll any higher.
  const { items } = page({
    button: rect(400, 540, 200, 60),
    content: 600,
    cover: rect(560, 330, 80, 30),
  });
  const problems = found(items);
  assert.equal(problems.length, 1);
  assert.match(problems[0]!, /"Settings" button cannot be hit at .*corner \(#privacy-link\)/);
});

test('only the part of a button that shows can be under the Privacy link', () => {
  const under = (button: Rect, viewHeight: number): string[] => {
    const root = {
      clientLeft: 0,
      clientTop: 0,
      clientWidth: 640,
      clientHeight: viewHeight,
      getBoundingClientRect: () => rect(0, 0, 640, 360),
      querySelectorAll: () => [{ textContent: 'Fact book', getBoundingClientRect: () => button }],
    };
    const document = {
      querySelector: () => root,
      getElementById: () => ({ getBoundingClientRect: () => rect(549, 308, 83, 44) }),
    };
    return (new Function('document', `return ${UNDER_LINK}`) as (d: unknown) => string[])(document);
  };
  const button = rect(319, 305, 265, 84);
  assert.deepEqual(under(button, 360), ['Fact book']);
  // The scrolling area ends above the link: the same button is clipped there.
  assert.deepEqual(under(button, 308), []);
  assert.deepEqual(under(rect(311, 195, 279, 84), 360), []);
});

const ok = (name: string, button = true, box = rect(10, 10, 100, 50)): TitleItem => ({
  name,
  button,
  box,
  clip: rect(0, 0, 640, 360),
  misses: [],
});
const all = (): TitleItem[] => [ok(HEADING, false), ...TITLE_BUTTONS.map((b) => ok(b))];

test('the heading and every button must be there', () => {
  assert.deepEqual(titleProblems(all()), []);
  assert.deepEqual(titleProblems(all().filter((i) => i.name !== 'Credits')), [
    'the "Credits" button is missing',
  ]);
  assert.deepEqual(titleProblems(all().slice(1)), ['the heading is missing']);
});

test('a button under 44 px is a problem, a small heading is not', () => {
  const small = rect(10, 10, 100, 40);
  const items = all().map((i) => (i.name === 'Continue' || !i.button ? { ...i, box: small } : i));
  assert.deepEqual(titleProblems(items), ['the "Continue" button is 100x40px, under 44px']);
});

test('a cut-off heading is a problem', () => {
  const items = all().map((i) => (i.button ? i : { ...i, box: rect(-20, 0, 680, 80) }));
  assert.deepEqual(titleProblems(items), ['the heading is cut off (20px left, 20px right)']);
});

test('the labels match the Title scene', () => {
  const scene = readFileSync(
    new URL('../../../src/game/scenes/TitleScene.ts', import.meta.url),
    'utf8',
  );
  assert.ok(scene.includes(`TITLE_TEXT = "${HEADING}"`));
  for (const label of TITLE_BUTTONS) assert.ok(scene.includes(`'${label}'`), label);
});

test('windows at both sides of the rows switch, at normal and largest text, with a finished save', () => {
  assert.deepEqual(
    TITLE_SIZES.map((s) => `${s.width}x${s.height}`),
    [
      '1920x763',
      '1366x769',
      '1920x762',
      '1280x900',
      '1024x768',
      '1366x720',
      '1280x720',
      '1280x700',
      '960x540',
      '900x506',
      '640x360',
    ],
  );
  // The sizes above are only worth measuring while they straddle the switch.
  const scene = readFileSync(
    new URL('../../../src/game/scenes/TitleScene.ts', import.meta.url),
    'utf8',
  );
  assert.ok(scene.includes('@media (max-height:762px), (max-width:1355px)'));
  assert.deepEqual(TEXT_SIZES, ['normal', 'max']);
  const save = JSON.parse(finishedSave('max')) as {
    completedChapters: string[];
    endingsFound: string[];
    settings: { textSize: string };
  };
  const types = readFileSync(new URL('../../../src/story/types.ts', import.meta.url), 'utf8');
  const ids = /CHAPTER_IDS = \[([^\]]*)\]/.exec(types)![1]!.match(/ch[\w-]+/g);
  assert.deepEqual(save.completedChapters, ids);
  assert.ok(save.endingsFound.length > 0);
  assert.equal(save.settings.textSize, 'max');
});
