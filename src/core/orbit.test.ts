import { describe, expect, it } from 'vitest';
import { ORBIT_PERIOD_MS, orbitOffset, orbitPoint } from './orbit';

describe('orbit', () => {
  it('repeats every period for several tilts and phases', () => {
    for (const tilt of [0, 0.7, 1.3, 3, 5.5]) {
      for (const t of [0, 123, 250, 777]) {
        const a = orbitOffset(t, tilt);
        for (const n of [1, 2, 7]) {
          const b = orbitOffset(t + n * ORBIT_PERIOD_MS, tilt);
          expect(b.x).toBeCloseTo(a.x, 6);
          expect(b.y).toBeCloseTo(a.y, 6);
        }
      }
    }
  });
  it('is not constant within a period', () => {
    const a = orbitOffset(0, 0);
    const b = orbitOffset(500, 0);
    expect(b.x).toBeCloseTo(-a.x, 9);
  });
  it('untilted: starts at rx, quarter period reaches ry (screen y up)', () => {
    expect(orbitOffset(0, 0).x).toBeCloseTo(80, 9);
    expect(orbitOffset(250, 0).y).toBeCloseTo(-40, 9);
    expect(orbitOffset(750, 0).y).toBeCloseTo(40, 9);
  });
  it('scales linearly with width', () => {
    const a = orbitOffset(130, 0.9, 1024);
    const b = orbitOffset(130, 0.9, 512);
    expect(b.x).toBeCloseTo(a.x / 2, 9);
    expect(b.y).toBeCloseTo(a.y / 2, 9);
  });
  it('orbitPoint adds the offset to the centre', () => {
    const o = orbitOffset(300, 0.4);
    const p = orbitPoint({ x: 10, y: 20 }, 300, 0.4);
    expect(p.x).toBeCloseTo(10 + o.x, 9);
    expect(p.y).toBeCloseTo(20 + o.y, 9);
  });
});
