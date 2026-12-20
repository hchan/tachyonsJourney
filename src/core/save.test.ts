import { describe, expect, it } from 'vitest';
import { CHAPTER_IDS, ENDING_IDS, SAVE_VERSION } from '../story/types';
import { DEFAULT_SETTINGS, newSave } from './contracts';
import {
  SAVE_KEY,
  UNREADABLE_KEY,
  clearSave,
  hasProgress,
  loadSave,
  mergeProgress,
  migrate,
  sanitiseSettings,
  writeSave,
  type StorageLike,
} from './save';

function fakeStorage(initial?: string): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set(SAVE_KEY, initial);
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

const throwing: StorageLike = {
  getItem() {
    throw new Error('blocked');
  },
  setItem() {
    throw new Error('full');
  },
  removeItem() {
    throw new Error('blocked');
  },
};

describe('save', () => {
  it('fresh start when nothing is stored', () => {
    const s = loadSave(fakeStorage());
    expect(s).toEqual(newSave());
    expect(hasProgress(s)).toBe(false);
  });

  it('round-trips a mid-chapter save', () => {
    const st = fakeStorage();
    const save = {
      ...newSave(),
      chapterId: 'ch03-birth-of-gamma-ray' as const,
      stepIndex: 2,
      completedChapters: ['ch01-she-said-yes' as const],
    };
    expect(writeSave(st, save)).toBe(true);
    const loaded = loadSave(st);
    expect(loaded).toEqual(save);
    expect(hasProgress(loaded)).toBe(true);
  });

  it.each(['not json{', '[]', 'null', '42', '{"version":1,"chapterId":"nope"}', '{"version":99}'])(
    'falls back to fresh on corrupt data %s',
    (text) => {
      expect(loadSave(fakeStorage(text))).toEqual(newSave());
    },
  );

  it('repairs bad fields instead of discarding the save', () => {
    const text = JSON.stringify({
      version: 1,
      chapterId: 'ch02-lost-and-alone',
      stepIndex: -3,
      completedChapters: ['ch01-she-said-yes', 'x', 'ch01-she-said-yes'],
      ending: 'bogus',
      settings: { textSize: 'gigantic', musicOn: false },
    });
    const s = loadSave(fakeStorage(text));
    expect(s.chapterId).toBe('ch02-lost-and-alone');
    expect(s.stepIndex).toBe(0);
    expect(s.completedChapters).toEqual(['ch01-she-said-yes']);
    expect(s.ending).toBeNull();
    expect(s.settings).toEqual({
      reducedMotion: false,
      textSize: 'normal',
      soundOn: false,
      musicOn: true,
      effectsOn: true,
      volume: 0.8,
      highContrast: false,
      plainFont: false,
    });
  });

  it('migrates the v0 fixture to the current version', () => {
    const v0 = {
      version: 0,
      chapter: 'ch04-escape-into-the-vacuum',
      step: 1,
      done: ['ch01-she-said-yes', 'ch02-lost-and-alone', 'ch03-birth-of-gamma-ray'],
    };
    const s = loadSave(fakeStorage(JSON.stringify(v0)));
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.chapterId).toBe('ch04-escape-into-the-vacuum');
    expect(s.stepIndex).toBe(1);
    expect(s.completedChapters).toHaveLength(3);
    expect(migrate({ version: 0, chapter: 'bad' })).toBeNull();
    expect(migrate('x')).toBeNull();
  });

  it('never throws when storage is blocked', () => {
    expect(loadSave(throwing)).toEqual(newSave());
    expect(writeSave(throwing, newSave())).toBe(false);
    expect(clearSave(throwing)).toBe(false);
  });

  it('clears the save', () => {
    const st = fakeStorage();
    writeSave(st, newSave());
    expect(clearSave(st)).toBe(true);
    expect(st.data.size).toBe(0);
  });

  it('clearSave also removes the unreadable-save backup', () => {
    const st = fakeStorage();
    writeSave(st, newSave());
    st.setItem(UNREADABLE_KEY, 'old broken save');
    expect(clearSave(st)).toBe(true);
    expect(st.getItem(UNREADABLE_KEY)).toBeNull();
    expect(st.data.size).toBe(0);
  });

  it('keeps the max text size through sanitiseSettings and migrate', () => {
    expect(sanitiseSettings({ textSize: 'max' }).textSize).toBe('max');
    const s = migrate({
      version: 2,
      chapterId: 'ch01-she-said-yes',
      stepIndex: 0,
      completedChapters: [],
      ending: null,
      settings: { textSize: 'max' },
    });
    expect(s?.settings.textSize).toBe('max');
  });

  it('a v1 save without highContrast loads with it false and progress intact', () => {
    const stored = JSON.stringify({
      version: 1,
      chapterId: 'ch01-she-said-yes',
      stepIndex: 3,
      completedChapters: [],
      ending: null,
      settings: { reducedMotion: true, textSize: 'large', musicOn: false },
    });
    const s = loadSave(fakeStorage(stored));
    expect(s.stepIndex).toBe(3);
    expect(s.settings).toEqual({
      reducedMotion: true,
      textSize: 'large',
      soundOn: false,
      musicOn: true,
      effectsOn: true,
      volume: 0.8,
      highContrast: false,
      plainFont: false,
    });
  });

  it('a non-boolean highContrast loads as false', () => {
    const base = newSave();
    const stored = JSON.stringify({ ...base, settings: { ...base.settings, highContrast: 'yes' } });
    expect(loadSave(fakeStorage(stored)).settings.highContrast).toBe(false);
  });

  it('a save without plainFont loads with it false', () => {
    const base = newSave();
    const stored = JSON.stringify({ ...base, settings: { ...base.settings, plainFont: undefined } });
    expect(loadSave(fakeStorage(stored)).settings.plainFont).toBe(false);
  });

  it('a non-boolean plainFont loads as false', () => {
    const base = newSave();
    const stored = JSON.stringify({ ...base, settings: { ...base.settings, plainFont: 'yes' } });
    expect(loadSave(fakeStorage(stored)).settings.plainFont).toBe(false);
  });

  it('plainFont true round-trips', () => {
    const storage = fakeStorage();
    const base = newSave();
    writeSave(storage, { ...base, settings: { ...base.settings, plainFont: true } });
    expect(loadSave(storage).settings.plainFont).toBe(true);
  });

  it('highContrast true round-trips', () => {
    const storage = fakeStorage();
    const base = newSave();
    writeSave(storage, { ...base, settings: { ...base.settings, highContrast: true } });
    expect(loadSave(storage).settings.highContrast).toBe(true);
  });

  it('an old save with musicOn:true keeps all sound on', () => {
    expect(sanitiseSettings({ musicOn: true })).toEqual(DEFAULT_SETTINGS);
  });

  it('a new save with soundOn present keeps musicOn:false as music only', () => {
    const s = sanitiseSettings({ soundOn: true, musicOn: false, effectsOn: true, volume: 0.5 });
    expect(s).toMatchObject({ soundOn: true, musicOn: false, effectsOn: true, volume: 0.5 });
  });

  it('bad sound values fall back to defaults and volume is clamped', () => {
    const s = sanitiseSettings({ soundOn: 'x', musicOn: 1, effectsOn: null, volume: 'loud' });
    expect(s).toEqual(DEFAULT_SETTINGS);
    expect(sanitiseSettings({ volume: 7 }).volume).toBe(1);
    expect(sanitiseSettings({ volume: -2 }).volume).toBe(0);
    expect(sanitiseSettings({ volume: NaN }).volume).toBe(DEFAULT_SETTINGS.volume);
  });
});

