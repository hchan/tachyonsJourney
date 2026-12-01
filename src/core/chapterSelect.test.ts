import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../story/chapters/index';
import { CANONICAL_ENDING, type Chapter, type SaveState } from '../story/types';
import { chapterChoices, chapterSelectUnlocked } from './chapterSelect';
import { newSave } from './contracts';

const playable = CHAPTERS.filter((c) => c.status !== 'placeholder' && c.steps.length > 0);

function finished(): SaveState {
  return { ...newSave(), completedChapters: playable.map((c) => c.id), ending: CANONICAL_ENDING };
}

describe('chapterSelect', () => {
  it('is locked before an ending and unlocked after', () => {
    const midway: SaveState = { ...newSave(), completedChapters: [playable[0]!.id] };
    expect(chapterSelectUnlocked(newSave())).toBe(false);
    expect(chapterSelectUnlocked(midway)).toBe(false);
    expect(chapterChoices(CHAPTERS, midway).every((c) => c.state !== 'play')).toBe(true);
    expect(chapterSelectUnlocked(finished())).toBe(true);
  });

  it('offers every finished, written chapter after the ending', () => {
    const choices = chapterChoices(CHAPTERS, finished());
    expect(choices.filter((c) => c.state === 'play').map((c) => c.id)).toEqual(
      playable.map((c) => c.id),
    );
  });

  it('a chapter not in completedChapters stays locked after the ending', () => {
    const save: SaveState = { ...finished(), completedChapters: [playable[0]!.id] };
    const choices = chapterChoices(CHAPTERS, save);
    expect(choices.find((c) => c.id === playable[0]!.id)?.state).toBe('play');
    expect(choices.find((c) => c.id === playable[1]!.id)?.state).toBe('locked');
  });

  it('chapter 10 placeholder is coming-soon, even when listed as completed', () => {
    const save: SaveState = { ...finished(), completedChapters: CHAPTERS.map((c) => c.id) };
    const ch10 = chapterChoices(CHAPTERS, save).find((c) => c.id === 'ch10-the-runaway-galaxies');
    expect(ch10?.state).toBe('coming-soon');
  });

  it('a chapter with no steps is coming-soon', () => {
    const empty: Chapter = { ...playable[0]!, status: 'draft', steps: [] };
    expect(chapterChoices([empty], finished())[0]?.state).toBe('coming-soon');
  });

  it('numbers follow list order, 1-based', () => {
    const reversed = [...CHAPTERS].reverse();
    const choices = chapterChoices(reversed, finished());
    expect(choices.map((c) => c.number)).toEqual(reversed.map((_, i) => i + 1));
    expect(choices.map((c) => c.id)).toEqual(reversed.map((c) => c.id));
    expect(choices[0]?.title).toBe(reversed[0]!.title);
  });
});
