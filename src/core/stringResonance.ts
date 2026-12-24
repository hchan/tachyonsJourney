/**
 * Pure standing-wave maths for the chapter 12 3D string (T-1759). No Phaser, three or DOM.
 * Time is always passed in, never counted per frame.
 */

/** Frequency of each harmonic in Hz, lowest first: whole multiples of 0.5 Hz, all 2 Hz or lower. */
export const HARMONIC_FREQUENCIES_HZ: readonly number[] = [0.5, 1, 1.5, 2];
/** Most harmonics the string can carry. */
export const MAX_HARMONICS = HARMONIC_FREQUENCIES_HZ.length;
/** Time a tug takes to reach its peak. */
export const TUG_ATTACK_MS = 150;
/** Time a tug takes to fade from its peak to nothing. */
export const TUG_RELEASE_MS = 600;

/** Amplitude of each harmonic. They add up to 1, so displacement stays within -1 to 1. */
const AMPLITUDES: readonly number[] = [0.5, 0.25, 0.15, 0.1];
/** Glow with no progress and no tug; progress and a tug add the rest, up to 1. */
const GLOW_BASE = 0.4;
const GLOW_PROGRESS = 0.45;
const GLOW_TUG = 0.15;

/** Clamp to lo..hi; NaN becomes lo. */
const clamp = (v: number, lo: number, hi: number): number => (Number.isNaN(v) ? lo : Math.min(hi, Math.max(lo, v)));

/** Ease from 0 to 1 with no sudden start or stop. */
const smooth = (v: number): number => v * v * (3 - 2 * v);

/** Harmonics to show: 1 at the start, one more per bead reached, at most MAX_HARMONICS. */
export function harmonicCount(reachedCount: number): number {
  return 1 + Math.floor(clamp(reachedCount, 0, MAX_HARMONICS - 1));
}

/** Strength of a tug, 0 to 1: eases up over TUG_ATTACK_MS, then fades over TUG_RELEASE_MS. */
export function tugEnvelope(msSinceTug: number): number {
  const ms = clamp(msSinceTug, 0, TUG_ATTACK_MS + TUG_RELEASE_MS);
  if (ms <= TUG_ATTACK_MS) return smooth(ms / TUG_ATTACK_MS);
  return 1 - smooth((ms - TUG_ATTACK_MS) / TUG_RELEASE_MS);
}

/**
 * Sideways displacement, -1 to 1, at point u (0 to 1) along the string.
 * Both ends stay at 0. Always 0 with reduced motion.
 */
export function displacement(u: number, timeMs: number, harmonics: number, env: number, reduced: boolean): number {
  if (reduced) return 0;
  const x = clamp(u, 0, 1);
  const seconds = Number.isFinite(timeMs) ? timeMs / 1000 : 0;
  const count = Math.floor(clamp(harmonics, 0, MAX_HARMONICS));
  let sum = 0;
  for (let i = 0; i < count; i++) {
    const shape = Math.sin((i + 1) * Math.PI * x);
    const swing = Math.cos(seconds * (HARMONIC_FREQUENCIES_HZ[i] ?? 0) * 2 * Math.PI);
    sum += (AMPLITUDES[i] ?? 0) * shape * swing;
  }
  return sum * clamp(env, 0, 1);
}

/**
 * Fill out with displacements at evenly spaced points, first and last on the two ends.
 * Writes into the caller's array and allocates nothing.
 */
export function sampleString(
  out: Float32Array,
  timeMs: number,
  harmonics: number,
  env: number,
  reduced: boolean,
): void {
  const last = Math.max(1, out.length - 1);
  for (let i = 0; i < out.length; i++) {
    out[i] = displacement(i / last, timeMs, harmonics, env, reduced);
  }
}

/** Brightness of the string, 0 to 1: mostly from progress (0 to 1), a little from the tug envelope. */
export function glowLevel(progress: number, env: number): number {
  return GLOW_BASE + GLOW_PROGRESS * clamp(progress, 0, 1) + GLOW_TUG * clamp(env, 0, 1);
}
