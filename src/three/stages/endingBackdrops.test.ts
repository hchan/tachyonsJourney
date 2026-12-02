import { describe, expect, it } from 'vitest';
import { CANONICAL_ENDING, ENDING_IDS } from '../../story/types';
import { BACKDROP_IDS, MAX_FADE_HZ } from './backdrops';
import { endingBackdrop } from './endingBackdrops';

describe('endingBackdrop', () => {
  it.each([...ENDING_IDS])('%s uses a known backdrop id', (id) => {
    expect(BACKDROP_IDS).toContain(endingBackdrop(id).id);
  });

  it('maps the five endings to their looks', () => {
    expect(endingBackdrop('big-rip').id).toBe('galaxies');
    expect(endingBackdrop('big-crunch').id).toBe('galaxies');
    expect(endingBackdrop('no-end').id).toBe('nebula');
    expect(endingBackdrop('phase-transition').id).toBe('cosmic-web');
    expect(BACKDROP_IDS).toContain(endingBackdrop('big-freeze').id);
  });

  it('big rip drifts apart, big crunch gathers', () => {
    const rip = endingBackdrop('big-rip');
    const crunch = endingBackdrop('big-crunch');
    expect(rip.pose(0).scale).toBe(1);
    expect(crunch.pose(0).scale).toBe(1);
    expect(rip.pose(60).scale).toBeGreaterThan(1);
    expect(crunch.pose(60).scale).toBeLessThan(1);
    expect(crunch.pose(10_000).scale).toBeGreaterThan(0.4);
  });

  it('big freeze dims then rests; no end brightens', () => {
    const freeze = endingBackdrop('big-freeze');
    expect(freeze.pose(0).brightness).toBe(1);
    expect(freeze.pose(60).brightness).toBeLessThan(1);
    const rest = freeze.pose(10_000).brightness;
    expect(rest).toBeGreaterThan(0.2);
    expect(freeze.pose(20_000).brightness).toBeCloseTo(rest, 6);
    const noEnd = endingBackdrop('no-end');
    expect(noEnd.pose(60).brightness).toBeGreaterThan(noEnd.pose(0).brightness);
  });

  it('is a function of elapsed time, not of how often it is asked', () => {
    const b = endingBackdrop('big-rip');
    b.pose(1);
    b.pose(2);
    expect(b.pose(30)).toEqual(endingBackdrop('big-rip').pose(30));
  });

  it.each([...ENDING_IDS])('%s changes brightness at most MAX_FADE_HZ and stays in range', (id) => {
    const b = endingBackdrop(id);
    let prev = b.pose(0).brightness;
    let dir = 0;
    let turns = 0;
    for (let t = 0.1; t <= 120; t += 0.1) {
      const v = b.pose(t).brightness;
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
      const d = Math.sign(v - prev);
      if (d !== 0) {
        if (dir !== 0 && d !== dir) turns += 1;
        dir = d;
      }
      prev = v;
    }
    expect(turns / 2 / 120).toBeLessThanOrEqual(MAX_FADE_HZ + 0.02);
  });

  it.each([...ENDING_IDS])('%s is constant in reduced motion', (id) => {
    const b = endingBackdrop(id);
    expect(b.pose(0, true)).toEqual(b.pose(500, true));
    expect(b.pose(0, true)).toEqual(b.pose(0));
  });

  it('an unknown id gets the canonical backdrop', () => {
    const unknown = endingBackdrop('nope');
    const canon = endingBackdrop(CANONICAL_ENDING);
    expect(unknown.id).toBe(canon.id);
    expect(unknown.pose(7)).toEqual(canon.pose(7));
  });
});
