/**
<<<<<<< HEAD
 * Pure rules for the 'zone-hold' family: hold a planet in the liquid-water band
 * (the "Goldilocks" zone) for a few seconds. Position is 0 (too hot, next to the
 * star) to 1 (too cold, far out). Two behaviours:
 *  - 'move' (ch05): the child steers the planet to a target position.
 *  - 'nudge' (ch07): Tachyon gives momentum nudges; the planet coasts and slows.
 * Forgiving by design: leaving the band only drains progress slowly, and running
 * out of time just means "try again" (it counts toward the skip offer). No game over.
 * No phaser, three or DOM imports.
 */
import type { ChapterId, MiniGameInit } from '../story/types';

export type ZoneMode = 'move' | 'nudge';

export interface ZoneConfig {
  readonly mode: ZoneMode;
  readonly bandLo: number;
  readonly bandHi: number;
  readonly startX: number;
  /** Seconds in the band needed to win. */
  readonly holdSeconds: number;
  /** Progress lost per second while outside the band, as a fraction of real time. */
  readonly drainRate: number;
  /** Seconds before the attempt ends gently and the child may retry. */
  readonly attemptSeconds: number;
  /** 'move': planet speed toward the target, per second. */
  readonly moveSpeed: number;
  /** 'nudge': velocity added by a full-power nudge. */
  readonly impulse: number;
  /** 'nudge': velocity decay rate per second (higher = stops sooner). */
  readonly damping: number;
}

export type ZoneStatus = 'playing' | 'won' | 'timeout';

export interface ZoneState {
  readonly config: ZoneConfig;
  readonly x: number;
  readonly target: number;
  readonly velocity: number;
  /** Seconds banked in the band, 0..holdSeconds. */
  readonly progress: number;
  readonly elapsed: number;
  readonly status: ZoneStatus;
}

const BASE: Omit<ZoneConfig, 'mode' | 'startX' | 'bandLo' | 'bandHi'> = {
  holdSeconds: 3,
  drainRate: 0.5,
  attemptSeconds: 45,
  moveSpeed: 0.8,
  impulse: 0.3,
  damping: 1.2,
};

/** Which behaviour a chapter uses. Chapter 7 is the momentum version. */
export function modeFor(chapterId: ChapterId): ZoneMode {
  return chapterId === 'ch07-a-planet-called-earth' ? 'nudge' : 'move';
}

export function configFor(init: Pick<MiniGameInit, 'chapterId' | 'difficulty'>): ZoneConfig {
  const mode = modeFor(init.chapterId);
  const gentle = init.difficulty === 'gentle';
  const half = (mode === 'move' ? 0.12 : 0.1) + (gentle ? 0.05 : 0);
  return {
    ...BASE,
    mode,
    bandLo: 0.5 - half,
    bandHi: 0.5 + half,
    startX: mode === 'move' ? 0.9 : 0.15,
    holdSeconds: gentle ? 2 : BASE.holdSeconds,
    attemptSeconds: gentle ? 75 : BASE.attemptSeconds,
  };
}

