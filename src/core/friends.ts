import type { Chapter, ChapterId } from '../story/types';

/** A cast member the player has met: the id, and the first finished chapter they appear in. */
export interface FriendMet {
  /** Cast id from a chapter's art manifest (for example `tera`). */
  readonly id: string;
  /** The chapter's place in the registry plus 1. */
  readonly chapterNumber: number;
  readonly chapterTitle: string;
}

/** The player's own character; not a friend they meet. */
const PROTAGONIST = 'tachyon';

/** Cast ids that are one character (docs/story/CAST.md: Garry the Gamma Ray / Green Light). */
const ALIASES: Readonly<Record<string, string>> = { 'garry-green': 'garry' };

/**
 * Cast members from finished chapters, in the order they first appear in the registry, each once.
 * The protagonist is left out and aliases are folded into one friend (first met = earliest
 * chapter). Reads the existing `art.cast` data; a chapter without art adds nobody.
 */
export function friendsMet(
  save: { readonly completedChapters: readonly ChapterId[] },
  chapters: readonly Chapter[],
): readonly FriendMet[] {
  const seen = new Set<string>();
  const out: FriendMet[] = [];
  chapters.forEach((chapter, index) => {
    if (!save.completedChapters.includes(chapter.id)) return;
    for (const raw of chapter.art?.cast ?? []) {
      const id = ALIASES[raw] ?? raw;
      if (id === PROTAGONIST) continue;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ id, chapterNumber: index + 1, chapterTitle: chapter.title });
    }
  });
  return out;
}
