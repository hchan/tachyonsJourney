import { describe, expect, it } from 'vitest';
import { writeSave, type StorageLike } from '../core/save';
import { newSave } from '../core/contracts';
import { ch01 } from '../story/chapters/ch01-she-said-yes';
import type { Chapter } from '../story/types';
import { Director, type SceneRunner, type StepSceneData } from './Director';
import { SceneKey } from './scenes/keys';

function memoryStorage(): StorageLike & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

interface Call {
  readonly op: 'start' | 'stop' | 'pause' | 'resume';
  readonly key: SceneKey;
  readonly data?: object;
}

function fakeRunner(): SceneRunner & { calls: Call[]; last(): Call } {
  const calls: Call[] = [];
  return {
    calls,
    start: (key, data) => void calls.push({ op: 'start', key, data }),
    stop: (key) => void calls.push({ op: 'stop', key }),
    pause: (key) => void calls.push({ op: 'pause', key }),
    resume: (key) => void calls.push({ op: 'resume', key }),
    last() {
      const starts = calls.filter((c) => c.op === 'start');
      const c = starts[starts.length - 1];
      if (c === undefined) throw new Error('no scene started');
      return c;
    },
  };
}

const BONUS_ID = ch01.extraMiniGames![0]!.id;
const bonus = ch01.extraMiniGames![0]!;

/** A small made-up chapter that offers a bonus game and has one story step. */
function chapterWith(over: Partial<Chapter>): Chapter {
  return {
    ...ch01,
    status: 'approved',
    steps: [ch01.steps[0]!],
    extraMiniGames: [bonus],
    ...over,
  };
}

function completedSave(chapter: Chapter) {
  return { ...newSave(), completedChapters: [chapter.id] };
}

function directorFor(chapter: Chapter, runner: SceneRunner) {
  const storage = memoryStorage();
  writeSave(storage, completedSave(chapter));
  return new Director([chapter], runner, storage);
}

describe('Director guards', () => {
  it('playBonus control: a completed normal chapter plays the bonus', () => {
    const runner = fakeRunner();
    expect(directorFor(chapterWith({}), runner).playBonus(BONUS_ID)).toBe(true);
    expect(runner.calls.filter((c) => c.op === 'start')).toHaveLength(1);
  });

  it('playBonus refuses a placeholder chapter and starts no scene', () => {
    const runner = fakeRunner();
    const director = directorFor(chapterWith({ status: 'placeholder' }), runner);
    expect(director.playBonus(BONUS_ID)).toBe(false);
    expect(runner.calls).toHaveLength(0);
  });

  it('playBonus refuses when a normal step already plays that id', () => {
    const runner = fakeRunner();
    const chapter = chapterWith({
      steps: [{ kind: 'minigame', miniGameId: BONUS_ID }],
    });
    expect(directorFor(chapter, runner).playBonus(BONUS_ID)).toBe(false);
    expect(runner.calls).toHaveLength(0);
  });

  it('tryAnotherEnding is false at the ending when no chapter has a choice step', () => {
    const runner = fakeRunner();
    const chapter = chapterWith({ extraMiniGames: undefined });
    const director = new Director([chapter], runner, memoryStorage());
    director.begin();
    for (let i = 0; i < 50 && runner.last().key !== SceneKey.Ending; i++) {
      (runner.last().data as StepSceneData).onDone();
    }
    expect(runner.last().key).toBe(SceneKey.Ending);
    const before = runner.calls.length;
    expect(director.tryAnotherEnding()).toBe(false);
    expect(runner.calls).toHaveLength(before);
  });

  it('eraseSave is false when clearing works but the save write throws', () => {
    const storage = memoryStorage();
    const director = new Director([ch01], fakeRunner(), {
      ...storage,
      getItem: storage.getItem,
      removeItem: storage.removeItem,
      setItem: () => {
        throw new Error('blocked');
      },
    });
    expect(director.eraseSave()).toBe(false);
  });

  it('eraseSave is false when the save write works but clearing throws', () => {
    const storage = memoryStorage();
    const director = new Director([ch01], fakeRunner(), {
      getItem: storage.getItem,
      setItem: storage.setItem,
      removeItem: () => {
        throw new Error('blocked');
      },
    });
    expect(director.eraseSave()).toBe(false);
  });
});
