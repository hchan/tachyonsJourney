import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../story/chapters';
import type { Chapter } from '../story/types';
import { factBook } from './factBook';

const save = (completedChapters: Chapter['id'][]) => ({ completedChapters });

describe('factBook', () => {
  it('gives nothing for an empty save', () => {
    expect(factBook(CHAPTERS, save([]))).toEqual([]);
  });

  it('gives the finished chapter its cards with their tags', () => {
    const ch01 = CHAPTERS[0] as Chapter;
    const book = factBook(CHAPTERS, save([ch01.id]));
    expect(book).toHaveLength(1);
    expect(book[0]?.id).toBe(ch01.id);
    expect(book[0]?.number).toBe(1);
    expect(book[0]?.cards).toEqual(ch01.facts);
    expect(book[0]?.cards.length).toBeGreaterThan(0);
    for (const c of book[0]?.cards ?? []) {
      expect(['established', 'best-idea', 'what-if']).toContain(c.tag);
    }
  });

  it('keeps registry order and skips unfinished or fact-less chapters', () => {
    const a = CHAPTERS[2] as Chapter;
    const b = CHAPTERS[0] as Chapter;
    const empty: Chapter = { ...(CHAPTERS[1] as Chapter), facts: [] };
    const reg = [b, empty, a];
    const book = factBook(reg, save([a.id, empty.id, b.id]));
    expect(book.map((g) => g.id)).toEqual([b.id, a.id]);
    expect(book.map((g) => g.number)).toEqual([1, 3]);
    expect(factBook(reg, save([a.id])).map((g) => g.id)).toEqual([a.id]);
  });
});
