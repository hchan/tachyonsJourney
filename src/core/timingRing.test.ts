import { describe, expect, it } from 'vitest';
import {
  FAR_PHASE,
  focusDistance,
  isOnTime,
  GENTLE_MIN_WINDOW_MS,
  hintFor,
  MIN_WINDOW_MS,
  ORBIT_MS,
  TAPS_TO_ESCAPE,
  newTiming,
  offsetFromFar,
  orbitPeriodMs,
  orbitPosition,
  ovalEccentricity,
  phaseAt,
  startWindow,
  tap,
  windowForPeriod,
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

describe('orbitPeriodMs with an oval: a calm lap under reduced motion', () => {
  /** The fastest Tachyon goes on that lap and oval, in px a second. */
  function topSpeed(period: number, rx: number, ry: number): number {
    let top = 0;
    for (let i = 0; i < 4000; i += 1) {
      const a = orbitPosition(i / 4000, rx, ry);
      const b = orbitPosition((i + 1) / 4000, rx, ry);
      top = Math.max(top, (Math.hypot(a.x - b.x, a.y - b.y) * 4000 * 1000) / period);
    }
    return top;
  }

  it('keeps the top speed on the game oval at 640 px a second, not slower than need be', () => {
    const top = topSpeed(orbitPeriodMs(true, 280, 192), 280, 192);
    expect(top).toBeLessThanOrEqual(640);
    expect(top).toBeGreaterThan(639);
  });

  it('keeps it at or under 640 on other ovals too, round, tall or wide', () => {
    for (const [rx, ry] of [[300, 200], [400, 400], [150, 600], [500, 150]] as const) {
      expect(topSpeed(orbitPeriodMs(true, rx, ry), rx, ry)).toBeLessThanOrEqual(640);
    }
  });

  it('never makes the lap, or the tap window in ms, shorter than the calm one', () => {
    for (const [rx, ry] of [[280, 192], [10, 10], [0, 0], [NaN, 192], [280, Infinity]] as const) {
      const period = orbitPeriodMs(true, rx, ry);
      expect(Number.isFinite(period)).toBe(true);
      expect(period).toBeGreaterThanOrEqual(orbitPeriodMs(true));
      expect(windowForPeriod(420, period)).toBeGreaterThanOrEqual(630);
    }
  });

  it('changes nothing with reduced motion off', () => {
    expect(orbitPeriodMs(false, 280, 192)).toBe(ORBIT_MS);
  });
});

describe('orbitPosition: a real orbit, by Kepler', () => {
  const shapes = [
    { rx: 300, ry: 200 },
    { rx: 300, ry: 150 },
    { rx: 100, ry: 100 },
    { rx: 300, ry: 20 },
  ];
  const gap = (a: { x: number; y: number }, b: { x: number; y: number }): number =>
    Math.hypot(a.x - b.x, a.y - b.y);

  it('takes the eccentricity and the focus from the drawn oval', () => {
    expect(ovalEccentricity(300, 150)).toBeCloseTo(Math.sqrt(0.75), 12);
    expect(ovalEccentricity(100, 100)).toBe(0);
    expect(focusDistance(5, 3)).toBeCloseTo(4, 12);
  });

  it('stays on the oval, starts at the near end and is at the far end half a lap on', () => {
    for (const { rx, ry } of shapes) {
      for (let i = 0; i < 100; i++) {
        const p = orbitPosition(i / 100, rx, ry);
        expect((p.x / rx) ** 2 + (p.y / ry) ** 2).toBeCloseTo(1, 9);
      }
      expect(orbitPosition(0, rx, ry).x).toBeCloseTo(-rx, 9);
      expect(orbitPosition(FAR_PHASE, rx, ry).x).toBeCloseTo(rx, 9);
      expect(orbitPosition(FAR_PHASE, rx, ry).y).toBeCloseTo(0, 9);
    }
    // Clockwise on screen, as before: over the top first.
    expect(orbitPosition(0.25, 300, 200).y).toBeLessThan(0);
  });

  it('sweeps equal areas round the focus in equal times', () => {
    for (const { rx, ry } of shapes) {
      const focus = -focusDistance(rx, ry);
      /** Area swept from the focus over a tenth of a lap, in small triangles. */
      const swept = (from: number): number => {
        let area = 0;
        let last = orbitPosition(from, rx, ry);
        for (let i = 1; i <= 4000; i++) {
          const p = orbitPosition(from + i / 40000, rx, ry);
          area += Math.abs((last.x - focus) * p.y - (p.x - focus) * last.y) / 2;
          last = p;
        }
        return area;
      };
      for (let k = 0; k < 10; k++) {
        expect(swept(k / 10) / (Math.PI * rx * ry)).toBeCloseTo(0.1, 4);
      }
    }
  });

  it('is slowest at the far end and fastest at the near end', () => {
    for (const { rx, ry } of shapes.filter((s) => s.rx !== s.ry)) {
      const speeds = Array.from({ length: 200 }, (_, i) =>
        gap(orbitPosition(i / 200 - 1e-6, rx, ry), orbitPosition(i / 200 + 1e-6, rx, ry)),
      );
      expect(Math.min(...speeds)).toBe(speeds[100]);
      expect(Math.max(...speeds)).toBe(speeds[0]);
      const e = ovalEccentricity(rx, ry);
      expect(speeds[0]! / speeds[100]! / ((1 + e) / (1 - e))).toBeCloseTo(1, 1);
    }
  });

  it('closes after a lap, either way round', () => {
    for (const phase of [0, 0.001, 0.3, 0.5, 0.999]) {
      const here = orbitPosition(phase, 300, 200);
      for (const laps of [1, -1, 7]) {
        expect(gap(orbitPosition(phase + laps, 300, 200), here)).toBeLessThan(1e-6);
      }
    }
  });

  it('is finite for any input', () => {
    const odd = [NaN, Infinity, -Infinity, -1, 0, 1e-12, 0.5, 300, 1e12];
    for (const phase of odd) {
      for (const rx of odd) {
        for (const ry of odd) {
          const p = orbitPosition(phase, rx, ry);
          expect([p.x, p.y].every(Number.isFinite)).toBe(true);
          expect(Number.isFinite(focusDistance(rx, ry))).toBe(true);
        }
      }
    }
  });

  it('leaves the judging on time: as many ms either side of the far point as before', () => {
    for (const calm of [false, true]) {
      const period = orbitPeriodMs(calm);
      const half = calm ? 630 : 420;
      const far = period * FAR_PHASE;
      expect(isOnTime(newTiming(), far - half + 0.01, period)).toBe(true);
      expect(isOnTime(newTiming(), far + half - 0.01, period)).toBe(true);
      expect(isOnTime(newTiming(), far - half - 1, period)).toBe(false);
      expect(isOnTime(newTiming(), far + half + 1, period)).toBe(false);
    }
  });
});
