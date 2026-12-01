/**
 * Fact book: the fact cards of finished chapters. Pure: no phaser, three or DOM.
 * Display numbers come from registry order; ids stay stable.
 */
import type { Chapter, ChapterId, FactCard, SaveState } from '../story/types';

export interface FactBookChapter {
  readonly id: ChapterId;
  readonly title: string;
  /** 1-based, from registry order. */
  readonly number: number;
  readonly cards: readonly FactCard[];
}

/** One group per finished chapter that has cards, in registry order. Empty save gives []. */
export function factBook(
  registry: readonly Chapter[],
  save: Pick<SaveState, 'completedChapters'>,
): readonly FactBookChapter[] {
  const out: FactBookChapter[] = [];
  registry.forEach((chapter, i) => {
    if (!save.completedChapters.includes(chapter.id)) return;
    if (chapter.facts.length === 0) return;
    out.push({ id: chapter.id, title: chapter.title, number: i + 1, cards: chapter.facts });
  });
  return out;
}
