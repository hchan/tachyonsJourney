import { describe, expect, it } from 'vitest';
import { computeRenderScale } from './renderScale';

describe('computeRenderScale', () => {
  it.each([
    [1280, 1, 1],
    [1920, 1, 1.5],
    [2560, 1, 2],
    [2560, 2, 2],
    [3840, 1, 2],
    [390, 3, 1],
  ])('%ipx wide @%ix gives %f', (displayWidth, dpr, expected) => {
    expect(computeRenderScale({ displayWidth, dpr })).toBe(expected);
  });

  it('never goes below 1 or above the cap', () => {
    expect(computeRenderScale({ displayWidth: 100, dpr: 1 })).toBe(1);
    expect(computeRenderScale({ displayWidth: 12800, dpr: 1, cap: 1.5, pixelBudget: 1e12 })).toBe(1.5);
    expect(computeRenderScale({ displayWidth: 12800, dpr: 1, cap: Infinity, pixelBudget: 1e12 })).toBe(3);
  });

  it('rounds up to the next 0.25', () => {
    expect(computeRenderScale({ displayWidth: 1400, dpr: 1 })).toBe(1.25);
  });

  it('respects the pixel budget', () => {
    expect(computeRenderScale({ displayWidth: 1920, dpr: 1, pixelBudget: 1280 * 720 })).toBe(1);
  });

  it('survives bad input', () => {
    expect(computeRenderScale({ displayWidth: NaN, dpr: 1 })).toBe(1);
  });

  it.each([
    ['cap NaN', { cap: NaN }],
    ['cap undefined', { cap: undefined }],
    ['cap Infinity', { cap: Infinity }],
    ['budget NaN', { pixelBudget: NaN }],
    ['budget 0', { pixelBudget: 0 }],
    ['budget negative', { pixelBudget: -5 }],
  ])('stays finite, >= 1 and a multiple of 0.25 with %s', (_name, extra) => {
    const k = computeRenderScale({ displayWidth: 3840, dpr: 2, ...extra });
    expect(Number.isFinite(k)).toBe(true);
    expect(k).toBeGreaterThanOrEqual(1);
    expect(k * 4).toBe(Math.round(k * 4));
    expect(k).toBe(2);
  });
});
