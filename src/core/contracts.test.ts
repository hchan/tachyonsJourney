import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../story/chapters/index';
import { DEFAULT_ENDING, ENDING_IDS, SAVE_VERSION } from '../story/types';
import {
  DEFAULT_SETTINGS,
  FAILS_BEFORE_SKIP,
  miniGameInit,
  miniGameSpecs,
  newSave,
  skipOffered,
} from './contracts';

describe('contracts', () => {
  it('newSave is versioned and starts at chapter 1, step 0', () => {
    const save = newSave();
    expect(SAVE_VERSION).toBe(2);
    expect(save.version).toBe(SAVE_VERSION);
    expect(save.chapterId).toBe('ch01-she-said-yes');
    expect(save.stepIndex).toBe(0);
    expect(save.completedChapters).toEqual([]);
    expect(save.ending).toBeNull();
    expect(save.settings).toEqual(DEFAULT_SETTINGS);
  });

  it('high contrast is off by default', () => {
    expect(DEFAULT_SETTINGS.highContrast).toBe(false);
  });

  it('plain font is off by default', () => {
    expect(DEFAULT_SETTINGS.plainFont).toBe(false);
  });

  it('newSave keeps given settings', () => {
    const settings = { ...DEFAULT_SETTINGS, reducedMotion: true };
    expect(newSave(settings).settings.reducedMotion).toBe(true);
  });

  it('offers a skip after 2 failed attempts', () => {
    expect(FAILS_BEFORE_SKIP).toBe(2);
    expect(skipOffered(0)).toBe(false);
    expect(skipOffered(1)).toBe(false);
    expect(skipOffered(2)).toBe(true);
  });

  it('a broken attempt count fails safe and offers the skip', () => {
    expect(skipOffered(Number.NaN)).toBe(true);
    expect(skipOffered(Number.POSITIVE_INFINITY)).toBe(true);
    expect(skipOffered(-1)).toBe(true);
    expect(skipOffered(1.5)).toBe(true);
    expect(skipOffered(Number.NEGATIVE_INFINITY)).toBe(true);
  });

  it('skipOffered rounds fractions up and treats zero like zero', () => {
    expect(skipOffered(0.5)).toBe(false);
    expect(skipOffered(1)).toBe(false);
    expect(skipOffered(-0)).toBe(false);
  });

  it('miniGameInit passes chapter, spec, seed and reduced motion', () => {
    const chapter = CHAPTERS[1]!;
    const init = miniGameInit(chapter, { ...DEFAULT_SETTINGS, reducedMotion: true }, 42);
    expect(init).toEqual({
      chapterId: chapter.id,
      spec: chapter.miniGame,
      difficulty: 'normal',
      reducedMotion: true,
      seed: 42,
    });
  });

  it('has five endings, phase-transition canonical', () => {
    expect(ENDING_IDS).toHaveLength(5);
    expect(new Set(ENDING_IDS).size).toBe(5);
    expect(ENDING_IDS).toContain(DEFAULT_ENDING);
    expect(DEFAULT_ENDING).toBe('phase-transition');
  });

  it('miniGameInit picks an extra mini-game by id and throws on an unknown id', () => {
    const base = CHAPTERS[1]!;
    const extra = { ...base.miniGame, id: 'extra-one', family: 'spin-pair' as const };
    const chapter = { ...base, extraMiniGames: [extra] };
    expect(miniGameSpecs(chapter)).toEqual([base.miniGame, extra]);
    expect(miniGameSpecs(base)).toEqual([base.miniGame, ...(base.extraMiniGames ?? [])]);
    expect(miniGameInit(chapter, DEFAULT_SETTINGS, 1, 'extra-one').spec).toBe(extra);
    expect(miniGameInit(chapter, DEFAULT_SETTINGS, 1, base.miniGame.id).spec).toBe(base.miniGame);
    expect(() => miniGameInit(chapter, DEFAULT_SETTINGS, 1, 'nope')).toThrow(/nope/);
  });
});
