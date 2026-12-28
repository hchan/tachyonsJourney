import { computeRenderScale } from '../core/renderScale';
import { EventEmitter } from 'node:events';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  GameEvent,
  SCENE_SHUTDOWN,
  ScaleEvent,
  getThreeHost,
  pixelRatioFor,
  type CanvasLike,
  type CanvasStyleLike,
  type GameLike,
  type HostView,
  type Rect,
  type RendererLike,
} from './ThreeHost';
import { ThreeStage, type ThreeModule } from './ThreeStage';
import {
  PlanetStage,
  REDUCED_MOTION_FACTOR,
  planetAngle,
  planetPixels,
} from './stages/PlanetStage';

// three's scene graph, geometries, materials and textures run in Node; only WebGL does not.
// So stages use the real three module and only the renderer is a recording stand-in.

type CanvasListener = (event: { preventDefault(): void }) => void;

class RecordingRenderer implements RendererLike {
  readonly canvasListeners = new Map<string, Set<CanvasListener>>();
  readonly domElement: CanvasLike = {
    addEventListener: (type: string, fn: CanvasListener) => {
      const set = this.canvasListeners.get(type) ?? new Set<CanvasListener>();
      set.add(fn);
      this.canvasListeners.set(type, set);
    },
    removeEventListener: (type: string, fn: CanvasListener) => {
      this.canvasListeners.get(type)?.delete(fn);
    },
    style: {
      position: '',
      left: '',
      top: '',
      width: '',
      height: '',
      pointerEvents: '',
      visibility: '',
    },
  };
  readonly info = { memory: { geometries: 0, textures: 0 } };
  pixelRatio = 1;
  sizes: Array<[number, number, boolean | undefined]> = [];
  renders: Array<[THREE.Object3D, THREE.Camera]> = [];
  disposed = 0;
  contextLost = 0;
  forceContextLoss(): void {
    this.contextLost++;
  }
  setPixelRatio(ratio: number): void {
    this.pixelRatio = ratio;
  }
  setSize(width: number, height: number, updateStyle?: boolean): void {
    this.sizes.push([width, height, updateStyle]);
  }
  render(scene: THREE.Object3D, camera: THREE.Camera): void {
    this.renders.push([scene, camera]);
  }
  dispose(): void {
    this.disposed++;
  }
}

class TestView implements HostView {
  rect: Rect = { left: 0, top: 0, width: 1280, height: 720 };
  dpr = 1;
  attached: CanvasLike[] = [];
  attach(canvas: CanvasLike): void {
    this.attached.push(canvas);
  }
  detach(canvas: CanvasLike): void {
    this.attached = this.attached.filter((c) => c !== canvas);
  }
  measure(): Rect {
    return this.rect;
  }
  devicePixelRatio(): number {
    return this.dpr;
  }
}

function makeGame(): GameLike & { events: EventEmitter; scale: EventEmitter } {
  return {
    events: new EventEmitter(),
    scale: new EventEmitter(),
    canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }) },
  };
}

function listenerTotal(e: EventEmitter): number {
  return e.eventNames().reduce((n, name) => n + e.listenerCount(name), 0);
}

async function setup() {
  const game = makeGame();
  const view = new TestView();
  const renderers: RecordingRenderer[] = [];
  let loads = 0;
  const host = await getThreeHost(game, {
    view,
    loadThree: async () => {
      loads++;
      return THREE;
    },
    createRenderer: () => {
      const r = new RecordingRenderer();
      renderers.push(r);
      return r;
    },
  });
  return { game, view, renderers, host, loads: () => loads };
}

/** Records every GPU-backed resource a stage creates and whether three saw it disposed. */
function watchDisposal(stage: ThreeStage): { total: number; disposed: () => number } {
  const seen = new Set<THREE.EventDispatcher<{ dispose: object }>>();
  let disposed = 0;
  stage.scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      seen.add(obj.geometry);
      const materials: THREE.Material[] = Array.isArray(obj.material)
        ? obj.material
        : [obj.material];
      for (const m of materials) {
        seen.add(m);
        for (const value of Object.values(m)) if (value instanceof THREE.Texture) seen.add(value);
      }
    }
  });
  for (const r of seen) r.addEventListener('dispose', () => disposed++);
  return { total: seen.size, disposed: () => disposed };
}

