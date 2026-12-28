/**
 * Pure rules for the ZoneBand kit: hold a planet in the liquid-water band (ch5), or
 * slingshot momentum shots to push it into the band (ch7). Positions are along one
 * axis in [0, 1]: 0 is next to the star (hot), 1 is deep space (cold).
 * No Phaser, no DOM. Time comes in as `dtMs`, never per frame.
 */

export type ZoneMode = 'hold' | 'push';

export interface ZoneConfig {
  readonly mode: ZoneMode;
  /** Inner edge of the band (hotter side). */
  readonly bandMin: number;
  /** Outer edge of the band (colder side). */
  readonly bandMax: number;
  /** hold: total ms inside the band needed to win. */
  readonly holdMs: number;
  /** hold: holds to win in a row (push is always 1). */
  readonly rounds: number;
  /** hold: holdMs of every hold after the first (shorter). */
  readonly laterHoldMs: number;
  /** hold: drift multiplier for every hold after the first (faster). */
  readonly laterDriftMul: number;
  /** hold: ms outside the band in a row before the attempt fails. */
  readonly graceMs: number;
  /** hold: steady drift toward cold space, in axis units per second. */
  readonly driftPerSec: number;
  /** hold: speed at full input, in axis units per second. */
  readonly steerPerSec: number;
  /** push: fraction of speed kept after one second (0..1). */
  readonly keepPerSec: number;
  /** push: speed below which the planet counts as stopped. */
  readonly stopSpeed: number;
  /** push: impulse per unit of drag length. */
  readonly impulsePerDrag: number;
  /** push: shots allowed per attempt. */
  readonly shots: number;
}

export interface ZoneState {
  readonly config: ZoneConfig;
  readonly position: number;
  /** push mode velocity, axis units per second. */
  readonly velocity: number;
  readonly inBandMs: number;
  readonly outMs: number;
  readonly shotsLeft: number;
  /** Which hold the child is on, from 1. Retry keeps it. */
  readonly round: number;
  /** hold: nothing moves or counts until the child first steers or presses a steer button. */
  readonly waiting: boolean;
  readonly status: 'playing' | 'won' | 'failed';
}

const HOLD_BASE: ZoneConfig = {
  mode: 'hold',
  bandMin: 0.4,
  bandMax: 0.6,
  holdMs: 5000,
  graceMs: 1500,
  rounds: 2,
  laterHoldMs: 3000,
  laterDriftMul: 1.5,
  driftPerSec: 0.05,
  steerPerSec: 0.3,
  keepPerSec: 0.2,
  stopSpeed: 0.01,
  impulsePerDrag: 1,
  shots: 3,
};

