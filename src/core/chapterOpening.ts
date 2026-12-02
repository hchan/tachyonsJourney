/**
 * What a chapter's opening card says (T-0926): number, title, era and the cosmic calendar date.
 * Pure: no phaser, three or DOM.
 */
import { COSMIC_EVENTS, type CosmicEvent } from '../story/cosmicCalendar';
import { CHAPTERS } from '../story/chapters';
import type { Chapter } from '../story/types';
import { toCalendar } from './cosmicCalendar';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export interface ChapterOpening {
  /** Display number: list order in the chapter registry, from 1. */
  readonly number: number;
  readonly title: string;
  readonly era: string;
  /** Date such as "2 September" of the earliest matching cosmic event, or null when none matches. */
  readonly calendar: string | null;
}

export function chapterOpening(
  chapter: Chapter,
  chapters: readonly Chapter[] = CHAPTERS,
  events: readonly CosmicEvent[] = COSMIC_EVENTS,
): ChapterOpening {
  const number = chapters.findIndex((c) => c.id === chapter.id) + 1;
  let earliest: CosmicEvent | undefined;
  for (const e of events) {
    if (e.chapterId !== chapter.id) continue;
    if (!earliest || e.yearsAgo > earliest.yearsAgo) earliest = e;
  }
  let calendar: string | null = null;
  if (earliest) {
    const d = toCalendar(earliest.yearsAgo);
    calendar = `${d.day} ${MONTH_NAMES[d.month - 1] ?? ''}`;
  }
  return { number, title: chapter.title, era: chapter.era, calendar };
}