class CountingStage extends ThreeStage {
  readonly camera = new this.three.PerspectiveCamera(50, 1, 0.1, 10);
  updates: number[] = [];
  constructor(three: ThreeModule) {
    super(three);
    const geo = this.own(new three.BoxGeometry());
    const mat = this.own(new three.MeshBasicMaterial());
    this.scene.add(new three.Mesh(geo, mat));
  }
  override update(time: number): void {
    this.updates.push(time);
  }
}

describe('ThreeStage disposal bookkeeping', () => {
  it('frees every geometry, material and texture of the planet exactly once', () => {
    const stage = new PlanetStage(THREE);
    const watch = watchDisposal(stage);
    expect(watch.total).toBe(3); // sphere geometry, material, surface texture
    stage.dispose();
    expect(watch.disposed()).toBe(3);
    stage.dispose();
    expect(watch.disposed()).toBe(3);
    expect(stage.isDisposed).toBe(true);
    expect(stage.ownedCount).toBe(0);
    expect(stage.scene.children).toHaveLength(0);
  });

  it('refuses to own resources after dispose', () => {
    class Late extends CountingStage {
      addLate(): void {
        this.own(new this.three.BoxGeometry());
      }
    }
    const stage = new Late(THREE);
    stage.dispose();
    expect(() => stage.addLate()).toThrow(/after dispose/);
  });
});

/** Updates a stage every 100 ms from one time to another (a stage clamps longer steps). */
function runSteps(stage: { update(t: number): void }, from: number, to: number): void {
  for (let t = from + 100; t < to; t += 100) stage.update(t);
  stage.update(to);
}

describe('PlanetStage', () => {
  it('turns as a function of time, not of frame count', () => {
    const a = new PlanetStage(THREE);
    const b = new PlanetStage(THREE);
    a.update(1000);
    runSteps(a, 1000, 31_000);
    b.update(1000);
    for (let t = 1016; t <= 31_000; t += 16) b.update(t);
    b.update(31_000);
    // 30 s at 2 turns/min is whole turns, so compare as angles on the circle.
    const turn = Math.PI * 2;
    const apart = (x: number, y: number): number => {
      const gap = (((x - y) % turn) + turn) % turn;
      return Math.min(gap, turn - gap);
    };
    expect(apart(a.planet.rotation.y, b.planet.rotation.y)).toBeLessThan(1e-9);
    expect(apart(a.planet.rotation.y, planetAngle(30_000, 2, false))).toBeLessThan(1e-9);
    a.dispose();
    b.dispose();
  });

  it('switches reduced motion at runtime without a jump', () => {
    const stage = new PlanetStage(THREE);
    stage.update(0);
    runSteps(stage, 0, 10_000);
    const before = stage.planet.rotation.y;
    stage.reducedMotion = true;
    runSteps(stage, 10_000, 20_000);
    const gained = stage.planet.rotation.y - before;
    expect(gained).toBeCloseTo(planetAngle(10_000, 2, true), 10);
    stage.dispose();
  });

  it('turns slower with reduced motion', () => {
    expect(planetAngle(5000, 2, true)).toBeCloseTo(
      planetAngle(5000, 2, false) * REDUCED_MOTION_FACTOR,
      10,
    );
  });

  it('makes the same surface for the same seed', () => {
    const p = planetPixels(3, 32, 16);
    expect(p).toHaveLength(32 * 16 * 4);
    expect(planetPixels(3, 32, 16)).toEqual(p);
    expect(planetPixels(4, 32, 16)).not.toEqual(p);
  });
});

