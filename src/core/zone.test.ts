import { describe, expect, it } from 'vitest';
import {
  driftFor,
  holdMsFor,
  inBand,
  newZone,
  shoot,
  startHold,
  stepHold,
  stepPush,
  zoneConfig,
  zoneEdgeCue,
  zoneHint,
} from './zone';

describe('zone hold', () => {
  const cfg = zoneConfig('hold');
  /** A fresh attempt after a first, 1 ms steer: until then nothing moves. */
  const underWay = (round = 1) => stepHold(newZone(cfg, round), 1, -0.1);
  it('starts in the band', () => {
    expect(inBand(cfg, newZone(cfg).position)).toBe(true);
  });
  const holdUntil = (s: ReturnType<typeof newZone>, round: number) => {
    for (let i = 0; i < 400 && s.status === 'playing' && s.round === round; i++) {
      s = stepHold(s, 100, s.position > 0.5 ? -0.2 : 0.0);
    }
    return s;
  };
  it('first hold leads to a second round, win comes after the second hold', () => {
    const mid = holdUntil(underWay(), 1);
    expect(mid.status).toBe('playing');
    expect(mid.round).toBe(2);
    expect(mid.inBandMs).toBe(0);
    expect(inBand(cfg, mid.position)).toBe(true);
    const end = holdUntil(mid, 2);
    expect(end.status).toBe('won');
    expect(end.round).toBe(2);
  });
  it('second hold is shorter and drifts faster, gentle stays gentler than normal', () => {
    expect(holdMsFor(cfg, 2)).toBeLessThan(holdMsFor(cfg, 1));
    expect(driftFor(cfg, 2)).toBeGreaterThan(driftFor(cfg, 1));
    const g = zoneConfig('hold', 'gentle');
    expect(driftFor(g, 2)).toBeGreaterThan(driftFor(g, 1));
    expect(driftFor(g, 2)).toBeLessThanOrEqual(driftFor(cfg, 2));
  });
  it('a miss in round 2 fails and a fresh attempt can keep round 2', () => {
    let s = underWay(2);
    for (let i = 0; i < 200 && s.status === 'playing'; i++) s = stepHold(s, 100, 0);
    expect(s.status).toBe('failed');
    expect(newZone(cfg, 2).round).toBe(2);
  });
  it('time in the band resets the grace timer, so two short misses do not add up', () => {
    const steps = cfg.graceMs / 100 - 1;
    const out = (s: ReturnType<typeof newZone>) => {
      s = { ...s, position: 0.7 };
      for (let i = 0; i < steps; i++) s = stepHold(s, 100, 0);
      return s;
    };
    let s = out(underWay());
    expect(s.outMs).toBe(cfg.graceMs - 100);
    expect(s.status).toBe('playing');
    s = stepHold({ ...s, position: 0.5 }, 100, 0);
    expect(s.outMs).toBe(0);
    s = out(s);
    expect(s.outMs).toBe(cfg.graceMs - 100);
    expect(s.status).toBe('playing');
  });
  it('push mode has one round', () => {
    expect(zoneConfig('push').rounds).toBe(1);
    expect(newZone(zoneConfig('push'), 2).round).toBe(1);
  });
  it('drift alone eventually fails, never a dead end', () => {
    let s = underWay();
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

describe('zone hold waits for the first steer (T-2114)', () => {
  const cfg = zoneConfig('hold');
  const idle = (s: ReturnType<typeof newZone>, ms: number) => {
    for (let t = 0; t < ms; t += 100) s = stepHold(s, 100, 0);
    return s;
  };

  it('an untouched attempt stays where it is for 60 s: no drift, miss, win or time counted', () => {
    for (const difficulty of ['normal', 'gentle'] as const) {
      const start = newZone(zoneConfig('hold', difficulty));
      expect(idle(start, 60_000)).toEqual(start);
    }
    // A steer the rules read as nothing does not start it either.
    const start = newZone(cfg);
    expect(stepHold(start, 100, NaN)).toEqual(start);
    expect(stepHold(start, 100, -0)).toEqual(start);
  });

  it.each([-1, 1])('starts on the first steer (%i), and then drifts with no key held', (way) => {
    const first = stepHold(idle(newZone(cfg), 5000), 100, way);
    expect(first.position).toBeCloseTo(0.5 + (cfg.driftPerSec + way * cfg.steerPerSec) * 0.1, 9);
    expect(first.inBandMs).toBe(100);
    const after = stepHold(first, 100, 0);
    expect(after.position).toBeCloseTo(first.position + cfg.driftPerSec * 0.1, 9);
    expect(after.inBandMs).toBe(200);
    expect(idle(after, 60_000).status).toBe('failed');
  });

  it('does not wait once time has been counted (the textmax QA win sets it)', () => {
    const almost = { ...newZone(cfg, 2), inBandMs: 1e9 };
    expect(stepHold(almost, 100, 0).status).toBe('won');
  });

  it('startHold starts it without moving it, and changes nothing else', () => {
    const start = newZone(cfg);
    const started = startHold(start);
    expect(started).toEqual({ ...start, waiting: false });
    expect(idle(started, 60_000).status).toBe('failed');
    expect(startHold(started)).toBe(started);
    const push = newZone(zoneConfig('push'));
    expect(startHold(push)).toBe(push);
  });

  it('a fresh attempt at round 2 waits too', () => {
    const start = newZone(cfg, 2);
    expect(idle(start, 60_000)).toEqual(start);
  });

  it('the second hold of an attempt starts at once', () => {
    let s = stepHold(newZone(cfg), 100, -0.2);
    for (let i = 0; i < 400 && s.round === 1; i++)
      s = stepHold(s, 100, s.position > 0.5 ? -0.2 : 0);
    expect(s.round).toBe(2);
    const next = stepHold(s, 100, 0);
    expect(next.position).toBeCloseTo(s.position + driftFor(cfg, 2) * 0.1, 9);
    expect(next.inBandMs).toBe(100);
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
  it('a miss with shots left does not fail', () => {
    const s = run(shoot(newZone(cfg), -0.01));
    expect(s.velocity).toBe(0);
    expect(s.status).toBe('playing');
    expect(s.shotsLeft).toBe(cfg.shots - 1);
  });
  it('cannot shoot while moving or when finished', () => {
    const moving = shoot(newZone(cfg), -0.5);
    expect(shoot(moving, -0.5)).toBe(moving);
  });
  it('stops at the ends', () => {
    const s = run(shoot(newZone(cfg), -50));
    expect(s.position).toBe(1);
  });
});

describe('zone water wording (draft for owner)', () => {
  it('ch05 hold mode says the water boils or freezes', () => {
    const s = newZone(zoneConfig('hold'));
    expect(zoneHint({ ...s, position: 0.1 })).toBe(
      'Too hot! The water boils away. Move away from the star.',
    );
    expect(zoneHint({ ...s, position: 0.9 })).toBe(
      'Too cold! The water freezes. Move closer to the star.',
    );
    expect(zoneHint({ ...s, position: 0.1 }).split(' ').length).toBeLessThanOrEqual(25);
  });

  it('ch07 push mode keeps the plain hot and cold lines', () => {
    const s = newZone(zoneConfig('push'));
    expect(zoneHint({ ...s, position: 0.1 })).toBe('Too hot! Move away from the star.');
    expect(zoneHint({ ...s, position: 0.99 })).toBe('Too cold! Move closer to the star.');
  });

  it('names the edge cue: steam when hot, ice when cold, none inside', () => {
    const s = newZone(zoneConfig('hold'));
    expect(zoneEdgeCue({ ...s, position: 0.1 })).toBe('steam');
    expect(zoneEdgeCue({ ...s, position: 0.9 })).toBe('ice');
    expect(zoneEdgeCue({ ...s, position: 0.5 })).toBeNull();
  });
});

describe('zone non-finite input', () => {
  it('hold: NaN steer counts as no steer, position stays finite', () => {
    const going = stepHold(newZone(zoneConfig('hold')), 16, -1);
    const s = stepHold(going, 16, NaN);
    expect(Number.isFinite(s.position)).toBe(true);
    const still = stepHold(going, 16, 0);
    expect(s.position).toBe(still.position);
  });

  it('hold: non-finite dtMs is ignored', () => {
    const start = newZone(zoneConfig('hold'));
    expect(stepHold(start, NaN, 0)).toBe(start);
    expect(stepHold(start, Infinity, 0)).toBe(start);
  });

  it('push: NaN drag gives a finite velocity that settles', () => {
    let s = shoot(newZone(zoneConfig('push')), NaN);
    for (let i = 0; i < 10; i++) s = stepPush(s, 16);
    expect(Number.isFinite(s.velocity)).toBe(true);
    expect(Number.isFinite(s.position)).toBe(true);
  });

  it('push: non-finite dtMs is ignored', () => {
    const s = shoot(newZone(zoneConfig('push')), -0.5);
    expect(stepPush(s, NaN)).toBe(s);
  });
});