describe('save v2: endingsFound (T-0445)', () => {
  const base = {
    chapterId: 'ch12-you-found-me',
    stepIndex: 0,
    completedChapters: [],
    settings: {},
  };

  it('a v1 save with an ending loads with that ending marked found and still opens the ending', () => {
    const s = loadSave(fakeStorage(JSON.stringify({ ...base, version: 1, ending: 'big-freeze' })));
    expect(s.version).toBe(2);
    expect(s.ending).toBe('big-freeze');
    expect(s.endingsFound).toEqual(['big-freeze']);
  });

  it('a v1 save without an ending, and a v0 save, load with none found', () => {
    expect(
      loadSave(fakeStorage(JSON.stringify({ ...base, version: 1, ending: null }))).endingsFound,
    ).toEqual([]);
    const v0 = { version: 0, chapter: 'ch02-lost-and-alone', step: 1, done: [] };
    expect(loadSave(fakeStorage(JSON.stringify(v0))).endingsFound).toEqual([]);
  });

  it('a v2 save keeps a sanitised list in ending order and adds the current ending', () => {
    const raw = {
      ...base,
      version: 2,
      ending: 'no-end',
      endingsFound: ['big-rip', 'x', 'big-rip', 'big-freeze'],
    };
    expect(loadSave(fakeStorage(JSON.stringify(raw))).endingsFound).toEqual([
      'big-freeze',
      'big-rip',
      'no-end',
    ]);
    expect(
      loadSave(fakeStorage(JSON.stringify({ ...raw, endingsFound: 'bad', ending: null })))
        .endingsFound,
    ).toEqual([]);
  });

  it('round-trips and counts as progress', () => {
    const st = fakeStorage();
    const save = { ...newSave(), endingsFound: ['big-rip' as const] };
    writeSave(st, save);
    expect(loadSave(st)).toEqual(save);
    expect(hasProgress(save)).toBe(true);
  });
});

