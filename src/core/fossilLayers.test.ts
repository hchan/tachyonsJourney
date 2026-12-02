import { describe, expect, it } from 'vitest';
import {
  FOSSILS,
  GENTLE_FOSSIL_COUNT,
  FULL_FOSSIL_COUNT,
  LAYER_FACT,
  dealFossils,
  isOrderedOldestAtBottom,
  judgePlacement,
  judgeStack,
} from './fossilLayers';

describe('fossil table', () => {
  it('has five fossils with distinct ages', () => {
    expect(FOSSILS).toHaveLength(5);
    expect(new Set(FOSSILS.map((f) => f.mya)).size).toBe(5);
  });
  it('every row cites a source and a period that contains its age', () => {
    for (const f of FOSSILS) {
      expect(f.source.length, f.id).toBeGreaterThan(10);
      expect(f.period.length, f.id).toBeGreaterThan(0);
      const [from, to] = f.periodMya;
      expect(from, f.id).toBeGreaterThan(to);
      expect(f.mya, f.id).toBeLessThanOrEqual(from);
      expect(f.mya, f.id).toBeGreaterThanOrEqual(to);
    }
  });
  it('period spans match ICS chart v2023/09 and the source names it', () => {
    expect(FOSSILS.map((f) => f.periodMya)).toEqual([
      [538.8, 485.4],
      [298.9, 273.01],
      [161.5, 145.0],
      [72.1, 66.0],
      [2.58, 0.0117],
    ]);
    for (const f of FOSSILS) expect(f.source, f.id).toContain('v2023/09');
  });
  it('ages shrink from the trilobite up to the mammoth', () => {
    const ages = FOSSILS.map((f) => f.mya);
    expect([...ages].sort((a, b) => b - a)).toEqual(ages);
  });
  it('carries the established layer fact', () => {
    expect(LAYER_FACT.tag).toBe('established');
    expect(LAYER_FACT.text).toContain('Lower rock layers');
  });
});

describe('ordering', () => {
  const byAge = [...FOSSILS].sort((a, b) => b.mya - a.mya).map((f) => f.id);
  it('accepts oldest at bottom (index 0 = bottom)', () => {
    expect(isOrderedOldestAtBottom(byAge)).toBe(true);
  });
  it('rejects a reversed stack', () => {
    expect(isOrderedOldestAtBottom([...byAge].reverse())).toBe(false);
  });
  it('judgePlacement says older goes lower and is kind when wrong', () => {
    const r = judgePlacement('trex', 'trilobite', 'below');
    expect(r.correct).toBe(false);
    expect(r.message.length).toBeGreaterThan(0);
    expect(judgePlacement('trilobite', 'trex', 'below').correct).toBe(true);
    expect(judgePlacement('trex', 'trilobite', 'above').correct).toBe(true);
  });
  it('judgeStack reports which slots are right and allows retry', () => {
    const r = judgeStack([...byAge].reverse());
    expect(r.solved).toBe(false);
    expect(r.misplaced.length).toBeGreaterThan(0);
    expect(judgeStack(byAge)).toMatchObject({ solved: true, misplaced: [] });
  });
});

describe('dealFossils', () => {
  it('is deterministic per seed', () => {
    expect(dealFossils(7, 'full')).toEqual(dealFossils(7, 'full'));
  });
  it('varies with seed', () => {
    const seen = new Set(
      [1, 2, 3, 4, 5, 6].map((s) =>
        dealFossils(s, 'full')
          .map((f) => f.id)
          .join(),
      ),
    );
    expect(seen.size).toBeGreaterThan(1);
  });
  it('gentle deals 3 distinct fossils, full deals all 5', () => {
    expect(GENTLE_FOSSIL_COUNT).toBe(3);
    expect(FULL_FOSSIL_COUNT).toBe(5);
    const g = dealFossils(3, 'gentle');
    expect(g).toHaveLength(3);
    expect(new Set(g.map((f) => f.id)).size).toBe(3);
    expect(dealFossils(3, 'full')).toHaveLength(5);
  });
  it('gentle is never already solved', () => {
    for (let s = 0; s < 50; s++) {
      expect(isOrderedOldestAtBottom(dealFossils(s, 'gentle').map((f) => f.id))).toBe(false);
    }
  });
});
