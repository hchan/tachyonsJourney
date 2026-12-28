/**
 * Pure rules for the 'dodge' mini-game family (ch01 range ring, ch11 receding star).
 * Forgiving by design: a hit only slows progress for a moment; there is no game over.
 * An attempt can only end "tired" (drifted out of range too long, or too many bumps),
 * which is a gentle retry, and the base class offers a skip after 2 of those.
 * No Phaser, no DOM.
 */

export type DodgeVariant = 'range' | 'star';

export interface DodgeConfig {
  readonly variant: DodgeVariant;
  /** Progress (ms of flying) needed to win. */
  readonly winMs: number;
  /** How long a hit slows progress, and how long it cannot hit again. */
  readonly slowMs: number;
  /** Progress speed while slowed (0..1). */
  readonly slowFactor: number;
  /** Consecutive ms out of range before the attempt ends tired (Infinity: never). */
  readonly rangeGraceMs: number;
  /** Hits before the attempt ends tired. */
  readonly maxHits: number;
}

export const DODGE_PLAY_W = 1280;
export const DODGE_PLAY_H = 720;
export const RANGE_RADIUS = 220;
export const PLAYER_RADIUS = 18;

const CONFIGS: Record<DodgeVariant, DodgeConfig> = {
  range: {
    variant: 'range',
    winMs: 30_000,
    slowMs: 1_500,
    slowFactor: 0.4,
    rangeGraceMs: 7_000,
    maxHits: 8,
  },
  star: {
    variant: 'star',
    winMs: 30_000,
    slowMs: 1_500,
    slowFactor: 0.4,
    rangeGraceMs: Number.POSITIVE_INFINITY,
    maxHits: 10,
  },
};

/** ch11 is the receding star; everything else (ch01) is the range ring. */
export function variantFor(miniGameId: string): DodgeVariant {
  return miniGameId === 'ch11.game' ? 'star' : 'range';
}

export function configFor(variant: DodgeVariant, difficulty: 'gentle' | 'normal'): DodgeConfig {
  const base = CONFIGS[variant];
  if (difficulty === 'normal') return base;
  return {
    ...base,
    winMs: Math.round(base.winMs * 0.7),
    slowFactor: 0.6,
    rangeGraceMs: base.rangeGraceMs * 1.5,
    maxHits: base.maxHits + 4,
  };
}

export type DodgeStatus = 'playing' | 'won' | 'tired';

export interface DodgeState {
  /** Progress in ms; reaches cfg.winMs to win. */
  readonly progressMs: number;
  /** Remaining slowed time after a hit. */
  readonly slowLeftMs: number;
  readonly hits: number;
  readonly outOfRangeMs: number;
  readonly status: DodgeStatus;
}

export function newDodge(): DodgeState {
  return { progressMs: 0, slowLeftMs: 0, hits: 0, outOfRangeMs: 0, status: 'playing' };
}

export interface DodgeInput {
  /** The player overlapped a hazard this step. */
  readonly hit: boolean;
  /** The player is inside the range ring (always true for 'star'). */
  readonly inRange: boolean;
}

/** Advances one step of dtMs. Finished states are returned unchanged. */
export function stepDodge(
  state: DodgeState,
  dtMs: number,
  input: DodgeInput,
  cfg: DodgeConfig,
): DodgeState {
  if (state.status !== 'playing' || dtMs <= 0) return state;
  let { slowLeftMs, hits } = state;
  // A hit while already slowed is ignored: one bump is one bump.
  if (input.hit && slowLeftMs <= 0) {
    hits += 1;
    slowLeftMs = cfg.slowMs;
  }
  const factor = slowLeftMs > 0 ? cfg.slowFactor : 1;
  const progressMs = Math.min(cfg.winMs, state.progressMs + dtMs * factor);
  slowLeftMs = Math.max(0, slowLeftMs - dtMs);
  const outOfRangeMs = input.inRange ? 0 : state.outOfRangeMs + dtMs;
  let status: DodgeStatus = 'playing';
  if (progressMs >= cfg.winMs) status = 'won';
  else if (outOfRangeMs >= cfg.rangeGraceMs || hits >= cfg.maxHits) status = 'tired';
  return { progressMs, slowLeftMs, hits, outOfRangeMs, status };
}

