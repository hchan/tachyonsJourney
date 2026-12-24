import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FakeDocument } from '../testing/sceneHarness';
import type { MiniGameInit } from '../../../story/types';
import type { StringStageState } from '../../../three/stages/StringStage';

vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());
vi.mock('../winSparkle', () => ({ winSparkle: vi.fn() }));
const { FakeEmitter, createSceneHarness } = await import('../testing/sceneHarness');
const { StringGame } = await import('./StringGame');
const { ThreeHost, GameEvent, getThreeHost, peekThreeHost } =
  await import('../../../three/ThreeHost');
const { StringStage } = await import('../../../three/stages/StringStage');
const { MemoryRenderer, TestView } = await import('../../../three/testing/memoryRenderer');
const { STRING_MAX_DURATION_MS } = await import('../../../core/stringPath');

const init = {
  chapterId: 'ch12-you-found-me',
  spec: {
    id: 'ch12.game',
    family: 'follow-string',
    mission: 'Follow the string',
    howToPlay: 'Steer up and down',
    hint: 'Stay close',
  },
  difficulty: 'normal',
  reducedMotion: false,
  seed: 1,
} as MiniGameInit;

/** Generous for a loaded machine; each test may take three of these. */
const WAIT_MS = 8000;

type Harness = ReturnType<typeof createSceneHarness<InstanceType<typeof StringGame>>>;
let harness: Harness | undefined;
afterEach(() => {
  harness?.restore();
  harness = undefined;
  vi.restoreAllMocks();
});

/**
 * A harness whose document reports WebGL2 (or, with `webgl2: false`, none) and whose registry
 * can announce a setting change.
 */
function webglHarness({ webgl2 = true } = {}) {
  const h = createSceneHarness(StringGame, { init });
  harness = h;
  const doc = document as unknown as FakeDocument;
  const create = doc.createElement.bind(doc);
  const getContext = vi.fn<(kind: string) => object | null>(() => (webgl2 ? {} : null));
  doc.createElement = (tag: string) => {
    const node = create(tag);
    if (tag === 'canvas') Object.assign(node, { getContext });
    return node;
  };
  const registry = new FakeEmitter();
  Object.assign(h.scene, { registry: { get: () => undefined, events: registry } });
  return { h, registry, getContext };
}

/** The harness plus the game's one real ThreeHost, drawing into a MemoryRenderer. */
function setup(opts: { holdThree?: boolean; webgl2?: boolean } = {}) {
  const { h, registry, getContext } = webglHarness({ webgl2: opts.webgl2 });
  const game = (h.scene as unknown as { game: Parameters<typeof getThreeHost>[0] }).game;
  let release = (): void => {};
  const gate = opts.holdThree
    ? new Promise<void>((resolve) => (release = resolve))
    : Promise.resolve();
  const renderer = new MemoryRenderer();
  const hostReady = getThreeHost(game, {
    view: new TestView(),
    loadThree: async () => {
      await gate;
      return THREE;
    },
    createRenderer: () => renderer,
  });
  const mounts = vi.spyOn(ThreeHost.prototype, 'mountForScene');
  const states = vi.spyOn(StringStage.prototype, 'setState');
  const lastState = (): StringStageState | undefined => states.mock.lastCall?.[0];
  /** Phaser's poststep: the host draws, so the renderer uploads the stage's resources. */
  const draw = (timeMs: number): void => {
    (game.events as unknown as { emit(e: string, t: number): void }).emit(
      GameEvent.PostStep,
      timeMs,
    );
  };
  return {
    h,
    registry,
    getContext,
    renderer,
    hostReady,
    release,
    mounts,
    states,
    lastState,
    draw,
  };
}

/** The stage loads by dynamic import, which needs real macrotasks. */
async function mounted(hostReady: ReturnType<typeof getThreeHost>) {
  const host = await hostReady;
  await vi.waitFor(() => expect(host.activeStage).toBeInstanceOf(StringStage), {
    timeout: WAIT_MS,
  });
  return { host, stage: host.activeStage as InstanceType<typeof StringStage> };
}

