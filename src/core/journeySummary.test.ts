import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../story/chapters';
import { chapterOpening } from './chapterOpening';
import { journeySummary } from './journeySummary';

describe('journeySummary', () => {
  it('gives one row per chapter in registry order, with its date or null', () => {
    const rows = journeySummary(CHAPTERS);
    expect(rows).toHaveLength(CHAPTERS.length);
    rows.forEach((r, i) => {
      const c = CHAPTERS[i]!;
      expect(r.chapterId).toBe(c.id);
      expect(r.title).toBe(c.title);
      expect(r.calendar).toBe(chapterOpening(c).calendar);
    });
  });

  it('keeps only finished chapters when a completed list is given', () => {
    const first = CHAPTERS[0]!.id;
    const rows = journeySummary(CHAPTERS, [first, 'nope']);
    expect(rows.map((r) => r.chapterId)).toEqual([first]);
  });

  it('uses null for a chapter with no cosmic event', () => {
    const rows = journeySummary(CHAPTERS.slice(0, 1), undefined, []);
    expect(rows[0]!.calendar).toBeNull();
  });
});
