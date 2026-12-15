import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../story/chapters';
import type { ChapterId, MiniGameResult, SaveState } from '../story/types';
import { newSave } from './contracts';
import { next } from './progression';

/** Tiny deterministic PRNG (mulberry32); no Math.random. */
function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pickInt = (r: () => number, n: number): number => Math.floor(r() * n);

function chapterIdAt(i: number): ChapterId {
  const c = CHAPTERS[i];
  if (c === undefined) throw new Error(`no chapter ${i}`);
  return c.id;
}

function outcome(r: () => number, save: SaveState): MiniGameResult {
  const won = r() < 0.5;
  return {
    chapterId: save.chapterId,
    miniGameId: 'x',
    outcome: won ? 'won' : 'skipped',
    failedAttempts: won ? 0 : 2,
  };
}

/** Linear position of a save; larger is later. Steps are far fewer than 1000. */
function position(save: SaveState): number {
  const i = CHAPTERS.findIndex((c) => c.id === save.chapterId);
  return i * 1000 + save.stepIndex;
}

function randomSave(r: () => number, knownChapter: boolean): SaveState {
  const base = newSave();
  const idx = pickInt(r, CHAPTERS.length);
  const finished = CHAPTERS.slice(0, idx).map((c) => c.id);
  return {
    ...base,
    chapterId: knownChapter ? chapterIdAt(idx) : ('no-such-chapter' as ChapterId),
    stepIndex: pickInt(r, 6),
    completedChapters: finished,
  };
}

describe('progression never moves backwards', () => {
  it('completedChapters only grows and position never moves earlier (seeded)', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = prng(seed);
      let save = randomSave(r, true);
      for (let n = 0; n < 80; n++) {
        const before = save;
        const res = next(CHAPTERS, before, outcome(r, before));
        save = res.save;
        for (const id of before.completedChapters) {
          expect(save.completedChapters).toContain(id);
        }
        expect(save.completedChapters.length).toBeGreaterThanOrEqual(
          before.completedChapters.length,
        );
        if (before.ending === null && save.ending === null) {
          expect(position(save)).toBeGreaterThanOrEqual(position(before));
        }
      }
    }
  });

  it('an ending once set stays set', () => {
    for (let seed = 100; seed < 130; seed++) {
      const r = prng(seed);
      let save = randomSave(r, true);
      let ended: SaveState['ending'] = null;
      for (let n = 0; n < 200; n++) {
        const res = next(CHAPTERS, save, outcome(r, save));
        save = res.save;
        if (ended !== null) {
          expect(save.ending).toBe(ended);
          expect(res.progress.kind).toBe('ending');
        }
        if (save.ending !== null) ended = save.ending;
      }
      expect(ended).not.toBeNull();
    }
  });

  it('the same seed gives the same run', () => {
    const run = (seed: number): string => {
      const r = prng(seed);
      let save = randomSave(r, true);
      for (let n = 0; n < 20; n++) save = next(CHAPTERS, save, outcome(r, save)).save;
      return JSON.stringify(save);
    };
    expect(run(7)).toBe(run(7));
  });

  // Known violation (T-1226 fixes it): current() resets an unknown chapter id to
  // chapter 1, step 0 even when chapters are already finished.
  it.fails(
    'an unknown chapter id does not send a player with finished chapters back to the start',
    () => {
      for (let seed = 200; seed < 230; seed++) {
        const r = prng(seed);
        const save = randomSave(r, false);
        if (save.completedChapters.length === 0) continue;
        const res = next(CHAPTERS, save, outcome(r, save));
        const firstId = chapterIdAt(0);
        expect(res.save.chapterId === firstId && res.save.stepIndex <= 1).toBe(false);
      }
    },
  );
});
