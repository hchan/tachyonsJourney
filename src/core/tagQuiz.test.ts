import { describe, expect, it } from 'vitest';
import type { FactBookChapter } from './factBook';
import {
  MIN_QUIZ_FACTS,
  TAG_CHOICES,
  buildTagQuiz,
  canQuiz,
  explainAnswer,
  unlockedFactCount,
} from './tagQuiz';

const tags = ['established', 'best-idea', 'what-if'] as const;
function groups(n: number): FactBookChapter[] {
  return [
    {
      id: 'c' as never,
      title: 'T',
      number: 1,
      cards: Array.from({ length: n }, (_, i) => ({
        id: `f${i}`,
        title: `Fact ${i}`,
        body: 'b',
        tag: tags[i % 3] as (typeof tags)[number],
      })),
    },
  ];
}

describe('tagQuiz', () => {
  it('needs at least 3 unlocked facts', () => {
    expect(MIN_QUIZ_FACTS).toBe(3);
    expect(canQuiz([])).toBe(false);
    expect(canQuiz(groups(2))).toBe(false);
    expect(canQuiz(groups(3))).toBe(true);
    expect(unlockedFactCount(groups(4))).toBe(4);
    expect(buildTagQuiz(groups(2), 1)).toEqual([]);
  });

  it('is deterministic for a seed and uses only unlocked facts', () => {
    const g = groups(8);
    const a = buildTagQuiz(g, 42);
    expect(buildTagQuiz(g, 42)).toEqual(a);
    expect(a).toHaveLength(5);
    const ids = new Set(g[0]?.cards.map((c) => c.id));
    for (const q of a) expect(ids.has(q.factId)).toBe(true);
    expect(new Set(a.map((q) => q.factId)).size).toBe(a.length);
    const orders = new Set(
      [1, 2, 3, 4, 5, 6].map((s) =>
        buildTagQuiz(g, s)
          .map((q) => q.factId)
          .join(),
      ),
    );
    expect(orders.size).toBeGreaterThan(1);
  });

  it('answers match the card tag and caps at the pool size', () => {
    const q = buildTagQuiz(groups(3), 7, 10);
    expect(q).toHaveLength(3);
    for (const x of q) expect(x.answer).toBe(tags[Number(x.factId.slice(1)) % 3]);
  });

  it('explains the right tag for right and wrong picks, kindly', () => {
    expect(TAG_CHOICES).toEqual(tags);
    expect(explainAnswer('what-if', 'what-if')).toBe(
      'Yes! What if means a fun question, not a known fact.',
    );
    const wrong = explainAnswer('established', 'what-if');
    expect(wrong).toContain('Established means tested many times.');
    expect(wrong).not.toMatch(/wrong|incorrect|fail/i);
  });

  it('returns no questions for a limit of 0 or less', () => {
    expect(buildTagQuiz(groups(6), 1, 0)).toEqual([]);
    expect(buildTagQuiz(groups(6), 1, -3)).toEqual([]);
  });

  it('works with exactly 3 unlocked facts, spread over chapters, each asked once', () => {
    const [one] = groups(3);
    const split: FactBookChapter[] = [
      { ...(one as FactBookChapter), id: 'a' as never, cards: one!.cards.slice(0, 1) },
      { ...(one as FactBookChapter), id: 'b' as never, cards: one!.cards.slice(1) },
    ];
    expect(canQuiz(split)).toBe(true);
    const q = buildTagQuiz(split, 9);
    expect(q.map((x) => x.factId).sort()).toEqual(['f0', 'f1', 'f2']);
  });

  it('never asks a fact twice, for many seeds', () => {
    for (let seed = 0; seed < 30; seed++) {
      const ids = buildTagQuiz(groups(9), seed).map((x) => x.factId);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('counts chapters with no facts as zero', () => {
    const empty: FactBookChapter = { id: 'e' as never, title: 'E', number: 2, cards: [] };
    expect(unlockedFactCount([empty, empty])).toBe(0);
    expect(canQuiz([empty, ...groups(2), empty])).toBe(false);
    expect(canQuiz([empty, ...groups(3)])).toBe(true);
  });
});
