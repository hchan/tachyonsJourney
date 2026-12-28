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
  it('has the eight members, including Ingrid and Molly, and only Tachyon has one eye', () => {
    expect([...CAST_IDS]).toEqual(['tachyon', 'tera', 'harry', 'helen', 'garry', 'garry-green', 'ingrid', 'molly']);
    expect(CAST_LOOKS.tachyon.body).toBe(0xf4f32d);
    expect(CAST_LOOKS.tera.body).toBe(0xe58ac8);
    for (const id of CAST_IDS) expect(CAST_LOOKS[id].eyes).toBe(id === 'tachyon' ? 1 : 2);
  });

  it('Ingrid is a warm amber orb with a slow phase and no saturated red', () => {
    const { body, phaseMs } = CAST_LOOKS.ingrid;
    expect(phaseMs).toBeGreaterThanOrEqual(2500);
    const r = (body >> 16) & 255;
    const g = (body >> 8) & 255;
    const b = body & 255;
    expect(r).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(b);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const hue = (60 * (g - b)) / (max - min);
    const sat = (max - min) / max;
    expect(hue > 20 || sat <= 0.7).toBe(true);
  });

  it('Molly is a warm brown orb, distinct from the others and not saturated red', () => {
    const { body, phaseMs } = CAST_LOOKS.molly;
    expect(phaseMs).toBe(4300);
    for (const id of CAST_IDS) {
      if (id !== 'molly') {
        expect(CAST_LOOKS[id].body).not.toBe(body);
        expect(CAST_LOOKS[id].phaseMs).not.toBe(phaseMs);
      }
    }
    const r = (body >> 16) & 255;
    const g = (body >> 8) & 255;
    const b = body & 255;
    expect(r).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(b);
    expect(r).toBeLessThan(200);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const hue = (60 * (g - b)) / (max - min);
    const sat = (max - min) / max;
    expect(hue > 20 || sat <= 0.7).toBe(true);
    expect(CAST_LOOKS.molly.eyes).toBe(2);
    expect(CAST_LOOKS.molly.blush).toBe(false);
  });

  it('Harry wears a bowtie, Helen a veil, and nobody else has an accessory', () => {
    expect(CAST_LOOKS.harry.accessory).toBe('bowtie');
    expect(CAST_LOOKS.helen.accessory).toBe('veil');
    for (const id of CAST_IDS) {
      if (id !== 'harry' && id !== 'helen') expect(CAST_LOOKS[id].accessory).toBeUndefined();
    }
  });

  it('only Molly is a mouse-like animal, with ears and a furry face', () => {
    expect(CAST_LOOKS.molly.animal).toBe('mouse');
    for (const id of CAST_IDS) {
      if (id !== 'molly') expect(CAST_LOOKS[id].animal, id).toBeUndefined();
    }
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
