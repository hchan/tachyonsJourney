import { describe, expect, it } from 'vitest';
import { ch02 } from './chapters/ch02-lost-and-alone';
import { ch03 } from './chapters/ch03-birth-of-gamma-ray';
import { ch04 } from './chapters/ch04-escape-into-the-vacuum';

const BACKDROPS = ['bigbang-glow', 'nebula', 'planet', 'galaxies', 'star-core'];
const CAST = ['tachyon', 'tera', 'harry', 'helen', 'garry', 'garry-green'];

describe('chapter art ids', () => {
  for (const ch of [ch02, ch03, ch04]) {
    it(`${ch.id} has art that uses only known ids`, () => {
      expect(ch.art).toBeDefined();
      const art = ch.art!;
      expect(BACKDROPS).toContain(art.backdrop);
      expect(art.cast.length).toBeGreaterThan(0);
      for (const c of art.cast) expect(CAST).toContain(c);
      expect(art.props).toEqual([]);
    });
  }
});
