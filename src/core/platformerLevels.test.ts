import { describe, expect, it } from 'vitest';
import { maxGapWithCoyote, maxJumpHeight } from './platformer';
import { isLeapReachable, jumpReach, leap, levelFor, REACH_MARGIN } from './platformerLevels';

const IDS = ['ch03.game', 'ch08.game'];
const VARIANTS = [
  { gentle: false, reducedMotion: false },
  { gentle: true, reducedMotion: false },
  { gentle: false, reducedMotion: true },
  { gentle: true, reducedMotion: true },
];

describe('platformer levels', () => {
  it('throws on an unknown id', () => {
    expect(() => levelFor('ch99.game')).toThrow();
  });

  it('jumpReach matches the physics helpers', () => {
    expect(jumpReach(0)).toBeCloseTo(maxGapWithCoyote() - 260 * 0.15, 6);
    expect(jumpReach(maxJumpHeight() + 1)).toBe(0);
  });

  for (const id of IDS) {
    for (const opts of VARIANTS) {
      describe(`${id} ${JSON.stringify(opts)}`, () => {
        const level = levelFor(id, opts);
        it('every consecutive leap is reachable', () => {
          for (let i = 1; i < level.platforms.length; i++) {
            const a = level.platforms[i - 1]!;
            const b = level.platforms[i]!;
            expect(isLeapReachable(a, b), `leap ${i - 1}->${i} ${JSON.stringify(leap(a, b))}`).toBe(true);
          }
        });
        it('has a checkpoint on every ledge and a goal', () => {
          expect(level.checkpoints).toEqual(level.platforms.map((_, i) => i));
          expect(level.goal).toBe(level.platforms.length - 1);
          expect(level.start.y).toBe(level.platforms[0]!.y);
        });
        it('stands still when reduced motion is on', () => {
          if (opts.reducedMotion) expect(level.platforms.every((p) => !p.move)).toBe(true);
        });
      });
    }
  }

  it('ch08 is sideways with 4-6 gaps, going right', () => {
    for (const opts of VARIANTS) {
      const l = levelFor('ch08.game', opts);
      expect(l.direction).toBe('sideways');
      const gaps = l.platforms.length - 1;
      expect(gaps).toBeGreaterThanOrEqual(4);
      expect(gaps).toBeLessThanOrEqual(6);
      for (let i = 1; i < l.platforms.length; i++) {
        expect(l.platforms[i]!.x).toBeGreaterThan(l.platforms[i - 1]!.x);
      }
    }
  });

  it('ch03 is upward with moving windows unless reduced', () => {
    const l = levelFor('ch03.game');
    expect(l.direction).toBe('up');
    expect(l.platforms.some((p) => p.move)).toBe(true);
    for (let i = 1; i < l.platforms.length; i++) {
      expect(l.platforms[i]!.y).toBeGreaterThan(l.platforms[i - 1]!.y);
    }
  });

  it('gentle gaps are no wider than normal', () => {
    for (const id of IDS) {
      const worst = (g: boolean) => {
        const l = levelFor(id, { gentle: g });
        return Math.max(...l.platforms.slice(1).map((p, i) => leap(l.platforms[i]!, p).gap));
      };
      expect(worst(true)).toBeLessThanOrEqual(worst(false));
    }
  });

  it('the margin is a real safety factor', () => {
    expect(REACH_MARGIN).toBeLessThan(1);
  });
});
