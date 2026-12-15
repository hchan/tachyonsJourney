/**
 * Progression: what comes after the current step. Pure; never blocks the player.
 * A mini-game result of either `won` or `skipped` moves on, and an unknown or
 * empty chapter is skipped rather than trapping the player.
 */
import {
  CANONICAL_ENDING,
  type Chapter,
  type ChapterId,
  type EndingId,
  type MiniGameResult,
  type SaveState,
  type StepRef,
} from '../story/types';

export type Progress =
  | {
      readonly kind: 'step';
      readonly chapterId: ChapterId;
      readonly stepIndex: number;
      readonly step: StepRef;
    }
  | { readonly kind: 'ending'; readonly ending: EndingId };

export interface NextResult {
  readonly save: SaveState;
  readonly progress: Progress;
}

/** Position the save points at, tolerating stale ids and out-of-range steps. */
export function current(registry: readonly Chapter[], save: SaveState): Progress {
  if (save.ending !== null) return { kind: 'ending', ending: save.ending };
  let index = registry.findIndex((c) => c.id === save.chapterId);
  let step = save.stepIndex;
  if (index < 0) {
    // Same rule as save.ts: resume at the first unfinished chapter (the last if all are done).
    const open = registry.findIndex((c) => !save.completedChapters.includes(c.id));
    index = open >= 0 ? open : Math.max(0, registry.length - 1);
    step = 0;
  }
  // Skip over chapters with no steps (or a stale step index past the end).
  for (let i = index; i < registry.length; i++) {
    const chapter = registry[i];
    if (chapter === undefined) continue;
    const start = i === index ? step : 0;
    const ref = chapter.steps[start];
    if (ref !== undefined) {
      return { kind: 'step', chapterId: chapter.id, stepIndex: start, step: ref };
    }
  }
  return { kind: 'ending', ending: CANONICAL_ENDING };
}

function withFinished(done: readonly ChapterId[], chapters: readonly Chapter[]): ChapterId[] {
  const out = [...done];
  for (const c of chapters) if (!out.includes(c.id)) out.push(c.id);
  return out;
}

/**
 * Advances one step. `result` is the mini-game result for the step just finished (if any);
 * won and skipped both advance. Finishing the last step of the last chapter yields the ending.
 */
export function next(
  registry: readonly Chapter[],
  save: SaveState,
  result?: MiniGameResult,
): NextResult {
  void result; // every outcome advances; kept so callers pass it and rules can grow later
  const here = current(registry, save);
  if (here.kind === 'ending') return { save: { ...save, ending: here.ending }, progress: here };

  const index = registry.findIndex((c) => c.id === here.chapterId);
  const chapter = registry[index];
  if (chapter === undefined) return { save, progress: here }; // unreachable: current() found it
  // A bad step index can make current() land in a later chapter: the ones jumped over count as finished.
  const savedIndex = registry.findIndex((c) => c.id === save.chapterId);
  const jumped = savedIndex >= 0 && savedIndex < index ? registry.slice(savedIndex, index) : [];
  const base = withFinished(save.completedChapters, jumped);
  save = { ...save, completedChapters: base };
  const nextStep = here.stepIndex + 1;

  if (nextStep < chapter.steps.length) {
    const moved = { ...save, chapterId: chapter.id, stepIndex: nextStep };
    return { save: moved, progress: current(registry, moved) };
  }

  const followingIndex = registry.findIndex((c, i) => i > index && c.steps.length > 0);
  const following = followingIndex >= 0 ? registry[followingIndex] : undefined;
  // Empty chapters skipped on the way count as finished too.
  const skipped = registry.slice(index + 1, followingIndex >= 0 ? followingIndex : undefined);
  const completed = withFinished(save.completedChapters, [chapter, ...skipped]);
  if (following === undefined) {
    const ending = save.ending ?? CANONICAL_ENDING;
    return {
      save: { ...save, completedChapters: completed, stepIndex: 0, ending },
      progress: { kind: 'ending', ending },
    };
  }
  const moved = { ...save, chapterId: following.id, stepIndex: 0, completedChapters: completed };
  return { save: moved, progress: current(registry, moved) };
}
