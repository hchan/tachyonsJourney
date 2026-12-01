import { describe, expect, it } from 'vitest';
import {
  BLINK_DURATION_MS,
  BLINK_PERIOD_MS,
  BOB_AMPLITUDE,
  CAST_IDS,
  CAST_LOOKS,
  CAST_REDUCED_MOTION_FACTOR,
  blinkOpenness,
  bobOffset,
} from './castLooks';

describe('castLooks', () => {
  it('has the six members, no Ingrid, and only Tachyon has one eye', () => {
    expect([...CAST_IDS]).toEqual(['tachyon', 'tera', 'harry', 'helen', 'garry', 'garry-green']);
    expect(CAST_LOOKS.tachyon.body).toBe(0xf4f32d);
    expect(CAST_LOOKS.tera.body).toBe(0xe58ac8);
    for (const id of CAST_IDS) expect(CAST_LOOKS[id].eyes).toBe(id === 'tachyon' ? 1 : 2);
  });

  it('bob is a pure function of time and bounded', () => {
    expect(bobOffset(1234, 0, false)).toBe(bobOffset(1234, 0, false));
    for (let t = 0; t < 6000; t += 37) {
      expect(Math.abs(bobOffset(t, 0, false))).toBeLessThanOrEqual(BOB_AMPLITUDE + 1e-9);
    }
  });

  it('reduced motion shrinks the bob by the factor', () => {
    const full = bobOffset(650, 0, false);
    expect(full).not.toBe(0);
    expect(bobOffset(650, 0, true)).toBeCloseTo(full * CAST_REDUCED_MOTION_FACTOR, 12);
  });

  it('blink closes briefly, is open otherwise, and stays under 3 per second', () => {
    expect(blinkOpenness(0, 0)).toBeCloseTo(1, 9);
    expect(blinkOpenness(BLINK_DURATION_MS / 2, 0)).toBeCloseTo(0, 9);
    expect(blinkOpenness(BLINK_DURATION_MS + 1, 0)).toBe(1);
    expect(blinkOpenness(-100, 0)).toBeGreaterThanOrEqual(0);
    expect(1000 / BLINK_PERIOD_MS).toBeLessThan(3);
    let blinks = 0;
    let wasOpen = true;
    for (let t = 0; t < 60000; t += 10) {
      const open = blinkOpenness(t, 0) > 0.5;
      if (wasOpen && !open) blinks++;
      wasOpen = open;
    }
    expect(blinks / 60).toBeLessThan(3);
  });
});