export function newZone(config: ZoneConfig): ZoneState {
  return {
    config,
    x: config.startX,
    target: config.startX,
    velocity: 0,
    progress: 0,
    elapsed: 0,
=======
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
  readonly status: 'playing' | 'won' | 'failed';
}

const HOLD_BASE: ZoneConfig = {
  mode: 'hold',
  bandMin: 0.4,
  bandMax: 0.6,
  holdMs: 5000,
  graceMs: 1500,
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
    bandMin: gentle ? 0.65 : 0.7,
    bandMax: gentle ? 0.95 : 0.9,
    shots: gentle ? 5 : 3,
  };
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

export function inBand(config: ZoneConfig, position: number): boolean {
  return position >= config.bandMin && position <= config.bandMax;
}

/** Fresh attempt. Hold starts in the band; push starts near the star, at rest. */
export function newZone(config: ZoneConfig): ZoneState {
  const start = config.mode === 'hold' ? (config.bandMin + config.bandMax) / 2 : 0.15;
  return {
    config,
    position: start,
    velocity: 0,
    inBandMs: 0,
    outMs: 0,
    shotsLeft: config.mode === 'push' ? config.shots : 0,
>>>>>>> master
    status: 'playing',
  };
}

<<<<<<< HEAD
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export function inBand(state: ZoneState, x: number = state.x): boolean {
  return x >= state.config.bandLo && x <= state.config.bandHi;
}

/** 'move' mode: set where the planet should go (clamped to 0..1). */
export function setTarget(state: ZoneState, target: number): ZoneState {
  if (state.status !== 'playing' || state.config.mode !== 'move') return state;
  return { ...state, target: clamp(target, 0, 1) };
}

/** 'nudge' mode: add momentum. `power` is -1 (toward the star) to 1 (away). */
export function nudge(state: ZoneState, power: number): ZoneState {
  if (state.status !== 'playing' || state.config.mode !== 'nudge') return state;
  const v = state.velocity + clamp(power, -1, 1) * state.config.impulse;
  return { ...state, velocity: v };
}

/** Advances time by dtSec (frame-rate independent). Terminal states do not change. */
export function step(state: ZoneState, dtSec: number): ZoneState {
  if (state.status !== 'playing' || dtSec <= 0) return state;
  const c = state.config;
  let x = state.x;
  let velocity = state.velocity;
  if (c.mode === 'move') {
    const d = state.target - x;
    const m = c.moveSpeed * dtSec;
    x = Math.abs(d) <= m ? state.target : x + Math.sign(d) * m;
  } else {
    x += velocity * dtSec;
    velocity *= Math.exp(-c.damping * dtSec);
    if (x <= 0 || x >= 1) {
      // Edges are soft: stop dead, never bounce out of the picture.
      x = clamp(x, 0, 1);
      velocity = 0;
    }
  }
  const progress = inBand(state, x)
    ? Math.min(c.holdSeconds, state.progress + dtSec)
    : Math.max(0, state.progress - dtSec * c.drainRate);
  const elapsed = state.elapsed + dtSec;
  const status: ZoneStatus =
    progress >= c.holdSeconds ? 'won' : elapsed >= c.attemptSeconds ? 'timeout' : 'playing';
  return { ...state, x, velocity, progress, elapsed, status };
}

/** A fresh attempt with the same rules. */
export function retryZone(state: ZoneState): ZoneState {
  return newZone(state.config);
}

/** 0..1 for a progress bar. */
export function progressFraction(state: ZoneState): number {
  return state.progress / state.config.holdSeconds;
}

/** Gentle, specific hint text from where the planet is. */
export function zoneHint(state: ZoneState): string {
  if (inBand(state)) return 'Just right! Hold it there.';
  return state.x < state.config.bandLo
    ? 'Too hot, too close to the star. Move away from it a little.'
    : 'Too cold, too far from the star. Move closer a little.';
=======
/**
 * Hold mode: advance `dtMs`. `steer` in [-1, 1] (negative toward the star).
 * Win after `holdMs` total inside the band; fail after `graceMs` in a row outside.
 */
export function stepHold(state: ZoneState, dtMs: number, steer: number): ZoneState {
  if (state.status !== 'playing' || state.config.mode !== 'hold' || dtMs <= 0) return state;
  const c = state.config;
  const s = Math.min(1, Math.max(-1, steer));
  const dt = dtMs / 1000;
  const position = clamp01(state.position + (c.driftPerSec + s * c.steerPerSec) * dt);
  const inside = inBand(c, position);
  const inBandMs = inside ? state.inBandMs + dtMs : state.inBandMs;
  const outMs = inside ? 0 : state.outMs + dtMs;
  const status = inBandMs >= c.holdMs ? 'won' : outMs >= c.graceMs ? 'failed' : 'playing';
  return { ...state, position, inBandMs, outMs, status };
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
  const velocity = -drag * c.impulsePerDrag;
  return { ...state, velocity, shotsLeft: state.shotsLeft - 1 };
}

/**
 * Push mode: advance `dtMs`. Speed decays exponentially (momentum, then friction);
 * the planet stops at the ends. When it has stopped after a shot: inside the band
 * wins, outside with shots left lets the child shoot again, otherwise the attempt fails.
 */
export function stepPush(state: ZoneState, dtMs: number): ZoneState {
  const c = state.config;
  if (state.status !== 'playing' || c.mode !== 'push' || dtMs <= 0) return state;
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

/** A kind hint for the DOM, based on where the planet is. */
export function zoneHint(state: ZoneState): string {
  const c = state.config;
  if (state.position < c.bandMin) return 'Too hot! Move away from the star.';
  if (state.position > c.bandMax) return 'Too cold! Move closer to the star.';
  return 'Just right! Liquid water can stay liquid here.';
>>>>>>> master
}
