/**
 * Pure rules for the FlightField dodge mini-game (T-0047). No Phaser, no DOM.
 * Steer a craft across a field of scrolling hazards. Hits and drifting out of the
 * range ring cost "shield"; empty shield ends the attempt, which the child can retry.
 * Time is advanced by explicit `dtMs`, never per frame.
 */

export const FIELD = { width: 1280, height: 720 } as const;

export type FlightMode = 'range' | 'recede';
export type FlightStatus = 'flying' | 'won' | 'failed';

export interface FlightConfig {
  readonly mode: FlightMode;
  readonly durationMs: number;
  readonly hazardSpeed: number; // px per second, leftwards
  readonly spawnEveryMs: number;
  readonly hazardRadius: number;
  readonly playerRadius: number;
  readonly playerSpeed: number; // px per second toward the target
  readonly ringRadius: number; // 'range' mode only
  readonly maxHits: number;
  /** Time allowed outside the ring before the attempt fails ('range' mode). */
  readonly outOfRangeLimitMs: number;
  /** Invulnerable time after a hit, so one rock is one hit. */
  readonly graceMs: number;
}

export interface Vec {
  readonly x: number;
  readonly y: number;
}

export interface Hazard extends Vec {
  readonly id: number;
}

export interface FlightState {
  readonly status: FlightStatus;
  readonly elapsedMs: number;
  readonly player: Vec;
  readonly hazards: readonly Hazard[];
  readonly hits: number;
  readonly outOfRangeMs: number;
  readonly graceMs: number;
  readonly spawnTimerMs: number;
  readonly nextId: number;
  readonly lastCause: 'hit' | 'range' | null;
}

export function configFor(mode: FlightMode, difficulty: 'gentle' | 'normal'): FlightConfig {
  const gentle = difficulty === 'gentle';
  return {
    mode,
    durationMs: mode === 'recede' ? 25000 : 30000,
    hazardSpeed: gentle ? 140 : 200,
    spawnEveryMs: gentle ? 1100 : 750,
    hazardRadius: 26,
    playerRadius: 18,
    playerSpeed: 520,
    ringRadius: gentle ? 260 : 200,
    maxHits: gentle ? 5 : 3,
    outOfRangeLimitMs: gentle ? 4000 : 2500,
    graceMs: 900,
  };
}

/** The range ring centre (Girl Tachyon in ch1). Drifts gently, a pure function of time. */
export function companionAt(elapsedMs: number): Vec {
  const t = elapsedMs / 1000;
  return {
    x: FIELD.width * 0.35 + Math.sin(t * 0.5) * 120,
    y: FIELD.height * 0.5 + Math.sin(t * 0.8 + 1) * 180,
  };
}

/** 0 at the start, 1 at the end: how far the star has receded (ch11). */
export function recedeProgress(elapsedMs: number, config: FlightConfig): number {
  return clamp(elapsedMs / config.durationMs, 0, 1);
}

export function newFlight(): FlightState {
  return {
    status: 'flying',
    elapsedMs: 0,
    player: companionAt(0),
    hazards: [],
    hits: 0,
    outOfRangeMs: 0,
    graceMs: 0,
    spawnTimerMs: 600,
    nextId: 1,
    lastCause: null,
  };
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export function distance(a: Vec, b: Vec): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function inRange(state: FlightState, config: FlightConfig): boolean {
  if (config.mode !== 'range') return true;
  return distance(state.player, companionAt(state.elapsedMs)) <= config.ringRadius;
}

/**
 * Advances the game by `dtMs`. `target` is where the pointer or keys are steering
 * to (null keeps the craft still). `rng` returns floats in [0, 1).
 */
export function stepFlight(
  state: FlightState,
  config: FlightConfig,
  dtMs: number,
  target: Vec | null,
  rng: () => number,
): FlightState {
  if (state.status !== 'flying' || dtMs <= 0) return state;
  const dt = Math.min(dtMs, 100); // a long pause must not teleport anything
  const sec = dt / 1000;

  let player = state.player;
  if (target) {
    const d = distance(player, target);
    const stepLen = config.playerSpeed * sec;
    const f = d <= stepLen || d === 0 ? 1 : stepLen / d;
    player = { x: player.x + (target.x - player.x) * f, y: player.y + (target.y - player.y) * f };
  }
  player = {
    x: clamp(player.x, config.playerRadius, FIELD.width - config.playerRadius),
    y: clamp(player.y, config.playerRadius, FIELD.height - config.playerRadius),
  };

  let hazards = state.hazards
    .map((h) => ({ ...h, x: h.x - config.hazardSpeed * sec }))
    .filter((h) => h.x > -config.hazardRadius * 2);

  let spawnTimerMs = state.spawnTimerMs - dt;
  let nextId = state.nextId;
  while (spawnTimerMs <= 0) {
    hazards = [
      ...hazards,
      {
        id: nextId++,
        x: FIELD.width + config.hazardRadius,
        y: config.hazardRadius + rng() * (FIELD.height - config.hazardRadius * 2),
      },
    ];
    spawnTimerMs += config.spawnEveryMs;
  }

  const elapsedMs = state.elapsedMs + dt;
  let graceMs = Math.max(0, state.graceMs - dt);
  let hits = state.hits;
  let lastCause = state.lastCause;
  if (graceMs === 0) {
    const touching = hazards.some(
      (h) => distance(h, player) < config.hazardRadius + config.playerRadius,
    );
    if (touching) {
      hits += 1;
      graceMs = config.graceMs;
      lastCause = 'hit';
    }
  }

  const probe: FlightState = { ...state, player, elapsedMs };
  const outOfRangeMs = inRange(probe, config)
    ? Math.max(0, state.outOfRangeMs - dt) // recover gently
    : state.outOfRangeMs + dt;

  let status: FlightStatus = 'flying';
  if (hits >= config.maxHits) status = 'failed';
  else if (outOfRangeMs >= config.outOfRangeLimitMs) {
    status = 'failed';
    lastCause = 'range';
  } else if (elapsedMs >= config.durationMs) status = 'won';

  return {
    status,
    elapsedMs,
    player,
    hazards,
    hits,
    outOfRangeMs,
    graceMs,
    spawnTimerMs,
    nextId,
    lastCause,
  };
}

/** A kind, non-shaming hint after a failed attempt. */
export function flightHint(state: FlightState, config: FlightConfig, specHint: string): string {
  if (state.lastCause === 'range' && config.mode === 'range') {
    return 'You drifted too far from the glowing ring. Stay close to it, then weave between the rocks.';
  }
  return specHint;
}

/** Shield left as a 0..1 fraction (for the DOM meter). */
export function shieldFraction(state: FlightState, config: FlightConfig): number {
  return clamp(1 - state.hits / config.maxHits, 0, 1);
}

/** Keyboard steering: arrow keys / WASD become a target a fixed reach away. */
export function keyboardTarget(
  player: Vec,
  dir: { readonly dx: number; readonly dy: number },
): Vec | null {
  if (dir.dx === 0 && dir.dy === 0) return null;
  const len = Math.hypot(dir.dx, dir.dy);
  return { x: player.x + (dir.dx / len) * 200, y: player.y + (dir.dy / len) * 200 };
}
