import { EventEmitter } from 'node:events';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TRAILER_SHOTS } from '../../../story/trailer';
import { shotMs } from '../../../core/trailerTimeline';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));
const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
vi.mock('../../ui/particleTexture', () => ({ ensureParticleTexture: () => 'particle' }));
vi.mock('../../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));

const { TrailerScene } = await import('./TrailerScene');
const { GameEvent, getThreeHost } = await import('../../../three/ThreeHost');
import type { GameLike } from '../../../three/ThreeHost';
import { MemoryRenderer, TestView } from '../../../three/testing/memoryRenderer';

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
  emit(e: string, ...args: unknown[]): void {
    for (const s of this.subs.filter((x) => x.e === e)) {
      this.off(e, s.fn, s.ctx);
      s.fn.apply(s.ctx, args);
    }
  }
}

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

const flush = async (): Promise<void> => {
  await new Promise((r) => setTimeout(r, 50));
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

const waitFor = async (cond: () => boolean, what: string): Promise<void> => {
  for (let i = 0; i < 200 && !cond(); i++) await new Promise((r) => setTimeout(r, 10));
  if (!cond()) throw new Error(`timed out after 2000 ms waiting for ${what}`);
};

async function setup(opts: { holdHost?: boolean } = {}) {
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

function makeScene(game: unknown, onDone: () => void) {
  uiRoot.el = new FakeEl();
  const events = new SceneEvents();
  const dust = { stop: () => undefined, destroy: () => undefined, setDepth: () => dust };
  const rect: Record<string, unknown> = {};
  rect['setDepth'] = () => rect;
  rect['setAlpha'] = () => rect;
  rect['destroy'] = () => undefined;
  const scene = new TrailerScene() as unknown as {
    init(d: unknown): void;
    create(): void;
    update(t: number, d: number): void;
    [k: string]: unknown;
  };
  Object.assign(scene, {
    game,
    events,
    registry: { get: () => false, events: new EventEmitter() },
    scale: { width: 1280, height: 720 },
    add: { rectangle: () => rect, particles: () => dust },
    input: new EventEmitter(),
  });
  scene.init({ reducedMotion: false, onDone });
  scene.create();
  let clock = 0;
  const run = (ms: number): void => {
    for (let left = ms; left > 0; left -= 50) {
      clock += Math.min(50, left);
      scene.update(clock, Math.min(50, left));
    }
  };
  return { scene, events, run };
}

afterEach(() => vi.unstubAllGlobals());

describe('TrailerScene GPU memory', () => {
  it('returns to baseline after every shot swap and after shutdown', async () => {
    const { game, gameEvents, renderer } = await setup();
    const host = await getThreeHost(game as unknown as GameLike);
    const baseline = { ...renderer.info.memory };
    const { events, run } = makeScene(game, () => undefined);
    for (let i = 0; i < TRAILER_SHOTS.length; i++) {
      await waitFor(() => host.activeStage !== null, `the stage for shot ${i}`);
      const stage = host.activeStage as unknown as { isDisposed: boolean };
      gameEvents.emit(GameEvent.PostStep, 0, 100);
      expect(renderer.info.memory.geometries).toBeGreaterThan(baseline.geometries);
      // Run to the next shot: the old stage goes at the swap. The last shot ends the trailer instead.
      if (i === TRAILER_SHOTS.length - 1) break;
      run(shotMs(i, false));
      expect(stage.isDisposed, `shot ${i}`).toBe(true);
      expect(host.activeStage).toBeNull();
      expect(renderer.info.memory, `after swap ${i}`).toEqual(baseline);
      expect(renderer.materials).toBe(0);
    }
    events.emit('shutdown');
    expect(renderer.info.memory).toEqual(baseline);
  });

  it('returns to baseline after a mid-shot skip plus shutdown', async () => {
    const { game, gameEvents, renderer } = await setup();
    const host = await getThreeHost(game as unknown as GameLike);
    const baseline = { ...renderer.info.memory };
    const onDone = vi.fn();
    const { scene, events, run } = makeScene(game, onDone);
    await waitFor(() => host.activeStage !== null, 'the first stage');
    gameEvents.emit(GameEvent.PostStep, 0, 100);
    expect(renderer.info.memory.geometries).toBeGreaterThan(baseline.geometries);
    run(1500);
    (scene as unknown as { finish(): void }).finish();
    run(2000);
    expect(onDone).toHaveBeenCalledOnce();
    events.emit('shutdown');
    expect(renderer.info.memory).toEqual(baseline);
    expect(renderer.materials).toBe(0);
    expect(host.activeStage).toBeNull();
  });

  it('never shows a mount that resolves after shutdown', async () => {
    const { game, gameEvents, renderer, release } = await setup({ holdHost: true });
    const baseline = { ...renderer.info.memory };
    const { events } = makeScene(game, () => undefined);
    events.emit('shutdown');
    release();
    await flush();
    const host = await getThreeHost(game as unknown as GameLike);
    gameEvents.emit(GameEvent.PostStep, 0, 100);
    expect(host.activeStage).toBeNull();
    expect(renderer.info.memory).toEqual(baseline);
  });

  it('shows only the latest shot when swaps happen before the host is ready', async () => {
    const { game, gameEvents, renderer, release } = await setup({ holdHost: true });
    const baseline = { ...renderer.info.memory };
    const { events, run } = makeScene(game, () => undefined);
    run(shotMs(0, false) + shotMs(1, false) + 200);
    release();
    const host = await getThreeHost(game as unknown as GameLike);
    await waitFor(() => host.activeStage !== null, 'the current shot stage');
    gameEvents.emit(GameEvent.PostStep, 0, 100);
    events.emit('shutdown');
    expect(host.activeStage).toBeNull();
    expect(renderer.info.memory).toEqual(baseline);
    expect(renderer.materials).toBe(0);
  });
});
