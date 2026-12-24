/**
 * The player's journey as rows for the ending card (T-1733): one row per chapter, in registry
 * order (which is calendar order, oldest first). Pure: no phaser, three or DOM.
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
  return chapters
    .filter((c) => !completed || completed.includes(c.id))
    .map((c) => {
      const o = chapterOpening(c, chapters, events);
      return { chapterId: c.id, number: o.number, title: o.title, calendar: o.calendar };
    });
}
