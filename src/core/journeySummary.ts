/**
 * The player's journey as rows for the ending card (T-1733): one row per chapter, sorted by
 * calendar date, oldest first (a chapter's date is its earliest cosmic event, so registry order
 * is not date order). Dateless chapters go last; ties keep registry order. Pure: no phaser,
 * three or DOM.
 */
import type { CosmicEvent } from '../story/cosmicCalendar';
import { COSMIC_EVENTS } from '../story/cosmicCalendar';
import type { Chapter } from '../story/types';
import { chapterOpening } from './chapterOpening';

export interface JourneyRow {
  readonly chapterId: string;
  readonly number: number;
  readonly title: string;
  /** Such as "2 September", or null when no cosmic event matches. */
  readonly calendar: string | null;
}

/** Rows for `chapters`; when `completed` is given, only those chapters. */
export function journeySummary(
  chapters: readonly Chapter[],
  completed?: readonly string[],
  events: readonly CosmicEvent[] = COSMIC_EVENTS,
): JourneyRow[] {
  const oldest = (id: string): number => {
    let best = -1;
    for (const e of events) if (e.chapterId === id && e.yearsAgo > best) best = e.yearsAgo;
    return best;
  };
  return chapters
    .filter((c) => !completed || completed.includes(c.id))
    .map((c, order) => ({ c, order, age: oldest(c.id) }))
    .sort((a, b) => {
      if ((a.age < 0) !== (b.age < 0)) return a.age < 0 ? 1 : -1;
      return b.age - a.age || a.order - b.order;
    })
    .map(({ c }) => {
      const o = chapterOpening(c, chapters, events);
      return { chapterId: c.id, number: o.number, title: o.title, calendar: o.calendar };
    });
}
