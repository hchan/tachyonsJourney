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

export interface StringState {
  /** Progress along the string, 0 (start) to 1 (end). */
  readonly progress: number;
  /** Vertical offset from the string, -1 to 1. 0 is on the string. */
  readonly offset: number;
}

export const STRING_START: StringState = { progress: 0, offset: 0 };

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** Speed as a fraction of base for a given offset. Never below MIN_SPEED_FRACTION. */
export function speedFraction(offset: number): number {
  return 1 - MAX_SLOWDOWN * clamp(Math.abs(offset), 0, 1);
}

/**
 * Advance by dtMs. steer is -1 (down) to 1 (up), 0 for no input.
 * With no steering the offset eases back toward the string.
 */
export function stepString(state: StringState, steer: number, dtMs: number): StringState {
  const dt = Math.max(0, dtMs) / 1000;
  const s = clamp(steer, -1, 1);
  let offset = state.offset;
  if (s !== 0) {
    offset = clamp(offset + s * STEER_PER_SECOND * dt, -1, 1);
  } else {
    const back = DRIFT_HOME_PER_SECOND * dt;
    offset = Math.abs(offset) <= back ? 0 : offset - Math.sign(offset) * back;
  }
  const progress = clamp(
    state.progress + (dt * 1000 * speedFraction(offset)) / STRING_BASE_DURATION_MS,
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
  if (n <= 0) return [];
  if (n === 1) return [0.5];
  return Array.from({ length: n }, (_, i) => i / (n - 1));
}