describe('ThreeHost', () => {
  it('is created once per game: one load, one renderer, one context', async () => {
    const { game, host, renderers, loads } = await setup();
    const again = await getThreeHost(game, { createRenderer: () => new RecordingRenderer() });
    expect(again).toBe(host);
    expect(renderers).toHaveLength(1);
    expect(loads()).toBe(1);
    host.destroy();
  });

  it('loads three with a dynamic import when no loader is given', async () => {
    const game = makeGame();
    const host = await getThreeHost(game, {
      view: new TestView(),
      createRenderer: () => new RecordingRenderer(),
    });
    expect(typeof host.three.WebGLRenderer).toBe('function');
    host.destroy();
  });

  it('renders the mounted stage on Phaser poststep only, and pauses while hidden', async () => {
    const { game, host, renderers } = await setup();
    const r = renderers[0]!;
    game.events.emit(GameEvent.PostStep, 0, 16);
    expect(r.renders).toHaveLength(0);
    expect(r.domElement.style.visibility).toBe('hidden');

    const stage = new CountingStage(THREE);
    host.mount(stage);
    expect(r.domElement.style.visibility).toBe('visible');
    game.events.emit(GameEvent.PostStep, 16, 16);
    expect(r.renders).toEqual([[stage.scene, stage.camera]]);
    expect(stage.updates).toEqual([16]);

    game.events.emit(GameEvent.Hidden);
    game.events.emit(GameEvent.PostStep, 32, 16);
    expect(r.renders).toHaveLength(1);
    game.events.emit(GameEvent.Visible);
    game.events.emit(GameEvent.PostStep, 48, 16);
    expect(r.renders).toHaveLength(2);
    host.destroy();
  });

  it('caps rendering at 30 fps by elapsed time', async () => {
    const { game, host, renderers } = await setup();
    const r = renderers[0]!;
    host.mount(new CountingStage(THREE));
    for (let i = 0; i < 60; i++) game.events.emit(GameEvent.PostStep, i * 16.7, 16.7);
    expect(r.renders.length).toBeGreaterThan(20);
    expect(r.renders.length).toBeLessThanOrEqual(30);
    host.destroy();
  });

  it('does not render while occluded; every reason must be cleared to resume', async () => {
    const { game, host, renderers } = await setup();
    const r = renderers[0]!;
    host.mount(new CountingStage(THREE));
    host.setOccluded('a', true);
    host.setOccluded('b', true);
    for (let i = 0; i < 10; i++) game.events.emit(GameEvent.PostStep, i * 50, 50);
    expect(r.renders).toHaveLength(0);
    host.setOccluded('a', false);
    expect(host.isOccluded).toBe(true);
    game.events.emit(GameEvent.PostStep, 600, 50);
    expect(r.renders).toHaveLength(0);
    host.setOccluded('b', false);
    expect(host.isOccluded).toBe(false);
    game.events.emit(GameEvent.PostStep, 650, 16);
    expect(r.renders).toHaveLength(1);
    host.destroy();
  });

  it('keeps the back canvas on the Phaser canvas through 10 resizes and orientation changes', async () => {
    const { game, view, host, renderers } = await setup();
    const r = renderers[0]!;
    const stage = new CountingStage(THREE);
    host.mount(stage);
    const style: CanvasStyleLike = r.domElement.style;
    expect(style.position).toBe('absolute');
    expect(style.pointerEvents).toBe('none');
    for (let i = 0; i < 10; i++) {
      const portrait = i % 2 === 1;
      view.rect = portrait
        ? { left: 0, top: 120.5 + i, width: 390, height: 219.375 }
        : { left: 37.25 + i, top: 0, width: 1100 - i * 10, height: (1100 - i * 10) * (9 / 16) };
      view.dpr = portrait ? 3 : 1.5;
      game.scale.emit(
        portrait ? ScaleEvent.OrientationChange : ScaleEvent.Resize,
        'resize-args-ignored',
      );
      expect(style.left).toBe(`${view.rect.left}px`);
      expect(style.top).toBe(`${view.rect.top}px`);
      expect(style.width).toBe(`${view.rect.width}px`);
      expect(style.height).toBe(`${view.rect.height}px`);
      expect(r.sizes.at(-1)).toEqual([view.rect.width, view.rect.height, false]);
      expect(r.pixelRatio).toBeCloseTo(
        portrait
          ? 2
          : (1280 * computeRenderScale({ displayWidth: view.rect.width, dpr: 1.5 })) /
              view.rect.width,
        10,
      );
      expect(stage.camera.aspect).toBeCloseTo(view.rect.width / view.rect.height, 10);
    }
    host.destroy();
  });

  it('disposes the stage on scene shutdown and leaks nothing over 50 enter/exit cycles', async () => {
    const { game, host, renderers } = await setup();
    const baseGame = listenerTotal(game.events);
    const baseScale = listenerTotal(game.scale);
    const sceneEvents = new EventEmitter();
    for (let i = 0; i < 50; i++) {
      const stage = new PlanetStage(THREE, { seed: i });
      const watch = watchDisposal(stage);
      host.mountForScene(sceneEvents, stage);
      game.events.emit(GameEvent.PostStep, i * 16, 16);
      sceneEvents.emit(SCENE_SHUTDOWN);
      expect(stage.isDisposed).toBe(true);
      expect(watch.disposed()).toBe(watch.total);
      expect(host.activeStage).toBeNull();
    }
    expect(listenerTotal(sceneEvents)).toBe(0);
    expect(listenerTotal(game.events)).toBe(baseGame);
    expect(listenerTotal(game.scale)).toBe(baseScale);
    expect(renderers).toHaveLength(1);
    expect(renderers[0]!.disposed).toBe(0);
    host.destroy();
    // 50 real stages: slower than the default 5 s limit on a busy computer.
  }, 30_000);

  it('mounting a new stage disposes the old one and drops its shutdown hook', async () => {
    const { host } = await setup();
    const sceneEvents = new EventEmitter();
    const first = new CountingStage(THREE);
    host.mountForScene(sceneEvents, first);
    const second = new CountingStage(THREE);
    host.mount(second);
    expect(first.isDisposed).toBe(true);
    expect(listenerTotal(sceneEvents)).toBe(0);
    expect(host.activeStage).toBe(second);
    host.destroy();
    expect(second.isDisposed).toBe(true);
  });

  it('destroy removes all listeners, frees the canvas and disposes the renderer once', async () => {
    const { game, view, host, renderers } = await setup();
    host.destroy();
    host.destroy();
    expect(listenerTotal(game.events)).toBe(0);
    expect(listenerTotal(game.scale)).toBe(0);
    expect(view.attached).toHaveLength(0);
    expect(renderers[0]!.disposed).toBe(1);
    expect(() => host.mount(new CountingStage(THREE))).toThrow(/after destroy/);
    const fresh = await getThreeHost(game, { view, createRenderer: () => new RecordingRenderer() });
    expect(fresh).not.toBe(host);
    fresh.destroy();
  });

  it('destroy still disposes the renderer and removes listeners when a stage dispose throws', async () => {
    const { game, view, host, renderers } = await setup();
    const sceneEvents = new EventEmitter();
    const stage = new CountingStage(THREE);
    const order: string[] = [];
    (stage as unknown as { own(r: { dispose(): void }): void }).own({
      dispose: () => {
        order.push('bad');
        throw new Error('boom');
      },
    });
    const watch = watchDisposal(stage);
    host.mountForScene(sceneEvents, stage);
    expect(() => host.destroy()).toThrow(AggregateError);
    expect(order).toEqual(['bad']);
    expect(stage.isDisposed).toBe(true);
    expect(watch.disposed()).toBe(watch.total);
    expect(renderers[0]!.disposed).toBe(1);
    expect(renderers[0]!.contextLost).toBe(1);
    expect(listenerTotal(game.events)).toBe(0);
    expect(listenerTotal(game.scale)).toBe(0);
    expect(listenerTotal(sceneEvents)).toBe(0);
    expect(view.attached).toHaveLength(0);
    expect(host.isDestroyed).toBe(true);
  });

  it('lets a failed start be retried', async () => {
    const game = makeGame();
    await expect(
      getThreeHost(game, {
        view: new TestView(),
        loadThree: async () => THREE,
        createRenderer: () => {
          throw new Error('no WebGL2');
        },
      }),
    ).rejects.toThrow(/WebGL2/);
    const host = await getThreeHost(game, {
      view: new TestView(),
      createRenderer: () => new RecordingRenderer(),
    });
    expect(host.isDestroyed).toBe(false);
    host.destroy();
  });

  it('mountForScene twice for one stage leaves a single shutdown hook', async () => {
    const { host } = await setup();
    const sceneEvents = new EventEmitter();
    const stage = new CountingStage(THREE);
    host.mountForScene(sceneEvents, stage);
    host.mountForScene(sceneEvents, stage);
    expect(listenerTotal(sceneEvents)).toBe(1);
    sceneEvents.emit(SCENE_SHUTDOWN);
    expect(stage.isDisposed).toBe(true);
    expect(listenerTotal(sceneEvents)).toBe(0);
    host.destroy();
  });

  it('loses the GPU context on destroy and destroys itself when the game does', async () => {
    const { game, host, renderers } = await setup();
    const stage = new PlanetStage(THREE);
    host.mountForScene(new EventEmitter(), stage);
    game.events.emit(GameEvent.Destroy);
    expect(host.isDestroyed).toBe(true);
    expect(stage.isDisposed).toBe(true);
    expect(renderers[0]!.contextLost).toBe(1);
    expect(renderers[0]!.disposed).toBe(1);
    expect(listenerTotal(game.events)).toBe(0);
  });
});

