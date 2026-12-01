/**
 * Pure rules of the chapter 2 fusion mini-game (tap-sync). No Phaser, no DOM.
 *
 * Harry (from the north) and Helen (from the west) each take a fixed time to reach the
 * centre once launched. Fusion works when their arrival times differ by less than the
 * window. Harry is slower, so a child has to tap him first. A miss is never final:
 * retry, and after 2 misses a skip is offered (ADR 0004).
 */
import type { MiniGameInit, MiniGameResult } from '../story/types';
import { skipOffered } from './contracts';

export type HydrogenId = 'harry' | 'helen';

/** Time each hydrogen takes to reach the centre after its launch tap. */
export const TRAVEL_MS: Readonly<Record<HydrogenId, number>> = {
  harry: 1600,
  helen: 1100,
};

/** Arrival times must differ by LESS than this to fuse. */
export const WINDOW_MS: Readonly<Record<MiniGameInit['difficulty'], number>> = {
  gentle: 400,
  normal: 250,
};

export type FusionStatus = 'aiming' | 'won' | 'missed';

export interface FusionState {
  readonly difficulty: MiniGameInit['difficulty'];
  /** Launch time (ms, scene clock) per hydrogen; absent until tapped. */
  readonly launches: Readonly<Partial<Record<HydrogenId, number>>>;
  readonly status: FusionStatus;
  readonly failedAttempts: number;
  /** Signed arrival gap (Harry minus Helen, ms) of the latest judged attempt. */
  readonly lastGapMs: number | null;
}

export function newFusion(difficulty: MiniGameInit['difficulty'] = 'normal'): FusionState {
  return { difficulty, launches: {}, status: 'aiming', failedAttempts: 0, lastGapMs: null };
}

export function arrivalTime(id: HydrogenId, launchMs: number): number {
  return launchMs + TRAVEL_MS[id];
}

/** True when the two arrival times are strictly inside the window. */
export function fuses(gapMs: number, windowMs: number): boolean {
  return Math.abs(gapMs) < windowMs;
}

/** Records a launch tap. Ignored if that hydrogen is already launched or the round is over. */
export function launch(state: FusionState, id: HydrogenId, nowMs: number): FusionState {
  if (state.status !== 'aiming' || state.launches[id] !== undefined) return state;
  const launches = { ...state.launches, [id]: nowMs };
  const { harry, helen } = launches;
  if (harry === undefined || helen === undefined) return { ...state, launches };
  const gapMs = arrivalTime('harry', harry) - arrivalTime('helen', helen);
  if (fuses(gapMs, WINDOW_MS[state.difficulty])) {
    return { ...state, launches, status: 'won', lastGapMs: gapMs };
  }
  return {
    ...state,
    launches,
    status: 'missed',
    failedAttempts: state.failedAttempts + 1,
    lastGapMs: gapMs,
  };
}

/** Starts a fresh attempt after a miss. Failed attempts are kept for the skip rule. */
export function retry(state: FusionState): FusionState {
  if (state.status !== 'missed') return state;
  return { ...state, launches: {}, status: 'aiming', lastGapMs: null };
}

export function canSkip(state: FusionState): boolean {
  return state.status !== 'won' && skipOffered(state.failedAttempts);
}

/** Kind hint after a miss; names who should have gone earlier. Empty when not missed. */
export function hintFor(state: FusionState): string {
  if (state.status !== 'missed' || state.lastGapMs === null) return '';
  return state.lastGapMs > 0
    ? 'Harry got there last. Tap him a little earlier!'
    : 'Helen got there last. Wait a little before you tap her!';
}

/** Builds the one result to report. Null while the child is still playing. */
export function resultFor(
  state: FusionState,
  init: MiniGameInit,
  wantSkip: boolean,
): MiniGameResult | null {
  if (state.status === 'won') {
    return {
      chapterId: init.chapterId,
      miniGameId: init.spec.id,
      outcome: 'won',
      failedAttempts: state.failedAttempts,
    };
  }
  if (wantSkip && canSkip(state)) {
    return {
      chapterId: init.chapterId,
      miniGameId: init.spec.id,
      outcome: 'skipped',
      failedAttempts: state.failedAttempts,
    };
  }
  return null;
}
