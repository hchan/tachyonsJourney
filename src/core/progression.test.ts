import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../story/chapters';
import {
  CANONICAL_ENDING,
  type Chapter,
  type MiniGameResult,
  type SaveState,
} from '../story/types';
import { newSave } from './contracts';
import { current, next } from './progression';

const result = (outcome: 'won' | 'skipped', save: SaveState): MiniGameResult => ({
  chapterId: save.chapterId,
  miniGameId: 'x',
  outcome,
  failedAttempts: outcome === 'skipped' ? 2 : 0,
});

function ch(i: number): Chapter {
  const c = CHAPTERS[i];
  if (c === undefined) throw new Error(`no chapter ${i}`);
  return c;
}

describe('progression', () => {
  it('fresh start points at the first step of chapter 1', () => {
    const p = current(CHAPTERS, newSave());
    expect(p).toMatchObject({ kind: 'step', chapterId: ch(0).id, stepIndex: 0 });
  });

  it('resumes mid-chapter and advances one step', () => {
    const long: Chapter = {
      ...ch(0),
      steps: [
        { kind: 'story', beatId: 'a' },
        { kind: 'story', beatId: 'b' },
        { kind: 'story', beatId: 'c' },
      ],
    };
    const reg = [long, ch(1)];
    const save = { ...newSave(), stepIndex: 1 };
    expect(current(reg, save)).toMatchObject({ chapterId: long.id, stepIndex: 1 });
    const n = next(reg, save);
    expect(n.save.stepIndex).toBe(2);
    expect(n.progress).toMatchObject({ kind: 'step', chapterId: long.id, stepIndex: 2 });
  });

  it('moves to the next chapter and records completion', () => {
    const first = ch(0);
    const save = { ...newSave(), stepIndex: first.steps.length - 1 };
    const n = next(CHAPTERS, save);
    expect(n.save.chapterId).toBe(ch(1).id);
    expect(n.save.stepIndex).toBe(0);
    expect(n.save.completedChapters).toEqual([first.id]);
  });

  it('an unknown chapter id with nothing finished starts at chapter 1', () => {
    const save = { ...newSave(), chapterId: 'gone' as never, stepIndex: 5 };
    expect(current(CHAPTERS, save)).toMatchObject({ chapterId: ch(0).id, stepIndex: 0 });
  });

  it('an unknown chapter id resumes at the first unfinished chapter', () => {
    const save = {
      ...newSave(),
      chapterId: 'gone' as never,
      stepIndex: 5,
      completedChapters: [ch(0).id, ch(1).id, ch(2).id],
    };
    expect(current(CHAPTERS, save)).toMatchObject({ chapterId: ch(3).id, stepIndex: 0 });
  });

  it('an unknown chapter id with every chapter finished falls back to the last chapter, step 0', () => {
    const save = {
      ...newSave(),
      chapterId: 'gone' as never,
      stepIndex: 5,
      completedChapters: CHAPTERS.map((c) => c.id),
    };
    expect(current(CHAPTERS, save)).toMatchObject({
      kind: 'step',
      chapterId: ch(CHAPTERS.length - 1).id,
      stepIndex: 0,
    });
  });

  it('an empty registry ends, for current and next, even with an unknown id', () => {
    const save = { ...newSave(), chapterId: 'gone' as never };
    expect(current([], save)).toEqual({ kind: 'ending', ending: CANONICAL_ENDING });
    const res = next([], save);
    expect(res.progress).toEqual({ kind: 'ending', ending: CANONICAL_ENDING });
    expect(res.save.ending).toBe(CANONICAL_ENDING);
  });

  it('clamps a stale step index past the end to the next chapter', () => {
    const save = { ...newSave(), stepIndex: 999 };
    expect(current(CHAPTERS, save)).toMatchObject({ chapterId: ch(1).id, stepIndex: 0 });
  });

  it('walks every chapter to the ending, whether won or skipped', () => {
    for (const outcome of ['won', 'skipped'] as const) {
      let save = newSave();
      let seen = 0;
      let progress = current(CHAPTERS, save);
      const total = CHAPTERS.reduce((a, c) => a + c.steps.length, 0);
      while (progress.kind === 'step' && seen <= total) {
        seen++;
        const n = next(CHAPTERS, save, result(outcome, save));
        save = n.save;
        progress = n.progress;
      }
      expect(seen).toBe(total);
      expect(progress).toEqual({ kind: 'ending', ending: CANONICAL_ENDING });
      expect(save.completedChapters).toEqual(CHAPTERS.map((c) => c.id));
      expect(next(CHAPTERS, save).progress).toEqual({ kind: 'ending', ending: CANONICAL_ENDING });
    }
  });

  it('skips empty chapters and ends on an empty registry', () => {
    const empty = { ...ch(1), steps: [] };
    const reg = [ch(0), empty, ch(2)];
    const save = { ...newSave(), stepIndex: ch(0).steps.length - 1 };
    expect(next(reg, save).save.chapterId).toBe(ch(2).id);
    expect(current([], newSave()).kind).toBe('ending');
  });

  it('keeps an already chosen ending', () => {
    const save = { ...newSave(), ending: 'big-rip' as const };
    expect(next(CHAPTERS, save).progress).toEqual({ kind: 'ending', ending: 'big-rip' });
  });

  it('marks a chapter finished when a bad step index jumps over it', () => {
    const save = { ...newSave(), stepIndex: 999 };
    const n = next(CHAPTERS, save);
    expect(n.save.completedChapters).toContain(ch(0).id);
  });

  it('marks an empty chapter finished when it is skipped', () => {
    const empty = { ...ch(1), steps: [] };
    const reg = [ch(0), empty, ch(2)];
    const save = { ...newSave(), stepIndex: ch(0).steps.length - 1 };
    expect(next(reg, save).save.completedChapters).toEqual([ch(0).id, empty.id]);
  });
});
