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

  it('drops out-of-range ratings on load and keeps good entries', () => {
    const s = memStore();
    s.setItem(
      FEEDBACK_KEY,
      JSON.stringify([
        { kind: 'rating', chapterId: 'a', value: 7 },
        { kind: 'rating', chapterId: 'a', value: 0 },
        { kind: 'rating', chapterId: 'a', value: 2 },
        { kind: 'confusing', chapterId: 'a', value: 7 },
      ]),
    );
    expect(loadFeedback(s)).toEqual([
      { kind: 'rating', chapterId: 'a', value: 2 },
      { kind: 'confusing', chapterId: 'a', value: 7 },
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
    expect(() => exportCode(bad, ['a'])).not.toThrow();
    const junk = memStore();
    junk.setItem(FEEDBACK_KEY, '{not json');
    expect(loadFeedback(junk)).toEqual([]);
  });

  it('exports a short letters-and-digits code for 12 chapters', () => {
    const s = memStore();
    const ids = Array.from({ length: 12 }, (_, i) => `ch${i + 1}-some-long-chapter-slug`);
    for (const id of ids) {
      recordRating(s, id, 2);
      for (let j = 0; j < 12; j++) recordConfusing(s, id, j);
    }
    const code = exportCode(s, ids);
    expect(code.length).toBeLessThan(40);
    expect(code).toMatch(/^[A-Z0-9]+$/);
    expect(exportCode(memStore(), ids)).toBe('F');
  });

  it('gives 12 distinct chapters 12 distinct tags and skips unknown ids', () => {
    const s = memStore();
    const ids = Array.from({ length: 12 }, (_, i) => `chapter-${i}`);
    for (const id of ids) recordRating(s, id, 1);
    recordRating(s, 'not-a-chapter', 3);
    const code = exportCode(s, ids);
    expect(code).toHaveLength(25);
    const tags = new Set<string>();
    for (let i = 1; i < code.length; i += 2) tags.add(code[i] ?? '');
    expect(tags.size).toBe(12);
    expect(tags.has('B')).toBe(true);
  });
});
