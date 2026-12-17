import { describe, expect, it } from 'vitest';
import {
  STRING_MAX_DURATION_MS,
  STRING_START,
  beadPositions,
  isStringEnd,
  maxDurationMs,
  speedFraction,
  stepString,
  type StringState,
} from './stringPath';

function run(steer: number, totalMs: number, dt: number): StringState {
  let s = STRING_START;
  for (let t = 0; t < totalMs; t += dt) s = stepString(s, steer, dt);
  return s;
}

describe('stringPath', () => {
  it('reaches the end with no input within the set time', () => {
    expect(isStringEnd(run(0, STRING_MAX_DURATION_MS, 16))).toBe(true);
  });
  it('reaches the end even when steering away the whole time', () => {
    expect(isStringEnd(run(1, STRING_MAX_DURATION_MS + 100, 16))).toBe(true);
  });
  it('drifting off only slows, never stops', () => {
    expect(speedFraction(1)).toBeGreaterThan(0);
    expect(speedFraction(1)).toBeLessThan(speedFraction(0));
  });
  it('is frame-rate independent', () => {
    const a = run(0, 5000, 10);
    const b = run(0, 5000, 50);
    expect(a.progress).toBeCloseTo(b.progress, 6);
  });
  it('steering moves up and down, and eases home with no input', () => {
    const up = stepString(STRING_START, 1, 100);
    const down = stepString(STRING_START, -1, 100);
    expect(up.offset).toBeGreaterThan(0);
    expect(down.offset).toBeLessThan(0);
    expect(stepString(up, 0, 10000).offset).toBe(0);
  });
  it('spaces beads evenly', () => {
    const b = beadPositions(6);
    expect(b[0]).toBe(0);
    expect(b[5]).toBe(1);
    const gaps = b.slice(1).map((v, i) => v - b[i]!);
    for (const g of gaps) expect(g).toBeCloseTo(gaps[0]!, 9);
    expect(beadPositions(0)).toEqual([]);
  });
  it('gentle is easier than normal: less slowdown off the string, faster pull home, shorter worst case', () => {
    expect(speedFraction(1, 'gentle')).toBeGreaterThan(speedFraction(1, 'normal'));
    expect(speedFraction(0, 'gentle')).toBe(speedFraction(0, 'normal'));
    const off: StringState = { progress: 0, offset: 0.8 };
    expect(stepString(off, 0, 500, 'gentle').offset).toBeLessThan(stepString(off, 0, 500, 'normal').offset);
    expect(maxDurationMs('gentle')).toBeLessThan(maxDurationMs('normal'));
    expect(maxDurationMs('normal')).toBe(STRING_MAX_DURATION_MS);
    let g = STRING_START;
    let n = STRING_START;
    for (let t = 0; t < 10000; t += 16) {
      g = stepString(g, 1, 16, 'gentle');
      n = stepString(n, 1, 16, 'normal');
    }
    expect(g.progress).toBeGreaterThan(n.progress);
  });
  it('pins bead count edges', () => {
    expect(beadPositions(1)).toEqual([0.5]);
    expect(beadPositions(2.9)).toEqual([0, 1]);
    expect(beadPositions(-3)).toEqual([]);
  });
  it('isStringEnd is true at exactly 1 and false just below', () => {
    expect(isStringEnd({ progress: 1, offset: 0 })).toBe(true);
    expect(isStringEnd({ progress: 1 - 1e-9, offset: 0 })).toBe(false);
  });
  it('clamps steer so 5 moves as far as 1', () => {
    expect(stepString(STRING_START, 5, 100)).toEqual(stepString(STRING_START, 1, 100));
    expect(stepString(STRING_START, -5, 100)).toEqual(stepString(STRING_START, -1, 100));
  });
  it('a negative dtMs changes nothing', () => {
    const st: StringState = { progress: 0.4, offset: 0.5 };
    expect(stepString(st, 1, -100)).toEqual(st);
    expect(stepString({ progress: 0.4, offset: 0 }, 0, -100)).toEqual({ progress: 0.4, offset: 0 });
  });
});

describe('stringPath clamps', () => {
  it('clamps progress to exactly 1 on a huge step', () => {
    expect(stepString({ progress: 0.99, offset: 0 }, 0, 10000).progress).toBe(1);
  });
  it('clamps offset to exactly 1 when steering up for 2000 ms', () => {
    expect(stepString({ progress: 0, offset: 0 }, 1, 2000).offset).toBe(1);
  });
  it('clamps offset to exactly -1 when steering down for 2000 ms', () => {
    expect(stepString({ progress: 0, offset: 0 }, -1, 2000).offset).toBe(-1);
  });
});
