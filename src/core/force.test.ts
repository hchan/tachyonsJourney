import { describe, expect, it } from 'vitest';
import { DIRS, forceOn, makeRound, type Dir } from './force';

// Hand-worked F = I x B with right=+x, up=+y, out=+z (x*y=z, y*z=x, z*x=y).
const TABLE: Record<Dir, Record<Dir, Dir | null>> = {
  right: { right: null, left: null, up: 'out', down: 'into', out: 'down', into: 'up' },
  left: { right: null, left: null, up: 'into', down: 'out', out: 'up', into: 'down' },
  up: { up: null, down: null, right: 'into', left: 'out', out: 'right', into: 'left' },
  down: { up: null, down: null, right: 'out', left: 'into', out: 'left', into: 'right' },
  out: { out: null, into: null, right: 'up', left: 'down', up: 'left', down: 'right' },
  into: { out: null, into: null, right: 'down', left: 'up', up: 'right', down: 'left' },
};

describe('forceOn', () => {
  for (const c of DIRS) {
    for (const f of DIRS) {
      it(`current ${c}, field ${f}`, () => {
        expect(forceOn(c, f)).toBe(TABLE[c][f]);
      });
    }
  }

  it('has 12 null cases', () => {
    const nulls = DIRS.flatMap((c) => DIRS.map((f) => forceOn(c, f))).filter((x) => x === null);
    expect(nulls).toHaveLength(12);
  });

  it('current right, field into the screen gives up', () => {
    expect(forceOn('right', 'into')).toBe('up');
  });
});

describe('makeRound', () => {
  it('is deterministic for a seed', () => {
    expect(makeRound(7, 10)).toEqual(makeRound(7, 10));
    expect(makeRound(7, 10)).not.toEqual(makeRound(8, 10));
  });

  it('never has a null answer, matches the rule and has no repeats in a row', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const round = makeRound(seed, 20);
      expect(round).toHaveLength(20);
      round.forEach((q, i) => {
        expect(q.answer).toBe(TABLE[q.current][q.field]);
        expect(q.answer).not.toBeNull();
        const p = round[i - 1];
        if (p) expect(p.current === q.current && p.field === q.field).toBe(false);
      });
    }
  });

  it('returns an empty round for n = 0', () => {
    expect(makeRound(1, 0)).toEqual([]);
  });
});
