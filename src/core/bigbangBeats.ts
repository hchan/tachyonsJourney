/**
 * Pure beats and maths for the Big Bang set piece (T-0024). No Phaser, no DOM.
 * Everything is a function of elapsed milliseconds, never of frame count.
 */
import type { Beat } from './timeline';

export type BigBangBeatId = 'bang' | 'caption' | 'music' | 'scream';

export const BIGBANG_BEATS: readonly Beat<BigBangBeatId>[] = [
  { atMs: 0, id: 'bang' },
  { atMs: 1500, id: 'caption' },
  { atMs: 5000, id: 'music' },
  { atMs: 10000, id: 'scream' },
];

export const SCREAM_AT_MS = 10000;

/** Legacy growth: 1.01 per 60 Hz frame, i.e. about x1.82 per second. */
export const GROWTH_PER_SECOND = 1.01 ** 60;
/** Legacy start: 0.1 of the screen width, taken as the sprite's height. */
export const SCREAM_START_FRACTION = 0.1;
/** The set piece ends when the scream is this fraction of the screen height. */
export const SCREAM_END_FRACTION = 0.9;
/** Legacy spin: 90 degrees times the size multiplier. */
export const SPIN_DEGREES_PER_MULTIPLIER = 90;

/** At most this many flashes in any one second (photosensitivity). */
export const MAX_FLASHES_PER_SECOND = 3;
/** Minimum gap between flashes, derived from the cap with a safety margin. */
export const MIN_FLASH_GAP_MS = Math.ceil(1000 / MAX_FLASHES_PER_SECOND) + 1;
/** Flash look: warm white (never saturated red), fading out, never cut. */
export const FLASH_COLOUR = 0xfff0d0;
export const FLASH_PEAK_ALPHA = 0.55;
export const FLASH_FADE_MS = 900;
/** Reduced motion: no growth or spin, the scream fades in instead. */
export const REDUCED_FADE_MS = 1200;
/**
 * Time each face is held (full motion only). Slow enough that changing faces cannot flash more than
 * 3 times a second: there are at most 3 changes in any second, 2.5 on average.
 */
export const SCREAM_FRAME_MS = 400;
/** Faces on the sheet (see SPRITESHEETS.tachyonScreaming). */
export const SCREAM_FRAME_COUNT = 4;

/** Size multiplier m(t) after `sinceScreamMs` of growth, starting at 1.0001 as in the legacy build. */
export function growthMultiplier(sinceScreamMs: number): number {
  return 1.0001 * GROWTH_PER_SECOND ** (Math.max(0, sinceScreamMs) / 1000);
}

export interface ScreamState {
  readonly visible: boolean;
  /** Height of the sprite in px, its longer side. The width follows the frame's shape. */
  readonly size: number;
  readonly rotationDeg: number;
  readonly alpha: number;
  readonly frame: number;
  readonly done: boolean;
}

/**
 * State of the screaming tachyon at `elapsedMs` since the scene began. `reducedAtMs` is when reduced
 * motion was turned on mid-scene: if he was already on screen, he holds still there and fades out.
 */
export function screamState(
  elapsedMs: number,
  width: number,
  height: number,
  reducedMotion: boolean,
  reducedAtMs?: number,
): ScreamState {
  const since = elapsedMs - SCREAM_AT_MS;
  const target = SCREAM_END_FRACTION * height;
  if (since < 0) return { visible: false, size: 0, rotationDeg: 0, alpha: 0, frame: 0, done: false };
  if (reducedMotion) {
    if (reducedAtMs !== undefined && reducedAtMs >= SCREAM_AT_MS) {
      const held = screamState(reducedAtMs, width, height, false);
      const gone = Math.min(1, (elapsedMs - reducedAtMs) / REDUCED_FADE_MS);
      return { ...held, alpha: held.alpha * (1 - gone), done: gone >= 1 };
    }
    const alpha = Math.min(1, since / REDUCED_FADE_MS);
    return { visible: true, size: target, rotationDeg: 0, alpha, frame: 0, done: since >= REDUCED_FADE_MS };
  }
  const size = Math.min(target, SCREAM_START_FRACTION * width * growthMultiplier(since));
  return {
    visible: true,
    size,
    rotationDeg: SPIN_DEGREES_PER_MULTIPLIER * growthMultiplier(since),
    alpha: 1,
    frame: Math.floor(since / SCREAM_FRAME_MS) % SCREAM_FRAME_COUNT,
    done: size >= target,
  };
}

/** Elapsed ms at which the full-motion scream reaches its end size (stop condition). */
export function finishTimeMs(width: number, height: number): number {
  const ratio = (SCREAM_END_FRACTION * height) / (SCREAM_START_FRACTION * width * 1.0001);
  if (ratio <= 1) return SCREAM_AT_MS;
  return SCREAM_AT_MS + (Math.log(ratio) / Math.log(GROWTH_PER_SECOND)) * 1000;
}

/** True when a flash may start now, given the start times of earlier flashes. */
export function canFlash(previousFlashMs: readonly number[], nowMs: number): boolean {
  const last = previousFlashMs.length ? Math.max(...previousFlashMs) : -Infinity;
  return nowMs - last >= MIN_FLASH_GAP_MS;
}

/** Overlay alpha `sinceFlashMs` after a flash starts: instant peak then a smooth fade. */
export function flashAlpha(sinceFlashMs: number, reducedMotion: boolean): number {
  if (sinceFlashMs < 0 || sinceFlashMs >= FLASH_FADE_MS) return 0;
  const fall = 1 - sinceFlashMs / FLASH_FADE_MS;
  // Reduced motion: a gentle, lower, slower fade instead of a pop.
  return reducedMotion ? FLASH_PEAK_ALPHA * 0.35 * Math.sin(Math.PI * (sinceFlashMs / FLASH_FADE_MS)) : FLASH_PEAK_ALPHA * fall;
}

/** True when the colour is a large saturated red (guard for tests and callers). */
export function isSaturatedRed(colour: number): boolean {
  const r = (colour >> 16) & 255;
  const g = (colour >> 8) & 255;
  const b = colour & 255;
  return r > 180 && g < 100 && b < 100;
}
