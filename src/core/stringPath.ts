/**
 * Pure glide along the string for chapter 12 (T-0251). No Phaser, no DOM.
 * Motion is a function of elapsed milliseconds, never of frame count.
 * There is no fail state: drifting off the string only slows Tachyon, and a
 * minimum speed guarantees the end is always reached.
 */

/** Time to glide the whole string when exactly on it. */
export const STRING_BASE_DURATION_MS = 30000;
/** Fraction of speed lost at the largest drift. */
export const MAX_SLOWDOWN = 0.6;
/** Vertical steering speed, in offset units (-1..1) per second. */
export const STEER_PER_SECOND = 1.5;
/** Pull back toward the string with no input, offset units per second. */
export const DRIFT_HOME_PER_SECOND = 0.5;
/** Slowest possible speed as a fraction of base; bounds the total time. */
export const MIN_SPEED_FRACTION = 1 - MAX_SLOWDOWN;
/** Upper bound on the time to reach the end, whatever the player does. */
export const STRING_MAX_DURATION_MS = STRING_BASE_DURATION_MS / MIN_SPEED_FRACTION;

export type StringDifficulty = 'gentle' | 'normal';

export interface StringTuning {
  readonly maxSlowdown: number;
  readonly steerPerSecond: number;
  readonly driftHomePerSecond: number;
}

/** Gentle loses less speed off the string and pulls back to it faster. */
export const STRING_TUNING: Record<StringDifficulty, StringTuning> = {
  normal: { maxSlowdown: MAX_SLOWDOWN, steerPerSecond: STEER_PER_SECOND, driftHomePerSecond: DRIFT_HOME_PER_SECOND },
  gentle: { maxSlowdown: 0.3, steerPerSecond: STEER_PER_SECOND, driftHomePerSecond: 1.2 },
};

/** Upper bound on the time to reach the end for a difficulty. */
export function maxDurationMs(difficulty: StringDifficulty): number {
  return STRING_BASE_DURATION_MS / (1 - STRING_TUNING[difficulty].maxSlowdown);
}

export interface StringState {
  /** Progress along the string, 0 (start) to 1 (end). */
  readonly progress: number;
  /** Vertical offset from the string, -1 to 1. 0 is on the string. */
  readonly offset: number;
}

export const STRING_START: StringState = { progress: 0, offset: 0 };

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** Speed as a fraction of base for a given offset. Never below MIN_SPEED_FRACTION. */
export function speedFraction(offset: number, difficulty: StringDifficulty = 'normal'): number {
  return 1 - STRING_TUNING[difficulty].maxSlowdown * (Number.isNaN(offset) ? 0 : clamp(Math.abs(offset), 0, 1));
}

/**
 * Advance by dtMs. steer is -1 (down) to 1 (up), 0 for no input.
 * With no steering the offset eases back toward the string.
 */
export function stepString(
  state: StringState,
  steer: number,
  dtMs: number,
  difficulty: StringDifficulty = 'normal',
): StringState {
  const tune = STRING_TUNING[difficulty];
  const dt = Math.max(0, dtMs) / 1000;
  const s = clamp(steer, -1, 1);
  let offset = state.offset;
  if (s !== 0) {
    offset = clamp(offset + s * tune.steerPerSecond * dt, -1, 1);
  } else {
    const back = tune.driftHomePerSecond * dt;
    offset = Math.abs(offset) <= back ? 0 : offset - Math.sign(offset) * back;
  }
  const progress = clamp(
    state.progress + (dt * 1000 * speedFraction(offset, difficulty)) / STRING_BASE_DURATION_MS,
    0,
    1,
  );
  return { progress, offset };
}

export function isStringEnd(state: StringState): boolean {
  return state.progress >= 1;
}

/** Bead progress values, evenly spaced from 0 to 1 inclusive. */
export function beadPositions(count: number): number[] {
  const n = Math.floor(count);
  if (!Number.isFinite(n) || n <= 0) return [];
  if (n === 1) return [0.5];
  return Array.from({ length: n }, (_, i) => i / (n - 1));
}
