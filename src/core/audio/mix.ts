/** Pure mix maths for code-made audio. No DOM or AudioContext types. */

export const MASTER_CAP = 0.25;

/** Reduced-motion schedules never attack faster than this (seconds). */
export const MIN_REDUCED_ATTACK_S = 0.15;

export interface Envelope {
  /** Seconds from 0 to peak. */
  readonly attack: number;
  /** Seconds the peak is held. */
  readonly hold: number;
  /** Seconds from peak to 0 after the hold. */
  readonly release: number;
}

/** Linear envelope gain (0..1) at time t seconds after the start. */
export function envelopeAt(env: Envelope, t: number): number {
  if (!(t > 0)) return 0;
  if (t < env.attack) return t / env.attack;
  const holdEnd = env.attack + env.hold;
  if (t <= holdEnd) return 1;
  const r = t - holdEnd;
  if (r >= env.release) return 0;
  return 1 - r / env.release;
}

/** Clamp a master gain into [0, MASTER_CAP]. NaN becomes 0. */
export function clampMaster(gain: number): number {
  if (Number.isNaN(gain)) return 0;
  return Math.min(MASTER_CAP, Math.max(0, gain));
}

export interface Transient {
  readonly start: number;
  readonly attack: number;
}

/** Count onsets with start in [from, to). */
export function transientsInWindow(items: readonly Transient[], from: number, to: number): number {
  let n = 0;
  for (const i of items) if (i.start >= from && i.start < to) n++;
  return n;
}
