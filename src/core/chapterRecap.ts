/**
 * "What did we learn?" recap for the end of a chapter. Pure: only story types.
 */
import type { Chapter, FactTag } from '../story/types';

export const RECAP_HEADING = 'What did we learn?';
export const RECAP_MAX_ITEMS = 3;

/** Draft wording (owner to review). */
export function recapCalendarLine(calendar: string): string {
  return `On the cosmic calendar, this was ${calendar}.`;
}

export interface RecapItem {
  readonly factId: string;
  readonly title: string;
  readonly tag: FactTag;
}

export interface ChapterRecap {
  readonly heading: string;
  readonly chapterId: string;
  readonly chapterTitle: string;
  readonly items: readonly RecapItem[];
}

/** Facts named by `facts` steps in step order (no repeats), else `chapter.facts`; max 3. Null if none. */
export function chapterRecap(chapter: Chapter): ChapterRecap | null {
  if (chapter.status === 'placeholder') return null;
  const byId = new Map(chapter.facts.map((f) => [f.id, f]));
  const ids: string[] = [];
  for (const step of chapter.steps) {
    if (step.kind !== 'facts') continue;
    for (const id of step.factIds) {
      if (byId.has(id) && !ids.includes(id)) ids.push(id);
    }
  }
  if (ids.length === 0) {
    for (const f of chapter.facts) if (!ids.includes(f.id)) ids.push(f.id);
  }
  const items = ids.slice(0, RECAP_MAX_ITEMS).map((id) => {
    const f = byId.get(id)!;
    return { factId: f.id, title: f.title, tag: f.tag };
  });
  if (items.length === 0) return null;
  return {
    heading: RECAP_HEADING,
    chapterId: chapter.id,
    chapterTitle: chapter.title,
    items,
  };
}
