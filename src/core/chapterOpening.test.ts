import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../story/chapters';
import { COSMIC_EVENTS } from '../story/cosmicCalendar';
import type { Chapter } from '../story/types';
import { chapterOpening } from './chapterOpening';

describe('chapterOpening', () => {
  it('gives number, title, era and the calendar date for ch05', () => {
    const ch05 = CHAPTERS[4]!;
    const o = chapterOpening(ch05);
    expect(o.number).toBe(5);
    expect(o.title).toBe(ch05.title);
    expect(o.era).toBe(ch05.era);
    expect(o.calendar).toMatch(/^\d{1,2} [A-Z][a-z]+$/);
  });

  it('carries the chapter quote, or null', () => {
    expect(chapterOpening(CHAPTERS[0]!).quote).toBe('Every journey starts with one spin.');
    const bare = { ...CHAPTERS[0]!, quote: undefined } as Chapter;
    expect(chapterOpening(bare, [bare]).quote).toBeNull();
  });

  it('uses the earliest event when several match, and null when none does', () => {
    const ch = CHAPTERS[0]!;
    const events = [
      { ...COSMIC_EVENTS[0]!, id: 'late', yearsAgo: 4.6e9, chapterId: ch.id },
      { ...COSMIC_EVENTS[0]!, id: 'early', yearsAgo: 13.8e9, chapterId: ch.id },
    ];
    expect(chapterOpening(ch, CHAPTERS, events).calendar).toBe('1 January');
    const lone = { ...ch, id: 'nope' } as unknown as Chapter;
    expect(chapterOpening(lone, [lone], events).calendar).toBeNull();
    expect(chapterOpening(lone, [lone], events).number).toBe(1);
  });

  it('dates a chapter by its marked event, even when an earlier one matches', () => {
    const ch = CHAPTERS[0]!;
    const early = { ...COSMIC_EVENTS[0]!, id: 'early', yearsAgo: 13.8e9, chapterId: ch.id };
    const marked = { ...early, id: 'marked', yearsAgo: 4.54e9, datesChapter: true };
    expect(chapterOpening(ch, CHAPTERS, [early, marked]).calendar).toBe('2 September');
    expect(chapterOpening(ch, CHAPTERS, [marked, early]).calendar).toBe('2 September');
  });

  it('gives number 0 for a chapter id not in the list', () => {
    const stray = { ...CHAPTERS[0]!, id: 'not-listed' } as unknown as Chapter;
    expect(chapterOpening(stray, CHAPTERS).number).toBe(0);
  });
});