/** 0..1 progress for a bar. */
export function progressFraction(state: DodgeState, cfg: DodgeConfig): number {
  return Math.min(1, state.progressMs / cfg.winMs);
}

/** Progress rounded down to a 10% step (0 to 100). Out-of-range or non-finite input is clamped. */
export function progressStep(fraction: number): number {
  const f = Number.isFinite(fraction) ? Math.min(1, Math.max(0, fraction)) : 0;
  return Math.floor(f * 10 + 1e-9) * 10;
}

/** The DOM progress line for a screen reader, in 10% steps. */
export function progressText(fraction: number): string {
  return `${progressStep(fraction)}% of the way there`;
}

export interface Vec {
  readonly x: number;
  readonly y: number;
}

export function clamp(v: number, lo: number, hi: number): number {
  if (Number.isNaN(v)) return lo;
  return Math.min(hi, Math.max(lo, v));
}

/** Moves toward a target at most speed*dt; never overshoots. Clamped to the play area. */
export function moveToward(pos: Vec, target: Vec, speedPxPerS: number, dtMs: number): Vec {
  const dx = target.x - pos.x;
  const dy = target.y - pos.y;
  const dist = Math.hypot(dx, dy);
  const rawStep = (speedPxPerS * dtMs) / 1000;
  const maxStep = Number.isFinite(rawStep) ? rawStep : 0;
  const k = dist <= maxStep || dist === 0 ? 1 : maxStep / dist;
  return {
    x: clamp(pos.x + dx * k, PLAYER_RADIUS, DODGE_PLAY_W - PLAYER_RADIUS),
    y: clamp(pos.y + dy * k, PLAYER_RADIUS, DODGE_PLAY_H - PLAYER_RADIUS),
  };
}

/** Arrow-key steering as a velocity target point (keys held: -1, 0, 1 per axis). */
export function keyTarget(pos: Vec, dirX: number, dirY: number): Vec {
  return { x: pos.x + dirX * 1000, y: pos.y + dirY * 1000 };
}

export function circlesOverlap(a: Vec, ar: number, b: Vec, br: number): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y) < ar + br;
}

export function inRange(player: Vec, centre: Vec, radius = RANGE_RADIUS): boolean {
  return Math.hypot(player.x - centre.x, player.y - centre.y) <= radius;
}

/** Girl Tachyon (ch01) / the receding star (ch11) drifts gently up and down. */
export function leaderPos(elapsedMs: number, slow: boolean): Vec {
  const t = elapsedMs / 1000;
  const amp = slow ? 90 : 150;
  return { x: 820, y: DODGE_PLAY_H / 2 + Math.sin(t * 0.5) * amp };
}

export interface Hazard {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  /** Scroll speed in px/s (leftward). */
  readonly speed: number;
}

/** Spawns one hazard just off the right edge. rng gives floats in [0, 1). */
export function spawnHazard(rng: () => number, slowMotion: boolean): Hazard {
  const speed = (slowMotion ? 110 : 190) + rng() * (slowMotion ? 50 : 110);
  return {
    x: DODGE_PLAY_W + 60,
    y: 40 + rng() * (DODGE_PLAY_H - 80),
    r: 20 + rng() * 22,
    speed,
  };
}

/** Time between spawns in ms. */
export function spawnGapMs(rng: () => number, slowMotion: boolean): number {
  return (slowMotion ? 1500 : 950) + rng() * 600;
}

export function moveHazard(h: Hazard, dtMs: number): Hazard {
  return { ...h, x: h.x - (h.speed * dtMs) / 1000 };
}

export function hazardGone(h: Hazard): boolean {
  return h.x < -h.r - 20;
}

export function hintFor(state: DodgeState, cfg: DodgeConfig): string {
  if (cfg.variant === 'range' && state.outOfRangeMs >= cfg.rangeGraceMs) {
    return 'She drifted a little too far. Stay inside the glowing ring and try again.';
  }
  const hazards = cfg.variant === 'range' ? 'hot clumps' : 'asteroids';
  return `That was a lot of bumps. Slide away from the ${hazards} early and try again.`;
}
