import { describe, expect, it } from 'vitest';
import { FONTS } from '../assets';
import { fontFaceCss, fontStack } from './fonts';
import { isAdvanceKey, visibleChars } from './DialogueBox';
import { FACT_TAG_LABELS, factTagLabel } from './FactCardView';

describe('ui helpers', () => {
  it('emits a font-face per manifest path', () => {
    const css = fontFaceCss('/base');
    for (const p of Object.values(FONTS)) expect(css).toContain(`/base/${p}`);
    expect(fontStack('tangerineBold')).toContain('sans-serif');
  });
  it('reveals text over time, all at once when reduced', () => {
    expect(visibleChars(100, 500, 40, false)).toBe(20);
    expect(visibleChars(100, 0, 40, true)).toBe(100);
    expect(visibleChars(10, 99999, 40, false)).toBe(10);
  });
  it('advance keys', () => {
    expect(isAdvanceKey('Enter')).toBe(true);
    expect(isAdvanceKey('a')).toBe(false);
  });
  it('labels every tag distinctly', () => {
    const labels = Object.values(FACT_TAG_LABELS);
    expect(new Set(labels).size).toBe(3);
    expect(factTagLabel('what-if')).toMatch(/what if/i);
  });
});
