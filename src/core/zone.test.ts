import { describe, expect, it } from 'vitest';
<<<<<<< HEAD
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
=======
import { inBand, newZone, shoot, stepHold, stepPush, zoneConfig, zoneHint } from './zone';

describe('zone hold', () => {
  const cfg = zoneConfig('hold');
  it('starts in the band', () => {
    expect(inBand(cfg, newZone(cfg).position)).toBe(true);
  });
  it('wins after holdMs in the band, steering against drift', () => {
    let s = newZone(cfg);
    for (let i = 0; i < 100 && s.status === 'playing'; i++) {
      s = stepHold(s, 100, s.position > 0.5 ? -0.2 : 0.0);
    }
    expect(s.status).toBe('won');
  });
  it('drift alone eventually fails, never a dead end', () => {
    let s = newZone(cfg);
    for (let i = 0; i < 200 && s.status === 'playing'; i++) s = stepHold(s, 100, 0);
    expect(s.status).toBe('failed');
    expect(newZone(cfg).status).toBe('playing');
  });
  it('is time based: same elapsed time, different step sizes agree', () => {
    let a = newZone(cfg);
    let b = newZone(cfg);
    a = stepHold(a, 1000, 0.3);
    for (let i = 0; i < 10; i++) b = stepHold(b, 100, 0.3);
    expect(a.position).toBeCloseTo(b.position, 6);
  });
  it('gentle is wider and more forgiving', () => {
    const g = zoneConfig('hold', 'gentle');
    expect(g.bandMax - g.bandMin).toBeGreaterThan(cfg.bandMax - cfg.bandMin);
    expect(g.graceMs).toBeGreaterThan(cfg.graceMs);
  });
  it('clamps and ignores finished or wrong-mode states', () => {
    const s = stepHold(newZone(cfg), 100000, 1);
    expect(s.position).toBeLessThanOrEqual(1);
    expect(stepHold(s, 100, 0)).toBe(s);
    expect(stepHold(newZone(zoneConfig('push')), 100, 0).position).toBe(0.15);
  });
  it('hints say hot, cold or just right', () => {
    const s = newZone(cfg);
    expect(zoneHint({ ...s, position: 0.1 })).toMatch(/hot/);
    expect(zoneHint({ ...s, position: 0.9 })).toMatch(/cold/);
    expect(zoneHint(s)).toMatch(/right/);
  });
});

describe('zone push (momentum)', () => {
  const cfg = zoneConfig('push');
  const run = (s: ReturnType<typeof newZone>) => {
    for (let i = 0; i < 400 && Math.abs(s.velocity) > 0; i++) s = stepPush(s, 50);
    return s;
  };
  it('a shot moves the planet and it coasts to a stop', () => {
    let s = shoot(newZone(cfg), -0.5);
    expect(s.velocity).toBeGreaterThan(0);
    expect(s.shotsLeft).toBe(cfg.shots - 1);
    s = run(s);
    expect(s.velocity).toBe(0);
    expect(s.position).toBeGreaterThan(0.15);
  });
  it('wins when it stops in the band', () => {
    let s = newZone(cfg);
    for (let i = 0; i < cfg.shots && s.status === 'playing'; i++) {
      s = run(shoot(s, s.position < 0.8 ? -(0.8 - s.position) * 1.2 : 0));
    }
    expect(s.status).toBe('won');
  });
  it('fails after all shots miss, and can be retried fresh', () => {
    let s = newZone(cfg);
    for (let i = 0; i < cfg.shots; i++) s = run(shoot(s, -0.01));
    expect(s.status).toBe('failed');
    expect(newZone(cfg).shotsLeft).toBe(cfg.shots);
  });
  it('cannot shoot while moving or when finished', () => {
    const moving = shoot(newZone(cfg), -0.5);
    expect(shoot(moving, -0.5)).toBe(moving);
  });
  it('stops at the ends', () => {
    const s = run(shoot(newZone(cfg), -50));
    expect(s.position).toBe(1);
>>>>>>> master
  });
});
