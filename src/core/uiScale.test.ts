import { describe, expect, it } from 'vitest';
import { computeUiScale, HIT_CSS, uiFont } from './uiScale';

describe('computeUiScale', () => {
  it('clamps to 0.75..3', () => {
    expect(computeUiScale(390)).toBe(0.75);
    expect(computeUiScale(1280)).toBe(1);
    expect(computeUiScale(2560)).toBe(2);
    expect(computeUiScale(5120)).toBe(3);
  });
  it('is proportional between the clamps', () => {
    expect(computeUiScale(1920)).toBe(1.5);
  });
  it('falls back to 1 for bad input', () => {
    expect(computeUiScale(0)).toBe(1);
    expect(computeUiScale(Number.NaN)).toBe(1);
    expect(computeUiScale(-5)).toBe(1);
  });
});

describe('css helpers', () => {
  it('HIT_CSS keeps a 44px floor', () => {
    expect(HIT_CSS).toBe('max(44px, calc(2.75rem * var(--ui-scale,1)))');
  });
  it('uiFont scales rem by the variable', () => {
    expect(uiFont(1.25)).toBe('calc(1.25rem * var(--ui-scale,1))');
  });
});