describe('ThreeHost disposal fixes', () => {
  it('returns renderer memory to baseline when a PlanetStage scene shuts down', async () => {
    const { host, renderers } = await setup();
    const memory = renderers[0]!.info.memory as { geometries: number; textures: number };
    const sceneEvents = new EventEmitter();
    const stage = new PlanetStage(THREE);
    // Fake renderer bookkeeping: GPU resources count up on upload, down on dispose.
    memory.geometries += 1;
    memory.textures += 1;
    stage.planet.geometry.addEventListener('dispose', () => (memory.geometries -= 1));
    const mat = stage.planet.material as THREE.MeshStandardMaterial;
    mat.map!.addEventListener('dispose', () => (memory.textures -= 1));
    host.mountForScene(sceneEvents, stage);
    expect(memory).toEqual({ geometries: 1, textures: 1 });
    sceneEvents.emit(SCENE_SHUTDOWN);
    expect(memory).toEqual({ geometries: 0, textures: 0 });
    expect(stage.isDisposed).toBe(true);
    host.destroy();
  });

  it('mountForScene twice for one stage leaves a single shutdown hook', async () => {
    const { host } = await setup();
    const a = new EventEmitter();
    const b = new EventEmitter();
    const stage = new CountingStage(THREE);
    host.mountForScene(a, stage);
    host.mountForScene(b, stage);
    expect(listenerTotal(a)).toBe(0);
    expect(listenerTotal(b)).toBe(1);
    host.destroy();
  });

  it('destroy forces context loss, and game destroy destroys the host', async () => {
    const { game, host, renderers } = await setup();
    game.events.emit(GameEvent.Destroy);
    expect(host.isDestroyed).toBe(true);
    expect(renderers[0]!.contextLost).toBe(1);
    expect(renderers[0]!.disposed).toBe(1);
    expect(listenerTotal(game.events)).toBe(0);
  });

  it('PlanetStage reduced motion can change at runtime without a jump', () => {
    const stage = new PlanetStage(THREE);
    stage.update(0);
    runSteps(stage, 0, 10_000);
    const before = stage.planet.rotation.y;
    stage.setReducedMotion(true);
    stage.update(10_000);
    expect(stage.planet.rotation.y).toBeCloseTo(before, 10);
    runSteps(stage, 10_000, 15_000);
    expect(stage.planet.rotation.y - before).toBeCloseTo(
      planetAngle(5000, 2, false) * REDUCED_MOTION_FACTOR,
      10,
    );
    stage.dispose();
  });
});