describe('v1 save in chapter 12 (T-0445)', () => {
  const v1 = (ending: string | null, chapterId = 'ch12-you-found-me') =>
    JSON.stringify({
      version: 1,
      chapterId,
      stepIndex: 4,
      completedChapters: [],
      ending,
      settings: {},
    });

  it('an unfinished one restarts at step 0 so Continue opens the choice', () => {
    expect(loadSave(fakeStorage(v1(null))).stepIndex).toBe(0);
  });
  it('keeps its step in other chapters and when an ending is set', () => {
    expect(loadSave(fakeStorage(v1(null, 'ch11-war-within-the-universe'))).stepIndex).toBe(4);
    expect(loadSave(fakeStorage(v1('big-rip'))).stepIndex).toBe(4);
  });
});

describe('unreadable save backup (T-0790)', () => {
  it('keeps bad JSON in the backup key after loading then writing', () => {
    const st = fakeStorage('{not json');
    writeSave(st, loadSave(st));
    expect(st.data.get('tachyons-journey.save.unreadable')).toBe('{not json');
    expect(st.data.get(SAVE_KEY)).not.toBe('{not json');
  });

  it('keeps a future-version save the same way', () => {
    const text = JSON.stringify({ version: 99 });
    const st = fakeStorage(text);
    writeSave(st, loadSave(st));
    expect(st.data.get(UNREADABLE_KEY)).toBe(text);
  });

  it('writes no backup for a missing or readable save', () => {
    const st = fakeStorage();
    writeSave(st, loadSave(st));
    expect(st.data.has(UNREADABLE_KEY)).toBe(false);
    expect(loadSave(st)).toEqual(newSave());
    expect(st.data.has(UNREADABLE_KEY)).toBe(false);
  });

  it('keeps the first backup when a later unreadable load has different text', () => {
    const st = fakeStorage('{first broken');
    loadSave(st);
    st.setItem(SAVE_KEY, '{second broken');
    expect(loadSave(st)).toEqual(newSave());
    expect(st.data.get(UNREADABLE_KEY)).toBe('{first broken');
  });

  it('still returns a fresh save when the backup write throws', () => {
    const st = fakeStorage('{not json');
    const failing: StorageLike = {
      ...st,
      setItem() {
        throw new Error('full');
      },
    };
    expect(loadSave(failing)).toEqual(newSave());
  });
});

