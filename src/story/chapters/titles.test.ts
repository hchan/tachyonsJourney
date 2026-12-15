import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './index';

const PLACEHOLDER = /\b(todo|tbd|fixme|xxx|lorem|placeholder)\b/i;

/** Returns the copy problems found in one title (empty when it is fine). */
function titleProblems(title: string): string[] {
  const problems: string[] = [];
  if (title.trim() === '') problems.push('empty');
  if (title !== title.trim()) problems.push('not trimmed');
  if (/ {2,}/.test(title)) problems.push('double space');
  if (PLACEHOLDER.test(title)) problems.push('placeholder word');
  return problems;
}

describe('titleProblems (fixtures)', () => {
  it('flags bad titles', () => {
    expect(titleProblems('')).toContain('empty');
    expect(titleProblems('   ')).toContain('empty');
    expect(titleProblems(' Lost')).toContain('not trimmed');
    expect(titleProblems('Lost ')).toContain('not trimmed');
    expect(titleProblems('Lost  and Alone')).toContain('double space');
    expect(titleProblems('TODO title')).toContain('placeholder word');
    expect(titleProblems('Name tbd')).toContain('placeholder word');
  });

  it('accepts a good title', () => {
    expect(titleProblems('She Said Yes')).toEqual([]);
  });
});

describe('chapter titles', () => {
  for (const c of CHAPTERS) {
    it(`${c.id} title is clean copy`, () => {
      expect(titleProblems(c.title)).toEqual([]);
    });
  }

  it('titles are unique', () => {
    const titles = CHAPTERS.map((c) => c.title.trim().toLowerCase());
    expect(new Set(titles).size).toBe(titles.length);
  });
});
