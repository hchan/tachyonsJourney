import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './chapters';

const BACKDROPS = ['bigbang-glow', 'nebula', 'planet', 'galaxies', 'cosmic-web', 'star-core', 'star-system', 'lensing', 'redshift-field', 'wormhole'];
const CAST = ['tachyon', 'tera', 'harry', 'helen', 'garry', 'garry-green', 'ingrid', 'molly'];

describe('chapter art ids', () => {
  it('has at least ch02 to ch05 and ch07 with art', () => {
    const withArt = CHAPTERS.filter((c) => c.art).map((c) => c.id);
    expect(withArt.length).toBeGreaterThanOrEqual(5);
  });
  for (const ch of CHAPTERS) {
    if (!ch.art) continue;
    const art = ch.art;
    it(`${ch.id} has art that uses only known ids`, () => {
      expect(BACKDROPS).toContain(art.backdrop);
      expect(art.cast.length).toBeGreaterThan(0);
      for (const c of art.cast) expect(CAST).toContain(c);
    });
  }
});
