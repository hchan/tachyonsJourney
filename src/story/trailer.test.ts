import { describe, expect, it } from 'vitest';
import { TRAILER_SHOTS } from './trailer';

describe('trailer shots', () => {
  it('has seven shots with unique ids and non-empty backdrops', () => {
    expect(TRAILER_SHOTS).toHaveLength(7);
    expect(new Set(TRAILER_SHOTS.map((s) => s.id)).size).toBe(7);
    for (const s of TRAILER_SHOTS) {
      expect(s.backdrop.length).toBeGreaterThan(0);
      expect(s.caption.length).toBeGreaterThan(0);
      expect(s.holdMs).toBeGreaterThan(0);
    }
  });

  it('tags every shot that carries a fact', () => {
    const tags = ['established', 'best-idea', 'what-if'];
    for (const s of TRAILER_SHOTS) {
      if (s.tag !== undefined) expect(tags).toContain(s.tag);
    }
  });

  it('lets only the title and reunion shots lack a tag', () => {
    const untagged = TRAILER_SHOTS.filter((s) => s.tag === undefined).map((s) => s.id);
    expect(untagged).toEqual(['title', 'reunion']);
  });

  it('uses the planned backdrop order', () => {
    expect(TRAILER_SHOTS.slice(1).map((s) => s.backdrop)).toEqual([
      'bigbang-glow',
      'nebula',
      'galaxies',
      'star-system',
      'lensing',
      'wormhole',
    ]);
  });
});
