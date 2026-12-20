import { TRAILER_SHOTS } from '../story/trailer';

/** Fades are the only brightness changes: starts at least this far apart means at most 3 per second. */
export const MIN_FLASH_GAP_MS = 400;

const NORMAL_FADE_MS = 700;
const REDUCED_FADE_MS = 300;
/** Reduced motion holds each shot 25% longer. */
const REDUCED_HOLD_FACTOR = 1.25;

export interface ShotPosition {
  readonly index: number;
  readonly intoMs: number;
}

/** Length of one black fade (in or out) at a shot edge. */
export function fadeMs(reduced: boolean): number {
  return reduced ? REDUCED_FADE_MS : NORMAL_FADE_MS;
}

/** Length of shot `index`, fades included. */
export function shotMs(index: number, reduced: boolean): number {
  const shot = TRAILER_SHOTS[index];
  if (!shot) return 0;
  return reduced ? Math.round(shot.holdMs * REDUCED_HOLD_FACTOR) : shot.holdMs;
}

export function totalMs(reduced: boolean): number {
  let sum = 0;
  for (let i = 0; i < TRAILER_SHOTS.length; i++) sum += shotMs(i, reduced);
  return sum;
}

/** Which shot plays at `ms`, and how far into it. Clamped; NaN or negative gives shot 0. */
export function shotAt(ms: number, reduced: boolean): ShotPosition {
  if (!(ms > 0)) return { index: 0, intoMs: 0 };
  let start = 0;
  const last = TRAILER_SHOTS.length - 1;
  for (let i = 0; i < last; i++) {
    const len = shotMs(i, reduced);
    if (ms < start + len) return { index: i, intoMs: ms - start };
    start += len;
  }
  return { index: last, intoMs: Math.min(ms - start, shotMs(last, reduced)) };
}

/** Black overlay alpha, 0..1: full at each shot's start and end, clear in between. */
export function fadeAlpha(ms: number, reduced: boolean): number {
  const { index, intoMs } = shotAt(ms, reduced);
  const fade = fadeMs(reduced);
  const len = shotMs(index, reduced);
  if (intoMs < fade) return 1 - intoMs / fade;
  const outStart = len - fade;
  if (intoMs > outStart) return Math.min(1, (intoMs - outStart) / fade);
  return 0;
}
