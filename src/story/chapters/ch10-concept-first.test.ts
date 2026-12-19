import { describe, expect, it } from 'vitest';
import { ch10 } from './ch10-the-runaway-galaxies';

describe('ch10 how-to-play names the sorting clue', () => {
  const text = ch10.miniGame?.howToPlay ?? '';

  it('says smaller slide towards red means nearer', () => {
    expect(text).toMatch(/smaller slide towards red \(or infrared\) usually means nearer/i);
  });

  it('keeps how-to-play at 25 words or fewer', () => {
    expect(text.split(/\s+/).length).toBeLessThanOrEqual(25);
  });
});
