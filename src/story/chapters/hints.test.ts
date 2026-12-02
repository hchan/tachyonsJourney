import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './index';

/** Hints that fail a rule today, as `<chapterId>/<miniGameId>`. Fix the text, then remove the entry. */
const KNOWN: readonly string[] = [];

const MAX_WORDS = 30;

const all = CHAPTERS.flatMap((c) =>
  [c.miniGame, ...(c.extraMiniGames ?? [])].map((m) => ({ key: `${c.id}/${m.id}`, m })),
);

function problems(m: { hint: string; howToPlay: string }): string[] {
  const out: string[] = [];
  const hint = m.hint.trim();
  if (hint === '') out.push('blank');
  if (hint === m.howToPlay.trim()) out.push('same as howToPlay');
  if (!/try again/i.test(m.hint)) out.push('no "try again" cue');
  if (hint.split(/\s+/).filter(Boolean).length > MAX_WORDS) out.push('over 30 words');
  return out;
}

describe('mini-game hints', () => {
  it('covers every chapter, extra games and placeholder ch10', () => {
    expect(all.length).toBeGreaterThanOrEqual(CHAPTERS.length);
    expect(all.some((a) => a.key.startsWith(CHAPTERS[9]!.id))).toBe(true);
  });

  it('keeps every hint kind, distinct and short', () => {
    const bad = all
      .filter((a) => !KNOWN.includes(a.key))
      .map((a) => ({ key: a.key, problems: problems(a.m) }))
      .filter((a) => a.problems.length > 0);
    expect(bad).toEqual([]);
  });

  it('keeps KNOWN entries real and still failing', () => {
    for (const k of KNOWN) {
      const a = all.find((x) => x.key === k);
      expect(a, k).toBeDefined();
      expect(problems(a!.m).length, k).toBeGreaterThan(0);
    }
  });
});
