import { describe, expect, it, vi } from 'vitest';
import { SAVE_KEY, loadSave, type StorageLike } from '../core/save';
import {
  Director,
  type DirectorMiniGameData,
  type EndingSceneData,
  type SceneRunner,
  type StepSceneData,
} from './Director';
import { SceneKey } from './scenes/keys';
import type { MiniGameResult } from '../story/types';
import { CHAPTERS } from '../story/chapters/index';
import { CANONICAL_ENDING } from '../story/types';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));
const { MiniGameFlow } = await import('./minigames/MiniGameScene');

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

/**
 * Plays a mini-game with one miss: the miss alone must not offer a skip, a retry
 * that misses again must, and the skip then reports through the real contract.
 */
function playWithMisses(r: ReturnType<typeof fakeRunner>, seen: MiniGameResult[]): void {
  const d = r.last().data as DirectorMiniGameData;
  const flow = new MiniGameFlow(d.init, (result) => {
    seen.push(result);
    d.onFinish(result);
  });
  flow.fail();
  expect(flow.skipAvailable).toBe(false);
  expect(flow.skip()).toBe(false);
  expect(flow.finished).toBe(false);
  flow.fail(); // the retry misses too
  expect(flow.skipAvailable).toBe(true);
  expect(flow.skip()).toBe(true);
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

  it('reaches the ending when every mini-game takes a miss, a retry and a skip', () => {
    const storage = memoryStorage();
    const r = fakeRunner();
    const director = new Director(CHAPTERS, r.runner, storage);
    director.begin();
    const seen: MiniGameResult[] = [];
    let plays = 0;
    while (r.last().key !== SceneKey.Ending) {
      if (plays++ > totalSteps + 5) throw new Error('never reached the ending');
      const { key, data } = r.last();
      if (key === SceneKey.MiniGame || (data as DirectorMiniGameData).onFinish !== undefined) {
        playWithMisses(r, seen);
      } else {
        (data as StepSceneData).onDone();
      }
    }
    expect(plays).toBe(totalSteps);
    expect(seen.length).toBeGreaterThan(0);
    for (const result of seen) {
      expect(result.outcome).toBe('skipped');
      expect(result.failedAttempts).toBe(2);
    }
    const ending = r.last().data as EndingSceneData;
    expect(ending.ending).toBe(CANONICAL_ENDING);
    expect(director.state.completedChapters).toEqual(playable.map((c) => c.id));
    expect(loadSave(storage).completedChapters).toEqual(playable.map((c) => c.id));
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
