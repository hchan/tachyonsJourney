import { describe, expect, it } from 'vitest';
import { MASTER_CAP, clampMaster, envelopeAt, transientsInWindow } from './mix';

const env = { attack: 1, hold: 2, release: 4 };

describe('envelopeAt', () => {
  it('is 0 at t=0, before the start and for NaN', () => {
    expect(envelopeAt(env, 0)).toBe(0);
    expect(envelopeAt(env, -1)).toBe(0);
    expect(envelopeAt(env, Number.NaN)).toBe(0);
  });

  it('ramps linearly during the attack', () => {
    expect(envelopeAt(env, 0.5)).toBeCloseTo(0.5);
    expect(envelopeAt(env, 0.25)).toBeCloseTo(0.25);
  });

  it('is 1 at the attack end, through the hold, and at the hold end', () => {
    expect(envelopeAt(env, 1)).toBe(1);
    expect(envelopeAt(env, 2)).toBe(1);
    expect(envelopeAt(env, 3)).toBe(1);
  });

  it('falls linearly during the release and is 0 at its end and after', () => {
    expect(envelopeAt(env, 5)).toBeCloseTo(0.5);
    expect(envelopeAt(env, 3.0001)).toBeLessThan(1);
    expect(envelopeAt(env, 7)).toBe(0);
    expect(envelopeAt(env, 100)).toBe(0);
  });

  it('handles a zero hold', () => {
    const e = { attack: 1, hold: 0, release: 2 };
    expect(envelopeAt(e, 1)).toBe(1);
    expect(envelopeAt(e, 2)).toBeCloseTo(0.5);
  });

  it('handles a zero attack by jumping straight to the peak', () => {
    const e = { attack: 0, hold: 1, release: 1 };
    expect(envelopeAt(e, 0.001)).toBe(1);
  });

  it('handles a zero release by cutting at the hold end', () => {
    const e = { attack: 1, hold: 1, release: 0 };
    expect(envelopeAt(e, 2)).toBe(1);
    expect(envelopeAt(e, 2.001)).toBe(0);
  });
});

describe('clampMaster', () => {
  it('turns NaN into 0', () => {
    expect(clampMaster(Number.NaN)).toBe(0);
  });

  it('caps at MASTER_CAP', () => {
    expect(clampMaster(1)).toBe(MASTER_CAP);
    expect(clampMaster(Number.POSITIVE_INFINITY)).toBe(MASTER_CAP);
    expect(clampMaster(MASTER_CAP)).toBe(MASTER_CAP);
  });

  it('floors at 0', () => {
    expect(clampMaster(-0.5)).toBe(0);
    expect(clampMaster(Number.NEGATIVE_INFINITY)).toBe(0);
  });

  it('passes in-range values through', () => {
    expect(clampMaster(0.1)).toBe(0.1);
    expect(clampMaster(0)).toBe(0);
  });
});

describe('transientsInWindow', () => {
  const items = [0, 1, 2, 3].map((start) => ({ start, attack: 0.01 }));

  it('includes the from edge and excludes the to edge', () => {
    expect(transientsInWindow(items, 1, 3)).toBe(2);
    expect(transientsInWindow(items, 1, 1)).toBe(0);
    expect(transientsInWindow(items, 0, 4)).toBe(4);
  });

  it('counts an onset exactly at to in the next window only', () => {
    expect(transientsInWindow(items, 0, 2)).toBe(2);
    expect(transientsInWindow(items, 2, 4)).toBe(2);
  });

  it('returns 0 for empty input or an inverted window', () => {
    expect(transientsInWindow([], 0, 10)).toBe(0);
    expect(transientsInWindow(items, 3, 0)).toBe(0);
  });
});
