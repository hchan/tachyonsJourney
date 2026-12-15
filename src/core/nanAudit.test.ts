import { describe, expect, it } from 'vitest';
import { clampTokens, adjust } from './ratio';
import { orbitOffset } from './orbit';
import { computeUiScale } from './uiScale';
import { computeRenderScale } from './renderScale';
import { phaseAt, offsetFromFar, isOnTime, newTiming } from './timingRing';
import { clamp, moveToward, circlesOverlap } from './dodge';
import { roundGap, wavelengthToHex } from './colourpick';
import { toCalendar } from './cosmicCalendar';
import { speedFraction, beadPositions } from './stringPath';
import { shiftNm } from './redshift';
import { mulberry32 } from './rng';

const BAD = [NaN, Infinity, -Infinity];
const finite = (n: number): boolean => Number.isFinite(n);

/**
 * Known holes, each to be filed as a bug (see the T-1069 report). `it.fails` keeps the gate
 * green now and turns red when the function is fixed, so the marker must then be removed.
 */
const split = (bad: readonly number[]): { ok: number[]; hole: number[] } => ({
  ok: BAD.filter((v) => !bad.some((b) => Object.is(b, v))),
  hole: [...bad],
});
const ALL = split(BAD);
const NAN_ONLY = split([NaN]);
const INF_ONLY = split([Infinity]);

function audit(name: string, holes: { ok: number[]; hole: number[] }, body: (v: number) => void): void {
  if (holes.ok.length > 0) it.each(holes.ok)(name, body);
  it.fails.each(holes.hole)(`${name} [known hole]`, body);
}

describe('NaN and Infinity audit of src/core pure functions', () => {
  it.each(BAD)('clampTokens(%s) is a finite integer in range', (v) => {
    const r = clampTokens(v);
    expect(finite(r)).toBe(true);
    expect(r).toBeGreaterThanOrEqual(0);
  });

  it.each(BAD)('adjust with delta %s keeps tokens finite', (v) => {
    const m = adjust({ matter: 3, energy: 3 }, 'matter', v);
    expect(finite(m.matter)).toBe(true);
    expect(finite(m.energy)).toBe(true);
  });

  it.each(BAD)('computeUiScale(%s) is finite and positive', (v) => {
    const r = computeUiScale(v);
    expect(finite(r)).toBe(true);
    expect(r).toBeGreaterThan(0);
  });

  it.each(BAD)('computeRenderScale with displayWidth and dpr %s is finite and >= 1', (v) => {
    expect(finite(computeRenderScale({ displayWidth: v, dpr: 2 }))).toBe(true);
    expect(finite(computeRenderScale({ displayWidth: 1280, dpr: v }))).toBe(true);
    expect(computeRenderScale({ displayWidth: v, dpr: v })).toBeGreaterThanOrEqual(1);
  });

  it.each(BAD)('toCalendar(%s) gives a valid date', (v) => {
    const d = toCalendar(v);
    for (const n of Object.values(d)) if (typeof n === 'number') expect(finite(n)).toBe(true);
  });

  it.each(BAD)('roundGap(%s) is finite', (v) => {
    expect(finite(roundGap(v))).toBe(true);
    expect(finite(roundGap(v, 'gentle'))).toBe(true);
  });

  it.each(BAD)('wavelengthToHex(%s) is a valid 24-bit colour', (v) => {
    const c = wavelengthToHex(v);
    expect(Number.isInteger(c)).toBe(true);
    expect(c).toBeGreaterThanOrEqual(0);
    expect(c).toBeLessThanOrEqual(0xffffff);
  });

  audit('speedFraction(%s) stays in (0, 1]', NAN_ONLY, (v) => {
    const r = speedFraction(v);
    expect(finite(r)).toBe(true);
    expect(r).toBeGreaterThan(0);
    expect(r).toBeLessThanOrEqual(1);
  });

  audit('beadPositions(%s) is a finite array', INF_ONLY, (v) => {
    const r = beadPositions(v);
    expect(r.length).toBeLessThan(1000);
    expect(r.every(finite)).toBe(true);
  });

  audit('phaseAt(%s) is in [0, 1)', ALL, (v) => {
    const p = phaseAt(v);
    expect(finite(p)).toBe(true);
    expect(p).toBeGreaterThanOrEqual(0);
    expect(p).toBeLessThan(1);
  });

  audit('offsetFromFar(%s) is finite', ALL, (v) => {
    expect(finite(offsetFromFar(v))).toBe(true);
  });

  it.each(BAD)('isOnTime(%s) does not claim a hit', (v) => {
    expect(isOnTime(newTiming(), v)).toBe(false);
  });

  audit('orbitOffset(%s, tilt) is finite', ALL, (v) => {
    const a = orbitOffset(v, 0.3);
    expect(finite(a.x) && finite(a.y)).toBe(true);
    const b = orbitOffset(100, v);
    expect(finite(b.x) && finite(b.y)).toBe(true);
  });

  audit('dodge clamp(%s, lo, hi) is finite', NAN_ONLY, (v) => {
    expect(finite(clamp(v, 0, 10))).toBe(true);
  });

  audit('moveToward with dt or speed %s stays finite', NAN_ONLY, (v) => {
    const p = moveToward({ x: 10, y: 10 }, { x: 50, y: 50 }, 100, v);
    expect(finite(p.x) && finite(p.y)).toBe(true);
    const q = moveToward({ x: 10, y: 10 }, { x: 50, y: 50 }, v, 16);
    expect(finite(q.x) && finite(q.y)).toBe(true);
  });

  it.each(BAD)('circlesOverlap with %s coordinates does not claim overlap', (v) => {
    expect(circlesOverlap({ x: v, y: 0 }, 5, { x: 0, y: 0 }, 5)).toBe(false);
  });

  audit('shiftNm(%s, z) is finite', ALL, (v) => {
    expect(finite(shiftNm(656, v))).toBe(true);
  });

  it.each(BAD)('mulberry32(%s) yields numbers in [0, 1)', (v) => {
    const r = mulberry32(v)();
    expect(finite(r)).toBe(true);
    expect(r).toBeGreaterThanOrEqual(0);
    expect(r).toBeLessThan(1);
  });
});
