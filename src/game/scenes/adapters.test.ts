import { describe, expect, it, vi } from 'vitest';
import type { StorageLike } from '../../core/save';
import { CHAPTERS } from '../../story/chapters/index';
import { Director, type DirectorMiniGameData, type EndingSceneData, type SceneRunner, type StepSceneData } from '../Director';
import { closeTitleOnStart } from './adapters';
import { SceneKey } from './keys';
import { linesForStep } from './storyBeat';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));
const { resolveFacts } = await import('./ResultScene');

function memoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

type Op = readonly ['start' | 'stop', SceneKey];

/** A fake Phaser scene manager: tracks which scenes are running. */
function fakePhaser(initial: SceneKey[] = [SceneKey.Title]) {
  const running = new Set<SceneKey>(initial);
  const ops: Op[] = [];
  const queue: { key: SceneKey; data?: object }[] = [];
  const runner: SceneRunner = {
    start: (key, data) => {
      ops.push(['start', key]);
      running.add(key);
      queue.push({ key, data });
    },
    stop: (key) => {
      ops.push(['stop', key]);
      running.delete(key);
    },
  };
  return { running, ops, queue, runner, isRunning: (k: SceneKey) => running.has(k) };
}

describe('closeTitleOnStart', () => {
  it('stops a running Title before the Director starts its first scene', () => {
    const p = fakePhaser();
    const wrapped = closeTitleOnStart(p.runner, p.isRunning);
    wrapped.start(SceneKey.Story, {});
    expect(p.ops).toEqual([
      ['stop', SceneKey.Title],
      ['start', SceneKey.Story],
    ]);
    expect(p.running.has(SceneKey.Title)).toBe(false);
  });

  it('leaves Title alone when it is not running, and never stops it to start it', () => {
    const p = fakePhaser([]);
    const wrapped = closeTitleOnStart(p.runner, p.isRunning);
    wrapped.start(SceneKey.Result, {});
    wrapped.start(SceneKey.Title);
    wrapped.stop(SceneKey.Result);
    expect(p.ops).toEqual([
      ['start', SceneKey.Result],
      ['start', SceneKey.Title],
      ['stop', SceneKey.Result],
    ]);
  });
});

describe('closeTitleOnStart pause and resume', () => {
  it('passes pause and resume through to the inner runner', () => {
    const pause = vi.fn();
    const resume = vi.fn();
    const p = fakePhaser();
    const wrapped = closeTitleOnStart({ ...p.runner, pause, resume }, p.isRunning);
    wrapped.pause?.(SceneKey.Story);
    wrapped.resume?.(SceneKey.Story);
    expect(pause).toHaveBeenCalledWith(SceneKey.Story);
    expect(resume).toHaveBeenCalledWith(SceneKey.Story);
  });
});

/**
 * Headless walk from the title: each started scene reads its data the way the real scene
 * does (Story: linesForStep, Result: resolveFacts), then reports back.
 */
describe('Director walk through the wrapped runner with real scene data', () => {
  it('closes the title, plays a story step and a facts step from real data, and reaches an ending', () => {
    const p = fakePhaser();
    const director = new Director(CHAPTERS, closeTitleOnStart(p.runner, p.isRunning), memoryStorage(), {
      miniGameScenes: { 'ch02.game': SceneKey.Fusion },
    });
    let ending: EndingSceneData | undefined;
    let storySteps = 0;
    let factSteps = 0;

    director.newGame(); // what the Title's New game button calls
    expect(p.ops[0]).toEqual(['stop', SceneKey.Title]);

    for (let i = 0; i < 500 && p.queue.length > 0; i += 1) {
      const next = p.queue.shift();
      if (!next) break;
      const { key, data } = next;
      switch (key) {
        case SceneKey.Story: {
          const d = data as StepSceneData;
          expect(linesForStep(d.chapter, d.step).length, `${d.chapter.id} step ${d.stepIndex}`).toBeGreaterThan(0);
          storySteps += 1;
          d.onDone();
          break;
        }
        case SceneKey.Result: {
          const d = data as StepSceneData;
          if (d.step.kind !== 'facts') throw new Error('Result scene got a non-facts step');
          expect(resolveFacts(d.chapter, d.step.factIds).length, `${d.chapter.id} facts`).toBe(d.step.factIds.length);
          factSteps += 1;
          d.onDone();
          break;
        }
        case SceneKey.EndingChoice:
        case SceneKey.Wormhole:
        case SceneKey.BigBang:
          (data as StepSceneData).onDone();
          break;
        case SceneKey.MiniGame:
        case SceneKey.Fusion: {
          const d = data as DirectorMiniGameData;
          expect(d.init.chapterId).toBe(d.chapter.id);
          d.onFinish({ chapterId: d.init.chapterId, miniGameId: d.init.spec.id, outcome: 'won', failedAttempts: 0 });
          break;
        }
        case SceneKey.Ending:
          ending = data as EndingSceneData;
          break;
        default:
          throw new Error(`Director started an unexpected scene: ${key}`);
      }
    }

    expect(storySteps).toBeGreaterThan(0);
    expect(factSteps).toBeGreaterThan(0);
    expect(ending?.ending).toBeTruthy();
    expect(p.ops.filter(([op, k]) => op === 'stop' && k === SceneKey.Title)).toHaveLength(1);
    expect(director.state.completedChapters).toHaveLength(CHAPTERS.length);
  });
});