describe('pixelRatioFor', () => {
  it('keeps the ratio at 1280x720@1', () => {
    expect(pixelRatioFor(1, 2, 1280)).toBe(1);
  });
  it('gives a 2560-wide buffer at 1920x1080@1.25', () => {
    expect(1920 * pixelRatioFor(1.25, 2, 1920)).toBeCloseTo(2560, 6);
  });
  it('drops below 1 at 3840x2160@1 so the buffer is 2560 wide', () => {
    expect(pixelRatioFor(1, 2, 3840)).toBeCloseTo(2 / 3, 10);
  });
  it('matches the Phaser buffer width at many sizes', () => {
    for (const [w, dpr] of [
      [800, 1],
      [1280, 2],
      [1440, 1],
      [2560, 1],
      [2560, 2],
      [3840, 1.5],
    ] as const) {
      const k = computeRenderScale({ displayWidth: w, dpr });
      expect(w * pixelRatioFor(dpr, 3, w)).toBeCloseTo(1280 * k, 6);
    }
  });
});

describe('ThreeHost context loss', () => {
  function fire(r: RecordingRenderer, type: string): { prevented: boolean } {
    const e = {
      prevented: false,
      preventDefault() {
        this.prevented = true;
      },
    };
    for (const fn of [...(r.canvasListeners.get(type) ?? [])]) fn(e);
    return e;
  }

  it('stops rendering and hides the canvas while lost, then resumes on restore', async () => {
    const { game, host, renderers } = await setup();
    const r = renderers[0]!;
    host.mount(new CountingStage(THREE));
    game.events.emit(GameEvent.PostStep, 0, 100);
    expect(r.renders).toHaveLength(1);

    expect(fire(r, 'webglcontextlost').prevented).toBe(true);
    expect(host.isContextLost).toBe(true);
    expect(r.domElement.style.visibility).toBe('hidden');
    game.events.emit(GameEvent.PostStep, 100, 100);
    game.events.emit(GameEvent.PostStep, 200, 100);
    expect(r.renders).toHaveLength(1);

    fire(r, 'webglcontextrestored');
    expect(host.isContextLost).toBe(false);
    expect(r.domElement.style.visibility).toBe('visible');
    game.events.emit(GameEvent.PostStep, 300, 100);
    expect(r.renders).toHaveLength(2);
  });

  it('keeps the canvas hidden if a stage is mounted while lost', async () => {
    const { host, renderers } = await setup();
    const r = renderers[0]!;
    fire(r, 'webglcontextlost');
    host.mount(new CountingStage(THREE));
    expect(r.domElement.style.visibility).toBe('hidden');
  });

  it('removes both canvas listeners on destroy', async () => {
    const { host, renderers } = await setup();
    const r = renderers[0]!;
    expect(r.canvasListeners.get('webglcontextlost')?.size).toBe(1);
    expect(r.canvasListeners.get('webglcontextrestored')?.size).toBe(1);
    host.destroy();
    expect(r.canvasListeners.get('webglcontextlost')?.size).toBe(0);
    expect(r.canvasListeners.get('webglcontextrestored')?.size).toBe(0);
  });

  /** Memory bookkeeping like a GPU renderer: up on upload, down on dispose. */
  function track(
    r: RecordingRenderer,
    stage: PlanetStage,
  ): { geometries: number; textures: number } {
    const memory = r.info.memory as { geometries: number; textures: number };
    memory.geometries += 1;
    memory.textures += 1;
    stage.planet.geometry.addEventListener('dispose', () => (memory.geometries -= 1));
    const mat = stage.planet.material as THREE.MeshStandardMaterial;
    mat.map!.addEventListener('dispose', () => (memory.textures -= 1));
    return memory;
  }

  it('returns renderer memory to baseline after mount, lose, restore, unmount', async () => {
    const { game, host, renderers } = await setup();
    const r = renderers[0]!;
    const stage = new PlanetStage(THREE);
    const memory = track(r, stage);
    host.mount(stage);
    expect(memory).toEqual({ geometries: 1, textures: 1 });

    fire(r, 'webglcontextlost');
    expect(host.isContextLost).toBe(true);
    fire(r, 'webglcontextrestored');
    expect(host.isContextLost).toBe(false);
    game.events.emit(GameEvent.PostStep, 0, 100);
    expect(r.renders).toHaveLength(1);

    host.unmount(stage);
    expect(memory).toEqual({ geometries: 0, textures: 0 });
    host.destroy();
  });

  it('returns memory to baseline when a stage is disposed while the context is lost', async () => {
    const { host, renderers } = await setup();
    const r = renderers[0]!;
    const stage = new PlanetStage(THREE);
    const memory = track(r, stage);
    host.mount(stage);

    fire(r, 'webglcontextlost');
    expect(host.isContextLost).toBe(true);
    host.unmount(stage);
    expect(stage.isDisposed).toBe(true);
    expect(memory).toEqual({ geometries: 0, textures: 0 });

    fire(r, 'webglcontextrestored');
    expect(host.isContextLost).toBe(false);
    // Nothing is mounted, so the canvas stays hidden after the restore.
    expect(r.domElement.style.visibility).toBe('hidden');
    expect(memory).toEqual({ geometries: 0, textures: 0 });
    host.destroy();
  });

  it('handles loss on a canvas with real EventTarget semantics', async () => {
    // jsdom is not a dependency; Node's EventTarget gives real dispatch and cancelable events.
    const target = new EventTarget();
    const canvas: CanvasLike = {
      style: new RecordingRenderer().domElement.style,
      addEventListener: (type, fn) => target.addEventListener(type, fn as EventListener),
      removeEventListener: (type, fn) => target.removeEventListener(type, fn as EventListener),
    };
    const game = makeGame();
    const host = await getThreeHost(game, {
      view: new TestView(),
      loadThree: async () => THREE,
      createRenderer: () => Object.assign(new RecordingRenderer(), { domElement: canvas }),
    });
    const lost = new Event('webglcontextlost', { cancelable: true });
    target.dispatchEvent(lost);
    expect(lost.defaultPrevented).toBe(true);
    expect(host.isContextLost).toBe(true);
    target.dispatchEvent(new Event('webglcontextrestored'));
    expect(host.isContextLost).toBe(false);
    host.destroy();
  });

  it('destroy() while the context is lost removes both listeners from a real EventTarget', async () => {
    const target = new EventTarget();
    const canvas: CanvasLike = {
      style: new RecordingRenderer().domElement.style,
      addEventListener: (type, fn) => target.addEventListener(type, fn as EventListener),
      removeEventListener: (type, fn) => target.removeEventListener(type, fn as EventListener),
    };
    const game = makeGame();
    const host = await getThreeHost(game, {
      view: new TestView(),
      loadThree: async () => THREE,
      createRenderer: () => Object.assign(new RecordingRenderer(), { domElement: canvas }),
    });
    target.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    expect(host.isContextLost).toBe(true);
    host.destroy();
    // A surviving restored listener would flip the flag; a surviving lost listener would
    // preventDefault the event.
    target.dispatchEvent(new Event('webglcontextrestored'));
    expect(host.isContextLost).toBe(true);
    const again = new Event('webglcontextlost', { cancelable: true });
    target.dispatchEvent(again);
    expect(again.defaultPrevented).toBe(false);
  });
});

