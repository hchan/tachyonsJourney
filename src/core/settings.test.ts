import { describe, expect, it } from 'vitest';
import type { Settings } from '../story/types';
import { DEFAULT_SETTINGS, newSave } from './contracts';
import { TEXT_SCALE, isMuted, resolveReducedMotion, textScale, updateSettings } from './settings';

describe('updateSettings', () => {
  it('merges one field into a new object without mutating', () => {
    const save = newSave();
    const next = updateSettings(save, { highContrast: true });
    expect(next).not.toBe(save);
    expect(next.settings).toEqual({ ...DEFAULT_SETTINGS, highContrast: true });
    expect(save.settings.highContrast).toBe(false);
  });

  it('ignores a bad textSize', () => {
    const save = updateSettings(newSave(), { textSize: 'large' });
    const next = updateSettings(save, { textSize: 'giant' } as unknown as Partial<Settings>);
    expect(next.settings.textSize).toBe('large');
  });

  it('ignores progress keys', () => {
    const save = newSave();
    const next = updateSettings(save, { chapterId: 'ch02' } as unknown as Partial<Settings>);
    expect(next).toEqual(save);
    expect(next.chapterId).toBe(save.chapterId);
  });
});

describe('text scale', () => {
  it('maps sizes', () => {
    expect(textScale('normal')).toBe(1);
    expect(textScale('large')).toBe(1.25);
    expect(textScale('huge')).toBe(1.5);
    expect(TEXT_SCALE.huge).toBe(1.5);
  });
});

describe('resolveReducedMotion', () => {
  it.each([
    [false, false, false],
    [false, true, true],
    [true, false, true],
    [true, true, true],
  ])('setting %s, os %s -> %s', (setting, os, want) => {
    expect(resolveReducedMotion({ ...DEFAULT_SETTINGS, reducedMotion: setting }, os)).toBe(want);
  });
});

describe('isMuted', () => {
  it('is the negation of musicOn', () => {
    expect(isMuted({ ...DEFAULT_SETTINGS, musicOn: false })).toBe(true);
    expect(isMuted(DEFAULT_SETTINGS)).toBe(false);
  });
});
