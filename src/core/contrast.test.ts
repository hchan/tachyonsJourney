import { describe, expect, it } from 'vitest';
import { contrastRatio, relativeLuminance, HIGH_CONTRAST_PALETTE, UI_PALETTE } from './contrast';

describe('contrast', () => {
  it('relativeLuminance: black 0, white 1, short hex equals long', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 10);
    expect(relativeLuminance('#fff')).toBe(relativeLuminance('#ffffff'));
  });
  it('black on white is 21', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#fff', '#000')).toBeCloseTo(21, 5);
  });
  it('same colour is 1', () => {
    expect(contrastRatio('#123456', '#123456')).toBeCloseTo(1, 5);
  });
  it('#777 on white is about 4.48 (just under AA)', () => {
    const r = contrastRatio('#777', '#fff');
    expect(r).toBeGreaterThan(4.47);
    expect(r).toBeLessThan(4.49);
  });
  it('rejects bad hex', () => {
    expect(() => contrastRatio('nope', '#000')).toThrow();
  });
  it('UI pairs meet AA 4.5', () => {
    for (const [name, p] of Object.entries(UI_PALETTE)) {
      expect(contrastRatio(p.fg, p.bg), name).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('high contrast pairs meet 7', () => {
    for (const [name, p] of Object.entries(HIGH_CONTRAST_PALETTE)) {
      expect(contrastRatio(p.fg, p.bg), name).toBeGreaterThanOrEqual(7);
    }
  });
});
