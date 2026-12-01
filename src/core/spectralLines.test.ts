import { describe, expect, it } from 'vitest';
import {
  ELEMENT_IDS,
  ELEMENT_LINES_NM,
  ELEMENT_COUNT,
  hintFor,
  judgePick,
  makeRound,
  mysteryLines,
} from './spectralLines';

describe('line tables', () => {
  it('hydrogen has the real Balmer lines', () => {
    expect(ELEMENT_LINES_NM.hydrogen.map(Math.round)).toEqual([656, 486, 434, 410]);
  });
  it('every element has lines in the visible range', () => {
    for (const id of ELEMENT_IDS) {
      expect(ELEMENT_LINES_NM[id].length).toBeGreaterThanOrEqual(3);
      for (const nm of ELEMENT_LINES_NM[id]) {
        expect(nm).toBeGreaterThan(380);
        expect(nm).toBeLessThan(780);
      }
    }
  });
  it('no two elements share a line', () => {
    const all = ELEMENT_IDS.flatMap((id) => ELEMENT_LINES_NM[id]);
    expect(new Set(all).size).toBe(all.length);
  });
});

describe('makeRound', () => {
  it('is deterministic for a seed', () => {
    expect(makeRound(7, 'normal')).toEqual(makeRound(7, 'normal'));
  });
  it('normal uses 2 elements, gentle uses 1', () => {
    expect(ELEMENT_COUNT).toEqual({ gentle: 1, normal: 2 });
    for (let s = 0; s < 30; s++) {
      expect(makeRound(s, 'normal').elements).toHaveLength(2);
      expect(makeRound(s, 'gentle').elements).toHaveLength(1);
    }
  });
  it('elements are distinct and the lines are sorted and complete', () => {
    for (let s = 0; s < 30; s++) {
      const r = makeRound(s, 'normal');
      expect(new Set(r.elements).size).toBe(2);
      const lines = mysteryLines(r);
      expect([...lines].sort((a, b) => a - b)).toEqual(lines);
      expect(lines).toHaveLength(r.elements.flatMap((e) => ELEMENT_LINES_NM[e]).length);
    }
  });
  it('different seeds vary the answer', () => {
    const seen = new Set<string>();
    for (let s = 0; s < 40; s++) seen.add(makeRound(s, 'normal').elements.join());
    expect(seen.size).toBeGreaterThan(2);
  });
});

describe('judgePick', () => {
  const round = makeRound(3, 'normal');
  const [a, b] = round.elements;
  const other = ELEMENT_IDS.find((e) => !round.elements.includes(e))!;
  it('accepts the exact set in any order', () => {
    expect(judgePick(round, [b!, a!])).toEqual({ correct: true, missing: [], extra: [] });
  });
  it('reports missing elements', () => {
    expect(judgePick(round, [a!])).toEqual({ correct: false, missing: [b], extra: [] });
  });
  it('reports extra elements', () => {
    const j = judgePick(round, [a!, b!, other]);
    expect(j.correct).toBe(false);
    expect(j.extra).toEqual([other]);
  });
  it('gentle mode works with 1 element', () => {
    const g = makeRound(5, 'gentle');
    expect(judgePick(g, [g.elements[0]!]).correct).toBe(true);
    expect(judgePick(g, []).missing).toEqual(g.elements);
  });
});

describe('hintFor', () => {
  const round = makeRound(3, 'normal');
  it('names the unmatched line positions of a missing element', () => {
    const [a, b] = round.elements;
    expect(hintFor(round, [a!])).toEqual({
      unmatchedNm: [...ELEMENT_LINES_NM[b!]].sort((x, y) => x - y),
    });
  });
  it('is empty when solved', () => {
    expect(hintFor(round, round.elements).unmatchedNm).toEqual([]);
  });
  it('shows everything when nothing is picked', () => {
    expect(hintFor(round, []).unmatchedNm).toEqual(mysteryLines(round));
  });
});
