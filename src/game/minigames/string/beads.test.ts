import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../../../story/chapters';
import { STRING_CHAPTER_ID, beadText, memoryBeads } from './beads';

describe('memoryBeads', () => {
  it('follows registry order and skips placeholders and ch12', () => {
    const beads = memoryBeads();
    const expected = CHAPTERS.filter(
      (c) => c.status !== 'placeholder' && c.id !== STRING_CHAPTER_ID,
    );
    expect(beads.map((b) => b.chapterId)).toEqual(expected.map((c) => c.id));
    expect(beads.map((b) => b.title)).toEqual(expected.map((c) => c.title));
  });

  it('excludes a placeholder chapter, and ch12 itself', () => {
    const chapters = CHAPTERS.map((c) =>
      c.id.startsWith('ch10') ? { ...c, status: 'placeholder' as const } : c,
    );
    const ids = memoryBeads(chapters).map((b) => b.chapterId);
    expect(ids.some((id) => id.startsWith('ch10'))).toBe(false);
    expect(ids).not.toContain(STRING_CHAPTER_ID);
    expect(ids[0]).toBe(CHAPTERS[0]?.id);
  });

  it('uses an injected memory line, and falls back to the title without one', () => {
    const real = CHAPTERS.filter((c) => c.status !== 'placeholder' && c.id !== STRING_CHAPTER_ID);
    const first = real[0]!;
    const withMemory = memoryBeads(CHAPTERS, { [first.id]: { friend: 'F', line: 'L' } });
    expect(withMemory[0]).toMatchObject({ chapterId: first.id, title: 'L', friend: 'F' });
    expect(withMemory[1]?.title).toBe(real[1]?.title);
    expect(memoryBeads(CHAPTERS, {})[0]?.title).toBe(first.title);
    const ids = memoryBeads(CHAPTERS, { [STRING_CHAPTER_ID]: { friend: 'x', line: 'y' } }).map(
      (b) => b.chapterId,
    );
    expect(ids).not.toContain(STRING_CHAPTER_ID);
  });
});

describe('beadText', () => {
  it('prefixes the friend, and falls back to the title without one', () => {
    expect(beadText({ chapterId: 'ch01-she-said-yes', title: 'A line', friend: 'Pip' })).toBe(
      'Pip: A line',
    );
    expect(beadText({ chapterId: 'ch01-she-said-yes', title: 'Chapter title' })).toBe(
      'Chapter title',
    );
  });
});
