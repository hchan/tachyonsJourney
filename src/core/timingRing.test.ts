import { describe, expect, it } from 'vitest';
import {
  FAR_PHASE,
  isOnTime,
  GENTLE_MIN_WINDOW_MS,
  hintFor,
  MIN_WINDOW_MS,
  ORBIT_MS,
  TAPS_TO_ESCAPE,
  newTiming,
  offsetFromFar,
  phaseAt,
  startWindow,
  tap,
} from './timingRing';

const FAR = FAR_PHASE * ORBIT_MS;

describe('timingRing', () => {
  it('phase wraps and the far point is offset zero', () => {
    expect(phaseAt(ORBIT_MS + 300)).toBeCloseTo(0.1);
    expect(offsetFromFar(FAR)).toBe(0);
    expect(offsetFromFar(FAR + ORBIT_MS)).toBeCloseTo(0);
    expect(offsetFromFar(FAR - 100)).toBeCloseTo(-100);
  });
  it('a non-finite time is never on time', () => {
    for (const t of [NaN, Infinity, -Infinity]) expect(isOnTime(newTiming(), t)).toBe(false);
  });
  it('on-time taps shrink the window and three escape', () => {
    let s = newTiming();
    const w0 = s.windowMs;
    s = tap(s, FAR);
    expect(s.windowMs).toBeLessThan(w0);
    s = tap(s, FAR + ORBIT_MS);
    s = tap(s, FAR + 2 * ORBIT_MS);
    expect(s.onTime).toBe(TAPS_TO_ESCAPE);
    expect(s.status).toBe('escaped');
    expect(tap(s, 0)).toBe(s);
  });
  it('window never shrinks below the floor', () => {
    let s = { ...newTiming(), windowMs: MIN_WINDOW_MS };
    s = tap(s, FAR);
    expect(s.windowMs).toBe(MIN_WINDOW_MS);
  });
  it('a miss keeps progress, counts, and widens the window up to its start', () => {
    let s = tap(newTiming(), FAR);
    const w = s.windowMs;
    s = tap(s, 0);
    expect(s.onTime).toBe(1);
    expect(s.misses).toBe(1);
    expect(s.windowMs).toBeGreaterThan(w);
    for (let i = 0; i < 20; i++) s = tap(s, 0);
    expect(s.windowMs).toBe(startWindow('normal'));
    expect(s.status).toBe('aiming');
  });
  it('gentle is wider than normal', () => {
    expect(startWindow('gentle')).toBeGreaterThan(startWindow('normal'));
    expect(tap(newTiming('gentle'), FAR + 500).onTime).toBe(1);
    expect(tap(newTiming('normal'), FAR + 500).onTime).toBe(0);
  });
  it('gentle window never shrinks below 300 ms; normal still reaches 120 ms', () => {
    expect(GENTLE_MIN_WINDOW_MS).toBe(300);
    let g = newTiming('gentle');
    let n = newTiming('normal');
    for (let i = 0; i < 10; i++) {
      g = { ...tap(g, FAR, 'gentle'), status: 'aiming' };
      n = { ...tap(n, FAR, 'normal'), status: 'aiming' };
    }
    expect(g.windowMs).toBe(GENTLE_MIN_WINDOW_MS);
    expect(n.windowMs).toBe(MIN_WINDOW_MS);
  });
  it('hintFor says early before the far point and late after it', () => {
    const s = newTiming();
    expect(hintFor(s, FAR - 200)).toMatch(/early/i);
    expect(hintFor(s, FAR + 200)).toMatch(/late/i);
    expect(hintFor(s, FAR - 200)).not.toBe(hintFor(s, FAR + 200));
  });
  it('a tap after escaped returns the very same state, even when on time', () => {
    const escaped = { ...newTiming(), onTime: TAPS_TO_ESCAPE, status: 'escaped' as const };
    expect(tap(escaped, FAR)).toBe(escaped);
    expect(tap(escaped, 0)).toBe(escaped);
  });
  it('a tap exactly windowMs from the far point is on time, one ms past is not', () => {
    const s = { ...newTiming(), windowMs: 750 };
    expect(isOnTime(s, FAR + 750)).toBe(true);
    expect(isOnTime(s, FAR - 750)).toBe(true);
    expect(isOnTime(s, FAR + 751)).toBe(false);
    expect(tap(s, FAR + 750).onTime).toBe(1);
  });
  it('a negative time wraps to the right phase', () => {
    expect(phaseAt(-ORBIT_MS / 4)).toBeCloseTo(0.75);
    expect(offsetFromFar(FAR - ORBIT_MS)).toBeCloseTo(0);
    expect(offsetFromFar(-ORBIT_MS + FAR - 100)).toBeCloseTo(-100);
    expect(isOnTime(newTiming(), FAR - 5 * ORBIT_MS)).toBe(true);
  });
});
