/**
 * Small pure helpers around the shared contracts in src/story/types.ts.
 * Save logic and progression belong to T-0013; this file only freezes the shapes.
 */
import {
  CHAPTER_IDS,
  SAVE_VERSION,
  type Chapter,
  type MiniGameInit,
  type MiniGameSpec,
  type SaveState,
  type Settings,
} from '../story/types';

/** A skip is offered after this many failed attempts (ADR 0004). */
export const FAILS_BEFORE_SKIP = 2;

export const DEFAULT_SETTINGS: Settings = {
  reducedMotion: false,
  textSize: 'normal',
  soundOn: true,
  musicOn: true,
  effectsOn: true,
  volume: 0.8,
  highContrast: false,
  plainFont: false,
};

/** A fresh save at the first step of the first chapter. */
export function newSave(settings: Settings = DEFAULT_SETTINGS): SaveState {
  return {
    version: SAVE_VERSION,
    chapterId: CHAPTER_IDS[0],
    stepIndex: 0,
    completedChapters: [],
    ending: null,
    endingsFound: [],
    settings,
  };
}

/**
 * True once a child has failed enough times to be offered a skip.
 * A broken count (NaN, infinite or negative) fails safe and offers the skip;
 * a fractional count rounds up to the next whole attempt.
 */
export function skipOffered(failedAttempts: number): boolean {
  if (!Number.isFinite(failedAttempts) || failedAttempts < 0) return true;
  return Math.ceil(failedAttempts) >= FAILS_BEFORE_SKIP;
}

/** Every mini-game spec of a chapter: the main one first, then the extras. */
export function miniGameSpecs(chapter: Chapter): readonly MiniGameSpec[] {
  return [chapter.miniGame, ...(chapter.extraMiniGames ?? [])];
}

/** Builds the mini-game context for a chapter. Seed and settings are passed in. */
export function miniGameInit(
  chapter: Chapter,
  settings: Settings,
  seed: number,
  miniGameId?: string,
): MiniGameInit {
  const spec =
    miniGameId === undefined
      ? chapter.miniGame
      : miniGameSpecs(chapter).find((s) => s.id === miniGameId);
  if (spec === undefined) throw new Error(`Unknown mini-game ${miniGameId} in ${chapter.id}`);
  return {
    chapterId: chapter.id,
    spec,
    difficulty: 'normal',
    reducedMotion: settings.reducedMotion,
    seed,
  };
}
