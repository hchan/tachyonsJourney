import { describe, expect, it } from 'vitest';
import {
  inBand,
  newZone,
  shoot,
  stepHold,
  stepPush,
  zoneConfig,
  zoneEdgeCue,
  zoneHint,
} from './zone';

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
