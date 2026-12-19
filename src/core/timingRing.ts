/**
 * Pure rules for the 'timing-ring' family (ch06: Tachyon orbits the black hole).
 * Tachyon circles on a period; the far point is reached once per lap. A tap inside
 * the window around the far point is on time. Each on-time tap shrinks the window;
 * a miss gently widens it again. Three on-time taps escape. There is no game over.
 */
export const ORBIT_MS = 3000;
/** Under reduced motion the orbit period is this many times longer, and the window widens to match. */
export const CALM_FACTOR = 1.5;
export const FAR_PHASE = 0.5;
export const TAPS_TO_ESCAPE = 3;
export const MIN_WINDOW_MS = 120;
/** Gentle mode never narrows below this half-width (owner decision X5). */
export const GENTLE_MIN_WINDOW_MS = 300;
const SHRINK = 0.8;
const WIDEN = 1.25;

export type Difficulty = 'gentle' | 'normal';

export interface TimingState {
  readonly onTime: number;
  readonly misses: number;
  /** Half-width of the on-time window, in ms either side of the far point. */
  readonly windowMs: number;
  readonly status: 'aiming' | 'escaped';
}

export function startWindow(difficulty: Difficulty): number {
  return difficulty === 'gentle' ? 600 : 420;
}

export function newTiming(difficulty: Difficulty = 'normal'): TimingState {
  return { onTime: 0, misses: 0, windowMs: startWindow(difficulty), status: 'aiming' };
}

/** Orbit period in ms: ORBIT_MS, or CALM_FACTOR times longer under reduced motion. */
export function orbitPeriodMs(reducedMotion: boolean): number {
  return reducedMotion ? ORBIT_MS * CALM_FACTOR : ORBIT_MS;
}

/**
 * Half-width of the on-time window in ms for a given period. The state's windowMs is for the
 * normal period; a longer period scales it by the same ratio, so it is as easy in time.
 */
export function windowForPeriod(windowMs: number, periodMs: number = ORBIT_MS): number {
  return (windowMs * periodMs) / ORBIT_MS;
}

/** Orbit phase in [0, 1) at time tMs. */
export function phaseAt(tMs: number, periodMs: number = ORBIT_MS): number {
  if (!Number.isFinite(tMs)) return 0;
  const p = (tMs / periodMs) % 1;
  return p < 0 ? p + 1 : p;
}

/** Signed ms from the nearest far-point crossing (negative = early). */
export function offsetFromFar(tMs: number, periodMs: number = ORBIT_MS): number {
  let d = (phaseAt(tMs, periodMs) - FAR_PHASE) * periodMs;
  if (d > periodMs / 2) d -= periodMs;
  if (d < -periodMs / 2) d += periodMs;
  return d;
}

export function isOnTime(state: TimingState, tMs: number, periodMs: number = ORBIT_MS): boolean {
  if (!Number.isFinite(tMs)) return false;
  return Math.abs(offsetFromFar(tMs, periodMs)) <= windowForPeriod(state.windowMs, periodMs);
}

/** Applies a tap at time tMs. Ignored once escaped. */
export function tap(
  state: TimingState,
  tMs: number,
  difficulty: Difficulty = 'normal',
  periodMs: number = ORBIT_MS,
): TimingState {
  if (state.status === 'escaped') return state;
  if (isOnTime(state, tMs, periodMs)) {
    const onTime = state.onTime + 1;
    return {
      ...state,
      onTime,
      windowMs: Math.max(
        difficulty === 'gentle' ? GENTLE_MIN_WINDOW_MS : MIN_WINDOW_MS,
        Math.round(state.windowMs * SHRINK),
      ),
      status: onTime >= TAPS_TO_ESCAPE ? 'escaped' : 'aiming',
    };
  }
  // Forgiving: progress is kept and the window widens, never past its start.
  return {
    ...state,
    misses: state.misses + 1,
    windowMs: Math.min(startWindow(difficulty), Math.round(state.windowMs * WIDEN)),
  };
}

export function hintFor(
  _state: TimingState,
  tMs: number,
  periodMs: number = ORBIT_MS,
): string {
  return offsetFromFar(tMs, periodMs) < 0
    ? 'A little early. Wait till Tachyon is as far out as he goes.'
    : 'A little late. Tap a touch sooner, just as Tachyon is as far out as he goes.';
}
