import { describe, expect, it } from 'vitest';
import {
  GARRY_NM,
  MIN_GAP_NM,
  hintFor,
  isGarry,
  newRound,
  ROUND_COUNT,
  roundGap,
  wavelengthToHex,
} from './colourpick';

/** Rough red-green colour-blind (deuteranopia-like) collapse: red and green channels merge. */
function simulateRG(hex: number): number {
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  const m = Math.round((r + g) / 2);
  return (m << 16) | (m << 8) | b;
}

describe('colourpick rounds', () => {
  it('the gap narrows each round and never drops below MIN_GAP_NM', () => {
    expect([0, 1, 2].map((r) => roundGap(r, 'normal'))).toEqual([45, 35, 25]);
    expect([0, 1, 2].map((r) => roundGap(r, 'gentle'))).toEqual([60, 50, 45]);
    expect(roundGap(2, 'normal')).toBeLessThan(roundGap(0, 'normal'));
    for (const d of ['gentle', 'normal'] as const) {
      for (let r = 0; r < ROUND_COUNT; r += 1) {
        for (let seed = 1; seed <= 50; seed += 1) {
          const decoys = newRound(seed, d, r).candidates.filter((c) => !c.isGarry);
          const nearest = Math.min(...decoys.map((c) => Math.abs(c.wavelengthNm - GARRY_NM)));
          expect(nearest).toBeGreaterThanOrEqual(roundGap(r, d) - 1);
          expect(nearest).toBeGreaterThanOrEqual(MIN_GAP_NM[d] - 1);
        }
      }
    }
  });
});

describe('colourpick rules', () => {
  it('is deterministic per seed', () => {
    expect(newRound(7)).toEqual(newRound(7));
  });

  for (const difficulty of ['gentle', 'normal'] as const) {
    it(`has exactly one Garry, near decoys only far enough away (${difficulty})`, () => {
      for (let seed = 1; seed <= 50; seed += 1) {
        const round = newRound(seed, difficulty);
        const garries = round.candidates.filter((c) => c.isGarry);
        expect(garries).toHaveLength(1);
        expect(garries[0]?.wavelengthNm).toBe(GARRY_NM);
        for (const c of round.candidates.filter((x) => !x.isGarry)) {
          expect(Math.abs(c.wavelengthNm - GARRY_NM)).toBeGreaterThanOrEqual(
            MIN_GAP_NM[difficulty] - 1,
          );
        }
      }
    });
  }

  it('colour-blind check: Garry is the only star, so shape alone identifies him', () => {
    for (let seed = 1; seed <= 50; seed += 1) {
      const round = newRound(seed);
      const stars = round.candidates.filter((c) => c.shape === 'star');
      expect(stars.map((c) => c.id)).toEqual([round.garryId]);
    }
  });

  it('colour-blind check: colour alone is NOT relied on (some decoys look like Garry to red-green simulation)', () => {
    const garry = simulateRG(wavelengthToHex(GARRY_NM));
    const lookalikes = [500, 560, 580, 600].map((nm) => simulateRG(wavelengthToHex(nm)));
    const channel = (h: number): number => (h >> 8) & 255;
    expect(lookalikes.some((h) => Math.abs(channel(h) - channel(garry)) < 70)).toBe(true);
  });

  it('isGarry and hintFor', () => {
    const round = newRound(3);
    expect(isGarry(round, round.garryId)).toBe(true);
    expect(isGarry(round, 99)).toBe(false);
    const blue = { ...round, candidates: [{ id: 5, wavelengthNm: 480, shape: 'circle' as const, isGarry: false }] };
    expect(hintFor(blue, 5)).toContain('star');
    expect(hintFor(blue, 5)).toContain('blue');
    expect(hintFor(round, null)).toContain('green');
  });

  it('hintFor says too yellow for a 600 nm pick', () => {
    const round = newRound(3);
    const yellow = { ...round, candidates: [{ id: 7, wavelengthNm: 600, shape: 'circle' as const, isGarry: false }] };
    const hint = hintFor(yellow, 7);
    expect(hint).toContain('yellow');
    expect(hint).toContain('star');
  });

  it('roundGap clamps the round index to 0..2 for both difficulties', () => {
    for (const d of ['gentle', 'normal'] as const) {
      expect(roundGap(-1, d)).toBe(roundGap(0, d));
      expect(roundGap(1.7, d)).toBe(roundGap(1, d));
      expect(roundGap(9, d)).toBe(roundGap(2, d));
    }
    expect(roundGap(0, 'normal')).not.toBe(roundGap(2, 'normal'));
  });

  it('wavelengthToHex gives green near 530 nm', () => {
    const hex = wavelengthToHex(530);
    expect((hex >> 8) & 255).toBeGreaterThan(200);
  });

  it('wavelengthToHex is black outside 380-780 nm and coloured on the edges', () => {
    expect(wavelengthToHex(300)).toBe(0);
    expect(wavelengthToHex(379.9)).toBe(0);
    expect(wavelengthToHex(380)).not.toBe(0);
    expect(wavelengthToHex(780)).toBe(0xff0000);
    expect(wavelengthToHex(780.1)).toBe(0);
    expect(wavelengthToHex(900)).toBe(0);
    expect(wavelengthToHex(440)).toBe(0x0000ff);
    expect(wavelengthToHex(490)).toBe(0x00ffff);
    expect(wavelengthToHex(510)).toBe(0x00ff00);
    expect(wavelengthToHex(580)).toBe(0xffff00);
    expect(wavelengthToHex(645)).toBe(0xff0000);
  });
});
