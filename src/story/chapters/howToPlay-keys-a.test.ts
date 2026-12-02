import { describe, expect, it } from 'vitest';
import { ch02 } from './ch02-lost-and-alone';
import { ch06 } from './ch06-circle-of-life';
import { ch09 } from './ch09-smartest-man';

const TOUCH = /\b(tap|click)\b/i;

function sentences(text: string): number {
  return text.split(/[.!?](?:\s|$)/).filter((s) => s.trim().length > 0).length;
}

const cases = [
  { name: 'ch02', ch: ch02, keys: [/\bH\b/, /\bL\b/] },
  { name: 'ch06', ch: ch06, keys: [/Space/] },
  { name: 'ch09', ch: ch09, keys: [/\bM\b/, /\bN\b/, /\bE\b/, /\bR\b/, /Enter/] },
];

describe('howToPlay names the keys and a touch word', () => {
  for (const { name, ch, keys } of cases) {
    it(`${name} howToPlay`, () => {
      const t = ch.miniGame!.howToPlay;
      expect(t).toMatch(TOUCH);
      for (const k of keys) expect(t).toMatch(k);
      expect(sentences(t)).toBeLessThanOrEqual(2);
    });
  }
});
