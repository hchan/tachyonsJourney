import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTINUE_RE } from '../helpers.ts';
import {
  CONFIRM_YES,
  CONTINUE_FALLBACK,
  FIRST_SCREEN_SELECTOR,
  loadTitle,
  OVERLAY_SELECTOR,
  startFromTitle,
  type TitleIo,
} from './matrix.ts';

function fake(buttons: string[]): { io: TitleIo; clicks: string[] } {
  const clicks: string[] = [];
  const io: TitleIo = {
    click: async (re) => {
      const hit = buttons.find((b) => new RegExp(re).test(b));
      if (hit) clicks.push(hit);
      return hit !== undefined;
    },
    appears: async (re) => buttons.some((b) => new RegExp(re).test(b)),
  };
  return { io, clicks };
}

test('a save exists: New game then the confirm Yes is clicked', async () => {
  const { io, clicks } = fake(['New game', 'Yes', 'No']);
  assert.equal(await startFromTitle(io), true);
  assert.deepEqual(clicks, ['New game', 'Yes']);
});

test('no save: New game alone, no confirm to answer', async () => {
  const { io, clicks } = fake(['New game']);
  assert.equal(await startFromTitle(io), true);
  assert.deepEqual(clicks, ['New game']);
});

test('only Continue: it is clicked', async () => {
  const { io, clicks } = fake(['Continue: Chapter 1, The Big Bang']);
  assert.equal(await startFromTitle(io), true);
  assert.deepEqual(clicks, ['Continue: Chapter 1, The Big Bang']);
});

test('no button at all reports false', async () => {
  assert.equal(await startFromTitle(fake([]).io), false);
});

test('the confirm label matches the Title text', () => {
  assert.match('Yes', new RegExp(CONFIRM_YES));
});

test('the first-screen wait and the overlay measure include the opening card', () => {
  assert.equal(
    FIRST_SCREEN_SELECTOR,
    '.chapter-opening, .dialogue-box, button[aria-label="Skip the Big Bang"]',
  );
  assert.match(OVERLAY_SELECTOR, /\.chapter-opening/);
});

test('the Continue fallback is CONTINUE_RE and matches the long label', () => {
  assert.equal(CONTINUE_FALLBACK, CONTINUE_RE);
  assert.match('Continue: Chapter 2, Stars', new RegExp(CONTINUE_FALLBACK));
});

function loader(results: boolean[]): { navs: () => number; io: Parameters<typeof loadTitle>[0] } {
  let navs = 0;
  let polls = 0;
  return {
    navs: () => navs,
    io: {
      navigate: async () => {
        navs++;
      },
      titleAppears: async () => results[polls++] ?? false,
    },
  };
}

test('Title shows first time: one navigation, no reload', async () => {
  const l = loader([true]);
  assert.equal(await loadTitle(l.io), true);
  assert.equal(l.navs(), 1);
});

test('first try fails, second succeeds: ok after one reload', async () => {
  const l = loader([false, true]);
  assert.equal(await loadTitle(l.io), true);
  assert.equal(l.navs(), 2);
});

test('both tries fail: false, and only one reload', async () => {
  const l = loader([false, false]);
  assert.equal(await loadTitle(l.io), false);
  assert.equal(l.navs(), 2);
});
