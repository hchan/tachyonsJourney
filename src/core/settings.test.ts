import { describe, expect, it } from 'vitest';
import type { Settings } from '../story/types';
import { DEFAULT_SETTINGS, newSave } from './contracts';
import { TEXT_SCALE, effectsAllowed, isMuted, musicAllowed, resolveReducedMotion, textScale, updateSettings } from './settings';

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
    expect(textScale('max')).toBe(2);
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

describe('sound settings', () => {
  it('has the documented defaults', () => {
    expect(DEFAULT_SETTINGS).toMatchObject({ soundOn: true, musicOn: true, effectsOn: true, volume: 0.8 });
  });

  it('isMuted is the negation of soundOn', () => {
    expect(isMuted({ ...DEFAULT_SETTINGS, soundOn: false })).toBe(true);
    expect(isMuted({ ...DEFAULT_SETTINGS, musicOn: false })).toBe(false);
    expect(isMuted(DEFAULT_SETTINGS)).toBe(false);
  });

  it('music and effects are only allowed while sound is on', () => {
    const off = { ...DEFAULT_SETTINGS, soundOn: false };
    expect(musicAllowed(off)).toBe(false);
    expect(effectsAllowed(off)).toBe(false);
    expect(musicAllowed({ ...DEFAULT_SETTINGS, musicOn: false })).toBe(false);
    expect(effectsAllowed({ ...DEFAULT_SETTINGS, musicOn: false })).toBe(true);
    expect(effectsAllowed({ ...DEFAULT_SETTINGS, effectsOn: false })).toBe(false);
    expect(musicAllowed(DEFAULT_SETTINGS)).toBe(true);
  });

  it('updateSettings keeps the previous volume when the patch is out of range', () => {
    const save = newSave();
    expect(updateSettings(save, { volume: 0.3 }).settings.volume).toBe(0.3);
    expect(updateSettings(save, { volume: 5 }).settings.volume).toBe(0.8);
    expect(updateSettings(save, { soundOn: false }).settings.soundOn).toBe(false);
  });

  it.each([1.5, -0.2, Number.NaN])('updateSettings keeps the previous volume for %s (load clamps, update rejects)', (bad) => {
    const save = { ...newSave(), settings: { ...DEFAULT_SETTINGS, volume: 0.4 } };
    const out = updateSettings(save, { volume: bad });
    expect(out.settings.volume).toBe(0.4);
    expect(out.settings).toEqual(save.settings);
    expect(updateSettings(newSave(), { volume: bad }).settings.volume).toBe(DEFAULT_SETTINGS.volume);
  });

  it('merges plainFont and leaves the original save alone', () => {
    const save = newSave();
    const next = updateSettings(save, { plainFont: true });
    expect(next.settings.plainFont).toBe(true);
    expect(save.settings.plainFont).toBe(false);
  });

  describe('bad patch values from non-default settings', () => {
    const start: Settings = {
      ...DEFAULT_SETTINGS,
      reducedMotion: !DEFAULT_SETTINGS.reducedMotion,
      soundOn: !DEFAULT_SETTINGS.soundOn,
      musicOn: !DEFAULT_SETTINGS.musicOn,
      effectsOn: !DEFAULT_SETTINGS.effectsOn,
      highContrast: !DEFAULT_SETTINGS.highContrast,
      plainFont: !DEFAULT_SETTINGS.plainFont,
      volume: 0.35,
    };
    const boolKeys = ['reducedMotion', 'soundOn', 'musicOn', 'effectsOn', 'highContrast', 'plainFont'] as const;

    for (const key of boolKeys) {
      for (const bad of [Number.NaN, -0.1, 'true', 1]) {
        it(`${key} keeps its previous value for ${String(bad)}`, () => {
          const save = { ...newSave(), settings: { ...start } };
          const out = updateSettings(save, { [key]: bad } as unknown as Partial<Settings>);
          expect(out.settings[key]).toBe(start[key]);
          expect(out.settings).toEqual(start);
        });
      }
    }

    for (const bad of [Number.NaN, -0.1, 'true', 2]) {
      it(`volume keeps its previous value for ${String(bad)}`, () => {
        const save = { ...newSave(), settings: { ...start } };
        const out = updateSettings(save, { volume: bad } as unknown as Partial<Settings>);
        expect(out.settings.volume).toBe(0.35);
        expect(out.settings).toEqual(start);
      });
    }

    it('an unknown key never appears and the input save is not mutated', () => {
      const save = { ...newSave(), settings: { ...start } };
      const before = JSON.stringify(save);
      const out = updateSettings(save, { bogus: 1, volume: 0.5 } as unknown as Partial<Settings>);
      expect(Object.keys(out.settings).sort()).toEqual(Object.keys(start).sort());
      expect('bogus' in out.settings).toBe(false);
      expect(out.settings.volume).toBe(0.5);
      expect(JSON.stringify(save)).toBe(before);
    });
  });
});

describe('updateSettings built-in names (T-1470)', () => {
  it.each(['toString', 'constructor', '__proto__'])('keeps the previous size for %s', (name) => {
    const save = updateSettings(newSave(), { textSize: 'large' });
    const next = updateSettings(save, { textSize: name } as unknown as Partial<Settings>);
    expect(next.settings.textSize).toBe('large');
  });
});
