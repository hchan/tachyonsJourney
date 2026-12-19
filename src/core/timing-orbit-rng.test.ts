import { describe, expect, it } from 'vitest';
import { firedBetween, timeline } from './timeline';
import { orbitOffset, orbitPoint } from './orbit';
import {
  CALM_FACTOR,
  ORBIT_MS,
  isOnTime,
  newTiming,
  orbitPeriodMs,
  phaseAt,
  windowForPeriod,
} from './timingRing';
import { mulberry32, randomTilt } from './rng';

describe('timeline', () => {
  const beats = [
    { atMs: 1500, id: 'b' },
    { atMs: 0, id: 'a' },
    { atMs: 5000, id: 'c' },
  ];
  it('firedBetween is half-open and ordered', () => {
    expect(firedBetween(beats, 0, 1500).map((b) => b.id)).toEqual(['b']);
    expect(firedBetween(beats, -1, 6000).map((b) => b.id)).toEqual(['a', 'b', 'c']);
  });
  it('fires each beat once', () => {
    const t = timeline(beats);
    expect(t.advance(0).map((b) => b.id)).toEqual(['a']);
    expect(t.advance(1600).map((b) => b.id)).toEqual(['b']);
    expect(t.advance(1700)).toEqual([]);
    expect(t.advance(9000).map((b) => b.id)).toEqual(['c']);
  });
});

describe('orbit', () => {
  it('t=0 equals t=1000 ms', () => {
    const a = orbitOffset(0, 1.3);
    const b = orbitOffset(1000, 1.3);
    expect(b.x).toBeCloseTo(a.x, 9);
    expect(b.y).toBeCloseTo(a.y, 9);
  });
  it('untilted starts at rx and reaches ry at a quarter period', () => {
    expect(orbitOffset(0, 0)).toEqual({ x: 80, y: -0 });
    expect(orbitOffset(250, 0).y).toBeCloseTo(-40, 9);
  });
  it('scales with width and offsets from centre', () => {
    expect(orbitOffset(0, 0, 2048).x).toBeCloseTo(160, 9);
    expect(orbitPoint({ x: 10, y: 20 }, 0, 0).x).toBeCloseTo(90, 9);
  });
});

describe('rng', () => {
  it('is repeatable and in range', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 100; i++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
    expect(mulberry32(1)()).not.toBe(mulberry32(2)());
  });
  it('tilt is within [0, 2 PI)', () => {
    const r = mulberry32(7);
    for (let i = 0; i < 50; i++) expect(randomTilt(r)).toBeLessThan(2 * Math.PI);
  });
});

describe('timingRing reduced motion', () => {
  it('orbit period is 1.5x longer when reduced', () => {
    expect(orbitPeriodMs(false)).toBe(ORBIT_MS);
    expect(orbitPeriodMs(true)).toBe(ORBIT_MS * CALM_FACTOR);
    expect(CALM_FACTOR).toBe(1.5);
  });
  it('window scales with the period', () => {
    expect(windowForPeriod(420)).toBe(420);
    expect(windowForPeriod(420, orbitPeriodMs(true))).toBe(630);
  });
  it('phase advances more slowly under the longer period', () => {
    expect(phaseAt(1500)).toBe(0.5);
    expect(phaseAt(1500, orbitPeriodMs(true))).toBeCloseTo(1 / 3, 10);
  });
  it('a tap 500 ms off the far point misses normally but hits when calm', () => {
    const st = newTiming('normal');
    const far = (p: number): number => p * 0.5 + 500;
    expect(isOnTime(st, far(ORBIT_MS))).toBe(false);
    expect(isOnTime(st, far(orbitPeriodMs(true)), orbitPeriodMs(true))).toBe(true);
  });
});
