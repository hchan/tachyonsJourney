import { EventEmitter } from 'node:events';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { StorageLike } from '../core/save';
import type { DirectorMiniGameData, StepSceneData } from './Director';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));

const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
vi.mock('./ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));
vi.mock('./ui/DialogueBox', () => ({
  DialogueBox: class {
    show(): void {}
    destroy(): void {}
    setReducedMotion(): void {}
  },
}));

const { Director } = await import('./Director');
const { StoryScene } = await import('./scenes/StoryScene');
const { SceneKey } = await import('./scenes/keys');
const { CHAPTERS } = await import('../story/chapters');
const { GameEvent, getThreeHost } = await import('../three/ThreeHost');
const { ChapterStage } = await import('../three/stages/ChapterStage');
const { MemoryRenderer, TestView } = await import('../three/testing/memoryRenderer');
const { SceneEvents, fakeSceneManager } = await import('./testing/fakeSceneManager');
import type { GameLike } from '../three/ThreeHost';

class FakeEl {
  children: FakeEl[] = [];
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  textContent = '';
  type = '';
  setAttribute(): void {}
  replaceChildren(...c: FakeEl[]): void {
    this.children = c;
  }
  appendChild(c: FakeEl): void {
    this.children.push(c);
  }
  addEventListener(): void {}
  removeEventListener(): void {}
  remove(): void {}
  append(c: FakeEl): void {
    this.children.push(c);
  }
  focus(): void {}
}

function memoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

/** The ChapterStage module loads by dynamic import, slow on a cold cache: poll, do not guess. */
async function waitForStage(host: { activeStage: unknown }): Promise<void> {
  for (let i = 0; i < 200 && host.activeStage === null; i++) {
    await new Promise((r) => setTimeout(r, 25));
  }
}

async function setup() {
  vi.stubGlobal('document', {
    createElement: (t: string) => (t === 'canvas' ? { getContext: () => ({}) } : new FakeEl()),
    body: new FakeEl(),
    activeElement: null,
    querySelector: () => null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
  const gameEvents = new EventEmitter();
  const game = {
    events: gameEvents,
    scale: new EventEmitter(),
    canvas: {
      parentElement: new FakeEl(),
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }),
    },
  };
  const renderer = new MemoryRenderer();
  const host = await getThreeHost(game as unknown as GameLike, {
    view: new TestView(),
    loadThree: async () => THREE,
    createRenderer: () => renderer,
  });
  return { game, gameEvents, renderer, host };
}

/**
 * Plays chapter 1 under the real Director: every scene change is the Director's own start and
 * stop. Returns memory right after the chapter hands over to the next one, and after the
 * Director then leaves for the Title.
 */
async function playFirstChapter() {
  const { game, gameEvents, renderer, host } = await setup();
  const memory = renderer.info.memory;
  const baseline = { ...memory };
  const ch01 = CHAPTERS[0]!;

  const runner = fakeSceneManager({
    [SceneKey.Story]: (data) => {
      uiRoot.el = new FakeEl();
      const events = new SceneEvents();
      const scene = new StoryScene() as unknown as {
        create(d: unknown): void;
        [k: string]: unknown;
      };
      scene['game'] = game;
      scene['events'] = events;
      scene['registry'] = {
        get: (k: string) => (k === 'reducedMotion' ? true : undefined),
        events: new SceneEvents(),
      };
      scene['tweens'] = { killAll: () => undefined };
      scene.create(data);
      return events;
    },
  });
  const director = new Director(CHAPTERS, runner, memoryStorage());
  director.begin();

  let storyScenes = 0;
  for (let i = 0; i < ch01.steps.length; i++) {
    const { key, data } = runner.last();
    expect((data as StepSceneData).chapter.id).toBe(ch01.id);
    if (key === SceneKey.Story) {
      storyScenes += 1;
      await waitForStage(host);
      expect(host.activeStage, `story scene ${storyScenes}`).not.toBeNull();
      gameEvents.emit(GameEvent.PostStep, 0, 100);
      expect(memory.geometries).toBeGreaterThan(baseline.geometries);
    }
    if (key === SceneKey.MiniGame) {
      const d = data as DirectorMiniGameData;
      d.onFinish({
        chapterId: d.init.chapterId,
        miniGameId: d.init.spec.id,
        outcome: 'won',
        failedAttempts: 0,
      });
    } else {
      (data as StepSceneData).onDone();
    }
  }
  expect(storyScenes).toBeGreaterThan(1);
  // The next chapter has just started; its stage loads asynchronously, so nothing is mounted yet.
  expect((runner.last().data as StepSceneData).chapter.id).not.toBe(ch01.id);
  const afterChapter = { memory: { ...memory }, materials: renderer.materials };
  director.exitToTitle();
  await new Promise((r) => setTimeout(r, 50));
  return { baseline, afterChapter, memory, renderer, host };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Director chapter exit GPU memory', () => {
  it('returns to baseline when the Director moves on from chapter 1 and then to the Title', async () => {
    const r = await playFirstChapter();
    expect(r.afterChapter.memory).toEqual(r.baseline);
    expect(r.afterChapter.materials).toBe(0);
    expect(r.host.activeStage).toBeNull();
    expect(r.memory).toEqual(r.baseline);
    expect(r.renderer.materials).toBe(0);
  });

  it('notices a stage that skips dispose on its second mount', async () => {
    const original = ChapterStage.prototype.dispose;
    let calls = 0;
    vi.spyOn(ChapterStage.prototype, 'dispose').mockImplementation(function (
      this: InstanceType<typeof ChapterStage>,
    ) {
      calls += 1;
      if (calls !== 2) original.call(this);
    });
    const r = await playFirstChapter();
    expect(calls).toBeGreaterThan(1);
    expect(r.afterChapter.memory.geometries).toBeGreaterThan(r.baseline.geometries);
  });
});
