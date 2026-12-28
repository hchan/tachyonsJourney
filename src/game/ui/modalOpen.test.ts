import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MODAL_SELECTOR, otherModalOpen, shieldDialogs } from './modalOpen';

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

describe('shieldDialogs (T-2077)', () => {
  /** A fake game box: `press` sends a pointerdown and says whether it was cancelled. */
  function fakeHost() {
    const marks = new Set<string>();
    const listeners = new Set<(e: unknown) => void>();
    const page = { dialog: true };
    const host = {
      setAttribute: (k: string) => void marks.add(k),
      removeAttribute: (k: string) => void marks.delete(k),
      addEventListener: (type: string, f: (e: unknown) => void) => {
        if (type === 'pointerdown') listeners.add(f);
      },
      removeEventListener: (type: string, f: (e: unknown) => void) => {
        if (type === 'pointerdown') listeners.delete(f);
      },
      querySelector: (s: string) =>
        page.dialog && s === ':scope > [aria-modal="true"]:not([hidden])' ? {} : null,
    };
    const press = (target: unknown = host): boolean => {
      let cancelled = false;
      const e = { target, preventDefault: () => (cancelled = true) };
      for (const f of listeners) f(e);
      return cancelled;
    };
    return { host: host as unknown as HTMLElement, marks, listeners, page, press };
  }

  it('cancels a press on the sheet, so the focus stays in the dialog', () => {
    const t = fakeHost();
    shieldDialogs(t.host);
    expect([...t.marks]).toEqual(['data-dialog-shield']);
    expect(t.press()).toBe(true);
  });

  it('leaves a press inside the dialog alone, and every press with no dialog open', () => {
    const t = fakeHost();
    shieldDialogs(t.host);
    expect(t.press({})).toBe(false);
    t.page.dialog = false;
    expect(t.press()).toBe(false);
  });

  it('the undo leaves nothing behind', () => {
    const t = fakeHost();
    shieldDialogs(t.host)();
    expect(t.marks.size).toBe(0);
    expect(t.listeners.size).toBe(0);
  });

  it('does nothing without a game box, or on a fake one that cannot undo', () => {
    expect(() => shieldDialogs(null)()).not.toThrow();
    expect(() => shieldDialogs(undefined)()).not.toThrow();
    // The mini-game contract tests' fake element (testing/sceneHarness.ts).
    const half = { setAttribute: () => {}, addEventListener: () => {} };
    expect(() => shieldDialogs(half as unknown as HTMLElement)()).not.toThrow();
  });

  it('index.html draws the sheet over the whole page, under the dialogs, with nothing to see', () => {
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8').replace(
      /\/\*[\s\S]*?\*\//g,
      '',
    );
    const selector = `#game[data-dialog-shield]:has(> ${MODAL_SELECTOR}:not([hidden]))::after`;
    const at = html.indexOf(selector);
    expect(at).toBeGreaterThan(-1);
    const body = html.slice(html.indexOf('{', at) + 1, html.indexOf('}', at));
    expect(body).toContain('content: ""');
    expect(body).toContain('position: fixed');
    expect(body).toContain('inset: 0');
    // Hint and Keep going are at 19 (the sheet comes later, so it wins), dialogs at 20 and 21.
    expect(body).toContain('z-index: 19');
    expect(body).not.toMatch(/background|opacity|filter/);
  });
});
