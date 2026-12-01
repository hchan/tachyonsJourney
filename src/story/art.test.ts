import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './chapters';
import type { Chapter, ChapterArt } from './types';

describe('ChapterArt', () => {
  it('is optional: every registered chapter is a valid Chapter with or without art', () => {
    for (const chapter of CHAPTERS) {
      const c: Chapter = chapter;
      if (c.art !== undefined) expect(typeof c.art.backdrop).toBe('string');
    }
  });

  it('accepts a manifest of ids only', () => {
    const art: ChapterArt = {
      backdrop: 'bg-cosmos',
      props: [{ id: 'star-small', slot: 'left' }],
      cast: ['tachyon'],
    };
    const withArt: Chapter = { ...CHAPTERS[0]!, art };
    expect(withArt.art?.props[0]?.slot).toBe('left');
    expect(withArt.art?.cast).toEqual(['tachyon']);
    const withoutArt: Chapter = { ...CHAPTERS[0]! };
    expect(withoutArt.art).toBeUndefined();
  });
});
