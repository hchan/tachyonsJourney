import { describe, expect, it } from 'vitest';
import {
  configFor,
  inBand,
  modeFor,
  newZone,
  nudge,
  progressFraction,
  retryZone,
  setTarget,
  step,
  zoneHint,
  type ZoneState,
} from './zone';

const MOVE = configFor({ chapterId: 'ch05-goldilocks-zone', difficulty: 'normal' });
const PUSH = configFor({ chapterId: 'ch07-a-planet-called-earth', difficulty: 'normal' });

function run(s: ZoneState, seconds: number, dt = 0.05): ZoneState {
  let cur = s;
  for (let t = 0; t < seconds; t += dt) cur = step(cur, dt);
  return cur;
}

describe('zone config', () => {
  it('picks behaviour by chapter', () => {
    expect(modeFor('ch05-goldilocks-zone')).toBe('move');
    expect(modeFor('ch07-a-planet-called-earth')).toBe('nudge');
    expect(MOVE.startX).toBeGreaterThan(MOVE.bandHi);
    expect(PUSH.startX).toBeLessThan(PUSH.bandLo);
  });
  it('gentle is wider and shorter', () => {
    const g = configFor({ chapterId: 'ch05-goldilocks-zone', difficulty: 'gentle' });
    expect(g.bandHi - g.bandLo).toBeGreaterThan(MOVE.bandHi - MOVE.bandLo);
    expect(g.holdSeconds).toBeLessThan(MOVE.holdSeconds);
  });
});

describe('move mode (ch05)', () => {
  it('wins after holding in the band for N seconds', () => {
    let s = setTarget(newZone(MOVE), 0.5);
    s = run(s, 1.5);
    expect(s.status).toBe('playing'); // still travelling or not held long enough
    s = run(s, MOVE.holdSeconds + 1);
    expect(s.status).toBe('won');
    expect(progressFraction(s)).toBe(1);
  });
  it('does not win without entering the band', () => {
    expect(run(newZone(MOVE), 10).status).toBe('playing');
  });
  it('is forgiving: leaving drains slowly, not to zero', () => {
    let s = setTarget(newZone(MOVE), 0.5);
    s = run(s, 3); // travel ~0.5 s then ~2.5 s in band
    const banked = s.progress;
    expect(banked).toBeGreaterThan(1);
    s = run(setTarget(s, 1), 0.3);
    expect(s.progress).toBeGreaterThan(0);
    expect(s.progress).toBeLessThanOrEqual(banked);
  });
  it('ignores nudges and clamps targets', () => {
    const s = newZone(MOVE);
    expect(nudge(s, 1)).toBe(s);
    expect(setTarget(s, 5).target).toBe(1);
  });
  it('times out gently, and retry restarts cleanly', () => {
    const s = run(newZone(MOVE), MOVE.attemptSeconds + 1);
    expect(s.status).toBe('timeout');
    expect(step(s, 1)).toBe(s);
    const r = retryZone(s);
    expect(r.status).toBe('playing');
    expect(r.x).toBe(MOVE.startX);
  });
});

describe('nudge mode (ch07)', () => {
  it('a nudge gives momentum, which slows down', () => {
    const s = nudge(newZone(PUSH), 1);
    expect(s.velocity).toBeGreaterThan(0);
    const later = run(s, 6);
    expect(later.x).toBeGreaterThan(PUSH.startX);
    expect(Math.abs(later.velocity)).toBeLessThan(s.velocity / 10);
  });
  it('can be pushed into the band and held to win', () => {
    let s = newZone(PUSH);
    for (let i = 0; i < 40 && !inBand(s); i++) {
      s = run(nudge(s, 0.5), 0.5);
    }
    expect(inBand(s)).toBe(true);
    s = run(s, PUSH.holdSeconds + 3);
    expect(s.status).toBe('won');
  });
  it('edges stop the planet and never leave 0..1', () => {
    let s = newZone(PUSH);
    for (let i = 0; i < 30; i++) s = run(nudge(s, 1), 0.2);
    expect(s.x).toBeLessThanOrEqual(1);
    s = run(nudge(newZone(PUSH), -1), 5);
    expect(s.x).toBeGreaterThanOrEqual(0);
  });
  it('ignores setTarget; power is clamped', () => {
    const s = newZone(PUSH);
    expect(setTarget(s, 0.5)).toBe(s);
    expect(nudge(s, 99).velocity).toBe(PUSH.impulse);
  });
});

describe('hints', () => {
  it('says which side the planet is on', () => {
    expect(zoneHint(newZone(MOVE))).toMatch(/cold/);
    expect(zoneHint(newZone(PUSH))).toMatch(/hot/);
    expect(zoneHint(setTarget(run(setTarget(newZone(MOVE), 0.5), 2), 0.5))).toMatch(/right/);
  });
});
