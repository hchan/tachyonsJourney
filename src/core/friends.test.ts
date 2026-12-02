import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../story/chapters';
import type { Chapter, ChapterId } from '../story/types';
import { friendsMet } from './friends';

function chapter(id: string, title: string, cast?: readonly string[]): Chapter {
  return {
    id: id as ChapterId,
    title,
    status: 'draft',
    era: 'e',
    scienceTopics: [],
    steps: [],
    beats: [],
    facts: [],
    miniGame: { id: `${id}-g`, family: 'dodge', mission: 'm', howToPlay: 'h', hint: 'x' },
    ...(cast ? { art: { backdrop: 'b', props: [], cast } } : {}),
  };
}

const registry = [
  chapter('a', 'Alpha', ['tachyon', 'tera']),
  chapter('b', 'Beta', ['tachyon', 'harry']),
  chapter('c', 'Gamma'),
  chapter('d', 'Delta', ['ingrid']),
];

describe('friendsMet', () => {
  it('is empty for an empty save', () => {
    expect(friendsMet({ completedChapters: [] }, registry)).toEqual([]);
  });

  it('lists the cast of finished chapters only, each once, in registry order', () => {
    const got = friendsMet({ completedChapters: ['b', 'a'] as unknown as ChapterId[] }, registry);
    expect(got).toEqual([
      { id: 'tera', chapterNumber: 1, chapterTitle: 'Alpha' },
      { id: 'harry', chapterNumber: 2, chapterTitle: 'Beta' },
    ]);
  });

  it('folds garry-green into garry, first met in the earliest chapter', () => {
    const reg = [
      chapter('a', 'Alpha', ['tachyon', 'garry']),
      chapter('b', 'Beta', ['garry-green']),
    ];
    expect(friendsMet({ completedChapters: ['b'] as unknown as ChapterId[] }, reg)).toEqual([
      { id: 'garry', chapterNumber: 2, chapterTitle: 'Beta' },
    ]);
    expect(friendsMet({ completedChapters: ['a', 'b'] as unknown as ChapterId[] }, reg)).toEqual([
      { id: 'garry', chapterNumber: 1, chapterTitle: 'Alpha' },
    ]);
  });

  it('skips a finished chapter without art', () => {
    expect(friendsMet({ completedChapters: ['c'] as unknown as ChapterId[] }, registry)).toEqual(
      [],
    );
  });

  it('a full save meets everyone in the real registry', () => {
    const got = friendsMet({ completedChapters: CHAPTERS.map((c) => c.id) }, CHAPTERS);
    const ids = got.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain('tachyon');
    expect(ids).not.toContain('garry-green');
    expect(ids.filter((id) => id === 'garry')).toHaveLength(1);
    expect(ids).toContain('ingrid');
  });
});
