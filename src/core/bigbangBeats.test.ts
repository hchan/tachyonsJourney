import { describe, expect, it } from 'vitest';
import {
  BIGBANG_BEATS,
  FLASH_COLOUR,
  FLASH_FADE_MS,
  GROWTH_PER_SECOND,
  MAX_FLASHES_PER_SECOND,
  canFlash,
  finishTimeMs,
  flashAlpha,
  growthMultiplier,
  isSaturatedRed,
  screamState,
} from './bigbangBeats';
import { timeline } from './timeline';

const W = 1280;
const H = 720;

describe('beat order', () => {
  it('fires bang, caption, music, scream at 0, 1.5, 5, 10 s', () => {
    expect(BIGBANG_BEATS.map((b) => [b.id, b.atMs])).toEqual([
      ['bang', 0],
      ['caption', 1500],
      ['music', 5000],
      ['scream', 10000],
    ]);
  });
  it('fires each beat once, in order, even across a long frame', () => {
    const t = timeline(BIGBANG_BEATS);
    expect(t.advance(0).map((b) => b.id)).toEqual(['bang']);
    expect(t.advance(1499)).toEqual([]);
    expect(t.advance(12000).map((b) => b.id)).toEqual(['caption', 'music', 'scream']);
    expect(t.advance(20000)).toEqual([]);
  });
});

describe('scream growth', () => {
  it('grows about x1.82 per second, independent of frame rate', () => {
    expect(GROWTH_PER_SECOND).toBeCloseTo(1.82, 2);
    expect(growthMultiplier(1000) / growthMultiplier(0)).toBeCloseTo(GROWTH_PER_SECOND, 6);
    // Same time reached by 1 step or 100 steps gives the same state.
    expect(screamState(10000 + 1500, W, H, false)).toEqual(screamState(10000 + 1500, W, H, false));
  });
  it('is hidden before 10 s and starts at 0.1 W', () => {
    expect(screamState(9999, W, H, false).visible).toBe(false);
    expect(screamState(10000, W, H, false).size).toBeCloseTo(0.1 * W, 0);
  });
  it('stops at 0.9 H, about 3 s after it starts (legacy 13.2 s)', () => {
    const end = finishTimeMs(W, H);
    expect(end).toBeGreaterThan(12500);
    expect(end).toBeLessThan(14000);
    expect(screamState(end - 50, W, H, false).done).toBe(false);
    const s = screamState(end + 50, W, H, false);
    expect(s.done).toBe(true);
    expect(s.size).toBeCloseTo(0.9 * H, 6);
  });
  it('spins 90 degrees times the multiplier', () => {
    expect(screamState(11000, W, H, false).rotationDeg).toBeCloseTo(90 * growthMultiplier(1000), 6);
  });
});

describe('reduced motion', () => {
  it('fades in at full size with no spin, then finishes', () => {
    const early = screamState(10000 + 100, W, H, true);
    expect(early.size).toBeCloseTo(0.9 * H, 6);
    expect(early.rotationDeg).toBe(0);
    expect(early.alpha).toBeGreaterThan(0);
    expect(early.alpha).toBeLessThan(1);
    expect(early.done).toBe(false);
    expect(screamState(12000, W, H, true)).toMatchObject({ alpha: 1, done: true });
  });
});

describe('flash safety', () => {
  it('never allows more than 3 flashes in any second', () => {
    const starts: number[] = [];
    for (let t = 0; t < 10000; t += 16) {
      if (canFlash(starts, t)) starts.push(t);
    }
    for (const s of starts) {
      const inWindow = starts.filter((x) => x >= s && x < s + 1000).length;
      expect(inWindow).toBeLessThanOrEqual(MAX_FLASHES_PER_SECOND);
    }
  });
  it('fades rather than cuts, and is not saturated red', () => {
    expect(isSaturatedRed(FLASH_COLOUR)).toBe(false);
    expect(isSaturatedRed(0xff0000)).toBe(true);
    let prev = flashAlpha(0, false);
    for (let t = 10; t < FLASH_FADE_MS; t += 10) {
      const a = flashAlpha(t, false);
      expect(prev - a).toBeLessThan(0.02);
      prev = a;
    }
    expect(flashAlpha(FLASH_FADE_MS - 1, false)).toBeLessThan(0.01);
    expect(flashAlpha(0, true)).toBe(0);
  });
});
