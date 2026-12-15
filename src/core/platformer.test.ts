import { describe, expect, it } from 'vitest';
import {
  COYOTE_TIME, JUMP_BUFFER, JUMP_SPEED, MAX_DT, createPlayer, maxGapWithCoyote, maxJumpDistance,
  maxJumpHeight, platformAt, stepPlayer, type Platform,
} from './platformer';

const ground: Platform = { x: -1000, y: 0, width: 2000 };
const none = { move: 0, jumpPressed: false };

function peak(fps: number): number {
  const s = createPlayer(0, 0);
  const dt = 1 / fps;
  stepPlayer(s, [ground], none, dt);
  s.grounded = true; s.platform = 0;
  stepPlayer(s, [ground], { move: 0, jumpPressed: true }, dt);
  let max = s.y;
  for (let i = 0; i < fps * 2; i++) {
    stepPlayer(s, [ground], none, dt);
    max = Math.max(max, s.y);
  }
  return max;
}

describe('platformer', () => {
  it('same jump height at 30 and 120 fps', () => {
    expect(peak(30)).toBeCloseTo(peak(120), 0);
    expect(Math.abs(peak(30) - maxJumpHeight())).toBeLessThan(40);
  });

  it('caps dt', () => {
    const s = createPlayer(0, 100);
    stepPlayer(s, [], none, 5);
    expect(s.time).toBeCloseTo(MAX_DT);
  });

  it('buffered jump fires on landing', () => {
    const s = createPlayer(0, 20);
    let jumped = false;
    stepPlayer(s, [ground], { move: 0, jumpPressed: true }, 1 / 60);
    expect(s.buffer).toBeGreaterThan(0);
    for (let i = 0; i < 60 && !s.grounded && !jumped; i++) {
      jumped = stepPlayer(s, [ground], none, 1 / 60).jumped;
    }
    expect(jumped).toBe(true);
    expect(s.vy).toBeGreaterThan(0);
    expect(JUMP_BUFFER).toBeGreaterThan(0.1);
  });

  it('coyote time allows a jump just after leaving a ledge', () => {
    const ledge: Platform = { x: 0, y: 0, width: 100 };
    const s = createPlayer(200, 0);
    s.grounded = true; s.platform = 0; s.coyote = COYOTE_TIME;
    s.x = 200; // beyond the edge
    stepPlayer(s, [ledge], none, 1 / 60);
    expect(s.grounded).toBe(false);
    const r = stepPlayer(s, [ledge], { move: 0, jumpPressed: true }, 1 / 60);
    expect(r.jumped).toBe(true);
  });

  it('a fall respawns at the last ledge and never ends', () => {
    const ledge: Platform = { x: 0, y: 0, width: 100 };
    const s = createPlayer(50, 30);
    for (let i = 0; i < 20; i++) stepPlayer(s, [ledge], none, 1 / 60);
    expect(s.grounded).toBe(true);
    s.x = 500;
    let respawned = false;
    for (let i = 0; i < 600 && !respawned; i++) {
      respawned = stepPlayer(s, [ledge], none, 1 / 60).respawned;
    }
    expect(respawned).toBe(true);
    expect(s.respawns).toBe(1);
    expect(s.y).toBeCloseTo(0);
    expect(s.x).toBeLessThan(100);
  });

  it('respawn after landing on a mover is grounded on its current position', () => {
    const mover: Platform = { x: 0, y: 0, width: 100, move: { ax: 300, ay: 0, period: 4 } };
    const s = createPlayer(50, 5);
    for (let i = 0; i < 20; i++) stepPlayer(s, [mover], none, 1 / 60);
    expect(s.grounded).toBe(true);
    s.x += 5000; // walk off into the void
    let respawned = false;
    for (let i = 0; i < 600 && !respawned; i++) {
      respawned = stepPlayer(s, [mover], none, 1 / 60).respawned;
    }
    expect(respawned).toBe(true);
    const at = platformAt(mover, s.time);
    expect(s.grounded).toBe(true);
    expect(s.platform).toBe(0);
    expect(s.y).toBeCloseTo(at.y);
    expect(s.x).toBeGreaterThanOrEqual(at.x);
    expect(s.x).toBeLessThanOrEqual(at.x + mover.width);
  });

  it('moving platform carries the player', () => {
    const p: Platform = { x: 0, y: 0, width: 100, move: { ax: 50, ay: 0, period: 4 } };
    const s = createPlayer(50, 5);
    for (let i = 0; i < 10; i++) stepPlayer(s, [p], none, 1 / 60);
    expect(s.grounded).toBe(true);
    const x0 = s.x;
    for (let i = 0; i < 30; i++) stepPlayer(s, [p], none, 1 / 60);
    expect(s.x - x0).toBeCloseTo(platformAt(p, s.time).x - platformAt(p, s.time - 0.5).x, 3);
  });

  it('a non-finite frame time is treated as 0', () => {
    for (const bad of [NaN, Infinity, -Infinity]) {
      const s = createPlayer(10, 20);
      stepPlayer(s, [ground], { move: 1, jumpPressed: false }, bad);
      expect(Number.isFinite(s.x)).toBe(true);
      expect(Number.isFinite(s.y)).toBe(true);
      expect(Number.isFinite(s.vy)).toBe(true);
      expect(Number.isFinite(s.time)).toBe(true);
      expect(s.x).toBe(10);
      expect(s.y).toBe(20);
    }
  });

  it('a jump fails once coyote time has run out', () => {
    const ledge: Platform = { x: 0, y: 0, width: 100 };
    const s = createPlayer(200, 0);
    s.grounded = true; s.platform = 0; s.coyote = COYOTE_TIME;
    for (let i = 0; i < Math.ceil(COYOTE_TIME / 0.02) + 1; i++) stepPlayer(s, [ledge], none, 0.02);
    expect(s.coyote).toBe(0);
    const r = stepPlayer(s, [ledge], { move: 0, jumpPressed: true }, 1 / 60);
    expect(r.jumped).toBe(false);
  });

  it('an early jump press is forgotten after the buffer window', () => {
    const s = createPlayer(0, 500);
    stepPlayer(s, [ground], { move: 0, jumpPressed: true }, 0.02);
    expect(s.buffer).toBeGreaterThan(0);
    for (let i = 0; i < Math.ceil(JUMP_BUFFER / 0.02) + 1; i++) stepPlayer(s, [ground], none, 0.02);
    expect(s.buffer).toBe(0);
    s.y = 0.1; s.vy = 0;
    const r = stepPlayer(s, [ground], none, 1 / 60);
    expect(r.landed).toBe(true);
    expect(r.jumped).toBe(false);
  });

  it('jumping up through a platform does not land on it', () => {
    const p: Platform = { x: -50, y: 100, width: 100 };
    const s = createPlayer(0, 60);
    s.vy = JUMP_SPEED;
    for (let i = 0; i < 4; i++) {
      const r = stepPlayer(s, [p], none, 1 / 60);
      expect(r.landed).toBe(false);
      expect(s.grounded).toBe(false);
      expect(s.vy).toBeGreaterThan(0);
    }
    expect(s.y).toBeGreaterThan(100);
  });

  it('an empty platform list does not throw', () => {
    const s = createPlayer(0, 0);
    expect(() => stepPlayer(s, [], { move: 1, jumpPressed: true }, 1 / 60)).not.toThrow();
    expect(Number.isFinite(s.y)).toBe(true);
  });

  it('exports clearable reach for level checks', () => {
    expect(maxJumpHeight()).toBeGreaterThan(100);
    expect(maxJumpDistance()).toBeGreaterThan(100);
    expect(maxGapWithCoyote()).toBeGreaterThan(maxJumpDistance());
  });
});
