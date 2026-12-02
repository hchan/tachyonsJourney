import { describe, expect, it } from 'vitest';
import { mulberry32, randomTilt } from './rng';

describe('mulberry32', () => {
  it('stays in [0, 1) for many seeds, including edge seeds', () => {
    for (const seed of [0, 1, 42, 0xffffffff, -1, 2 ** 32 + 5]) {
      const r = mulberry32(seed);
      for (let i = 0; i < 2000; i++) {
        const v = r();
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(1);
      }
    }
  });
  it('repeats the same sequence per seed', () => {
    const a = mulberry32(123);
    const b = mulberry32(123);
    const seqA = Array.from({ length: 50 }, () => a());
    const seqB = Array.from({ length: 50 }, () => b());
    expect(seqA).toEqual(seqB);
  });
  it('matches pinned reference values for seed 42', () => {
    const r = mulberry32(42);
    expect(r()).toBeCloseTo(0.6011037519201636, 12);
    expect(r()).toBeCloseTo(0.44829055899754167, 12);
    expect(r()).toBeCloseTo(0.8524657934904099, 12);
  });
  it('differs between seeds and is not constant', () => {
    const a = mulberry32(1);
    const b = mulberry32(2);
    expect(a()).not.toBe(b());
    const r = mulberry32(9);
    expect(new Set(Array.from({ length: 20 }, () => r())).size).toBe(20);
  });
  it('treats seeds as unsigned 32-bit', () => {
    expect(mulberry32(-1)()).toBe(mulberry32(0xffffffff)());
  });
});

describe('randomTilt', () => {
  it('maps rng 0 to 0 and approaches 2 PI without reaching it', () => {
    expect(randomTilt(() => 0)).toBe(0);
    expect(randomTilt(() => 0.5)).toBeCloseTo(Math.PI, 12);
    expect(randomTilt(() => 1 - Number.EPSILON)).toBeLessThan(2 * Math.PI);
  });
  it('stays in [0, 2 PI) for a seeded stream', () => {
    const r = mulberry32(7);
    for (let i = 0; i < 500; i++) {
      const t = randomTilt(r);
      expect(t).toBeGreaterThanOrEqual(0);
      expect(t).toBeLessThan(2 * Math.PI);
    }
  });
});
