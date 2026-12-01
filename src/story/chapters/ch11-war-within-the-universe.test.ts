import { describe, expect, it } from 'vitest';
import { ch11 } from './ch11-war-within-the-universe';
import { ch12 } from './ch12-you-found-me';

describe.each([ch11, ch12])('$id story data', (chapter) => {
  it('is a draft with real story, tagged facts and resolving steps', () => {
    expect(chapter.status).toBe('draft');
    expect(chapter.beats.length).toBeGreaterThanOrEqual(2);
    expect(chapter.facts.length).toBeGreaterThanOrEqual(3);
    const beats = new Set(chapter.beats.map((b) => b.id));
    const facts = new Set(chapter.facts.map((f) => f.id));
    for (const s of chapter.steps) {
      if (s.kind === 'story') expect(beats.has(s.beatId)).toBe(true);
      if (s.kind === 'facts') s.factIds.forEach((id) => expect(facts.has(id)).toBe(true));
    }
    const lineIds = chapter.beats.flatMap((b) => b.lines.map((l) => l.id));
    expect(new Set(lineIds).size).toBe(lineIds.length);
  });
});

describe('ch11 science', () => {
  it('gives the 5/27/68 shares and keeps fate claims as best-idea', () => {
    const shares = ch11.facts.find((f) => f.id === 'ch11.fact.shares');
    expect(shares?.body).toMatch(/5%.*27%.*68%/);
    expect(shares?.tag).toBe('established');
    expect(ch11.facts.find((f) => f.id === 'ch11.fact.fate')?.tag).toBe('best-idea');
  });
});

describe('ch12 ending', () => {
  it('is the Phase Transition ending with what-if facts', () => {
    expect(ch12.facts.filter((f) => f.tag === 'what-if').length).toBeGreaterThanOrEqual(2);
    const text = ch12.beats.flatMap((b) => b.lines.map((l) => l.text)).join(' ');
    expect(text).toContain('Terry');
    expect(text).toContain('wormhole');
    expect(ch12.facts.find((f) => f.id === 'ch12.fact.phase-again')?.tag).toBe('what-if');
    expect(text).not.toContain('centre');
  });
});
