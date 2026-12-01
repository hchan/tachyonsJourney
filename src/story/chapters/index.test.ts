import { describe, expect, it } from 'vitest';
import { CHAPTER_IDS, type Chapter, type FactTag } from '../types';
import { CHAPTERS, chapterById, displayNumber } from './index';

const specIds = (c: Chapter): string[] =>
  [c.miniGame, ...(c.extraMiniGames ?? [])].map((m) => m.id);

const TAGS: readonly FactTag[] = ['established', 'best-idea', 'what-if'];

describe('chapter registry', () => {
  it('has 12 chapters with unique ids in CHAPTER_IDS order', () => {
    expect(CHAPTERS).toHaveLength(12);
    expect(new Set(CHAPTERS.map((c) => c.id)).size).toBe(12);
    expect(CHAPTERS.map((c) => c.id)).toEqual([...CHAPTER_IDS]);
  });

  it('keeps chapter 10 as a placeholder with the placeholder mini-game', () => {
    const ch10 = chapterById('ch10-the-runaway-galaxies');
    expect(ch10?.status).toBe('placeholder');
    expect(ch10?.miniGame.family).toBe('placeholder');
    expect(displayNumber('ch10-the-runaway-galaxies')).toBe(10);
  });

  it('derives display numbers from registry order', () => {
    expect(displayNumber('ch01-she-said-yes')).toBe(1);
    expect(displayNumber('ch12-you-found-me')).toBe(12);
  });

  it('finds chapters by id', () => {
    expect(chapterById('ch02-lost-and-alone')?.id).toBe('ch02-lost-and-alone');
  });

  it.each(CHAPTERS)('$id: every step resolves and every fact is tagged', (chapter) => {
    expect(chapter.steps.length).toBeGreaterThan(0);
    const beatIds = new Set(chapter.beats.map((b) => b.id));
    const factIds = new Set(chapter.facts.map((f) => f.id));
    for (const step of chapter.steps) {
      if (step.kind === 'story') expect(beatIds.has(step.beatId)).toBe(true);
      if (step.kind === 'minigame') expect(specIds(chapter)).toContain(step.miniGameId);
      if (step.kind === 'facts') step.factIds.forEach((id) => expect(factIds.has(id)).toBe(true));
    }
    chapter.facts.forEach((f) => expect(TAGS).toContain(f.tag));
  });

  it('has globally unique line ids', () => {
    const ids = CHAPTERS.flatMap((c) => c.beats.flatMap((b) => b.lines.map((l) => l.id)));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has globally unique mini-game spec ids', () => {
    const ids = CHAPTERS.flatMap(specIds);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
