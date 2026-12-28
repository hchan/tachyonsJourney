import { EventEmitter } from 'node:events';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));

const { TitleScene } = await import('./TitleScene');
const { sharedCastGeometryRefs } = await import('../../three/cast/CastOrb');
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
  textContent = '';
  type = '';
  setAttribute(): void {}
  removeAttribute(): void {}
  replaceChildren(...c: FakeEl[]): void {
    this.children = c;
  }
  appendChild(c: FakeEl): void {
    this.children.push(c);
  }
  addEventListener(): void {}
  removeEventListener(): void {}
  remove(): void {}
  focus(): void {}
}

const flush = async (): Promise<void> => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
};

/** Polls until `cond` holds (the stage loads by dynamic import, slow under load); fails on timeout. */
const waitFor = async (cond: () => boolean, what: string): Promise<void> => {
  for (let i = 0; i < 200 && !cond(); i++) await new Promise((r) => setTimeout(r, 10));
  if (!cond()) throw new Error(`timed out after 2000 ms waiting for ${what}`);
};

async function setup(opts: { holdHost?: boolean } = {}) {
  vi.stubGlobal('document', {
    createElement: (t: string) => (t === 'canvas' ? { getContext: () => ({}) } : new FakeEl()),
    body: new FakeEl(),
  });
  vi.stubGlobal('window', {
    matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }),
    localStorage: { getItem: () => null },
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
  // TitleScene calls getThreeHost(game) with no options; the first call per game wins, so
  // seed it here with the fake renderer. Optionally hold it back to keep TitleScene waiting.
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

function makeScene(game: unknown) {
  const events = new SceneEvents();
  const scene = new TitleScene() as unknown as {
    init(): void;
    create(): void;
    [k: string]: unknown;
  };
  scene['game'] = game;
  scene['events'] = events;
  scene['registry'] = { get: () => undefined };
  scene['tweens'] = { addCounter: () => ({ remove() {} }) };
  scene['scale'] = { width: 100, height: 100 };
  scene['cameras'] = { main: { setBackgroundColor() {} } };
  scene['add'] = { graphics: () => ({ fillStyle() {}, fillCircle() {}, destroy() {} }) };
  return { scene, events };
}

afterEach(() => vi.unstubAllGlobals());

describe('TitleScene GPU memory', () => {
  it('returns to baseline over create, shutdown, create, shutdown', async () => {
    const { game, gameEvents, renderer } = await setup();
    const host = await getThreeHost(game as unknown as GameLike);
    const memory = renderer.info.memory;
    const baseline = { ...memory };
    const { scene, events } = makeScene(game);

    for (let i = 0; i < 2; i++) {
      scene.init();
      scene.create();
      await waitFor(() => host.activeStage !== null, 'the title stage');
      gameEvents.emit(GameEvent.PostStep, i * 100, 100);
      expect(memory.geometries).toBeGreaterThan(baseline.geometries);
      expect(memory.textures).toBeGreaterThan(baseline.textures);
      expect(renderer.materials).toBeGreaterThan(0);
      // Tachyon is in the sky, and goes with the title (T-2117).
      expect(host.activeStage!.scene.getObjectByName('cast-tachyon')).toBeDefined();
      expect(sharedCastGeometryRefs()).toBe(1);
      events.emit('shutdown');
      expect(memory).toEqual(baseline);
      expect(renderer.materials).toBe(0);
      expect(sharedCastGeometryRefs()).toBe(0);
    }
  });

  it('tears down on DESTROY and leaves no listeners behind', async () => {
    const { game, gameEvents, renderer } = await setup();
    const host = await getThreeHost(game as unknown as GameLike);
    const memory = renderer.info.memory;
    const baseline = { ...memory };
    const { scene, events } = makeScene(game);
    scene.init();
    scene.create();
    await waitFor(() => host.activeStage !== null, 'the title stage');
    gameEvents.emit(GameEvent.PostStep, 0, 100);
    expect(memory.geometries).toBeGreaterThan(baseline.geometries);
    expect(renderer.materials).toBeGreaterThan(0);
    events.emit('destroy');
    expect(memory).toEqual(baseline);
    expect(renderer.materials).toBe(0);
    expect(events.listenerCount('shutdown')).toBe(0);
    expect(events.listenerCount('destroy')).toBe(0);
  });

  it('creates no stage when a restart lands while the host is pending', async () => {
    const { game, gameEvents, renderer, release } = await setup({ holdHost: true });
    const memory = renderer.info.memory;
    const baseline = { ...memory };
    const { scene, events } = makeScene(game);
    scene.init();
    scene.create();
    events.emit('shutdown');
    release();
    await flush();
    gameEvents.emit(GameEvent.PostStep, 0, 100);
    expect(scene['stage']).toBeUndefined();
    expect(memory).toEqual(baseline);
  });
});
