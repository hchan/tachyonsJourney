/**
 * Pure rules for the 'timing-ring' family (ch06: Tachyon orbits the black hole).
 * Tachyon circles on a period; the far point is reached once per lap. A tap inside
 * the window around the far point is on time: that is judged on time alone, while
 * orbitPosition says where on the oval each time finds him. Each on-time tap shrinks the window;
 * a miss gently widens it again. Three on-time taps escape. There is no game over.
 */
export const ORBIT_MS = 3000;
/** Under reduced motion the orbit period is at least this many times longer, and the window widens to match. */
export const CALM_FACTOR = 1.5;
/** The fastest Tachyon may go across the screen under reduced motion, in game px a second. */
export const CALM_TOP_SPEED = 640;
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

/**
 * Orbit period in ms: ORBIT_MS. Under reduced motion it is CALM_FACTOR times longer, or, for an
 * oval with half-width rx and half-height ry, as much longer as keeps Tachyon at or under
 * CALM_TOP_SPEED where he is fastest (see orbitPosition).
 */
export function orbitPeriodMs(reducedMotion: boolean, rx = 0, ry = 0): number {
  if (!reducedMotion) return ORBIT_MS;
  const calm = ORBIT_MS * CALM_FACTOR;
  if (!(rx > 0 && rx < Infinity && ry > 0 && ry < Infinity)) return calm;
  // Top speed is 2 pi `reach` a lap: at the near point of a stretched oval, else the longer half.
  const reach = Math.max(rx, ry / (1 - ovalEccentricity(rx, ry)));
  return Math.max(calm, (Math.PI * 2 * reach * 1000) / CALM_TOP_SPEED);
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

/** Newton's method settles in a handful of steps; this is the most it may take. */
const KEPLER_STEPS = 16;
/** The flattest orbit that is worked out: nearer to 1 the near end has no room at all. */
const MAX_ECCENTRICITY = 0.99;

/**
 * How stretched an oval with half-width rx and half-height ry is: 0 for a circle. The long axis
 * is the flat one, so an oval no wider than it is tall counts as a circle.
 */
export function ovalEccentricity(rx: number, ry: number): number {
  if (!(rx > 0 && rx < Infinity && ry >= 0)) return 0;
  const squash = Math.min(ry / rx, 1);
  return Math.min(Math.sqrt(1 - squash * squash), MAX_ECCENTRICITY);
}

/** How far each focus of that oval is from its middle: where the heavy thing sits. */
export function focusDistance(rx: number, ry: number): number {
  const e = ovalEccentricity(rx, ry);
  return e === 0 ? 0 : rx * e;
}

/**
 * Where an orbiting thing is at a fraction of a lap, on the oval with half-width rx and
 * half-height ry, measured from its middle with y downward. The heavy thing is at the left-hand
 * focus, (-focusDistance, 0). Phase 0 is the near point (left end) and FAR_PHASE the far point
 * (right end); it goes clockwise on screen. It moves as a real orbit does (Kepler): equal areas
 * from the focus in equal times, so fastest at the near point and slowest at the far one.
 */
export function orbitPosition(phase: number, rx: number, ry: number): { x: number; y: number } {
  if (!(rx > 0 && rx < Infinity)) return { x: 0, y: 0 };
  const height = ry > 0 && ry < Infinity ? ry : 0;
  const e = ovalEccentricity(rx, height);
  // Kepler's equation M = E - e sin E: M grows with time, E gives the place. Newton's method
  // from E = pi closes in from one side for every M and every e below 1.
  const mean = phaseAt(phase, 1) * Math.PI * 2;
  let anomaly = Math.PI;
  for (let i = 0; i < KEPLER_STEPS; i += 1) {
    const step = (anomaly - e * Math.sin(anomaly) - mean) / (1 - e * Math.cos(anomaly));
    anomaly -= step;
    if (Math.abs(step) < 1e-12) break;
  }
  return { x: -rx * Math.cos(anomaly), y: -height * Math.sin(anomaly) };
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
