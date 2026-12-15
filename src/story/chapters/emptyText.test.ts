import { describe, expect, it } from 'vitest';
import type { Chapter } from '../types';
import { CHAPTERS } from './index';

/** Known blank-text entries in real data (path strings). Never fix by editing story wording. */
const KNOWN: readonly string[] = [];

const blank = (s: unknown): boolean => typeof s !== 'string' || s.trim() === '';

/** Returns the path of every blank text field or empty beat in a chapter. */
export function findBlanks(c: Chapter): string[] {
  const out: string[] = [];
  const chk = (path: string, v: unknown): void => {
    if (blank(v)) out.push(`${c.id}:${path}`);
  };
  chk('title', c.title);
  chk('era', c.era);
  c.scienceTopics.forEach((t, i) => chk(`scienceTopics[${i}]`, t));
  c.beats.forEach((b) => {
    if (b.lines.length === 0) out.push(`${c.id}:beat ${b.id} has no lines`);
    b.lines.forEach((l) => {
      chk(`line ${l.id}.text`, l.text);
      if (l.spoken !== undefined) chk(`line ${l.id}.spoken`, l.spoken);
    });
  });
  c.facts.forEach((f) => {
    chk(`fact ${f.id}.title`, f.title);
    chk(`fact ${f.id}.body`, f.body);
  });
  for (const g of [c.miniGame, ...(c.extraMiniGames ?? [])]) {
    if (g.tip) {
      chk(`tip ${g.tip.id}.title`, g.tip.title);
      chk(`tip ${g.tip.id}.body`, g.tip.body);
    }
  }
  return out;
}

describe('story text is never blank', () => {
  it('has no blank text outside the KNOWN list', () => {
    const found = CHAPTERS.flatMap(findBlanks).filter((p) => !KNOWN.includes(p));
    expect(found).toEqual([]);
  });

  it('KNOWN entries are still real', () => {
    const found = CHAPTERS.flatMap(findBlanks);
    expect(KNOWN.filter((k) => !found.includes(k))).toEqual([]);
  });

  it('catches a planted blank', () => {
    const c = CHAPTERS[0]!;
    const bad: Chapter = {
      ...c,
      title: '  ',
      beats: [{ id: 'x', lines: [] }, { id: 'y', lines: [{ id: 'l', speaker: 's', text: '', spoken: ' ' }] }],
    };
    const found = findBlanks(bad);
    expect(found).toContain(`${c.id}:title`);
    expect(found).toContain(`${c.id}:beat x has no lines`);
    expect(found).toContain(`${c.id}:line l.text`);
    expect(found).toContain(`${c.id}:line l.spoken`);
  });
});
