import { describe, expect, it } from 'vitest';
import { DEFAULT_ENDING, SAVE_VERSION } from '../story/types';
import { DEFAULT_SETTINGS } from './contracts';
import { migrate } from './save';

const CH12 = 'ch12-you-found-me';

describe('migrate: non-record and version inputs', () => {
  it('gives null for null, arrays and strings', () => {
    expect(migrate(null)).toBeNull();
    expect(migrate([])).toBeNull();
    expect(migrate([{ version: SAVE_VERSION }])).toBeNull();
    expect(migrate('{"version":2}')).toBeNull();
    expect(migrate(undefined)).toBeNull();
    expect(migrate(7)).toBeNull();
  });

  it('gives null for string, missing, future or odd versions', () => {
    for (const version of ['2', '0', '1', 3, 99, -1, 1.5, Number.NaN, null]) {
      expect(migrate({ version, chapterId: CH12, stepIndex: 1 })).toBeNull();
    }
    expect(migrate({ chapterId: CH12, stepIndex: 1 })).toBeNull();
  });
});

describe('migrate: stepIndex sanitising', () => {
  const cur = (stepIndex: unknown) =>
    migrate({ version: SAVE_VERSION, chapterId: CH12, stepIndex });

  it('turns float, NaN, string, negative and missing stepIndex into 0', () => {
    for (const s of [1.5, Number.NaN, Infinity, '3', -2, null, undefined]) {
      expect(cur(s)?.stepIndex).toBe(0);
    }
  });

  it('keeps a whole non-negative stepIndex', () => {
    expect(cur(4)?.stepIndex).toBe(4);
  });
});

describe('migrate: v0', () => {
  it('maps chapter, step and done', () => {
    const s = migrate({ version: 0, chapter: CH12, step: 3, done: [CH12] });
    expect(s).toMatchObject({
      version: SAVE_VERSION,
      chapterId: CH12,
      stepIndex: 3,
      completedChapters: [CH12],
      ending: null,
      endingsFound: [],
    });
  });

  it('survives wrong field types: bad chapter gives null, bad step/done/settings fall back', () => {
    expect(migrate({ version: 0, chapter: 5, step: 1, done: [] })).toBeNull();
    expect(migrate({ version: 0, step: 1 })).toBeNull();
    const s = migrate({ version: 0, chapter: CH12, step: '2', done: 'nope', settings: 'x' });
    expect(s?.stepIndex).toBe(0);
    expect(s?.completedChapters).toEqual([]);
    expect(s?.settings).toEqual(DEFAULT_SETTINGS);
  });

  it('ignores any ending field', () => {
    const s = migrate({ version: 0, chapter: CH12, step: 3, done: [], ending: DEFAULT_ENDING });
    expect(s?.ending).toBeNull();
    expect(s?.endingsFound).toEqual([]);
    expect(s?.stepIndex).toBe(3);
  });
});

describe('migrate: chapter 12 and endings', () => {
  it('v1 chapter 12 with an ending keeps a nonzero step and records the ending', () => {
    const s = migrate({
      version: 1,
      chapterId: CH12,
      stepIndex: 5,
      completedChapters: [],
      ending: DEFAULT_ENDING,
    });
    expect(s?.stepIndex).toBe(5);
    expect(s?.ending).toBe(DEFAULT_ENDING);
    expect(s?.endingsFound).toEqual([DEFAULT_ENDING]);
  });

  it('v1 chapter 12 without an ending restarts at step 0', () => {
    const s = migrate({
      version: 1,
      chapterId: CH12,
      stepIndex: 5,
      completedChapters: [],
      ending: null,
    });
    expect(s?.stepIndex).toBe(0);
  });

  it('v2 chapter 12 with an ending keeps a nonzero step', () => {
    const s = migrate({
      version: SAVE_VERSION,
      chapterId: CH12,
      stepIndex: 5,
      completedChapters: [],
      ending: DEFAULT_ENDING,
      endingsFound: [DEFAULT_ENDING],
    });
    expect(s?.stepIndex).toBe(5);
  });

  it('v2 chapter 12 without an ending also keeps its step (no restart)', () => {
    const s = migrate({
      version: SAVE_VERSION,
      chapterId: CH12,
      stepIndex: 5,
      completedChapters: [],
      ending: null,
      endingsFound: [],
    });
    expect(s?.stepIndex).toBe(5);
  });
});

describe('migrate: purity', () => {
  it('does not mutate its input', () => {
    const inputs = [
      { version: 0, chapter: CH12, step: 3, done: [CH12, CH12], settings: { volume: 5 } },
      {
        version: 1,
        chapterId: CH12,
        stepIndex: 5,
        completedChapters: [CH12],
        ending: null,
        settings: {},
      },
      {
        version: SAVE_VERSION,
        chapterId: CH12,
        stepIndex: 5,
        completedChapters: [CH12, CH12],
        ending: DEFAULT_ENDING,
        endingsFound: [DEFAULT_ENDING],
        settings: { volume: 5, musicOn: false },
      },
    ];
    for (const input of inputs) {
      const before = structuredClone(input);
      migrate(input);
      expect(input).toEqual(before);
    }
  });
});

describe('migrate: completedChapters order', () => {
  it('sorts completedChapters into registry order', () => {
    const s = migrate({
      version: 2,
      chapterId: 'ch03-birth-of-gamma-ray',
      completedChapters: ['ch02-lost-and-alone', 'ch01-she-said-yes'],
    });
    expect(s?.completedChapters).toEqual(['ch01-she-said-yes', 'ch02-lost-and-alone']);
  });
});
