import { describe, expect, it } from 'vitest';
import { ch01 } from './chapters/ch01-she-said-yes';
import { ch03 } from './chapters/ch03-birth-of-gamma-ray';
import { ch04 } from './chapters/ch04-escape-into-the-vacuum';
import { ch05 } from './chapters/ch05-goldilocks-zone';
import { ch11 } from './chapters/ch11-war-within-the-universe';
import { ch12 } from './chapters/ch12-you-found-me';

const KEY = /arrow|space|keys?\b/i;
const TOUCH = /drag|tap|touch|button/i;

describe('howToPlay names the keys and the touch control', () => {
  const cases = [
    ['ch01', ch01, /arrow keys/i, /drag/i],
    ['ch03', ch03, /arrow keys and jump with space/i, /on-screen buttons/i],
    ['ch04', ch04, /click/i, /tap/i],
    ['ch05', ch05, /arrow key/i, /on-screen buttons/i],
    ['ch11', ch11, /arrow keys/i, /drag/i],
    ['ch12', ch12, /arrow/i, /touch and drag/i],
  ] as const;
  for (const [name, ch, a, b] of cases) {
    it(`${name} names its real controls`, () => {
      const t = ch.miniGame!.howToPlay;
      expect(t).toMatch(a);
      expect(t).toMatch(b);
      if (name !== 'ch04') expect(t).toMatch(KEY);
      expect(t).toMatch(TOUCH);
    });
  }
  it('ch04 mentions the star-shaped particle', () => {
    expect(ch04.miniGame!.howToPlay).toContain('star-shaped');
  });
  it('avoids discouraging words', () => {
    for (const ch of [ch01, ch03, ch04, ch05, ch11, ch12])
      expect(ch.miniGame!.howToPlay).not.toMatch(/\b(fail|lose|lost|wrong|bad|game over)\b/i);
  });
});
