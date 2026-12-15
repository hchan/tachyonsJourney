/**
 * Pure platformer physics. Y points up. All motion is time based: positions
 * use the exact constant-gravity solution, so a jump reaches the same height
 * at any frame rate. A fall respawns the player at the last ledge; there is
 * no lost state.
 */

export const GRAVITY = 1800; // units per second squared (downwards)
export const JUMP_SPEED = 720; // initial upward speed, units per second
export const MOVE_SPEED = 260; // horizontal speed, units per second
export const MAX_DT = 0.05; // seconds; longer frames are capped
export const COYOTE_TIME = 0.15; // seconds a jump still works after leaving a ledge
export const JUMP_BUFFER = 0.15; // seconds a early jump press is remembered
export const FALL_LIMIT = 600; // how far below the lowest platform counts as a fall
export const PLAYER_WIDTH = 24;

/** Highest rise of one jump above the take-off point. */
export function maxJumpHeight(jumpSpeed: number = JUMP_SPEED, gravity: number = GRAVITY): number {
  return (jumpSpeed * jumpSpeed) / (2 * gravity);
}

/** Longest flat-ground distance covered by one jump at full speed. */
export function maxJumpDistance(
  moveSpeed: number = MOVE_SPEED,
  jumpSpeed: number = JUMP_SPEED,
  gravity: number = GRAVITY,
): number {
  return moveSpeed * ((2 * jumpSpeed) / gravity);
}

/** Gap that is clearable including the coyote window (a jump from the very edge). */
export function maxGapWithCoyote(): number {
  return maxJumpDistance() + MOVE_SPEED * COYOTE_TIME;
}

export interface Platform {
  /** Left edge at rest. */
  readonly x: number;
  /** Top surface height at rest. */
  readonly y: number;
  readonly width: number;
  /** Optional oscillation, a sine of time. */
  readonly move?: {
    readonly ax: number;
    readonly ay: number;
    readonly period: number; // seconds
    readonly phase?: number; // seconds
  };
}

/** Platform offset at a given time. */
export function platformAt(p: Platform, time: number): { x: number; y: number } {
  if (!p.move || p.move.period <= 0) return { x: p.x, y: p.y };
  const a = (2 * Math.PI * (time + (p.move.phase ?? 0))) / p.move.period;
  const s = Math.sin(a);
  return { x: p.x + p.move.ax * s, y: p.y + p.move.ay * s };
}

export interface PlayerState {
  x: number; // centre
  y: number; // feet
  vy: number;
  grounded: boolean;
  /** Index of the platform stood on, or -1. */
  platform: number;
  coyote: number; // seconds left
  buffer: number; // seconds left
  time: number;
  /** Last safe spot, used for respawn. */
  respawn: { x: number; y: number; platform?: number; dx?: number };
  /** Count of respawns (never a lost state). */
  respawns: number;
}

export interface Input {
  /** -1, 0, 1 */
  move: number;
  /** True on the frame the jump was pressed. */
  jumpPressed: boolean;
}

export function createPlayer(x: number, y: number): PlayerState {
  return {
    x, y, vy: 0, grounded: false, platform: -1,
    coyote: 0, buffer: 0, time: 0, respawn: { x, y }, respawns: 0,
  };
}

export interface StepResult {
  jumped: boolean;
  landed: boolean;
  respawned: boolean;
}

function overlapsX(px: number, p: { x: number }, width: number): boolean {
  const half = PLAYER_WIDTH / 2;
  return px + half >= p.x && px - half <= p.x + width;
}

/** Advance one frame. Mutates and returns the state. dt is capped at MAX_DT; a NaN or infinite frame time counts as 0. */
export function stepPlayer(
  s: PlayerState,
  platforms: readonly Platform[],
  input: Input,
  rawDt: number,
): StepResult {
  const res: StepResult = { jumped: false, landed: false, respawned: false };
  const dt = Number.isFinite(rawDt) ? Math.min(Math.max(rawDt, 0), MAX_DT) : 0;
  const t0 = s.time;
  const t1 = t0 + dt;

  if (input.jumpPressed) s.buffer = JUMP_BUFFER;

  // Ride the platform we stand on.
  if (s.grounded && s.platform >= 0) {
    const pl = platforms[s.platform];
    if (pl) {
      const a = platformAt(pl, t0);
      const b = platformAt(pl, t1);
      s.x += b.x - a.x;
      s.y = b.y;
    }
  }
  s.x += input.move * MOVE_SPEED * dt;

  if (s.grounded) {
    const pl = s.platform >= 0 ? platforms[s.platform] : undefined;
    if (pl && overlapsX(s.x, platformAt(pl, t1), pl.width)) {
      s.coyote = COYOTE_TIME;
    } else {
      s.grounded = false;
      s.platform = -1;
    }
  }
  if (!s.grounded) s.coyote = Math.max(0, s.coyote - dt);

  // Jump: buffered press with ground or coyote time.
  if (s.buffer > 0 && (s.grounded || s.coyote > 0)) {
    s.vy = JUMP_SPEED;
    s.grounded = false;
    s.platform = -1;
    s.coyote = 0;
    s.buffer = 0;
    res.jumped = true;
  }

  if (!s.grounded) {
    const prevY = s.y;
    // Exact constant-acceleration step: independent of frame rate.
    s.y = prevY + s.vy * dt - 0.5 * GRAVITY * dt * dt;
    s.vy -= GRAVITY * dt;
    if (s.vy <= 0) {
      for (let i = 0; i < platforms.length; i++) {
        const pl = platforms[i] as Platform;
        const a = platformAt(pl, t0);
        const b = platformAt(pl, t1);
        if (prevY >= a.y - 1e-6 && s.y <= b.y && overlapsX(s.x, b, pl.width)) {
          s.y = b.y;
          s.vy = 0;
          s.grounded = true;
          s.platform = i;
          s.coyote = COYOTE_TIME;
          s.respawn = { x: s.x, y: s.y, platform: i, dx: s.x - b.x };
          res.landed = true;
          break;
        }
      }
    }
  }

  // Buffered jump fires on landing.
  if (res.landed && s.buffer > 0) {
    s.vy = JUMP_SPEED;
    s.grounded = false;
    s.platform = -1;
    s.coyote = 0;
    s.buffer = 0;
    res.jumped = true;
  }
  s.buffer = Math.max(0, s.buffer - dt);

  // A fall respawns; never a lost state.
  const lowest = platforms.length
    ? Math.min(...platforms.map((p) => p.y - Math.abs(p.move?.ay ?? 0)))
    : 0;
  if (s.y < lowest - FALL_LIMIT) {
    // Respawn on the platform's current position, so a mover cannot leave
    // the player over air.
    const rp = s.respawn.platform ?? -1;
    const rpl = rp >= 0 ? platforms[rp] : undefined;
    if (rpl) {
      const at = platformAt(rpl, t1);
      s.x = at.x + (s.respawn.dx ?? 0);
      s.y = at.y;
      s.grounded = true;
      s.platform = rp;
      s.coyote = COYOTE_TIME;
    } else {
      s.x = s.respawn.x;
      s.y = s.respawn.y;
      s.grounded = false;
      s.platform = -1;
      s.coyote = 0;
    }
    s.vy = 0;
    s.buffer = 0;
    s.respawns += 1;
    res.respawned = true;
  }

  s.time = t1;
  return res;
}
