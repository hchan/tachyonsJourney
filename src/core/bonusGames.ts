import type { Chapter, ChapterId } from '../story/types';

/** One bonus mini-game: an extra game no step of its chapter plays. */
export interface BonusGame {
  readonly miniGameId: string;
  readonly chapterId: ChapterId;
  /** The chapter's place in the registry plus 1. */
  readonly chapterNumber: number;
  readonly chapterTitle: string;
  readonly mission: string;
  readonly unlocked: boolean;
}

/** Bonus games in registry order; unlocked once their chapter is completed. Placeholder chapters are skipped. */
export function bonusGames(
  registry: readonly Chapter[],
  completed: readonly ChapterId[],
): readonly BonusGame[] {
  const out: BonusGame[] = [];
  registry.forEach((chapter, index) => {
    if (chapter.status === 'placeholder') return;
    const named = new Set<string>();
    for (const step of chapter.steps) {
      if (step.kind === 'minigame') named.add(step.miniGameId);
    }
    for (const game of chapter.extraMiniGames ?? []) {
      if (named.has(game.id)) continue;
      out.push({
        miniGameId: game.id,
        chapterId: chapter.id,
        chapterNumber: index + 1,
        chapterTitle: chapter.title,
        mission: game.mission,
        unlocked: completed.includes(chapter.id),
      });
    }
  });
  return out;
}
