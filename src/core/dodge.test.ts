import { describe, expect, it } from 'vitest';
import { mulberry32 } from './rng';
import {
  DODGE_PLAY_H,
  DODGE_PLAY_W,
  circlesOverlap,
  configFor,
  hazardGone,
  hintFor,
  inRange,
  keyTarget,
  moveHazard,
  moveToward,
  newDodge,
  progressFraction,
  progressStep,
  progressText,
  spawnGapMs,
  spawnHazard,
  stepDodge,
  variantFor,
  type DodgeState,
} from './dodge';

const cfg = configFor('range', 'normal');
const calm = { hit: false, inRange: true };

function run(s: DodgeState, ms: number, input = calm, c = cfg): DodgeState {
  let st = s;
  for (let t = 0; t < ms; t += 100) st = stepDodge(st, 100, input, c);
  return st;
}

describe('dodge rules', () => {
  it('picks the variant from the mini-game id', () => {
    expect(variantFor('ch11.game')).toBe('star');
    expect(variantFor('ch01.game')).toBe('range');
  });

  it('wins after the fixed time survived', () => {
    expect(run(newDodge(), cfg.winMs - 200).status).toBe('playing');
    const won = run(newDodge(), cfg.winMs + 200);
    expect(won.status).toBe('won');
    expect(progressFraction(won, cfg)).toBe(1);
  });

  it('a hit only slows progress and counts once per bump', () => {
    const hit = stepDodge(newDodge(), 100, { hit: true, inRange: true }, cfg);
    expect(hit.hits).toBe(1);
    expect(hit.progressMs).toBeCloseTo(100 * cfg.slowFactor);
    const again = stepDodge(hit, 100, { hit: true, inRange: true }, cfg);
    expect(again.hits).toBe(1);
    expect(again.status).toBe('playing');
  });

  it('never ends tired from a few hits and still wins', () => {
    let s = newDodge();
    for (let i = 0; i < 4; i++) s = run(stepDodge(s, 100, { hit: true, inRange: true }, cfg), 2000);
    expect(s.status).toBe('playing');
    expect(run(s, cfg.winMs * 3).status).toBe('won');
  });

  it('range variant ends tired after too long out of range; star does not', () => {
    const out = { hit: false, inRange: false };
    expect(run(newDodge(), cfg.rangeGraceMs + 200, out).status).toBe('tired');
    expect(run(newDodge(), 2000, out).status).toBe('playing');
    const star = configFor('star', 'normal');
    expect(run(newDodge(), 20_000, out, star).status).toBe('playing');
  });

  it('coming back in range resets the out-of-range timer', () => {
    const out = run(newDodge(), 3000, { hit: false, inRange: false });
    expect(run(out, 100).outOfRangeMs).toBe(0);
  });

  it('finished states do not change', () => {
    const won = run(newDodge(), cfg.winMs + 200);
    expect(stepDodge(won, 100, { hit: true, inRange: false }, cfg)).toBe(won);
  });

  it('gentle difficulty is shorter and more forgiving', () => {
    const g = configFor('range', 'gentle');
    expect(g.winMs).toBeLessThan(cfg.winMs);
    expect(g.maxHits).toBeGreaterThan(cfg.maxHits);
  });
});

describe('dodge geometry', () => {
  it('moves toward a target without overshooting and stays in bounds', () => {
    expect(moveToward({ x: 100, y: 100 }, { x: 110, y: 100 }, 1000, 1000)).toEqual({ x: 110, y: 100 });
    const p = moveToward({ x: 100, y: 100 }, { x: 5000, y: -5000 }, 1e6, 1000);
    expect(p.x).toBeLessThanOrEqual(DODGE_PLAY_W);
    expect(p.y).toBeGreaterThan(0);
  });

  it('overlap and range checks', () => {
    expect(circlesOverlap({ x: 0, y: 0 }, 10, { x: 15, y: 0 }, 10)).toBe(true);
    expect(circlesOverlap({ x: 0, y: 0 }, 10, { x: 25, y: 0 }, 10)).toBe(false);
    expect(inRange({ x: 0, y: 0 }, { x: 100, y: 0 }, 150)).toBe(true);
  });

  it('hazards spawn deterministically, scroll left and leave', () => {
    const a = spawnHazard(mulberry32(3), false);
    expect(a).toEqual(spawnHazard(mulberry32(3), false));
    expect(a.y).toBeGreaterThan(0);
    expect(a.y).toBeLessThan(DODGE_PLAY_H);
    let h = a;
    for (let i = 0; i < 100 && !hazardGone(h); i++) h = moveHazard(h, 100);
    expect(hazardGone(h)).toBe(true);
  });

  it('reduced motion hazards are slower', () => {
    const fast = spawnHazard(mulberry32(5), false);
    const slow = spawnHazard(mulberry32(5), true);
    expect(slow.speed).toBeLessThan(fast.speed);
  });

  it('moveToward does not move for a non-finite step', () => {
    const pos = { x: 100, y: 100 };
    for (const speed of [NaN, Infinity, -Infinity]) {
      const r = moveToward(pos, { x: 200, y: 200 }, speed, 100);
      expect(r).toEqual(pos);
    }
  });
});

