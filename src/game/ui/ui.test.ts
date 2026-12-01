import { describe, expect, it } from 'vitest';
import { visibleChars } from './DialogueBox';
import { tagHint, tagLabel } from './FactCardView';
import { fontUrl } from './fonts';

describe('ui helpers', () => {
  it('labels every tag', () => {
    expect(tagLabel('established')).toBe('Established');
    expect(tagLabel('best-idea')).toBe('Best idea');
    expect(tagLabel('what-if')).toBe('What if');
    expect(tagHint('what-if')).toMatch(/not a known fact/);
  });

  it('typewriter reveals by time and clamps', () => {
    expect(visibleChars(10, 0, 40, false)).toBe(0);
    expect(visibleChars(100, 500, 40, false)).toBe(20);
    expect(visibleChars(10, 5000, 40, false)).toBe(10);
  });

  it('reduced motion shows the whole line at once', () => {
    expect(visibleChars(10, 0, 40, true)).toBe(10);
  });

  it('builds font urls with or without a trailing slash', () => {
    expect(fontUrl('tangerineBold', '/')).toBe('/assets/fonts/Tangerine_Bold.ttf');
    expect(fontUrl('tangerineBold', '/x')).toBe('/x/assets/fonts/Tangerine_Bold.ttf');
  });
});
