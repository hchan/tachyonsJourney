import { describe, expect, it } from 'vitest';
import { ch02 } from './ch02-lost-and-alone';
import { ch03 } from './ch03-birth-of-gamma-ray';
import { ch04 } from './ch04-escape-into-the-vacuum';
import { SHAMING_WORDS } from '../../core/kindWords';

const TAGS = ['established', 'best-idea', 'what-if'];
const BANNED = SHAMING_WORDS;

describe('ch02, ch03 and ch04 game tips', () => {
  for (const [ch, slug] of [
    [ch02, 'ch02.tip.'],
    [ch03, 'ch03.tip.'],
    [ch04, 'ch04.tip.'],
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