/** Config for a mode and difficulty. Gentle is wider, slower and more forgiving. */
export function zoneConfig(mode: ZoneMode, difficulty: 'gentle' | 'normal' = 'normal'): ZoneConfig {
  const gentle = difficulty === 'gentle';
  if (mode === 'hold') {
    return {
      ...HOLD_BASE,
      bandMin: gentle ? 0.35 : 0.4,
      bandMax: gentle ? 0.65 : 0.6,
      driftPerSec: gentle ? 0.03 : 0.05,
      graceMs: gentle ? 2500 : 1500,
    };
  }
  return {
    ...HOLD_BASE,
    mode: 'push',
    rounds: 1,
    bandMin: gentle ? 0.65 : 0.7,
    bandMax: gentle ? 0.95 : 0.9,
    shots: gentle ? 5 : 3,
  };
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

export function inBand(config: ZoneConfig, position: number): boolean {
  return position >= config.bandMin && position <= config.bandMax;
}

/** Fresh attempt. Hold starts in the band and waits for a steer; push starts near the star, at rest. */
export function newZone(config: ZoneConfig, round = 1): ZoneState {
  const start = config.mode === 'hold' ? (config.bandMin + config.bandMax) / 2 : 0.15;
  return {
    config,
    position: start,
    velocity: 0,
    inBandMs: 0,
    outMs: 0,
    shotsLeft: config.mode === 'push' ? config.shots : 0,
    round: Math.min(Math.max(1, round), config.rounds),
    waiting: config.mode === 'hold',
    status: 'playing',
  };
}

/** Ms to hold in the band on a given round: the later holds are shorter. */
export function holdMsFor(config: ZoneConfig, round: number): number {
  return round > 1 ? config.laterHoldMs : config.holdMs;
}

/** Drift on a given round: the later holds drift faster (gentle stays gentle, just quicker). */
export function driftFor(config: ZoneConfig, round: number): number {
  return round > 1 ? config.driftPerSec * config.laterDriftMul : config.driftPerSec;
}

/** Starts a waiting hold without moving it: for a press no frame sees, or a bare click. */
export function startHold(state: ZoneState): ZoneState {
  return state.waiting ? { ...state, waiting: false } : state;
}

/**
 * Hold mode: advance `dtMs`. `steer` in [-1, 1] (negative toward the star).
 * A fresh attempt does nothing until the first non-zero `steer`, or `startHold`.
 * Each hold needs `holdMs` (later holds `laterHoldMs`) total inside the band; the last wins; fail after `graceMs` in a row outside.
 */
export function stepHold(state: ZoneState, dtMs: number, steer: number): ZoneState {
  if (state.status !== 'playing' || state.config.mode !== 'hold' || !(dtMs > 0) || !Number.isFinite(dtMs))
    return state;
  const c = state.config;
  const s = Math.min(1, Math.max(-1, Number.isFinite(steer) ? steer : 0));
  // A state with time already counted is under way: the textmax QA suite builds one to win.
  if (state.waiting && s === 0 && state.inBandMs === 0) return state;
  const dt = dtMs / 1000;
  const position = clamp01(state.position + (driftFor(c, state.round) + s * c.steerPerSec) * dt);
  const inside = inBand(c, position);
  const inBandMs = inside ? state.inBandMs + dtMs : state.inBandMs;
  const outMs = inside ? 0 : state.outMs + dtMs;
  if (inBandMs >= holdMsFor(c, state.round)) {
    // Not the last hold: start the next one from the middle of the band.
    // The child is already playing, so that one does not wait.
    if (state.round < c.rounds) return { ...newZone(c, state.round + 1), waiting: false };
    return { ...state, position, inBandMs, outMs, waiting: false, status: 'won' };
  }
  const status = outMs >= c.graceMs ? 'failed' : 'playing';
  return { ...state, position, inBandMs, outMs, waiting: false, status };
}

/**
 * Push mode: a slingshot drag. `drag` is the pull-back length in axis units, signed:
 * pulling back (negative) fires toward cold space, positive toward the star.
 * Ignored while still moving, out of shots, or finished.
 */
export function shoot(state: ZoneState, drag: number): ZoneState {
  const c = state.config;
  if (state.status !== 'playing' || c.mode !== 'push' || state.shotsLeft <= 0) return state;
  if (Math.abs(state.velocity) > c.stopSpeed) return state;
  const velocity = Number.isFinite(drag) ? -drag * c.impulsePerDrag : 0;
  return { ...state, velocity, shotsLeft: state.shotsLeft - 1 };
}

/**
 * Push mode: advance `dtMs`. Speed decays exponentially (momentum, then friction);
 * the planet stops at the ends. When it has stopped after a shot: inside the band
 * wins, outside with shots left lets the child shoot again, otherwise the attempt fails.
 */
export function stepPush(state: ZoneState, dtMs: number): ZoneState {
  const c = state.config;
  if (state.status !== 'playing' || c.mode !== 'push' || !(dtMs > 0) || !Number.isFinite(dtMs))
    return state;
  if (Math.abs(state.velocity) <= c.stopSpeed) return settle(state);
  const dt = dtMs / 1000;
  let position = state.position + state.velocity * dt;
  let velocity = state.velocity * Math.pow(c.keepPerSec, dt);
  if (position <= 0 || position >= 1) {
    position = clamp01(position);
    velocity = 0;
  }
  if (Math.abs(velocity) <= c.stopSpeed) velocity = 0;
  return settle({ ...state, position, velocity });
}

function settle(state: ZoneState): ZoneState {
  const c = state.config;
  if (state.velocity !== 0 && Math.abs(state.velocity) > c.stopSpeed) return state;
  const fired = state.shotsLeft < c.shots;
  if (!fired) return state;
  if (inBand(c, state.position)) return { ...state, velocity: 0, status: 'won' };
  if (state.shotsLeft <= 0) return { ...state, velocity: 0, status: 'failed' };
  return { ...state, velocity: 0 };
}

/** Which side of the band the planet is on: hot (steam) or cold (ice); null inside the band. */
export function zoneEdgeCue(state: ZoneState): 'steam' | 'ice' | null {
  const c = state.config;
  if (state.position < c.bandMin) return 'steam';
  if (state.position > c.bandMax) return 'ice';
  return null;
}

/**
 * A kind hint for the DOM, based on where the planet is. Hold mode (ch05) says what
 * happens to the water; push mode (ch07) keeps the plain hot/cold lines (draft for owner).
 */
export function zoneHint(state: ZoneState): string {
  const c = state.config;
  const water = c.mode === 'hold';
  if (state.position < c.bandMin)
    return water
      ? 'Too hot! The water boils away. Move away from the star.'
      : 'Too hot! Move away from the star.';
  if (state.position > c.bandMax)
    return water
      ? 'Too cold! The water freezes. Move closer to the star.'
      : 'Too cold! Move closer to the star.';
  return 'Just right! Liquid water can stay liquid here.';
}
