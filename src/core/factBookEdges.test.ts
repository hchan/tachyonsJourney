import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../story/chapters';
import type { Chapter } from '../story/types';
import { factBook } from './factBook';

const save = (completedChapters: Chapter['id'][]) => ({ completedChapters });

describe('factBook edge cases', () => {
  it('ignores a completed id that is not in the registry', () => {
    const ch01 = CHAPTERS[0] as Chapter;
    const book = factBook(CHAPTERS, save(['no-such-chapter' as Chapter['id'], ch01.id]));
    expect(book.map((g) => g.id)).toEqual([ch01.id]);
    expect(factBook(CHAPTERS, save(['no-such-chapter' as Chapter['id']]))).toEqual([]);
  });

  it('gives one group for a duplicated completed id', () => {
    const ch01 = CHAPTERS[0] as Chapter;
    const book = factBook(CHAPTERS, save([ch01.id, ch01.id, ch01.id]));
    expect(book).toHaveLength(1);
    expect(book[0]?.id).toBe(ch01.id);
  });

  it('does not mutate the registry or the save', () => {
    const completed = CHAPTERS.map((c) => c.id).reverse();
    const reg = [...CHAPTERS];
    const regBefore = JSON.stringify(reg);
    const saveBefore = JSON.stringify(completed);
    const s = save(completed);
    factBook(reg, s);
    expect(JSON.stringify(reg)).toBe(regBefore);
    expect(JSON.stringify(completed)).toBe(saveBefore);
    expect(s.completedChapters).toBe(completed);
  });

  it('with every chapter completed, lists shipped facts in registry order and keeps titles', () => {
    // Completion order is reversed on purpose: output must follow registry order.
    const book = factBook(CHAPTERS, save(CHAPTERS.map((c) => c.id).reverse()));
    const withFacts = CHAPTERS.filter((c) => c.facts.length > 0);
    expect(withFacts.length).toBeGreaterThan(0);
    expect(book.map((g) => g.id)).toEqual(withFacts.map((c) => c.id));
    expect(book.map((g) => g.title)).toEqual(withFacts.map((c) => c.title));
    for (const g of book) {
      expect(g.title.length).toBeGreaterThan(0);
      expect(g.cards.length).toBeGreaterThan(0);
    }
    // Numbers are 1-based registry positions; strictly increasing.
    expect(book.map((g) => g.number)).toEqual(
      CHAPTERS.flatMap((c, i) => (c.facts.length > 0 ? [i + 1] : [])),
    );
    // Pinned: when every chapter ships facts, numbers run 1..N with no gaps.
    if (withFacts.length === CHAPTERS.length) {
      expect(book.map((g) => g.number)).toEqual(CHAPTERS.map((_, i) => i + 1));
    }
  });
});
