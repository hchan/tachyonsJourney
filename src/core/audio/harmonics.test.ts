import { describe, expect, it } from 'vitest';
import { HARMONIC_CEILING_HZ, MAX_HARMONICS, harmonicFreqs, harmonicLayers } from './harmonics';

describe('harmonicFreqs', () => {
  it('multiplies the base', () => {
    expect(harmonicFreqs(220, 3)).toEqual([220, 440, 660]);
  });
  it('caps at 2 kHz', () => {
    const f = harmonicFreqs(220, 20);
    expect(f[f.length - 1]).toBe(1980);
    expect(Math.max(...f)).toBeLessThanOrEqual(HARMONIC_CEILING_HZ);
  });
  it('returns [] for count 0 or bad base', () => {
    expect(harmonicFreqs(220, 0)).toEqual([]);
    expect(harmonicFreqs(0, 4)).toEqual([]);
  });
  it('caps the count at MAX_HARMONICS', () => {
    expect(MAX_HARMONICS).toBe(32);
    expect(harmonicFreqs(1e-3, Infinity).length).toBeLessThanOrEqual(MAX_HARMONICS);
    expect(harmonicFreqs(1, 1000)).toHaveLength(MAX_HARMONICS);
  });
  it('returns [] for NaN, negative and non-finite base', () => {
    for (const b of [NaN, -1, -Infinity, Infinity]) expect(harmonicFreqs(b, 4)).toEqual([]);
  });
  it('returns [] for NaN and negative count', () => {
    for (const c of [NaN, -1, -Infinity]) expect(harmonicFreqs(220, c)).toEqual([]);
  });
});

describe('harmonicLayers', () => {
  it('gives a soft tone layer per note', () => {
    const l = harmonicLayers(220, 3);
    expect(l.map((x) => x.freq)).toEqual([220, 440, 660]);
    for (const x of l) {
      expect(x.kind).toBe('tone');
      expect(x.env.attack).toBeGreaterThanOrEqual(0.15);
    }
    expect(l[1]!.gain).toBeLessThan(l[0]!.gain);
  });
});
