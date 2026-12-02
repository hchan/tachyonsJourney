import assert from 'node:assert/strict';
import { test } from 'node:test';
import { panelProblems } from './textmax.ts';

const VP = { width: 1280, height: 720 };
const noScroll = {
  scrollHeight: 300,
  clientHeight: 300,
  overflowY: 'visible',
  buttonsReachable: false,
};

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

test('an overflowing scroll container whose buttons can be scrolled into view is fine', () => {
  const box = { left: 0, top: 0, right: 1280, bottom: 900 };
  const scroll = {
    scrollHeight: 1400,
    clientHeight: 900,
    overflowY: 'auto',
    buttonsReachable: true,
  };
  assert.deepEqual(panelProblems(box, VP, scroll), []);
});

test('a scroll container whose buttons stay out of reach is a problem', () => {
  const box = { left: 0, top: 0, right: 1280, bottom: 900 };
  const scroll = {
    scrollHeight: 1400,
    clientHeight: 900,
    overflowY: 'auto',
    buttonsReachable: false,
  };
  assert.equal(panelProblems(box, VP, scroll).length, 1);
});

test('overflow: visible is not a scroll container even when taller than it looks', () => {
  const box = { left: 0, top: 0, right: 1280, bottom: 900 };
  const scroll = {
    scrollHeight: 1400,
    clientHeight: 900,
    overflowY: 'visible',
    buttonsReachable: true,
  };
  assert.equal(panelProblems(box, VP, scroll).length, 1);
});