describe('unreadable save keeps settings (T-0979)', () => {
  it('keeps settings but no progress from a future version', () => {
    const text = JSON.stringify({
      version: 99,
      chapterId: 'ch02-lost-and-alone',
      completedChapters: ['ch01-big-bang'],
      settings: { reducedMotion: true, textSize: 'huge' },
    });
    const st = fakeStorage(text);
    const s = loadSave(st);
    expect(s.settings.reducedMotion).toBe(true);
    expect(s.settings.textSize).toBe('huge');
    expect(s).toEqual(newSave(s.settings));
    expect(st.data.get(UNREADABLE_KEY)).toBe(text);
  });

  it('gives defaults for unparseable text, with a backup', () => {
    const st = fakeStorage('{not json');
    expect(loadSave(st)).toEqual(newSave());
    expect(st.data.get(UNREADABLE_KEY)).toBe('{not json');
  });

  it('sanitises odd settings from a future version and writes the backup', () => {
    const text = JSON.stringify({
      version: 99,
      settings: { reducedMotion: 'yes', volume: 99, textSize: 'giant', evil: 1 },
    });
    const st = fakeStorage(text);
    const s = loadSave(st);
    expect(s.settings).toEqual({ ...DEFAULT_SETTINGS, volume: 1 });
    expect('evil' in s.settings).toBe(false);
    expect(st.data.get(UNREADABLE_KEY)).toBe(text);
  });

  it.each([null, []])('gives a fresh save when settings is %j', (settings) => {
    const st = fakeStorage(JSON.stringify({ version: 99, settings }));
    expect(loadSave(st)).toEqual(newSave());
  });

  it('keeps finished chapters and endings when the saved chapter id is unknown', () => {
    const text = JSON.stringify({
      version: SAVE_VERSION,
      chapterId: 'ch99-gone',
      stepIndex: 5,
      completedChapters: ['ch01-she-said-yes', 'ch02-lost-and-alone'],
      endingsFound: [ENDING_IDS[0]],
      settings: { reducedMotion: true },
    });
    const s = loadSave(fakeStorage(text));
    expect(s.completedChapters).toEqual(['ch01-she-said-yes', 'ch02-lost-and-alone']);
    expect(s.endingsFound).toEqual([ENDING_IDS[0]]);
    expect(s.chapterId).toBe('ch03-birth-of-gamma-ray');
    expect(s.stepIndex).toBe(0);
    expect(s.settings.reducedMotion).toBe(true);
  });

  it('keeps the ending when a v2 save has an unknown chapter id (T-1170)', () => {
    const text = JSON.stringify({
      version: SAVE_VERSION,
      chapterId: 'ch99-gone',
      stepIndex: 3,
      completedChapters: ['ch01-she-said-yes'],
      ending: 'big-freeze',
      settings: {},
    });
    const s = loadSave(fakeStorage(text));
    expect(s.ending).toBe('big-freeze');
    expect(s.endingsFound).toContain('big-freeze');
    expect(s.stepIndex).toBe(0);
  });

  it('gives a fresh save and a backup for a v1 save with an unknown chapter id (T-1170)', () => {
    const text = JSON.stringify({
      version: 1,
      chapterId: 'ch99-gone',
      stepIndex: 2,
      completedChapters: [],
      ending: null,
      settings: { reducedMotion: true },
    });
    const st = fakeStorage(text);
    const s = loadSave(st);
    expect(s).toEqual(newSave(s.settings));
    expect(s.settings.reducedMotion).toBe(true);
    expect(st.data.get(UNREADABLE_KEY)).toBe(text);
  });

  it('resumes an all-finished, unknown-chapter, no-ending save at the fate choice of the last chapter (T-1172)', () => {
    // Intended resume (T-1172): the last chapter at step 0. Chapter 12 opens with the
    // 'ending-fate' choice, so the player lands on the way to the ending, not on a replay.
    // A save cannot name the Ending scene without recording an ending as found, so the
    // save stays unchanged; Director.begin's T-0903 repair covers a registry that lacks the id.
    const text = JSON.stringify({
      version: SAVE_VERSION,
      chapterId: 'ch99-gone',
      stepIndex: 4,
      completedChapters: [...CHAPTER_IDS],
      ending: null,
      settings: {},
    });
    const s = loadSave(fakeStorage(text));
    expect(s.chapterId).toBe(CHAPTER_IDS[CHAPTER_IDS.length - 1]);
    expect(s.stepIndex).toBe(0);
    expect(s.ending).toBeNull();
    expect(s.completedChapters).toEqual([...CHAPTER_IDS]);
  });
});

describe('hasProgress branches (T-1224)', () => {
  it('is false for a fresh save', () => {
    expect(hasProgress(newSave())).toBe(false);
  });

  it('is true with only an ending set', () => {
    expect(hasProgress({ ...newSave(), ending: ENDING_IDS[0] })).toBe(true);
  });

  it('is true with only endingsFound set', () => {
    expect(hasProgress({ ...newSave(), endingsFound: [ENDING_IDS[0]] })).toBe(true);
  });

  it('is true with only completedChapters set', () => {
    expect(hasProgress({ ...newSave(), completedChapters: [CHAPTER_IDS[0]] })).toBe(true);
  });
});

