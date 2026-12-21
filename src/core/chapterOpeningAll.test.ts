import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../story/chapters';
import { COSMIC_EVENTS } from '../story/cosmicCalendar';
import { chapterOpening } from './chapterOpening';
import { MONTH_NAMES } from './cosmicCalendar';

/** Sortable value of a "D Month" string: month index * 100 + day. */
function ordinal(calendar: string): number {
  const [day, month] = calendar.split(' ') as [string, string];
  return (MONTH_NAMES as readonly string[]).indexOf(month) * 100 + Number(day);
}

describe('chapterOpening across the whole registry', () => {
  it('has number, title and era for every chapter, in list order', () => {
    CHAPTERS.forEach((ch, i) => {
      const o = chapterOpening(ch);
      expect(o.number).toBe(i + 1);
      expect(o.title).toBe(ch.title);
      expect(o.title.length).toBeGreaterThan(0);
      expect(o.era).toBe(ch.era);
      expect(o.era.length).toBeGreaterThan(0);
    });
  });

  it('has a calendar that is either null (no event) or a "D Month" string (some event)', () => {
    for (const ch of CHAPTERS) {
      const o = chapterOpening(ch);
      const hasEvent = COSMIC_EVENTS.some((e) => e.chapterId === ch.id);
      if (hasEvent) {
        expect(o.calendar, ch.id).toMatch(/^\d{1,2} [A-Z][a-z]+$/);
        expect(MONTH_NAMES as readonly string[]).toContain(o.calendar!.split(' ')[1]);
      } else {
        expect(o.calendar, ch.id).toBeNull();
      }
    }
  });

  // Current behaviour pinned (reported in T-1116): ch07 (11 January) and ch11 (21 August) break the
  // registry-order rule, so they are excluded from the monotonic check and pinned exactly instead.
  // On purpose: fixing the ch07/ch11 dates (owner story question) turns this pin red; update it then.
  const OUT_OF_ORDER: Record<string, string> = {
    'ch07-a-planet-called-earth': '11 January',
    'ch11-war-within-the-universe': '21 August',
  };

  it('pins the two chapters whose calendar date is out of registry order', () => {
    for (const [id, date] of Object.entries(OUT_OF_ORDER)) {
      const ch = CHAPTERS.find((c) => c.id === id)!;
      expect(chapterOpening(ch).calendar, id).toBe(date);
    }
  });

  it('never moves the calendar date backwards in registry order (bar the pinned two)', () => {
    let prev = -1;
    for (const ch of CHAPTERS) {
      const { calendar } = chapterOpening(ch);
      if (calendar === null || ch.id in OUT_OF_ORDER) continue;
      const cur = ordinal(calendar);
      expect(cur, ch.id).toBeGreaterThanOrEqual(prev);
      prev = cur;
    }
  });

  it('picks the earliest event of a chapter: literal dates for known chapters', () => {
    const date = (id: string): string | null =>
      chapterOpening(CHAPTERS.find((c) => c.id === id)!).calendar;
    expect(date('ch01-she-said-yes')).toBe('1 January');
    expect(date('ch08-dinosaurs-to-mammals')).toBe('25 December');
    expect(date('ch03-birth-of-gamma-ray')).toBe('11 April');
    expect(date('ch04-escape-into-the-vacuum')).toBe('7 May');
    expect(date('ch10-the-runaway-galaxies')).toBe('31 December');
  });

  it('resolves equal yearsAgo to the same date whichever order the events come in', () => {
    const ch = CHAPTERS[0]!;
    const a = { ...COSMIC_EVENTS[0]!, id: 'a', yearsAgo: 4.6e9, chapterId: ch.id };
    const b = { ...a, id: 'b' };
    const first = chapterOpening(ch, CHAPTERS, [a, b]).calendar;
    expect(first).not.toBeNull();
    expect(chapterOpening(ch, CHAPTERS, [b, a]).calendar).toBe(first);
  });
});
