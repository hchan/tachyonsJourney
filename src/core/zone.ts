/**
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
    status: 'playing',
  };
}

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
}
