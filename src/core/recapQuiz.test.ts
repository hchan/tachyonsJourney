import { describe, expect, it } from 'vitest';
import type { FactBookChapter } from './factBook';
import { buildRecapQuiz, canRecapQuiz, explainRecap } from './recapQuiz';

function groups(n: number, cards = 3): FactBookChapter[] {
  return Array.from({ length: n }, (_, k) => ({
    id: `ch${k}` as never,
    title: `Chapter ${k}`,
    number: k + 1,
    cards: Array.from({ length: cards }, (_, i) => ({
      id: `f${k}-${i}`,
      title: `Fact ${k}-${i}`,
      body: 'b',
      tag: 'established' as const,
    })),
  }));
}

describe('recapQuiz', () => {
  it('needs at least 2 finished chapters', () => {
    expect(canRecapQuiz([])).toBe(false);
    expect(canRecapQuiz(groups(1))).toBe(false);
    expect(canRecapQuiz(groups(2))).toBe(true);
    expect(buildRecapQuiz(groups(1), 1)).toEqual([]);
  });

  it('is deterministic for a seed', () => {
    expect(buildRecapQuiz(groups(4), 7)).toEqual(buildRecapQuiz(groups(4), 7));
    const other = [1, 2, 3, 4].map((s) => JSON.stringify(buildRecapQuiz(groups(4), s)));
    expect(new Set(other).size).toBeGreaterThan(1);
  });

  it('has up to 5 questions, with the answer in 2-3 distinct choices', () => {
    for (const n of [2, 3, 6]) {
      for (let seed = 0; seed < 20; seed++) {
        const quiz = buildRecapQuiz(groups(n), seed);
        expect(quiz.length).toBeLessThanOrEqual(5);
        expect(quiz.length).toBeGreaterThan(0);
        for (const q of quiz) {
          const ids = q.choices.map((c) => c.id);
          expect(ids).toContain(q.answer.id);
          expect(new Set(ids).size).toBe(ids.length);
          expect(ids.length).toBe(Math.min(n, 3));
          expect(q.factId.startsWith(`f${q.answer.id.slice(2)}-`)).toBe(true);
        }
      }
    }
  });

  it('uses only the chapters given', () => {
    const g = groups(3);
    const known = new Set(g.map((x) => x.id));
    for (const q of buildRecapQuiz(g, 3)) {
      for (const c of q.choices) expect(known.has(c.id)).toBe(true);
    }
  });

  it('explains kindly', () => {
    const [a, b] = buildRecapQuiz(groups(2), 1)[0]!.choices;
    expect(explainRecap(a!, a!)).toMatch(/^Yes!/);
    const wrong = explainRecap(a!, b!);
    expect(wrong).toMatch(/^Good try!/);
    expect(wrong).toContain(a!.title);
    expect(wrong).not.toMatch(/wrong|fail|bad/i);
  });

  it('does not count chapters with no facts', () => {
    const empty = groups(1, 0);
    expect(canRecapQuiz([...groups(1), ...empty])).toBe(false);
    expect(buildRecapQuiz([...groups(1), ...empty], 1)).toEqual([]);
    const mixed = [...groups(2), { ...(empty[0] as FactBookChapter), id: 'none' as never }];
    expect(canRecapQuiz(mixed)).toBe(true);
    for (let seed = 0; seed < 20; seed++) {
      for (const q of buildRecapQuiz(mixed, seed)) {
        expect(q.choices.map((c) => c.id)).not.toContain('none');
        expect(q.choices).toHaveLength(2);
      }
    }
  });

  it('gives exactly 2 choices with only 2 chapters', () => {
    for (let seed = 0; seed < 20; seed++) {
      for (const q of buildRecapQuiz(groups(2), seed)) {
        expect(q.choices).toHaveLength(2);
        expect(new Set(q.choices.map((c) => c.id))).toEqual(new Set(['ch0', 'ch1']));
      }
    }
  });

  it('never asks a fact twice', () => {
    for (let seed = 0; seed < 30; seed++) {
      const ids = buildRecapQuiz(groups(4), seed).map((q) => q.factId);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});
