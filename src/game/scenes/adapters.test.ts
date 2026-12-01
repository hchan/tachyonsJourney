import { describe, expect, it, vi } from 'vitest';
import { newSave } from '../../core/contracts';
import { writeSave, type StorageLike } from '../../core/save';
import { CHAPTERS } from '../../story/chapters/index';
import { CANONICAL_ENDING, type Chapter, type StepRef } from '../../story/types';
import { Director, type DirectorMiniGameData, type EndingSceneData, type SceneRunner, type StepSceneData } from '../Director';
import { factsForStep, startFromTitle, titleStartAction, toResultSceneData } from './adapters';
import { SceneKey } from './keys';
import { linesForStep } from './storyBeat';

function memoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

function stepData(chapter: Chapter, kind: StepRef['kind'], onDone = (): void => {}): StepSceneData {
  const stepIndex = chapter.steps.findIndex((s) => s.kind === kind);
  const step = chapter.steps[stepIndex];
  if (step === undefined) throw new Error(`${chapter.id} has no ${kind} step`);
  return { chapter, step, stepIndex, onDone };
}

const withFacts = CHAPTERS.find((c) => c.steps.some((s) => s.kind === 'facts'));
const withStory = CHAPTERS.find((c) => c.steps.some((s) => s.kind === 'story'));

describe('toResultSceneData', () => {
  it('turns a Director facts step into the fact cards it names, and onDone into onContinue', () => {
    if (!withFacts) throw new Error('no chapter has a facts step');
    const onDone = vi.fn();
    const data = stepData(withFacts, 'facts', onDone);
    const out = toResultSceneData(data);
    const step = data.step as Extract<StepRef, { kind: 'facts' }>;
    expect(out.facts?.map((f) => f.id)).toEqual(step.factIds);
    expect(out.facts?.length).toBeGreaterThan(0);
    out.onContinue?.();
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(out.result).toBeUndefined();
  });

  it('gives a story step no facts but still continues', () => {
    if (!withStory) throw new Error('no chapter has a story step');
    const onDone = vi.fn();
    const out = toResultSceneData(stepData(withStory, 'story', onDone));
    expect(out.facts).toEqual([]);
    out.onContinue?.();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('passes the scene own shape through, and nothing gives an empty shape', () => {
    const own = { facts: [], onContinue: () => {} };
    expect(toResultSceneData(own)).toBe(own);
    expect(toResultSceneData()).toEqual({});
  });

  it('drops unknown fact ids', () => {
    if (!withFacts) throw new Error('no chapter has a facts step');
    const data = { ...stepData(withFacts, 'facts'), step: { kind: 'facts', factIds: ['nope'] } as const };
    expect(factsForStep(data)).toEqual([]);
  });
});

describe('title start', () => {
  it('resumes a fresh or partial save and starts over after an ending', () => {
    const storage = memoryStorage();
    expect(titleStartAction(CHAPTERS, storage)).toBe('begin');
    writeSave(storage, { ...newSave(), completedChapters: CHAPTERS.map((c) => c.id), ending: CANONICAL_ENDING });
    expect(titleStartAction(CHAPTERS, storage)).toBe('newGame');
  });

  it('stops the title then begins the Director', () => {
    const order: string[] = [];
    startFromTitle({
      director: { begin: () => order.push('begin'), newGame: () => order.push('newGame') },
      chapters: CHAPTERS,
      storage: memoryStorage(),
      stopTitle: () => order.push('stop'),
    });
    expect(order).toEqual(['stop', 'begin']);
  });
});

/**
 * Headless walk: the fake runner plays each scene the way the real scene reads its data
 * (Story via linesForStep, Result via toResultSceneData, mini-games report a win through onFinish).
 */
describe('Director walk with real scene data shapes', () => {
  it('goes from the title through every chapter step to an ending', () => {
    const storage = memoryStorage();
    const started: SceneKey[] = [];
    const queue: (() => void)[] = [];
    let ending: EndingSceneData | undefined;
    const runner: SceneRunner = {
      start: (key, data) => {
        started.push(key);
        queue.push(() => play(key, data));
      },
      stop: () => {},
    };
    const director = new Director(CHAPTERS, runner, storage, { miniGameScenes: { 'ch02.game': SceneKey.Fusion } });

    function play(key: SceneKey, data?: object): void {
      switch (key) {
        case SceneKey.Story: {
          const d = data as StepSceneData;
          expect(d.step.kind).toBe('story');
          expect(linesForStep(d.chapter, d.step).length).toBeGreaterThan(0);
          d.onDone();
          return;
        }
        case SceneKey.BigBang:
          (data as StepSceneData).onDone();
          return;
        case SceneKey.Result: {
          const r = toResultSceneData(data as StepSceneData);
          expect(r.facts?.length).toBeGreaterThan(0);
          r.onContinue?.();
          return;
        }
        case SceneKey.MiniGame:
        case SceneKey.Fusion: {
          const d = data as DirectorMiniGameData;
          expect(d.init.chapterId).toBe(d.chapter.id);
          d.onFinish({ chapterId: d.init.chapterId, miniGameId: d.init.spec.id, outcome: 'won', failedAttempts: 0 });
          return;
        }
        case SceneKey.Ending:
          ending = data as EndingSceneData;
          return;
        default:
          throw new Error(`Director started an unexpected scene: ${key}`);
      }
    }

    startFromTitle({ director, chapters: CHAPTERS, storage, stopTitle: () => {} });
    for (let i = 0; i < 500 && queue.length > 0; i += 1) queue.shift()?.();

    expect(ending?.ending).toBeTruthy();
    const totalSteps = CHAPTERS.reduce((n, c) => n + c.steps.length, 0);
    expect(started.length).toBe(totalSteps + 1);
    expect(started.at(-1)).toBe(SceneKey.Ending);
    expect(started).toContain(SceneKey.Fusion);
    expect(director.state.completedChapters).toHaveLength(CHAPTERS.length);
    expect(titleStartAction(CHAPTERS, storage)).toBe('newGame');
  });
});