/** Emits `count` Phaser frames, `frameMs` apart, continuing the game's clock. */
function frames(
  game: { events: EventEmitter },
  clock: { now: number },
  frameMs: number,
  count: number,
): void {
  for (let i = 0; i < count; i++) {
    clock.now += frameMs;
    game.events.emit(GameEvent.PostStep, clock.now, frameMs);
  }
}

describe('ThreeHost resolution scaling', () => {
  it('lowers the pixel ratio in steps on slow frames, keeping the canvas in place', async () => {
    const { game, view, host, renderers } = await setup();
    const r = renderers[0]!;
    view.rect = { left: 10, top: 20, width: 1280, height: 720 };
    game.scale.emit(ScaleEvent.Resize);
    const style = { ...r.domElement.style };
    host.mount(new CountingStage(THREE));
    const clock = { now: 0 };
    frames(game, clock, 80, 80);
    expect(r.pixelRatio).toBeCloseTo(0.75, 10);
    frames(game, clock, 80, 200);
    expect(r.pixelRatio).toBeCloseTo(0.5, 10);
    expect(r.sizes.at(-1)).toEqual([1280, 720, false]);
    expect(r.domElement.style).toEqual({ ...style, visibility: 'visible' });
    host.destroy();
  });

  it('draws in the same frame as the resize, so the canvas never blinks', async () => {
    const { game, host, renderers } = await setup();
    const r = renderers[0]!;
    host.mount(new CountingStage(THREE));
    const clock = { now: 0 };
    let changes = 0;
    for (let i = 0; i < 300; i++) {
      const sizes = r.sizes.length;
      const renders = r.renders.length;
      // Under the 30 fps cap every other frame would not draw on its own.
      frames(game, clock, i % 2 === 0 ? 70 : 10, 1);
      if (r.sizes.length === sizes) continue;
      changes++;
      expect(r.renders.length).toBe(renders + 1);
    }
    expect(changes).toBe(2);
    host.destroy();
  });

  it('keeps full resolution on fast frames', async () => {
    const { game, host, renderers } = await setup();
    const r = renderers[0]!;
    host.mount(new CountingStage(THREE));
    const sizes = r.sizes.length;
    frames(game, { now: 0 }, 16.7, 3000);
    expect(r.pixelRatio).toBe(1);
    expect(r.sizes).toHaveLength(sizes);
    host.destroy();
  });

  it('carries the learnt step to the next scene and through window resizes', async () => {
    const { game, view, host, renderers } = await setup();
    const r = renderers[0]!;
    const sceneEvents = new EventEmitter();
    host.mountForScene(sceneEvents, new CountingStage(THREE));
    frames(game, { now: 0 }, 80, 80);
    sceneEvents.emit(SCENE_SHUTDOWN);
    host.mount(new CountingStage(THREE));
    expect(r.pixelRatio).toBeCloseTo(0.75, 10);
    view.dpr = 2;
    game.scale.emit(ScaleEvent.Resize);
    expect(r.pixelRatio).toBeCloseTo(1.5, 10);
    host.destroy();
  });

  it('does not count time with no stage, a covered game or a hidden tab', async () => {
    const { game, host, renderers } = await setup();
    const r = renderers[0]!;
    const clock = { now: 0 };
    frames(game, clock, 80, 500);
    host.mount(new CountingStage(THREE));
    for (let i = 0; i < 20; i++) {
      // Each round is shorter than the warm-up plus a slow spell.
      frames(game, clock, 80, 40);
      host.setOccluded('panel', true);
      frames(game, clock, 80, 100);
      host.setOccluded('panel', false);
      frames(game, clock, 80, 40);
      game.events.emit(GameEvent.Hidden);
      frames(game, clock, 80, 100);
      game.events.emit(GameEvent.Visible);
    }
    expect(r.pixelRatio).toBe(1);
    host.destroy();
  });

  it('stops at three quarters when the context has no antialiasing', async () => {
    const game = makeGame();
    const r = Object.assign(new RecordingRenderer(), {
      getContextAttributes: () => ({ antialias: false }),
    });
    const host = await getThreeHost(game, {
      view: new TestView(),
      loadThree: async () => THREE,
      createRenderer: () => r,
    });
    host.mount(new CountingStage(THREE));
    frames(game, { now: 0 }, 80, 600);
    expect(r.pixelRatio).toBeCloseTo(0.75, 10);
    host.destroy();
  });
});

