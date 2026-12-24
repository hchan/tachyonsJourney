import { describe, expect, it } from 'vitest';
import {
  HARMONIC_FREQUENCIES_HZ,
  MAX_HARMONICS,
  TUG_ATTACK_MS,
  TUG_RELEASE_MS,
  displacement,
  glowLevel,
  harmonicCount,
  sampleString,
  tugEnvelope,
} from './stringResonance';

const BAD = [NaN, Infinity, -Infinity];
const TIMES = [0, 16, 137, 500, 1234.5, 60000, 1e9];
const COUNTS = [1, 2, 3, 4];

describe('harmonicCount', () => {
  it('adds one harmonic per bead reached, from 1 up to 4', () => {
    expect([0, 1, 2, 3, 4, 9].map(harmonicCount)).toEqual([1, 2, 3, 4, 4, 4]);
    expect(MAX_HARMONICS).toBe(4);
  });

  it('stays a whole number in range for odd input', () => {
    for (const v of [...BAD, -3, 1.7]) {
      const n = harmonicCount(v);
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(MAX_HARMONICS);
    }
  });
});

describe('tugEnvelope', () => {
  it('is 0 at the tug, reaches its peak and is 0 again by 1 s', () => {
    expect(tugEnvelope(0)).toBe(0);
    expect(tugEnvelope(TUG_ATTACK_MS)).toBe(1);
    expect(tugEnvelope(1000)).toBe(0);
    expect(tugEnvelope(60000)).toBe(0);
    expect(tugEnvelope(-50)).toBe(0);
  });

  it('rises over at least 150 ms, then fades over about 600 ms', () => {
    expect(TUG_ATTACK_MS).toBeGreaterThanOrEqual(150);
    expect(TUG_RELEASE_MS).toBe(600);
    let previous = 0;
    for (let ms = 1; ms <= TUG_ATTACK_MS; ms++) {
      const v = tugEnvelope(ms);
      expect(v).toBeGreaterThan(previous);
      expect(v - previous).toBeLessThan(0.02);
      previous = v;
    }
    for (let ms = TUG_ATTACK_MS + 1; ms <= TUG_ATTACK_MS + TUG_RELEASE_MS; ms++) {
      const v = tugEnvelope(ms);
      expect(v).toBeLessThan(previous);
      expect(previous - v).toBeLessThan(0.02);
      previous = v;
    }
    expect(previous).toBe(0);
  });
});

describe('displacement', () => {
  it('holds both ends at 0 at any time, for every harmonic count', () => {
    for (const n of COUNTS) {
      for (const t of TIMES) {
        expect(Math.abs(displacement(0, t, n, 1, false))).toBeLessThanOrEqual(1e-9);
        expect(Math.abs(displacement(1, t, n, 1, false))).toBeLessThanOrEqual(1e-9);
      }
    }
  });

  it('is a standing wave that stays within -1 to 1', () => {
    expect(displacement(0.5, 0, 1, 1, false)).toBeGreaterThan(0);
    for (const n of COUNTS) {
      for (const t of TIMES) {
        for (let u = 0; u <= 1; u += 0.05) {
          expect(Math.abs(displacement(u, t, n, 1, false))).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('adds a different shape with each harmonic', () => {
    const values = COUNTS.map((n) => displacement(0.3, 0, n, 1, false));
    expect(new Set(values).size).toBe(COUNTS.length);
  });

  it('scales with the envelope', () => {
    expect(displacement(0.3, 100, 3, 0, false)).toBeCloseTo(0, 12);
    expect(displacement(0.3, 100, 3, 0.5, false)).toBeCloseTo(displacement(0.3, 100, 3, 1, false) / 2, 12);
  });

  it('uses frequencies of 2 Hz or lower that repeat in time', () => {
    expect(HARMONIC_FREQUENCIES_HZ).toHaveLength(MAX_HARMONICS);
    for (const f of HARMONIC_FREQUENCIES_HZ) {
      expect(f).toBeGreaterThan(0);
      expect(f).toBeLessThanOrEqual(2);
    }
    const period = 1000 / (HARMONIC_FREQUENCIES_HZ[0] ?? 0);
    expect(displacement(0.3, 123 + period, 4, 1, false)).toBeCloseTo(displacement(0.3, 123, 4, 1, false), 9);
  });

  it('is 0 everywhere with reduced motion', () => {
    for (const n of COUNTS) {
      for (const t of TIMES) {
        for (let u = 0; u <= 1; u += 0.1) expect(displacement(u, t, n, 1, true)).toBe(0);
      }
    }
  });

  it.each([...BAD, Number.MAX_VALUE])('gives finite output when an input is %s', (v) => {
    expect(Number.isFinite(displacement(v, 100, 4, 1, false))).toBe(true);
    expect(Number.isFinite(displacement(0.3, v, 4, 1, false))).toBe(true);
    expect(Number.isFinite(displacement(0.3, 100, v, 1, false))).toBe(true);
    expect(Number.isFinite(displacement(0.3, 100, 4, v, false))).toBe(true);
  });
});

describe('sampleString', () => {
  it('fills the given array from end to end', () => {
    const out = new Float32Array(9).fill(7);
    sampleString(out, 250, 3, 0.8, false);
    for (let i = 0; i < out.length; i++) {
      expect(out[i]).toBe(Math.fround(displacement(i / 8, 250, 3, 0.8, false)));
    }
    expect(Math.abs(out[0] ?? 1)).toBeLessThanOrEqual(1e-9);
    expect(Math.abs(out[8] ?? 1)).toBeLessThanOrEqual(1e-9);
  });

  it('writes 0 everywhere with reduced motion', () => {
    const out = new Float32Array(16).fill(7);
    sampleString(out, 250, 4, 1, true);
    expect(Array.from(out)).toEqual(new Array(16).fill(0));
  });

  it('copes with empty and single-point arrays', () => {
    expect(() => sampleString(new Float32Array(0), 0, 4, 1, false)).not.toThrow();
    const one = new Float32Array(1).fill(7);
    sampleString(one, 0, 4, 1, false);
    expect(one[0]).toBe(0);
  });

  it.each(BAD)('stays finite when time, harmonics and envelope are %s', (v) => {
    const out = new Float32Array(8);
    sampleString(out, v, v, v, false);
    expect(out.every((y) => Number.isFinite(y))).toBe(true);
  });
});

describe('glowLevel', () => {
  it('stays within 0 to 1 and grows with progress and the tug', () => {
    for (const p of [-1, 0, 0.5, 1, 2]) {
      for (const e of [-1, 0, 0.5, 1, 2]) {
        expect(glowLevel(p, e)).toBeGreaterThanOrEqual(0);
        expect(glowLevel(p, e)).toBeLessThanOrEqual(1);
      }
    }
    expect(glowLevel(1, 0)).toBeGreaterThan(glowLevel(0, 0));
    expect(glowLevel(0, 1)).toBeGreaterThan(glowLevel(0, 0));
  });

  it('changes slowly: a tug adds only a little, and there are no jumps', () => {
    expect(glowLevel(0.5, 1) - glowLevel(0.5, 0)).toBeLessThanOrEqual(0.2);
    for (let i = 0; i < 100; i++) {
      expect(Math.abs(glowLevel((i + 1) / 100, 0) - glowLevel(i / 100, 0))).toBeLessThan(0.02);
    }
  });

  it.each(BAD)('is finite when an input is %s', (v) => {
    expect(Number.isFinite(glowLevel(v, 0.5))).toBe(true);
    expect(Number.isFinite(glowLevel(0.5, v))).toBe(true);
  });
});
