import { describe, expect, it } from 'vitest';
import { MODAL_SELECTOR, otherModalOpen } from './modalOpen';

/** Fake doc: answers only for the selectors it was told about. */
function fakeDoc(hits: Record<string, boolean>) {
  const asked: string[] = [];
  return {
    asked,
    querySelector(s: string) {
      asked.push(s);
      return hits[s] ? ({} as Element) : null;
    },
  };
}

describe('otherModalOpen', () => {
  it('uses the aria-modal selector', () => {
    expect(MODAL_SELECTOR).toBe('[aria-modal="true"]');
  });
  it('is false with no modal open', () => {
    expect(otherModalOpen(fakeDoc({}))).toBe(false);
  });
  it('is true when a modal is open', () => {
    expect(otherModalOpen(fakeDoc({ [MODAL_SELECTOR]: true }))).toBe(true);
  });
  it('excludes the given selector from the query', () => {
    const doc = fakeDoc({
      [`${MODAL_SELECTOR}:not(.chapter-opening)`]: false,
      [MODAL_SELECTOR]: true,
    });
    expect(otherModalOpen(doc, '.chapter-opening')).toBe(false);
    expect(doc.asked).toEqual([`${MODAL_SELECTOR}:not(.chapter-opening)`]);
  });
  it('is false for a doc without querySelector', () => {
    expect(otherModalOpen({})).toBe(false);
  });
  it('ignores aria-modal="false"', () => {
    // A tiny matcher: the page holds one dialog whose aria-modal is "false".
    const attr = 'false';
    const doc = {
      querySelector: (s: string) => (s.includes(`aria-modal="${attr}"`) ? ({} as Element) : null),
    };
    expect(otherModalOpen(doc)).toBe(false);
  });
});
