import { describe, expect, it } from 'vitest';
import { SAVE_KEY, loadSave, type StorageLike } from '../src/core/save';
import {
  Director,
  type DirectorMiniGameData,
  type EndingSceneData,
  type SceneRunner,
  type StepSceneData,
} from '../src/game/Director';
import { SceneKey } from '../src/game/scenes/keys';
import { CHAPTERS } from '../src/story/chapters/index';
import { CANONICAL_ENDING } from '../src/story/types';

function memoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

function fakeRunner() {
  const started: { key: SceneKey; data?: object }[] = [];
  const runner: SceneRunner = {
    start: (key, data) => void started.push({ key, data }),
    stop: () => undefined,
  };
  return {
    runner,
    started,
    last() {
      const s = started[started.length - 1];
      if (s === undefined) throw new Error('no scene started');
      return s;
    },
  };
}

/** Plays the running scene: mini-games report skipped, everything else reports done. */
function playStep(r: ReturnType<typeof fakeRunner>): void {
  const { key, data } = r.last();
  if (key === SceneKey.Ending) throw new Error('already at the ending');
  if (key === SceneKey.MiniGame || (data as DirectorMiniGameData).onFinish !== undefined) {
    const d = data as DirectorMiniGameData;
    d.onFinish({
      chapterId: d.init.chapterId,
      miniGameId: d.init.spec.id,
      outcome: 'skipped',
      failedAttempts: 0,
    });
  } else {
    (data as StepSceneData).onDone();
  }
}

function playToEnding(r: ReturnType<typeof fakeRunner>, limit: number): number {
  let plays = 0;
  while (r.last().key !== SceneKey.Ending) {
    if (plays++ > limit) throw new Error('never reached the ending');
    playStep(r);
  }
  return plays;
}

describe('headless walkthrough', () => {
  const playable = CHAPTERS.filter((c) => c.steps.length > 0);
  const totalSteps = playable.reduce((n, c) => n + c.steps.length, 0);

  it('plays Title to ending with every mini-game skipped', () => {
    const storage = memoryStorage();
    const r = fakeRunner();
    const director = new Director(CHAPTERS, r.runner, storage);
    director.begin();
    expect(playToEnding(r, totalSteps + 5)).toBe(totalSteps);

    const ending = r.last().data as EndingSceneData;
    expect(ending.ending).toBe(CANONICAL_ENDING);
    expect(director.state.ending).toBe(CANONICAL_ENDING);
    expect(director.state.completedChapters).toEqual(playable.map((c) => c.id));
    expect(loadSave(storage).ending).toBe(CANONICAL_ENDING);
  });

  it('saves after chapter 1 and resumes at chapter 2', () => {
    const storage = memoryStorage();
    const first = fakeRunner();
    new Director(CHAPTERS, first.runner, storage).begin();
    const chapter1 = playable[0]!;
    const chapter2 = playable[1]!;
    for (let i = 0; i < chapter1.steps.length; i++) playStep(first);

    const saved = loadSave(storage);
    expect(storage.getItem(SAVE_KEY)).not.toBeNull();
    expect(saved.chapterId).toBe(chapter2.id);
    expect(saved.stepIndex).toBe(0);
    expect(saved.completedChapters).toEqual([chapter1.id]);

    const second = fakeRunner();
    new Director(CHAPTERS, second.runner, storage).begin();
    const { data } = second.last();
    const resumed = data as StepSceneData | DirectorMiniGameData;
    expect(resumed.chapter.id).toBe(chapter2.id);
    expect(resumed.stepIndex).toBe(0);
    expect(playToEnding(second, totalSteps)).toBe(totalSteps - chapter1.steps.length);
  });
});
