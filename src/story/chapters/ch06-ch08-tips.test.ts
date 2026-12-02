import { describe, expect, it } from 'vitest';
import { ch06 } from './ch06-circle-of-life';
import { ch08 } from './ch08-dinosaurs-to-mammals';

const TAGS = ['established', 'best-idea', 'what-if'];
const BAD = /\b(fail|failed|lose|lost|wrong|bad|game over)\b/i;

describe('ch06 and ch08 game tips', () => {
  for (const ch of [ch06, ch08]) {
    const n = ch.id.slice(0, 4);
    it(`${ch.id} game has a short, tagged, kind tip`, () => {
      const tip = ch.miniGame.tip;
      expect(tip).toBeDefined();
      expect(tip!.id.startsWith(`${n}.tip.`)).toBe(true);
      expect(TAGS).toContain(tip!.tag);
      expect(tip!.body.split(/\s+/).length).toBeLessThanOrEqual(40);
      expect(`${tip!.title} ${tip!.body}`).not.toMatch(BAD);
    });
  }

  it('ch08 tip is a best-idea', () => {
    expect(ch08.miniGame.tip?.tag).toBe('best-idea');
  });

  it('ch06 tip does not repeat the photon-escape fact', () => {
    const tip = ch06.miniGame.tip!;
    const fact = ch06.facts.find((f) => f.id === 'ch06.fact.photon-escape')!;
    expect(tip.body).not.toBe(fact.body);
    expect(tip.body).not.toMatch(/10,000|170,000|8 minutes/);
  });
});
