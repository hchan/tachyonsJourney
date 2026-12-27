import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../story/chapters';
import { chapterOpening } from './chapterOpening';
import { MONTH_NAMES } from './cosmicCalendar';
import { journeySummary } from './journeySummary';

describe('journeySummary', () => {
  it('gives one row per chapter, with its title and date or null', () => {
    const rows = journeySummary(CHAPTERS);
    expect(rows).toHaveLength(CHAPTERS.length);
    rows.forEach((r) => {
      const c = CHAPTERS.find((x) => x.id === r.chapterId)!;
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

  const dayOfYear = (calendar: string): number => {
    const [day, month] = calendar.split(' ');
    return MONTH_NAMES.indexOf(month as (typeof MONTH_NAMES)[number]) * 31 + Number(day);
  };

  it('sorts the real chapters by calendar date, oldest first', () => {
    const dated = journeySummary(CHAPTERS, CHAPTERS.map((c) => c.id)).filter((r) => r.calendar);
    expect(dated.length).toBeGreaterThan(1);
    const days = dated.map((r) => dayOfYear(r.calendar!));
    expect(days).toEqual([...days].sort((a, b) => a - b));
  });

  it('gives ch12 a null date with the real events and puts it last', () => {
    const rows = journeySummary(CHAPTERS, CHAPTERS.map((c) => c.id));
    const last = rows[rows.length - 1]!;
    expect(last.chapterId).toBe(CHAPTERS[11]!.id);
    expect(last.calendar).toBeNull();
    expect(rows.filter((r) => r.calendar === null)).toHaveLength(1);
  });

  it('sorts a chapter by the event that dates it, not by an earlier one', () => {
    const [a, b] = CHAPTERS as readonly [(typeof CHAPTERS)[number], (typeof CHAPTERS)[number]];
    const ev = (id: string, chapterId: (typeof CHAPTERS)[number]['id'], yearsAgo: number) =>
      ({ id, yearsAgo, title: id, body: '', tag: 'established', chapterId }) as const;
    const events = [ev('old', a.id, 13e9), { ...ev('marked', a.id, 1e9), datesChapter: true }];
    const rows = journeySummary([a, b], undefined, [...events, ev('mid', b.id, 5e9)]);
    expect(rows.map((r) => r.chapterId)).toEqual([b.id, a.id]);
  });

  it('puts chapter 7 between chapters 5 and 6 with the real events', () => {
    const numbers = journeySummary(CHAPTERS).map((r) => r.number);
    const at = numbers.indexOf(5);
    expect(numbers.slice(at, at + 3)).toEqual([5, 7, 6]);
  });

  it('puts chapter 11 after chapter 10, dated 31 December (T-1974)', () => {
    const rows = journeySummary(CHAPTERS);
    expect(rows.map((r) => r.number)).toEqual([1, 2, 3, 4, 5, 7, 6, 8, 9, 10, 11, 12]);
    expect(rows.find((r) => r.number === 11)!.calendar).toBe('31 December');
  });

  it('keeps registry order for chapters with the same date', () => {
    const [a, b] = CHAPTERS as readonly [(typeof CHAPTERS)[number], (typeof CHAPTERS)[number]];
    const ev = (id: string, chapterId: (typeof CHAPTERS)[number]['id']) =>
      ({ id, yearsAgo: 1e9, title: id, body: '', tag: 'established', chapterId }) as const;
    const rows = journeySummary([b, a], undefined, [ev('x', a.id), ev('y', b.id)]);
    expect(rows.map((r) => r.chapterId)).toEqual([b.id, a.id]);
  });
});
