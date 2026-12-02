import { describe, expect, it } from 'vitest';
import {
  FEEDBACK_KEY,
  MAX_FEEDBACK_ENTRIES,
  exportCode,
  loadFeedback,
  recordConfusing,
  recordRating,
} from './feedback';
import type { StorageLike } from './save';

function memStore(): StorageLike {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
}

describe('feedback store', () => {
  it('round-trips ratings and confusing notes', () => {
    const s = memStore();
    recordRating(s, 'ch01', 3);
    recordConfusing(s, 'ch01', 4);
    expect(loadFeedback(s)).toEqual([
      { kind: 'rating', chapterId: 'ch01', value: 3 },
      { kind: 'confusing', chapterId: 'ch01', value: 4 },
    ]);
  });

  it('caps the size, dropping the oldest', () => {
    const s = memStore();
    for (let i = 0; i < MAX_FEEDBACK_ENTRIES + 20; i++) recordConfusing(s, 'c', i);
    const all = loadFeedback(s);
    expect(all).toHaveLength(MAX_FEEDBACK_ENTRIES);
    expect(all[0]?.value).toBe(20);
  });

  it('never throws on a broken store', () => {
    const bad: StorageLike = {
      getItem: () => {
        throw new Error('no');
      },
      setItem: () => {
        throw new Error('no');
      },
      removeItem: () => {
        throw new Error('no');
      },
    };
    expect(() => recordRating(bad, 'a', 1)).not.toThrow();
    expect(() => recordConfusing(bad, 'a', 1)).not.toThrow();
    expect(loadFeedback(bad)).toEqual([]);
    expect(() => exportCode(bad)).not.toThrow();
    const junk = memStore();
    junk.setItem(FEEDBACK_KEY, '{not json');
    expect(loadFeedback(junk)).toEqual([]);
  });

  it('exports a short letters-and-digits code for 12 chapters', () => {
    const s = memStore();
    for (let i = 1; i <= 12; i++) {
      const id = `ch${i}-some-long-chapter-slug`;
      recordRating(s, id, 2);
      for (let j = 0; j < 12; j++) recordConfusing(s, id, j);
    }
    const code = exportCode(s);
    expect(code.length).toBeLessThan(40);
    expect(code).toMatch(/^[A-Z0-9]+$/);
    expect(exportCode(memStore())).toBe('F');
  });
});
