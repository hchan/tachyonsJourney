import { describe, expect, it } from 'vitest';
import { SHAMING_WORDS } from './kindWords';

describe('SHAMING_WORDS', () => {
  const shaming = [
    'fail',
    'fails',
    'failed',
    'failing',
    'failure',
    'lose',
    'loses',
    'losing',
    'lost',
    'wrong',
    'bad',
    'game over',
    'You lost it',
    'GAME OVER',
  ];
  for (const text of shaming) {
    it(`flags "${text}"`, () => {
      expect(SHAMING_WORDS.test(text)).toBe(true);
    });
  }
  for (const text of ['Look near the bright one.', 'Try again', 'badge', 'Nice find']) {
    it(`accepts "${text}"`, () => {
      expect(SHAMING_WORDS.test(text)).toBe(false);
    });
  }
});
