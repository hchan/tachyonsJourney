import { EventEmitter } from 'node:events';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Chapter } from '../../story/types';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));

const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
vi.mock('../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));
vi.mock('../ui/DialogueBox', () => ({
  DialogueBox: class {
    show(): void {}
    destroy(): void {}
    setReducedMotion(): void {}
  },
}));

const { StoryScene } = await import('./StoryScene');
const { CHAPTERS } = await import('../../story/chapters');
const { GameEvent, getThreeHost } = await import('../../three/ThreeHost');
import type { GameLike } from '../../three/ThreeHost';
import { MemoryRenderer, TestView } from '../../three/testing/memoryRenderer';

/** Phaser's emitter takes a context argument, which Node's EventEmitter ignores. */
class SceneEvents {
  private readonly subs: Array<{ e: string; fn: (...a: unknown[]) => void; ctx: unknown }> = [];
  once(e: string, fn: (...a: unknown[]) => void, ctx?: unknown): this {
    this.subs.push({ e, fn, ctx });
    return this;
  }
  off(e: string, fn: (...a: unknown[]) => void, ctx?: unknown): this {
    const i = this.subs.findIndex((s) => s.e === e && s.fn === fn && s.ctx === ctx);
    if (i >= 0) this.subs.splice(i, 1);
    return this;
  }
  on = this.once;
  emit(e: string, ...args: unknown[]): void {
    for (const s of this.subs.filter((x) => x.e === e)) {
      this.off(e, s.fn, s.ctx);
      s.fn.apply(s.ctx, args);
    }
  }
  listenerCount(e: string): number {
    return this.subs.filter((s) => s.e === e).length;
  }
}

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

const flush = async (): Promise<void> => {
  // The backdrop modules load through dynamic import, which needs real macrotasks.
  await new Promise((r) => setTimeout(r, 50));
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

async function setup(opts: { holdHost?: boolean } = {}) {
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
  let release: () => void = () => {};
  const gate = opts.holdHost
    ? new Promise<void>((res) => {
        release = res;
      })
    : Promise.resolve();
  const hostPromise = getThreeHost(game as unknown as GameLike, {
    view: new TestView(),
    loadThree: async () => {
      await gate;
      return THREE;
    },
    createRenderer: () => renderer,
  });
  if (!opts.holdHost) await hostPromise;
  return { game, gameEvents, renderer, release };
}

/** The ChapterStage module loads by dynamic import, slow on a cold cache: poll, do not guess. */
async function waitForStage(host: { activeStage: unknown }): Promise<void> {
  for (let i = 0; i < 200 && host.activeStage === null; i++) {
    await new Promise((r) => setTimeout(r, 25));
  }
}

function makeScene(game: unknown) {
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
  return { scene, events };
}

const dataFor = (chapter: Chapter) => ({
  chapter,
  step: { kind: 'story', beatId: chapter.beats[0]?.id ?? '' },
  stepIndex: 0,
  onDone: () => undefined,
});

afterEach(() => vi.unstubAllGlobals());

describe('StoryScene GPU memory', () => {
  it('returns to baseline over create, poststep, shutdown twice for every chapter', async () => {
    const { game, gameEvents, renderer } = await setup();
    const host = await getThreeHost(game as unknown as GameLike);
    const memory = renderer.info.memory;
    const baseline = { ...memory };
    expect(CHAPTERS.length).toBeGreaterThan(0);
    for (const chapter of CHAPTERS) {
      const { scene, events } = makeScene(game);
      scene.create(dataFor(chapter));
      await waitForStage(host);
      expect(host.activeStage, chapter.id).not.toBeNull();
      gameEvents.emit(GameEvent.PostStep, 0, 100);
      expect(memory.geometries, chapter.id).toBeGreaterThan(baseline.geometries);
      expect(renderer.materials, chapter.id).toBeGreaterThan(0);
      events.emit('shutdown');
      events.emit('shutdown');
      expect(host.activeStage, chapter.id).toBeNull();
      expect(memory, chapter.id).toEqual(baseline);
      expect(renderer.materials, chapter.id).toBe(0);
    }
    // every chapter builds a real stage: slower than the default 5 s limit on a busy computer.
  }, 30_000);

  it('creates no stage when shutdown lands while the host is pending', async () => {
    const { game, gameEvents, renderer, release } = await setup({ holdHost: true });
    const memory = renderer.info.memory;
    const baseline = { ...memory };
    const { scene, events } = makeScene(game);
    scene.create(dataFor(CHAPTERS[0]!));
    events.emit('shutdown');
    release();
    await flush();
    const host = await getThreeHost(game as unknown as GameLike);
    gameEvents.emit(GameEvent.PostStep, 0, 100);
    expect(host.activeStage).toBeNull();
    expect(memory).toEqual(baseline);
  });
});
