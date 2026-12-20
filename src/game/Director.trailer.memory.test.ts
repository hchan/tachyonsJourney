import { EventEmitter } from 'node:events';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { StorageLike } from '../core/save';
import { shotMs } from '../core/trailerTimeline';
import { TRAILER_SHOTS } from '../story/trailer';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));
const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
vi.mock('./ui/particleTexture', () => ({ ensureParticleTexture: () => 'particle' }));
vi.mock('./ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));

const { Director } = await import('./Director');
const { TrailerScene } = await import('./scenes/setpieces/TrailerScene');
const { SceneKey } = await import('./scenes/keys');
const { CHAPTERS } = await import('../story/chapters');
const { GameEvent, getThreeHost } = await import('../three/ThreeHost');
const { PlanetStage } = await import('../three/stages/PlanetStage');
const { MemoryRenderer, TestView } = await import('../three/testing/memoryRenderer');
const { SceneEvents, fakeSceneManager } = await import('./testing/fakeSceneManager');
import type { GameLike } from '../three/ThreeHost';

class FakeEl {
  style: Record<string, string> = {};
  hidden = false;
  textContent = '';
  type = '';
  setAttribute(): void {}
  append(): void {}
  addEventListener(): void {}
  removeEventListener(): void {}
  remove(): void {}
  focus(): void {}
  blur(): void {}
}

function memoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

const waitFor = async (cond: () => boolean, what: string): Promise<void> => {
  for (let i = 0; i < 200 && !cond(); i++) await new Promise((r) => setTimeout(r, 10));
  if (!cond()) throw new Error(`timed out after 2000 ms waiting for ${what}`);
};

type TrailerHandle = {
  update(t: number, d: number): void;
  finish(): void;
  [k: string]: unknown;
};

async function makeRig() {
  vi.stubGlobal('document', {
    createElement: (t: string) => (t === 'canvas' ? { getContext: () => ({}) } : new FakeEl()),
    body: new FakeEl(),
    activeElement: null,
  });
  vi.stubGlobal('window', {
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
  const allEvents: InstanceType<typeof SceneEvents>[] = [];
  const trailers: TrailerHandle[] = [];
  const titleData: unknown[] = [];
  const titleMounts: Promise<unknown>[] = [];
  const fake = fakeSceneManager({
    // The Title mounts a real PlanetStage for its life, as TitleScene does.
    [SceneKey.Title]: (data) => {
      titleData.push(data);
      const events = new SceneEvents();
      allEvents.push(events);
      // Async, like TitleScene (it awaits the host): the old stage must already be gone by then.
      let gone = false;
      events.once('shutdown', () => (gone = true));
      titleMounts.push(
        Promise.resolve().then(() => {
          if (!gone) host.mountForScene(events, new PlanetStage(THREE));
        }),
      );
      return events;
    },
    [SceneKey.Trailer]: (data) => {
      uiRoot.el = new FakeEl();
      const events = new SceneEvents();
      allEvents.push(events);
      const scene = new TrailerScene() as unknown as TrailerHandle & {
        init(d: unknown): void;
        create(): void;
      };
      Object.assign(scene, {
        game,
        events,
        registry: { get: () => false, events: new EventEmitter() },
        scale: { width: 1280, height: 720 },
        add: {
          rectangle: () => {
            const rect: Record<string, unknown> = {};
            rect['setDepth'] = () => rect;
            rect['setAlpha'] = () => rect;
            return rect;
          },
          particles: () => ({ stop: () => undefined, destroy: () => undefined }),
        },
        input: new EventEmitter(),
      });
      scene.init(data);
      scene.create();
      trailers.push(scene);
      return events;
    },
  });
  // As the real adapter does (scenes/adapters.ts): starting any scene stops the Title.
  const runner: typeof fake = {
    ...fake,
    start(key, data) {
      if (key !== SceneKey.Title && fake.running().includes(SceneKey.Title)) {
        fake.stop(SceneKey.Title);
      }
      fake.start(key, data);
    },
  };
  const director = new Director(CHAPTERS, runner, memoryStorage());
  return {
    gameEvents,
    renderer,
    host,
    runner,
    director,
    allEvents,
    trailers,
    titleData,
    titleMounts,
  };
}

let clock = 0;
const run = (scene: TrailerHandle, ms: number): void => {
  for (let left = ms; left > 0; left -= 50) {
    const d = Math.min(50, left);
    clock += d;
    scene.update(clock, d);
  }
};

/** Title, then the trailer ended `how`, then the Title again; checks memory at each end. */
async function roundTrip(how: 'end' | 'skip', rounds: number) {
  const rig = await makeRig();
  const {
    gameEvents,
    renderer,
    host,
    runner,
    director,
    allEvents,
    trailers,
    titleData,
    titleMounts,
  } = rig;
  director.exitToTitle();
  expect(runner.last().key).toBe(SceneKey.Title);
  await Promise.all(titleMounts);
  gameEvents.emit(GameEvent.PostStep, 0, 100);
  const baseline = { ...renderer.info.memory };
  const baselineMaterials = renderer.materials;
  expect(baseline.geometries).toBeGreaterThan(0);

  for (let r = 0; r < rounds; r++) {
    expect(director.playTrailer()).toBe(true);
    expect(runner.last().key).toBe(SceneKey.Trailer);
    const trailer = trailers[trailers.length - 1]!;
    await waitFor(() => host.activeStage !== null, `a shot stage, round ${r}`);
    gameEvents.emit(GameEvent.PostStep, 0, 100);
    expect(renderer.info.memory.geometries, 'shot drew').toBeGreaterThan(0);
    expect(runner.running(), 'the Title is gone while the trailer plays').toEqual([
      SceneKey.Trailer,
    ]);
    if (how === 'end') {
      expect(TRAILER_SHOTS.length).toBeGreaterThan(1);
      // Every shot but the last swaps its stage; the last runs on into the closing fade and onDone.
      for (let i = 0; i < TRAILER_SHOTS.length - 1; i++) {
        run(trailer, shotMs(i, false));
        await waitFor(() => host.activeStage !== null, `the stage for shot ${i + 1}`);
        gameEvents.emit(GameEvent.PostStep, 0, 100);
      }
      run(trailer, 60000);
    } else {
      run(trailer, 1500);
      trailer.finish();
      run(trailer, 5000);
    }
    expect(runner.last().key, `round ${r} back at the Title`).toBe(SceneKey.Title);
    expect(titleData[titleData.length - 1]).toEqual({ focus: 'trailer' });
    // The Title's stage has not loaded yet: the trailer's must already be gone, not just replaced.
    expect(host.activeStage, `round ${r}: no stage between trailer and Title`).toBeNull();
    await Promise.all(titleMounts);
    gameEvents.emit(GameEvent.PostStep, 0, 100);
  }
  const listeners = allEvents.reduce((n, e) => n + e.listenerCount('shutdown'), 0);
  return { renderer, host, baseline, baselineMaterials, runner, listeners };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Director Title to Trailer to Title GPU memory', () => {
  it.each(['end', 'skip'] as const)(
    'returns to the Title baseline with one stage after the trailer ends by %s, twice',
    async (how) => {
      const r = await roundTrip(how, 2);
      expect(r.renderer.info.memory).toEqual(r.baseline);
      expect(r.renderer.materials).toBe(r.baselineMaterials);
      expect(r.host.activeStage).not.toBeNull();
      expect(r.runner.running()).toEqual([SceneKey.Title]);
      // Only the live Title scene still listens for shutdown (its own hook and the harness's): nothing from the two trailers.
      expect(r.listeners).toBe(2);
    },
  );
});
