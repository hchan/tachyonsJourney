import { describe, expect, it } from 'vitest';
import { nextFocusIndex } from './focusCycle';

describe('nextFocusIndex', () => {
  const order = ['a', 'b', 'c'];
  it('returns -1 for an empty list', () => {
    expect(nextFocusIndex([], 'a', false)).toBe(-1);
    expect(nextFocusIndex([], null, true)).toBe(-1);
  });
  it('enters at the first element on Tab when focus is outside the list', () => {
    expect(nextFocusIndex(order, 'x', false)).toBe(0);
    expect(nextFocusIndex(order, null, false)).toBe(0);
  });
  it('enters at the last element on Shift+Tab when focus is outside the list', () => {
    expect(nextFocusIndex(order, 'x', true)).toBe(2);
  });
  it('wraps forward from the last element', () => {
    expect(nextFocusIndex(order, 'c', false)).toBe(0);
  });
  it('wraps backward from the first element', () => {
    expect(nextFocusIndex(order, 'a', true)).toBe(2);
  });
  it('steps within the list', () => {
    expect(nextFocusIndex(order, 'a', false)).toBe(1);
    expect(nextFocusIndex(order, 'c', true)).toBe(1);
  });
  it('stays on a single-element list in both directions', () => {
    expect(nextFocusIndex(['a'], 'a', false)).toBe(0);
    expect(nextFocusIndex(['a'], 'a', true)).toBe(0);
  });
  it('enters at the last element on Shift+Tab when nothing is focused', () => {
    expect(nextFocusIndex(order, null, true)).toBe(order.length - 1);
  });
});