/** Long enough for a pending load to finish, for tests that expect nothing to happen. */
const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 100));

const key = (h: Harness, name: string): void => {
  (h.scene.input.keyboard as unknown as { emit(e: string): void }).emit(name);
};

describe('StringGame 3D string', { timeout: 3 * WAIT_MS }, () => {
  it('mounts one stage, and playing to the win and shutting down frees all of it', async () => {
    const { h, renderer, hostReady, draw } = setup();
    const host0 = { ...renderer.info.memory };
    h.create();
    const { host, stage } = await mounted(hostReady);
    draw(16);
    expect(renderer.info.memory.geometries).toBeGreaterThan(host0.geometries);
    expect(renderer.materials).toBeGreaterThan(0);
    key(h, 'keydown-S');
    for (let t = 0; t < STRING_MAX_DURATION_MS + 2000 && h.results.length === 0; t += 50) {
      h.update(50);
      draw(t);
    }
    expect(h.results[0]?.outcome).toBe('won');
    h.shutdown();
    expect(stage.isDisposed).toBe(true);
    expect(host.activeStage).toBeNull();
    expect(renderer.info.memory).toEqual(host0);
    expect(renderer.materials).toBe(0);
    expect(h.sceneListeners()).toBe(0);
  });

  it('leaves exactly one stage mounted after restarting twice', async () => {
    const { h, renderer, hostReady, mounts, draw } = setup();
    const baseline = { ...renderer.info.memory };
    const drawRun = (timeMs: number): void => {
      draw(timeMs);
      expect(renderer.info.memory.geometries).toBeGreaterThan(baseline.geometries);
    };
    for (let i = 0; i < 2; i++) {
      h.create();
      await mounted(hostReady);
      drawRun(16 * (i + 1));
      h.shutdown();
    }
    h.create();
    const { stage } = await mounted(hostReady);
    await settle();
    drawRun(48);
    const stages = mounts.mock.calls.map((c) => c[1] as InstanceType<typeof StringStage>);
    expect(stages).toHaveLength(3);
    expect(stages.filter((s) => !s.isDisposed)).toEqual([stage]);
    h.shutdown();
    expect(renderer.info.memory).toEqual(baseline);
    expect(renderer.materials).toBe(0);
  });

  it('mounts only the last run when restarts overtake the load', async () => {
    const { h, hostReady, release, mounts } = setup({ holdThree: true });
    h.create();
    h.shutdown();
    h.create();
    h.shutdown();
    h.create();
    release();
    await mounted(hostReady);
    await settle();
    expect(mounts).toHaveBeenCalledTimes(1);
  });

  it('mounts nothing when the load finishes after shutdown', async () => {
    const { h, renderer, hostReady, release, mounts } = setup({ holdThree: true });
    h.create();
    h.shutdown();
    release();
    const host = await hostReady;
    await settle();
    expect(mounts).not.toHaveBeenCalled();
    expect(host.activeStage).toBeNull();
    expect(renderer.info.memory).toEqual({ geometries: 0, textures: 0 });
    // The same pipeline does mount for a live scene, so the check above is not vacuous.
    h.create();
    await mounted(hostReady);
    expect(mounts).toHaveBeenCalledTimes(1);
  });

  it('passes reduced motion turned on mid-game to the stage', async () => {
    const { h, registry, hostReady } = setup();
    h.create();
    const { stage } = await mounted(hostReady);
    expect(stage.reducedMotion).toBe(false);
    registry.emit('changedata-reducedMotion', null, true);
    expect(stage.reducedMotion).toBe(true);
    registry.emit('changedata-reducedMotion', null, false);
    expect(stage.reducedMotion).toBe(false);
  });

  it('gives the stage reduced motion turned on while it was still loading', async () => {
    const { h, registry, hostReady, release } = setup({ holdThree: true });
    h.create();
    registry.emit('changedata-reducedMotion', null, true);
    release();
    const { stage } = await mounted(hostReady);
    await settle();
    expect(stage.reducedMotion).toBe(true);
  });

  it('sends the tugs, and restarts the tug at every bead reached', async () => {
    const { h, hostReady, lastState } = setup();
    h.create();
    await mounted(hostReady);
    await settle();
    expect(lastState()).toMatchObject({ progress: 0, tugs: 0, reachedCount: 0 });
    h.update(50);
    key(h, 'keydown-SPACE');
    expect(lastState()).toMatchObject({ tugs: 1, msSinceTug: 0 });
    h.update(50);
    expect(lastState()).toMatchObject({ tugs: 1, msSinceTug: 50 });
    key(h, 'keydown-SPACE');
    expect(lastState()).toMatchObject({ tugs: 2, msSinceTug: 0 });
    for (let t = 0; t < 1000; t += 50) h.update(50);
    // Bead 0 sits at the start, so the first glide step reached it; then time runs on.
    expect(lastState()).toMatchObject({ tugs: 3, reachedCount: 1, msSinceTug: 950 });
    for (let t = 0; t < STRING_MAX_DURATION_MS && (lastState()?.reachedCount ?? 0) < 2; t += 50)
      h.update(50);
    expect(lastState()).toMatchObject({ tugs: 4, reachedCount: 2, msSinceTug: 0 });
    expect(lastState()?.progress).toBeGreaterThan(0);

    (h.scene as unknown as { resetAttempt(): void }).resetAttempt();
    expect(lastState()).toEqual({ progress: 0, tugs: 0, msSinceTug: 0, reachedCount: 0 });
  });

  it('does not count a skipped opening as a tug, and lets the last tug die after the win', async () => {
    const { h, hostReady, lastState } = setup();
    h.create();
    await mounted(hostReady);
    await settle();
    h.update(50);
    key(h, 'keydown-S');
    expect(lastState()?.tugs).toBe(0);
    for (let t = 0; t < STRING_MAX_DURATION_MS + 2000 && h.results.length === 0; t += 50)
      h.update(50);
    const atWin = lastState()?.msSinceTug ?? 0;
    for (let i = 0; i < 20; i++) h.update(50);
    expect(lastState()?.msSinceTug).toBe(atWin + 1000);
  });

  it('mounts no stage without WebGL2, and the 2D game still plays', async () => {
    const { h, getContext, renderer, hostReady, mounts, draw } = setup({ webgl2: false });
    h.create();
    const host = await hostReady;
    await settle();
    expect(getContext).toHaveBeenCalledWith('webgl2');
    key(h, 'keydown-S');
    for (let t = 0; t < STRING_MAX_DURATION_MS + 2000 && h.results.length === 0; t += 50) {
      h.update(50);
      draw(t);
    }
    expect(h.results[0]?.outcome).toBe('won');
    expect(mounts).not.toHaveBeenCalled();
    expect(host.activeStage).toBeNull();
    expect(renderer.info.memory).toEqual({ geometries: 0, textures: 0 });
    h.shutdown();
    expect(h.sceneListeners()).toBe(0);
  });

  it('plays on unchanged when the 3D cannot load', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { h } = webglHarness();
    // No host was made for this game and the fake page has no #three-layer, so loading fails.
    h.create();
    await vi.waitFor(() => expect(error).toHaveBeenCalled(), { timeout: WAIT_MS });
    const game = (h.scene as unknown as { game: Parameters<typeof peekThreeHost>[0] }).game;
    expect(peekThreeHost(game)).toBeNull();
    key(h, 'keydown-S');
    for (let t = 0; t < STRING_MAX_DURATION_MS + 2000 && h.results.length === 0; t += 50)
      h.update(50);
    expect(h.results[0]?.outcome).toBe('won');
    h.shutdown();
    expect(h.sceneListeners()).toBe(0);
  });
});
