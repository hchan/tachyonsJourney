import { describe, expect, it } from 'vitest';
import { newSave } from '../core/contracts';
import { SAVE_KEY, loadSave, writeSave, type StorageLike } from '../core/save';
import { CHAPTERS } from '../story/chapters/index';
import { CANONICAL_ENDING, type SaveState } from '../story/types';
import {
  Director,
  sceneForStep,
  type DirectorMiniGameData,
  type EndingSceneData,
  type SceneRunner,
  type StepSceneData,
} from './Director';
import { SCENE_KEYS, SceneKey } from './scenes/keys';

function memoryStorage(): StorageLike & { map: Map<string, string>; writes: number } {
  const map = new Map<string, string>();
  const store = {
    map,
    writes: 0,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.writes += 1;
      map.set(k, v);
    },
    removeItem: (k: string) => void map.delete(k),
  };
  return store;
}

interface Call {
  readonly op: 'start' | 'stop';
  readonly key: SceneKey;
  readonly data?: object;
}

/** Fake runner: records calls; the test plays each started scene by calling its callback. */
function fakeRunner(): SceneRunner & { calls: Call[]; last(): Call } {
  const calls: Call[] = [];
  return {
    calls,
    start: (key, data) => void calls.push({ op: 'start', key, data }),
    stop: (key) => void calls.push({ op: 'stop', key }),
    last() {
      const starts = calls.filter((c) => c.op === 'start');
      const c = starts[starts.length - 1];
      if (c === undefined) throw new Error('no scene started');
      return c;
    },
  };
}

/** Finishes whatever step scene is running: Done for steps, a win for mini-games. */
function finish(runner: ReturnType<typeof fakeRunner>): void {
  const { key, data } = runner.last();
  if (key === SceneKey.MiniGame) {
    const d = data as DirectorMiniGameData;
    d.onFinish?.({
      chapterId: d.init.chapterId,
      miniGameId: d.init.spec.id,
      outcome: 'won',
      failedAttempts: 0,
    });
  } else {
    (data as StepSceneData).onDone();
  }
}

describe('Director', () => {
  it('maps every step kind to a scene', () => {
    expect(sceneForStep({ kind: 'story', beatId: 'x' })).toBe(SceneKey.Story);
    expect(sceneForStep({ kind: 'setpiece', setpieceId: 'x' })).toBe(SceneKey.BigBang);
    expect(sceneForStep({ kind: 'minigame', miniGameId: 'x' })).toBe(SceneKey.MiniGame);
    expect(sceneForStep({ kind: 'facts', factIds: [] })).toBe(SceneKey.Result);
  });

  it('scene keys are unique', () => {
    expect(new Set(SCENE_KEYS).size).toBe(SCENE_KEYS.length);
  });

  it('begin starts the first step of chapter 1 from a fresh save', () => {
    const runner = fakeRunner();
    new Director(CHAPTERS, runner, memoryStorage()).begin();
    const { key, data } = runner.last();
    expect(key).toBe(sceneForStep(CHAPTERS[0]!.steps[0]!));
    expect((data as StepSceneData).chapter.id).toBe(CHAPTERS[0]!.id);
  });

  it('begin with no chapters goes to the ending', () => {
    const runner = fakeRunner();
    new Director([], runner, memoryStorage()).begin();
    expect(runner.last().key).toBe(SceneKey.Ending);
  });

  it('walks from chapter 1 to the ending, saving after every step', () => {
    const storage = memoryStorage();
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, storage, { seed: () => 7 });
    director.begin();

    const totalSteps = CHAPTERS.reduce((n, c) => n + c.steps.length, 0);
    const seenChapters: string[] = [];
    let saves = 0;
    for (let i = 0; i < totalSteps; i++) {
      const { key, data } = runner.last();
      expect(key).not.toBe(SceneKey.Ending);
      const chapterId = (data as StepSceneData | DirectorMiniGameData).chapter.id;
      if (seenChapters[seenChapters.length - 1] !== chapterId) seenChapters.push(chapterId);
      if (key === SceneKey.MiniGame) expect((data as DirectorMiniGameData).init.seed).toBe(7);
      finish(runner);
      saves += 1;
      expect(storage.writes).toBe(saves);
      expect(storage.map.has(SAVE_KEY)).toBe(true);
      // The saved state is exactly the Director's state after this step.
      expect(loadSave(storage)).toEqual(director.state);
    }

    expect(saves).toBe(totalSteps);
    expect(runner.last().key).toBe(SceneKey.Ending);
    expect((runner.last().data as EndingSceneData).ending).toBe(CANONICAL_ENDING);
    expect(seenChapters).toEqual(CHAPTERS.filter((c) => c.steps.length > 0).map((c) => c.id));
    expect(director.state.completedChapters).toEqual(seenChapters);
    expect(loadSave(storage).ending).toBe(CANONICAL_ENDING);
  });

  it('stops the previous scene before starting the next', () => {
    const runner = fakeRunner();
    new Director(CHAPTERS, runner, memoryStorage()).begin();
    const first = runner.last().key;
    finish(runner);
    const ops = runner.calls.map((c) => `${c.op}:${c.key}`);
    expect(ops.slice(1, 2)).toEqual([`stop:${first}`]);
  });

  it('ignores a repeated or stale report', () => {
    const storage = memoryStorage();
    const runner = fakeRunner();
    const director = new Director(CHAPTERS, runner, storage);
    director.begin();
    const stale = runner.last().data as StepSceneData;
    stale.onDone();
    const after = director.state;
    stale.onDone();
    expect(director.state).toBe(after);
  });

  it('resumes from a saved position', () => {
    const storage = memoryStorage();
    const ch = CHAPTERS.find((c) => c.steps.length > 1)!;
    const save: SaveState = { ...newSave(), chapterId: ch.id, stepIndex: 1 };
    writeSave(storage, save);
    const runner = fakeRunner();
    new Director(CHAPTERS, runner, storage).begin();
    const { key, data } = runner.last();
    expect(key).toBe(sceneForStep(ch.steps[1]!));
    expect((data as StepSceneData).step).toBe(ch.steps[1]);
  });

  it('a full storage never blocks progress', () => {
    const runner = fakeRunner();
    const storage: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => undefined,
    };
    const director = new Director(CHAPTERS, runner, storage);
    director.begin();
    finish(runner);
    expect(director.state.stepIndex + director.state.completedChapters.length).toBeGreaterThan(0);
  });
});