describe('ThreeHost default renderer', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** `strict: false` stands for a browser that reports a major performance caveat. */
  async function antialiasFor(
    name: string,
    {
      strict = true,
      plain = true,
      broken,
    }: { strict?: boolean; plain?: boolean; broken?: 'getExtension' | 'getParameter' } = {},
  ): Promise<boolean | undefined> {
    let opened = 0;
    let released = 0;
    const context = () => ({
      RENDERER: 1,
      getExtension: (extension: string) => {
        if (extension !== 'WEBGL_debug_renderer_info') return { loseContext: () => released++ };
        if (broken === 'getExtension') throw new Error('getExtension');
        return { UNMASKED_RENDERER_WEBGL: 2 };
      },
      getParameter: (p: number) => {
        if (broken === 'getParameter') throw new Error('getParameter');
        return p === 2 ? name : 'WebKit WebGL';
      },
    });
    vi.stubGlobal('document', {
      createElement: () => ({
        getContext: (_: string, attributes?: WebGLContextAttributes) => {
          if (!(attributes?.failIfMajorPerformanceCaveat ? strict : plain)) return null;
          opened++;
          return context();
        },
      }),
    });
    let antialias: boolean | undefined;
    class Fake extends RecordingRenderer {
      constructor(options: { antialias?: boolean }) {
        super();
        antialias = options.antialias;
      }
    }
    const host = await getThreeHost(makeGame(), {
      view: new TestView(),
      loadThree: async () => ({ ...THREE, WebGLRenderer: Fake }) as unknown as ThreeModule,
    });
    host.destroy();
    expect(released).toBe(opened);
    expect(opened).toBeLessThanOrEqual(1);
    return antialias;
  }

  it('skips antialiasing where the browser draws in software', async () => {
    expect(await antialiasFor('ANGLE (Google, SwiftShader driver)')).toBe(false);
  });

  it('keeps antialiasing on a graphics chip', async () => {
    expect(await antialiasFor('ANGLE (Apple, ANGLE Metal Renderer: Apple M4 Pro)')).toBe(true);
  });

  it('skips antialiasing where the browser reports a major performance caveat', async () => {
    expect(await antialiasFor('WebKit WebGL', { strict: false })).toBe(false);
  });

  it.each(['getExtension', 'getParameter'] as const)(
    'releases the context even when %s throws',
    async (broken) => {
      // `antialiasFor` asserts that every opened context was released.
      expect(await antialiasFor('SwiftShader', { broken })).toBe(true);
    },
  );

  it('keeps antialiasing when neither question is answered', async () => {
    expect(await antialiasFor('', { strict: false, plain: false })).toBe(true);
  });
});
