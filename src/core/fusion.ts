/**
 * Pure rules of the chapter 2 fusion mini-game (tap-sync). No Phaser, no DOM.
 *
 * Harry (from the north) and Helen (from the west) each take a fixed time to reach the
 * centre once launched. Fusion works when their arrival times differ by less than the
 * window. Harry is slower, so a child has to tap him first. A miss is never final:
 * retry, and after 2 misses a skip is offered (ADR 0004).
 */
import type { MiniGameInit } from '../story/types';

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

/** Joins needed to win. */
export const JOINS_NEEDED = 2;
/** Each join shrinks the window to this share of the last one. */
export const WINDOW_SHRINK = 0.75;
/** The window never gets narrower than this, whatever the round. */
export const MIN_WINDOW_MS = 150;

export type FusionStatus = 'aiming' | 'won' | 'missed';

export interface FusionState {
  readonly difficulty: MiniGameInit['difficulty'];
  /** Launch time (ms, scene clock) per hydrogen; absent until tapped. */
  readonly launches: Readonly<Partial<Record<HydrogenId, number>>>;
  readonly status: FusionStatus;
  readonly failedAttempts: number;
  /** Joins made so far, 0..JOINS_NEEDED. The round after a join has a narrower window. */
  readonly joins: number;
  /** Signed arrival gap (Harry minus Helen, ms) of the latest judged attempt. */
  readonly lastGapMs: number | null;
}

export function newFusion(difficulty: MiniGameInit['difficulty'] = 'normal'): FusionState {
  return {
    difficulty,
    launches: {},
    status: 'aiming',
    failedAttempts: 0,
    joins: 0,
    lastGapMs: null,
  };
}

/** The fuse window for the current round: shrinks 25% per join, never below the floor. */
export function windowMs(state: Pick<FusionState, 'difficulty' | 'joins'>): number {
  const shrunk = WINDOW_MS[state.difficulty] * WINDOW_SHRINK ** state.joins;
  return Math.max(MIN_WINDOW_MS, shrunk);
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
  if (fuses(gapMs, windowMs(state))) {
    const joins = state.joins + 1;
    // A join before the last one starts the next round: fresh launches, narrower window.
    if (joins < JOINS_NEEDED) return { ...state, launches: {}, joins, lastGapMs: gapMs };
    return { ...state, launches, status: 'won', joins, lastGapMs: gapMs };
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

/** Kind hint after a miss; names who should have gone earlier. Empty when not missed. */
export function hintFor(state: FusionState): string {
  if (state.status !== 'missed' || state.lastGapMs === null) return '';
  return state.lastGapMs > 0
    ? 'Harry got there last. Tap him a little earlier!'
    : 'Helen got there last. Tap her a little sooner!';
}
