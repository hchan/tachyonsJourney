import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../story/chapters';
import type { Chapter, ChapterId, MiniGameResult, SaveState } from '../story/types';
import { newSave } from './contracts';
import { current, next } from './progression';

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

  it('a fixed run over a fixed registry gives a fixed trail (snapshot)', () => {
    const steps = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ kind: 'story' as const, beatId: `b${i}` }));
    const reg: Chapter[] = [2, 3, 1].map((n, i) => ({
      ...(CHAPTERS[i] as Chapter),
      steps: steps(n),
    }));
    let save: SaveState = newSave();
    const r = prng(7);
    const trail: string[] = [];
    for (let n = 0; n < 8; n++) {
      save = next(reg, save, outcome(r, save)).save;
      const idx = reg.findIndex((c) => c.id === save.chapterId);
      trail.push(`${idx}:${save.stepIndex}${save.ending === null ? '' : ':end'}`);
    }
    expect(trail).toEqual(['0:1', '1:0', '1:1', '1:2', '2:0', '2:0:end', '2:0:end', '2:0:end']);
  });

  it('an unknown chapter id resumes at the first unfinished chapter, step 0 (gaps included)', () => {
    for (let seed = 200; seed < 260; seed++) {
      const r = prng(seed);
      const base = randomSave(r, false);
      // Punch random gaps into the finished list.
      const completed = CHAPTERS.filter(() => r() < 0.5).map((c) => c.id);
      const save: SaveState = { ...base, completedChapters: completed };
      const open = CHAPTERS.find((c) => !completed.includes(c.id));
      const expected = open ?? CHAPTERS[CHAPTERS.length - 1];
      const here = current(CHAPTERS, save);
      expect(here).toMatchObject({ kind: 'step', chapterId: expected?.id, stepIndex: 0 });
      const res = next(CHAPTERS, save, outcome(r, save));
      const after = res.save;
      if (expected !== undefined && expected.steps.length > 1) {
        expect(after.chapterId).toBe(expected.id);
        expect(after.stepIndex).toBe(1);
      }
      for (const id of completed) expect(after.completedChapters).toContain(id);
    }
  });

  it('an unknown chapter id with a finished prefix resumes exactly at the next chapter', () => {
    for (let k = 1; k < CHAPTERS.length; k++) {
      const save: SaveState = {
        ...newSave(),
        chapterId: 'no-such-chapter' as ChapterId,
        stepIndex: 3,
        completedChapters: CHAPTERS.slice(0, k).map((c) => c.id),
      };
      expect(current(CHAPTERS, save)).toMatchObject({
        kind: 'step',
        chapterId: chapterIdAt(k),
        stepIndex: 0,
      });
    }
  });
});