describe('sanitiseSettings built-in names (T-1470)', () => {
  it.each(['toString', 'constructor', '__proto__', 'hasOwnProperty'])(
    'rejects %s as textSize',
    (name) => {
      expect(sanitiseSettings({ textSize: name }).textSize).toBe(DEFAULT_SETTINGS.textSize);
    },
  );
});

describe('mergeProgress (T-1621)', () => {
  const c1 = CHAPTER_IDS[0]!;
  const c2 = CHAPTER_IDS[1]!;
  const c3 = CHAPTER_IDS[2]!;
  const base = newSave();
  const a = {
    ...base,
    chapterId: c2,
    stepIndex: 3,
    completedChapters: [c1],
    endingsFound: [ENDING_IDS[1]!],
  };
  const b = {
    ...base,
    chapterId: c3,
    stepIndex: 0,
    completedChapters: [c2],
    endingsFound: [ENDING_IDS[0]!],
    settings: { ...DEFAULT_SETTINGS, volume: 0.1 },
  };

  it('unions chapters and endings in registry order', () => {
    const m = mergeProgress(a, b);
    expect(m.completedChapters).toEqual([c1, c2]);
    expect(m.endingsFound).toEqual([ENDING_IDS[0], ENDING_IDS[1]]);
  });

  it('the further position wins, in either direction', () => {
    expect(mergeProgress(a, b).chapterId).toBe(c3);
    expect(mergeProgress(b, a).chapterId).toBe(c3);
    const sameChapter = { ...a, stepIndex: 5 };
    expect(mergeProgress(sameChapter, a).stepIndex).toBe(5);
    expect(mergeProgress(a, sameChapter).stepIndex).toBe(5);
  });

  it('settings come from mine', () => {
    expect(mergeProgress(a, b).settings.volume).toBe(0.1);
    expect(mergeProgress(b, a).settings).toEqual(a.settings);
  });

  it('keepMyPosition skips the position rule only', () => {
    const m = mergeProgress(b, a, true);
    expect([m.chapterId, m.stepIndex]).toEqual([c2, 3]);
    expect(m.completedChapters).toEqual([c1, c2]);
  });

  it('a finished run beats any position, in either argument order', () => {
    const E = ENDING_IDS[0]!;
    const finished = { ...b, ending: E };
    const m = mergeProgress(finished, a);
    expect([m.ending, m.chapterId, m.stepIndex]).toEqual([E, b.chapterId, b.stepIndex]);
    // Settings are the one field that follows `mine`, so compare without them.
    const { settings: ignoredA, ...rest } = mergeProgress(a, finished);
    const { settings: ignoredB, ...restM } = m;
    void ignoredA;
    void ignoredB;
    expect(rest).toEqual(restM);
  });

  it('keepMyPosition: the disk ending does not overwrite my null ending', () => {
    const m = mergeProgress({ ...b, ending: ENDING_IDS[0]! }, a, true);
    expect(m.ending).toBeNull();
  });

  it('when both saves are finished, the further chapter and its ending win, in either order', () => {
    const E1 = ENDING_IDS[0]!;
    const E2 = ENDING_IDS[1]!;
    const far = { ...base, chapterId: c3, stepIndex: 0, ending: E1 };
    const near = { ...base, chapterId: c2, stepIndex: 0, ending: E2 };
    expect(mergeProgress(far, near).ending).toBe(E1);
    expect(mergeProgress(near, far).ending).toBe(E1);
  });

  it('when both saves are finished at the same position, mine keeps its ending', () => {
    const disk = { ...base, chapterId: c3, stepIndex: 2, ending: ENDING_IDS[0]! };
    const mine = { ...base, chapterId: c3, stepIndex: 2, ending: ENDING_IDS[1]! };
    expect(mergeProgress(disk, mine).ending).toBe(ENDING_IDS[1]);
  });

  it('is idempotent', () => {
    expect(mergeProgress(a, a)).toEqual(a);
    expect(mergeProgress(b, b)).toEqual(b);
  });
});
