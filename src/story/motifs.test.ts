import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './chapters';
import { ch12 } from './chapters/ch12-you-found-me';
import type { Chapter, StoryLine } from './types';

function linesOf(ch: Chapter): StoryLine[] {
  return ch.beats.flatMap((b) => [...b.lines]);
}

describe('Yes / Tera / Terry motifs', () => {
  const first = CHAPTERS[0]!;
  const last = CHAPTERS[CHAPTERS.length - 1]!;

  it('the registry starts with ch01 and ends with ch12', () => {
    expect(first.id).toBe('ch01-she-said-yes');
    expect(last.id).toBe('ch12-you-found-me');
    expect(last).toBe(ch12);
  });

  it('ch01 has a girl-tachyon line that starts with "Yes"', () => {
    const hit = linesOf(first).filter((l) => l.speaker === 'girl-tachyon' && /^Yes\b/.test(l.text));
    expect(hit.length).toBeGreaterThan(0);
  });

  it('the ch12 reunion has a tachyon line that starts with "Yes"', () => {
    const reunion = linesOf(last).filter((l) => l.id.startsWith('ch12.reunion.'));
    const hit = reunion.filter((l) => l.speaker === 'tachyon' && /^Yes\b/i.test(l.text));
    expect(hit.length).toBeGreaterThan(0);
  });

  it('the speaker tera never speaks before ch12', () => {
    for (const ch of CHAPTERS.slice(0, -1)) {
      const tera = linesOf(ch).filter((l) => l.speaker === 'tera');
      expect(tera.map((l) => l.id)).toEqual([]);
    }
  });

  it('the last tera line in ch12 contains "Terry"', () => {
    const tera = linesOf(last).filter((l) => l.speaker === 'tera');
    expect(tera.length).toBeGreaterThan(0);
    expect(tera[tera.length - 1]!.text).toContain('Terry');
  });

  it('the ch12 echo repeats the ch01 "YES!" marker, with no literal asterisks', () => {
    const ch01Yes = linesOf(first).find((l) => l.id === 'ch01.spin.2c')!;
    expect(ch01Yes.text).toContain('YES!');
    expect(ch01Yes.text).not.toContain('*');
    const echo = linesOf(last).find((l) => l.id === 'ch12.reunion.14')!;
    expect(echo.text).toBe('Yes ... YES!');
    expect(echo.text).not.toContain('*');
  });

  it('no ch01 line has parenthesised stage directions', () => {
    const bad = linesOf(first).filter((l) => /[()]/.test(l.text));
    expect(bad.map((l) => l.id)).toEqual([]);
  });

  it('Tachyon answers Tera\'s Terry line with a Terry line', () => {
    const lines = linesOf(last);
    const i = lines.findIndex((l) => l.speaker === 'tera' && l.text.includes('Terry'));
    expect(i).toBeGreaterThan(-1);
    const next = lines[i + 1]!;
    expect(next.speaker).toBe('tachyon');
    expect(next.text).toContain('Terry');
  });
});
