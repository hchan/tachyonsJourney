import { describe, expect, it } from 'vitest';
import { toCalendar, UNIVERSE_AGE_YEARS } from './cosmicCalendar';

describe('toCalendar', () => {
  it('puts the Big Bang at the very start of 1 January', () => {
    expect(toCalendar(UNIVERSE_AGE_YEARS)).toEqual({ month: 1, day: 1, hh: 0, mm: 0, ss: 0 });
  });
  it('puts today at the very end of 31 December', () => {
    expect(toCalendar(0)).toEqual({ month: 12, day: 31, hh: 23, mm: 59, ss: 59 });
  });
  it('puts 66 million years ago on 30 December', () => {
    const c = toCalendar(66e6);
    expect([c.month, c.day]).toEqual([12, 30]);
  });
  it('puts 300,000 years ago on 31 December around 23:48', () => {
    const c = toCalendar(300_000);
    expect([c.month, c.day, c.hh, c.mm]).toEqual([12, 31, 23, 48]);
  });
  it('puts 5,000 years ago in the last 11 seconds', () => {
    const c = toCalendar(5_000);
    expect([c.month, c.day, c.hh, c.mm]).toEqual([12, 31, 23, 59]);
    expect(c.ss).toBeGreaterThanOrEqual(49);
  });
  it('clamps out-of-range input', () => {
    expect(toCalendar(-5)).toEqual(toCalendar(0));
    expect(toCalendar(1e12)).toEqual(toCalendar(UNIVERSE_AGE_YEARS));
  });
  it('maps NaN to 0 and clamps the infinities, with finite fields', () => {
    for (const bad of [NaN, Infinity, -Infinity]) {
      const c = toCalendar(bad);
      expect(c.month).toBeGreaterThanOrEqual(1);
      expect(c.month).toBeLessThanOrEqual(12);
      for (const v of [c.day, c.hh, c.mm, c.ss]) expect(Number.isFinite(v)).toBe(true);
    }
    expect(toCalendar(NaN)).toEqual(toCalendar(0));
    expect(toCalendar(Infinity)).toEqual(toCalendar(UNIVERSE_AGE_YEARS));
    expect(toCalendar(-Infinity)).toEqual(toCalendar(0));
  });
  it('only moves forward as yearsAgo shrinks', () => {
    let prev = -1;
    for (let i = 0; i <= 200; i++) {
      const c = toCalendar(UNIVERSE_AGE_YEARS * (1 - i / 200));
      const key = (c.month * 100 + c.day) * 100000 + c.hh * 3600 + c.mm * 60 + c.ss;
      expect(key).toBeGreaterThanOrEqual(prev);
      prev = key;
    }
  });
  it('starts 1 Feb, 1 Mar and 1 Dec on the right day', () => {
    const at = (dayIndex: number) =>
      toCalendar(UNIVERSE_AGE_YEARS * (1 - (dayIndex * 86_400) / (365 * 86_400)));
    expect(at(31)).toEqual({ month: 2, day: 1, hh: 0, mm: 0, ss: 0 });
    expect(at(59)).toEqual({ month: 3, day: 1, hh: 0, mm: 0, ss: 0 });
    expect(at(334)).toEqual({ month: 12, day: 1, hh: 0, mm: 0, ss: 0 });
  });
});
