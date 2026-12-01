/**
 * Chapter select after the game has been finished once. Pure: no phaser, three or DOM.
 * Display numbers come from registry order; ids stay stable.
 */
import type { Chapter, ChapterId, SaveState } from '../story/types';

/** `play`: can be replayed; `locked`: not finished yet; `coming-soon`: no story or steps yet. */
export type ChapterChoiceState = 'play' | 'locked' | 'coming-soon';

export interface ChapterChoice {
  readonly id: ChapterId;
  readonly title: string;
  /** 1-based, from registry order. */
  readonly number: number;
  readonly state: ChapterChoiceState;
}

/** Chapter select opens once any ending is found, so rewinding for another ending keeps it open. */
export function chapterSelectUnlocked(save: SaveState): boolean {
  return save.ending !== null || save.endingsFound.length > 0;
}

/** One choice per registry chapter, in registry order. */
export function chapterChoices(
  registry: readonly Chapter[],
  save: SaveState,
): readonly ChapterChoice[] {
  const unlocked = chapterSelectUnlocked(save);
  return registry.map((chapter, i) => {
    const comingSoon = chapter.status === 'placeholder' || chapter.steps.length === 0;
    const state: ChapterChoiceState = comingSoon
      ? 'coming-soon'
      : unlocked && save.completedChapters.includes(chapter.id)
        ? 'play'
        : 'locked';
    return { id: chapter.id, title: chapter.title, number: i + 1, state };
  });
}
