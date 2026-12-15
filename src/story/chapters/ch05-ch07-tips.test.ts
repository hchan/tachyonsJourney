import { describe, expect, it } from 'vitest';
import { ch05 } from './ch05-goldilocks-zone';
import { ch07 } from './ch07-a-planet-called-earth';
import { SHAMING_WORDS } from '../../core/kindWords';

const TAGS = ['established', 'best-idea', 'what-if'];
const BANNED = SHAMING_WORDS;

describe('ch05 and ch07 game tips', () => {
  for (const [ch, slug] of [
    [ch05, 'ch05.tip.'],
    [ch07, 'ch07.tip.'],
  ] as const) {
    it(`${ch.id} game has a tagged tip of 40 words or fewer`, () => {
      const tip = ch.miniGame.tip;
      expect(tip).toBeDefined();
      expect(tip!.id.startsWith(slug)).toBe(true);
      expect(TAGS).toContain(tip!.tag);
      expect(tip!.body.trim().split(/\s+/).length).toBeLessThanOrEqual(40);
      expect(`${tip!.title} ${tip!.body}`).not.toMatch(BANNED);
    });
  }
});
