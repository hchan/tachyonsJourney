/**
 * Pure level data for the platformer mini-game (ch03 Garry climbs through
 * moving windows, ch08 Molly carries the acorn home). No Phaser, no DOM.
 *
 * API (consumed later by the PlatformerGame scene):
 * - `levelFor(miniGameId, options?)`: the `Level` for 'ch03.game' or 'ch08.game'.
 *   Throws on an unknown id. `options.gentle` gives easier gaps and slower
 *   windows; `options.reducedMotion` makes every platform stand still.
 * - `Level.platforms` feed `stepPlayer` in `./platformer`. `start` is where the
 *   player begins (on platform 0), `goal` is the index of the last platform,
 *   and `checkpoints` lists the ledges that act as respawn points (every
 *   ledge: the physics respawns the player at the last one landed on).
 * - `jumpReach(rise)` and `isLeapReachable(from, to)` are the reachability
 *   checks the tests use to prove every gap can be cleared.
 *
 * Y points up, like `./platformer`.
 */
import {
  GRAVITY,
  JUMP_SPEED,
  MOVE_SPEED,
  maxGapWithCoyote,
  maxJumpHeight,
  type Platform,
} from './platformer';

export type LevelDirection = 'up' | 'sideways';

/** One step of the energy story: shown once the climber has reached ledge `fromPlatform`. */
export interface EnergyStage {
  readonly label: string;
  /** Wording for the sentence "He is now ...". */
  readonly phrase: string;
  readonly fromPlatform: number;
}

export interface Level {
  readonly miniGameId: string;
  readonly direction: LevelDirection;
  readonly platforms: readonly Platform[];
  readonly start: { readonly x: number; readonly y: number };
  /** Index of the final platform (the burrow, the top window). */
  readonly goal: number;
  /** Platform indices that are respawn ledges. */
  readonly checkpoints: readonly number[];
  /** Ordered energy steps (ch03 only; absent elsewhere). */
  readonly stages?: readonly EnergyStage[];
}

/**
 * ch03: Garry the gamma ray arrives as green light. Story simplification.
 * Real physics (established): energy is absorbed and re-emitted many times over
 * roughly 100,000 years; sunlight peaks near green. Labels are a draft for the owner.
 */
export const CH03_STAGES: readonly EnergyStage[] = [
  { label: 'Gamma ray', phrase: 'a gamma ray', fromPlatform: 0 },
  { label: 'X-ray', phrase: 'an X-ray', fromPlatform: 2 },
  { label: 'Ultraviolet', phrase: 'ultraviolet light', fromPlatform: 4 },
  { label: 'Green light', phrase: 'green light', fromPlatform: 6 },
];

/** Index of the stage for a climber whose best ledge so far is `ledge`. -1 when the level has none. */
export function stageIndexAt(level: Level, ledge: number): number {
  const st = level.stages;
  if (!st) return -1;
  let idx = 0;
  st.forEach((s, i) => {
    if (ledge >= s.fromPlatform) idx = i;
  });
  return idx;
}

export interface LevelOptions {
  readonly gentle?: boolean;
  readonly reducedMotion?: boolean;
}

/** Fraction of the theoretical jump the level may ask for (leaves slack). */
export const REACH_MARGIN = 0.85;

/**
 * Longest horizontal edge gap a full-speed jump can cross when the landing
 * edge is `rise` above (positive) or below (negative) the take-off surface.
 * Returns 0 when the rise is beyond the jump height.
 */
export function jumpReach(rise: number): number {
  const disc = JUMP_SPEED * JUMP_SPEED - 2 * GRAVITY * rise;
  if (disc < 0) return 0;
  return (MOVE_SPEED * (JUMP_SPEED + Math.sqrt(disc))) / GRAVITY;
}

function extent(p: Platform): { left: number; right: number; low: number; high: number } {
  const ax = Math.abs(p.move?.ax ?? 0);
  const ay = Math.abs(p.move?.ay ?? 0);
  return { left: p.x - ax, right: p.x + p.width + ax, low: p.y - ay, high: p.y + ay };
}

