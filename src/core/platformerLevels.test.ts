import { describe, expect, it } from 'vitest';
import { maxGapWithCoyote, maxJumpHeight } from './platformer';
import {
  isLeapReachable,
  isLeapReachableLongEnough,
  reachableSeconds,
  jumpReach,
  leap,
  levelFor,
  REACH_MARGIN,
  stageIndexAt,
} from './platformerLevels';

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
            expect(isLeapReachable(a, b), `leap ${i - 1}->${i} ${JSON.stringify(leap(a, b))}`).toBe(
              true,
            );
          }
        });
        it('every moving leap stays in reach long enough', () => {
          for (let i = 1; i < level.platforms.length; i++) {
            const a = level.platforms[i - 1]!;
            const b = level.platforms[i]!;
            expect(
              isLeapReachableLongEnough(a, b),
              `leap ${i - 1}->${i} ${reachableSeconds(a, b).toFixed(2)}s`,
            ).toBe(true);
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

  it('ch03 has the energy stages in order, other levels have none', () => {
    for (const opts of VARIANTS) {
      const l = levelFor('ch03.game', opts);
      expect(l.stages?.map((s) => s.label)).toEqual([
        'Gamma ray',
        'X-ray',
        'Ultraviolet',
        'Green light',
      ]);
      const from = l.stages!.map((s) => s.fromPlatform);
      expect([...from].sort((a, b) => a - b)).toEqual(from);
      expect(from[0]).toBe(0);
      expect(from[from.length - 1]).toBeLessThanOrEqual(l.goal);
      expect(levelFor('ch08.game', opts).stages).toBeUndefined();
      expect(stageIndexAt(levelFor('ch08.game', opts), 3)).toBe(-1);
    }
  });

  it('stageIndexAt advances with the ledge reached', () => {
    const l = levelFor('ch03.game');
    expect([0, 1, 2, 3, 4, 5, 6].map((i) => stageIndexAt(l, i))).toEqual([0, 0, 1, 1, 2, 2, 3]);
  });

  it('a ledge in reach for under 1 s fails, a static level passes', () => {
    const base = { x: 0, y: 0, width: 100 };
    // Slides from 20 units away to far out of range; in reach only briefly each 1.5 s.
    const flicker = {
      x: 330,
      y: 0,
      width: 100,
      move: { ax: 300, ay: 0, period: 1.5, phase: 0 },
    };
    expect(reachableSeconds(base, flicker)).toBeLessThan(1);
    expect(isLeapReachableLongEnough(base, flicker)).toBe(false);
    // Whole-motion bound still calls it reachable: the old check is too kind.
    const still = { x: 150, y: 0, width: 100 };
    expect(isLeapReachableLongEnough(base, still)).toBe(true);
    expect(isLeapReachableLongEnough(base, { x: 5000, y: 0, width: 100 })).toBe(false);
  });
});
