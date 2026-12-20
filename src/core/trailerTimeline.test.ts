import { describe, expect, it } from 'vitest';
import { TRAILER_SHOTS } from '../story/trailer';
import { MIN_FLASH_GAP_MS, fadeAlpha, fadeMs, shotAt, shotMs, totalMs } from './trailerTimeline';

describe('trailer timeline', () => {
  it('keeps flashes at or under 3 per second', () => {
    expect(MIN_FLASH_GAP_MS).toBeGreaterThanOrEqual(334);
  });

  for (const reduced of [false, true]) {
    describe(reduced ? 'reduced motion' : 'normal', () => {
      it('sums the shot lengths', () => {
        const sum = TRAILER_SHOTS.reduce((a, _s, i) => a + shotMs(i, reduced), 0);
        expect(totalMs(reduced)).toBe(sum);
      });

      it('shotAt is monotonic over 0..totalMs', () => {
        let last = 0;
        for (let t = 0; t <= totalMs(reduced); t += 50) {
          const { index } = shotAt(t, reduced);
          expect(index).toBeGreaterThanOrEqual(last);
          last = index;
        }
        expect(last).toBe(TRAILER_SHOTS.length - 1);
      });

      it('clamps and maps NaN or negative to shot 0', () => {
        for (const bad of [NaN, -1, -1e9, -Infinity]) {
          expect(shotAt(bad, reduced)).toEqual({ index: 0, intoMs: 0 });
        }
        const end = shotAt(totalMs(reduced) + 99999, reduced);
        expect(end.index).toBe(TRAILER_SHOTS.length - 1);
        expect(end.intoMs).toBe(shotMs(TRAILER_SHOTS.length - 1, reduced));
      });

      it('never lets fades come closer than MIN_FLASH_GAP_MS', () => {
        for (let i = 0; i < TRAILER_SHOTS.length; i++) {
          // gap between the end of the fade-in and the start of the fade-out
          expect(shotMs(i, reduced) - 2 * fadeMs(reduced)).toBeGreaterThanOrEqual(
            MIN_FLASH_GAP_MS,
          );
        }
      });

      it('fadeAlpha is 1 at shot edges, 0 in the middle, always in 0..1', () => {
        let start = 0;
        for (let i = 0; i < TRAILER_SHOTS.length; i++) {
          const len = shotMs(i, reduced);
          expect(fadeAlpha(start, reduced)).toBe(1);
          expect(fadeAlpha(start + len / 2, reduced)).toBe(0);
          start += len;
        }
        for (let t = 0; t <= totalMs(reduced); t += 25) {
          const a = fadeAlpha(t, reduced);
          expect(a).toBeGreaterThanOrEqual(0);
          expect(a).toBeLessThanOrEqual(1);
        }
        expect(fadeAlpha(NaN, reduced)).toBe(1);
      });
    });
  }

  it('uses 600-900 ms fades normally and at most 300 ms when reduced', () => {
    expect(fadeMs(false)).toBeGreaterThanOrEqual(600);
    expect(fadeMs(false)).toBeLessThanOrEqual(900);
    expect(fadeMs(true)).toBeLessThanOrEqual(300);
  });

  it('holds at least as long when reduced', () => {
    for (let i = 0; i < TRAILER_SHOTS.length; i++) {
      expect(shotMs(i, true)).toBeGreaterThanOrEqual(shotMs(i, false));
    }
  });
});