describe('dodge hints and edges', () => {
  const star = configFor('star', 'normal');
  const rangeMsg = 'She drifted a little too far. Stay inside the glowing ring and try again.';
  const rangeBumpMsg = 'That was a lot of bumps. Slide away from the hot clumps early and try again.';
  const starBumpMsg = 'That was a lot of bumps. Slide away from the asteroids early and try again.';

  it('hintFor gives the range message once out of range for the grace time', () => {
    const s = { ...newDodge(), outOfRangeMs: cfg.rangeGraceMs, status: 'tired' as const };
    expect(hintFor(s, cfg)).toBe(rangeMsg);
  });

  it('hintFor gives the bump message when bumps tired the attempt', () => {
    const s = { ...newDodge(), hits: cfg.maxHits, status: 'tired' as const };
    expect(hintFor(s, cfg)).toBe(rangeBumpMsg);
  });

  it('the bump message names the hot clumps in ch01 and the asteroids in ch11', () => {
    for (const difficulty of ['gentle', 'normal'] as const) {
      const ch01 = configFor(variantFor('ch01.game'), difficulty);
      const ch11 = configFor(variantFor('ch11.game'), difficulty);
      const ch01Msg = hintFor({ ...newDodge(), hits: ch01.maxHits, status: 'tired' }, ch01);
      const ch11Msg = hintFor({ ...newDodge(), hits: ch11.maxHits, status: 'tired' }, ch11);
      expect(ch01Msg).not.toMatch(/asteroid/i);
      expect(ch01Msg).toContain('hot clumps');
      expect(ch11Msg).toContain('asteroids');
    }
  });

  it('hintFor never gives the range message for the star variant', () => {
    const s = { ...newDodge(), outOfRangeMs: 1e9, hits: star.maxHits, status: 'tired' as const };
    expect(hintFor(s, star)).toBe(starBumpMsg);
  });

  it('reaching maxHits bumps ends the attempt tired', () => {
    let s = newDodge();
    for (let i = 0; i < cfg.maxHits; i++) {
      expect(s.status).toBe('playing');
      s = stepDodge(s, cfg.slowMs, { hit: true, inRange: true }, cfg);
    }
    expect(s.hits).toBe(cfg.maxHits);
    expect(s.status).toBe('tired');
  });

  it('won beats tired when both happen in the same step', () => {
    const near = {
      ...newDodge(),
      progressMs: cfg.winMs - 1,
      hits: cfg.maxHits - 1,
      outOfRangeMs: cfg.rangeGraceMs - 1,
    };
    const s = stepDodge(near, 100, { hit: true, inRange: false }, cfg);
    expect(s.hits).toBe(cfg.maxHits);
    expect(s.outOfRangeMs).toBeGreaterThanOrEqual(cfg.rangeGraceMs);
    expect(s.status).toBe('won');
  });

  it('circles that only touch do not overlap', () => {
    expect(circlesOverlap({ x: 0, y: 0 }, 10, { x: 20, y: 0 }, 10)).toBe(false);
  });

  it('a player exactly on the ring is in range', () => {
    expect(inRange({ x: 0, y: 0 }, { x: 3, y: 4 }, 5)).toBe(true);
    expect(inRange({ x: 0, y: 0 }, { x: 3, y: 4.01 }, 5)).toBe(false);
  });
});

describe('spawnGapMs and keyTarget', () => {
  it('spawn gap is 950 at rng 0 and under 1550 just below 1', () => {
    expect(spawnGapMs(() => 0, false)).toBe(950);
    const hi = spawnGapMs(() => 0.999999, false);
    expect(hi).toBeLessThan(1550);
    expect(hi).toBeGreaterThan(1500);
  });

  it('slow motion gap is always 1500 to 2100 and longer than normal', () => {
    for (const r of [0, 0.25, 0.5, 0.999999]) {
      const slow = spawnGapMs(() => r, true);
      expect(slow).toBeGreaterThanOrEqual(1500);
      expect(slow).toBeLessThan(2100);
      expect(slow).toBeGreaterThan(spawnGapMs(() => r, false));
    }
  });

  it('keyTarget points in the pressed direction', () => {
    const p = { x: 100, y: 200 };
    const right = keyTarget(p, 1, 0);
    expect(right.x).toBeGreaterThan(p.x);
    expect(right.y).toBe(p.y);
    const up = keyTarget(p, 0, -1);
    expect(up.y).toBeLessThan(p.y);
    expect(up.x).toBe(p.x);
    const diag = keyTarget(p, -1, 1);
    expect(diag.x).toBeLessThan(p.x);
    expect(diag.y).toBeGreaterThan(p.y);
  });

  it('keyTarget returns pos unchanged for (0, 0)', () => {
    expect(keyTarget({ x: 100, y: 200 }, 0, 0)).toEqual({ x: 100, y: 200 });
  });
});

describe('progressText', () => {
  it('rounds down to 10% steps', () => {
    expect(progressText(0)).toBe('0% of the way there');
    expect(progressText(0.09)).toBe('0% of the way there');
    expect(progressText(0.1)).toBe('10% of the way there');
    expect(progressText(0.99)).toBe('90% of the way there');
    expect(progressText(1)).toBe('100% of the way there');
  });
  it('clamps out-of-range and non-finite values', () => {
    expect(progressStep(-3)).toBe(0);
    expect(progressStep(7)).toBe(100);
    expect(progressStep(Number.NaN)).toBe(0);
    expect(progressText(2)).toBe('100% of the way there');
  });
});
