/**
 * What a chapter's opening card says (T-0926): number, title, era and the cosmic calendar date.
 * Pure: no phaser, three or DOM.
 */
import { COSMIC_EVENTS, type CosmicEvent } from '../story/cosmicCalendar';
import { CHAPTERS } from '../story/chapters';
import type { Chapter } from '../story/types';
import { MONTH_NAMES, toCalendar } from './cosmicCalendar';


export interface ChapterOpening {
  /** Display number: list order in the chapter registry, from 1. */
  readonly number: number;
  readonly title: string;
  readonly era: string;
  /** The chapter's motto; absent or null when it has none. */
  readonly quote?: string | null;
  /** Date such as "2 September" of the event that dates the chapter, or null when none matches. */
  readonly calendar: string | null;
}

/** The event marked `datesChapter`, else the chapter's earliest; undefined when none matches. */
export function chapterDateEvent(
  chapterId: string,
  events: readonly CosmicEvent[] = COSMIC_EVENTS,
): CosmicEvent | undefined {
  let best: CosmicEvent | undefined;
  for (const e of events) {
    if (e.chapterId !== chapterId) continue;
    if (e.datesChapter) return e;
    if (!best || e.yearsAgo > best.yearsAgo) best = e;
  }
  return best;
}

export function chapterOpening(
  chapter: Chapter,
  chapters: readonly Chapter[] = CHAPTERS,
  events: readonly CosmicEvent[] = COSMIC_EVENTS,
): ChapterOpening {
  const number = chapters.findIndex((c) => c.id === chapter.id) + 1;
  const dated = chapterDateEvent(chapter.id, events);
  let calendar: string | null = null;
  if (dated) {
    const d = toCalendar(dated.yearsAgo);
    calendar = `${d.day} ${MONTH_NAMES[d.month - 1] ?? ''}`;
  }
  return { number, title: chapter.title, era: chapter.era, quote: chapter.quote ?? null, calendar };
}
