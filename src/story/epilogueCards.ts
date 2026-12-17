import { ENDINGS, resolveEnding } from './endings';
import { ENDING_IDS } from './types';
import type { EndingId, FactTag } from './types';

/** One "other ending" card. Story lines are left out so nothing is spoiled. */
export interface EpilogueCard {
  readonly id: EndingId;
  readonly title: string;
  readonly tag: FactTag;
  readonly note: string;
  readonly found: boolean;
}

/**
 * The other four endings, in ENDING_IDS order. An unknown or missing
 * `current` counts as the default (`CANONICAL_ENDING`) ending.
 */
export function epilogueCards(current: unknown, found: readonly EndingId[]): EpilogueCard[] {
  const now: EndingId = resolveEnding(current).id;
  return ENDING_IDS.filter((id) => id !== now).map((id) => ({
    id,
    title: ENDINGS[id].title,
    tag: ENDINGS[id].tag,
    note: ENDINGS[id].note,
    found: found.includes(id),
  }));
}
