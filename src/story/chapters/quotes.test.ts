import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './index';

const MAX_QUOTE_WORDS = 15;

describe('chapter quotes', () => {
  it(`gives every chapter a non-empty quote of ${MAX_QUOTE_WORDS} words or fewer`, () => {
    for (const c of CHAPTERS) {
      const quote = c.quote?.trim() ?? '';
      expect(quote, c.id).not.toBe('');
      expect(quote.split(/\s+/).length, c.id).toBeLessThanOrEqual(MAX_QUOTE_WORDS);
    }
  });
});