/** Worst-case gap and rise between two platforms over their whole motion. */
export function leap(from: Platform, to: Platform): { gap: number; rise: number } {
  const a = extent(from);
  const b = extent(to);
  const gap = Math.max(0, b.left - a.right, a.left - b.right);
  const rise = Math.max(0, b.high - a.low);
  return { gap, rise };
}

/** True when the jump physics clears the worst case of this leap with margin. */
export function isLeapReachable(from: Platform, to: Platform): boolean {
  const { gap, rise } = leap(from, to);
  if (rise > maxJumpHeight() * REACH_MARGIN) return false;
  if (gap > maxGapWithCoyote() * REACH_MARGIN) return false;
  return gap <= jumpReach(rise) * REACH_MARGIN;
}

interface Spec {
  /** Left edge, top height, width and optional motion of each platform. */
  readonly platforms: readonly Platform[];
  readonly direction: LevelDirection;
}

// ch08: Acorn tree (left) to the burrow (right), five jumps, all static ledges.
const CH08: readonly Platform[] = [
  { x: 0, y: 200, width: 220 },
  { x: 340, y: 240, width: 140 },
  { x: 610, y: 280, width: 120 },
  { x: 850, y: 230, width: 120 },
  { x: 1090, y: 270, width: 120 },
  { x: 1330, y: 220, width: 260 },
];

// ch08 gentle: four jumps, shorter gaps.
const CH08_GENTLE: readonly Platform[] = [
  { x: 0, y: 200, width: 240 },
  { x: 340, y: 230, width: 180 },
  { x: 620, y: 260, width: 160 },
  { x: 880, y: 230, width: 160 },
  { x: 1140, y: 200, width: 260 },
];

function window(x: number, y: number, ax: number, period: number, phase: number): Platform {
  return { x, y, width: 150, move: { ax, ay: 0, period, phase } };
}

// ch03: Garry climbs upwards; the windows slide sideways.
const CH03: readonly Platform[] = [
  { x: 300, y: 0, width: 260 },
  window(180, 90, 50, 4, 0),
  window(400, 180, 50, 4, 1),
  window(200, 270, 50, 4, 2),
  window(420, 360, 50, 4, 3),
  window(220, 450, 50, 4, 0.5),
  { x: 300, y: 540, width: 260 },
];

const CH03_GENTLE: readonly Platform[] = [
  { x: 300, y: 0, width: 260 },
  window(250, 70, 30, 6, 0),
  window(330, 140, 30, 6, 1),
  window(250, 210, 30, 6, 2),
  window(330, 280, 30, 6, 3),
  window(250, 350, 30, 6, 0.5),
  { x: 300, y: 420, width: 260 },
];

function stand(p: Platform): Platform {
  const { move: _move, ...rest } = p;
  void _move;
  return rest;
}

function build(miniGameId: string, spec: Spec, reducedMotion: boolean): Level {
  const platforms = reducedMotion ? spec.platforms.map(stand) : spec.platforms;
  const first = platforms[0] as Platform;
  return {
    miniGameId,
    direction: spec.direction,
    platforms,
    start: { x: first.x + first.width / 2, y: first.y },
    goal: platforms.length - 1,
    checkpoints: platforms.map((_, i) => i),
    ...(miniGameId === 'ch03.game' ? { stages: CH03_STAGES } : {}),
  };
}

export function levelFor(miniGameId: string, options: LevelOptions = {}): Level {
  const gentle = options.gentle === true;
  const still = options.reducedMotion === true;
  if (miniGameId === 'ch03.game') {
    return build(miniGameId, { direction: 'up', platforms: gentle ? CH03_GENTLE : CH03 }, still);
  }
  if (miniGameId === 'ch08.game') {
    return build(
      miniGameId,
      { direction: 'sideways', platforms: gentle ? CH08_GENTLE : CH08 },
      still,
    );
  }
  throw new Error(`No platformer level for mini-game id "${miniGameId}"`);
}
