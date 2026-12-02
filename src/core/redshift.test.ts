import { describe, expect, it } from 'vitest';
import { LINE_REFERENCES } from './spectralLines';
import {
  MAX_VISIBLE_NM,
  MIN_VISIBLE_NM,
  Z_PER_MPC,
  hintFor,
  judgeOrder,
  makeRound,
  shiftNm,
} from './redshift';

describe('shiftNm', () => {
  it('leaves the rest wavelength at z = 0 and stretches it for z > 0', () => {
    expect(shiftNm(500, 0)).toBe(500);
    expect(shiftNm(500, 0.02)).toBeCloseTo(510, 6);
  });
});

describe('makeRound', () => {
  it('is deterministic per seed', () => {
    expect(makeRound(7, 4)).toEqual(makeRound(7, 4));
  });
  it('makes 3, 4 or 5 galaxies (clamped)', () => {
    expect(makeRound(1, 3)).toHaveLength(3);
    expect(makeRound(1, 4)).toHaveLength(4);
    expect(makeRound(1, 5)).toHaveLength(5);
    expect(makeRound(1, 9)).toHaveLength(5);
    expect(makeRound(1, 1)).toHaveLength(3);
  });
  it('has a bigger shift for a bigger distance and keeps lines visible', () => {
    for (let seed = 0; seed < 200; seed++) {
      const g = [...makeRound(seed, 4)].sort((a, b) => a.distanceMpc - b.distanceMpc);
      for (let i = 1; i < g.length; i++) {
        expect(g[i]!.z).toBeGreaterThan(g[i - 1]!.z);
        expect(g[i]!.observedNm).toBeGreaterThan(g[i - 1]!.observedNm);
      }
      for (const x of g) {
        expect(x.observedNm).toBeGreaterThanOrEqual(MIN_VISIBLE_NM);
        expect(x.observedNm).toBeLessThanOrEqual(MAX_VISIBLE_NM);
        expect(LINE_REFERENCES.hydrogen.map((l) => l.refNm)).toContain(x.restNm);
        expect(x.observedNm).toBeCloseTo(shiftNm(x.restNm, x.z), 9);
      }
    }
  });
  it('keeps the largest observed line at or below the visible limit', () => {
    let largest = 0;
    for (let seed = 0; seed < 500; seed++) {
      for (const n of [3, 4, 5]) {
        for (const x of makeRound(seed, n)) largest = Math.max(largest, x.observedNm);
      }
    }
    expect(largest).toBeLessThanOrEqual(MAX_VISIBLE_NM);
    expect(Z_PER_MPC).toBe(0.00023);
  });
  it('gives every galaxy a distinct position marker', () => {
    const g = makeRound(3, 4);
    expect(new Set(g.map((x) => x.marker)).size).toBe(4);
    expect(new Set(makeRound(3, 5).map((x) => x.marker)).size).toBe(5);
  });
});

describe('judgeOrder', () => {
  const round = [...makeRound(5, 4)].sort((a, b) => a.distanceMpc - b.distanceMpc);
  it('accepts nearest to furthest', () => {
    expect(judgeOrder(round).ok).toBe(true);
  });
  it('rejects a swapped pair', () => {
    const swapped = [round[1]!, round[0]!, round[2]!, round[3]!];
    const r = judgeOrder(swapped);
    expect(r.ok).toBe(false);
    expect(r.firstWrong).toBe(0);
  });
  it('tolerates a near-tie', () => {
    const a = { ...round[0]!, distanceMpc: 100 };
    const b = { ...round[1]!, distanceMpc: 101 };
    expect(judgeOrder([b, a]).ok).toBe(true);
  });
  it('hint names the wrong pair without giving the answer away', () => {
    const swapped = [round[1]!, round[0]!, round[2]!, round[3]!];
    expect(hintFor(swapped)).toBe(
      `Look at the ${swapped[0]!.marker} and the ${swapped[1]!.marker}. The redder line is usually further away, so try again.`,
    );
    expect(hintFor(round)).toBe(
      'That looks right. The more a line has moved towards red, the further away the galaxy usually is.',
    );
  });
});
