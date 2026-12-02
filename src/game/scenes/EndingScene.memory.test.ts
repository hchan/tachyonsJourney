import { EventEmitter } from 'node:events';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));

const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
vi.mock('../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));
vi.mock('../ui/EndingsFoundList', () => ({
  EndingsFoundList: class {
    destroy(): void {}
  },
}));
vi.mock('../ui/EpilogueCards', () => ({
  EpilogueCards: class {
    destroy(): void {}
  },
}));

const { EndingScene } = await import('./EndingScene');
const { GameEvent, getThreeHost } = await import('../../three/ThreeHost');
import type { CanvasLike, GameLike, HostView, Rect, RendererLike } from '../../three/ThreeHost';

// Node has no WebGL, so this renderer stands in for three's own `info.memory` bookkeeping.
// It mimics the real WebGLRenderer: the first render that sees a geometry or texture uploads
// it (`info.memory` counts up), and the renderer's listener on that resource's `dispose` event
// frees it (counts down). It does NOT model: render targets, programs or shader compiles,
// context loss, uploads of resources not reachable from a Mesh, or any real GPU memory.
class MemoryRenderer implements RendererLike {
  readonly domElement: CanvasLike = {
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
  private readonly uploaded = new Set<object>();
  setPixelRatio(): void {}
  setSize(): void {}
  dispose(): void {}
  render(scene: THREE.Object3D): void {
    const memory = this.info.memory;
    const upload = (r: THREE.BufferGeometry | THREE.Texture, kind: 'geometries' | 'textures') => {
      if (this.uploaded.has(r)) return;
      this.uploaded.add(r);
      memory[kind]++;
      r.addEventListener('dispose', () => {
        this.uploaded.delete(r);
        memory[kind]--;
      });
    };
    scene.traverse((obj) => {
      // Meshes, Points and Lines all upload their geometry and material textures.
      const drawn = obj as THREE.Mesh;
      if (!drawn.geometry || !drawn.material) return;
      upload(drawn.geometry, 'geometries');
      const materials: THREE.Material[] = Array.isArray(drawn.material)
        ? drawn.material
        : [drawn.material];
      for (const m of materials) {
        for (const v of Object.values(m)) if (v instanceof THREE.Texture) upload(v, 'textures');
      }
    });
  }
}

class TestView implements HostView {
  attach(): void {}
  detach(): void {}
  measure(): Rect {
    return { left: 0, top: 0, width: 1280, height: 720 };
  }
  devicePixelRatio(): number {
    return 1;
  }
}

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

function makeScene(game: unknown, reduced = false) {
  uiRoot.el = new FakeEl();
  const events = new SceneEvents();
  const scene = new EndingScene() as unknown as {
    create(d?: unknown): void;
    [k: string]: unknown;
  };
  scene['game'] = game;
  scene['events'] = events;
  scene['registry'] = { get: (k: string) => (k === 'reducedMotion' ? reduced : undefined) };
  return { scene, events };
}

afterEach(() => vi.unstubAllGlobals());

describe('EndingScene GPU memory', () => {
  it('returns to baseline over create, shutdown, create, shutdown for every ending', async () => {
    const { game, gameEvents, renderer } = await setup();
    const memory = renderer.info.memory;
    const baseline = { ...memory };
    const { scene, events } = makeScene(game);
    for (const ending of ['big-rip', 'big-crunch', 'big-freeze', 'no-end', 'phase-transition']) {
      scene.create({ ending, found: [], onBack: () => undefined });
      await flush();
      gameEvents.emit(GameEvent.PostStep, 0, 100);
      expect(memory.geometries).toBeGreaterThan(baseline.geometries);
      expect(memory.textures).toBeGreaterThan(baseline.textures);
      events.emit('shutdown');
      expect(memory).toEqual(baseline);
    }
  });

  it('creates no stage when shutdown lands while the host is pending', async () => {
    const { game, gameEvents, renderer, release } = await setup({ holdHost: true });
    const memory = renderer.info.memory;
    const baseline = { ...memory };
    const { scene, events } = makeScene(game);
    scene.create({ found: [], onBack: () => undefined });
    events.emit('shutdown');
    release();
    await flush();
    const host = await getThreeHost(game as unknown as GameLike);
    gameEvents.emit(GameEvent.PostStep, 0, 100);
    expect(host.activeStage).toBeNull();
    expect(memory).toEqual(baseline);
  });

  it('mounts the stage once the host is ready and drops it on shutdown', async () => {
    const { game, renderer } = await setup();
    const host = await getThreeHost(game as unknown as GameLike);
    const { scene, events } = makeScene(game, true);
    scene.create({ ending: 'big-freeze', found: [], onBack: () => undefined });
    await flush();
    const stage = host.activeStage as unknown as { reducedMotion: boolean; isDisposed: boolean };
    expect(stage.reducedMotion).toBe(true);
    events.emit('shutdown');
    expect(stage.isDisposed).toBe(true);
    expect(host.activeStage).toBeNull();
    expect(renderer.info.memory).toEqual({ geometries: 0, textures: 0 });
  });

  it('disposes the stage when mounting it throws', async () => {
    const { game, renderer } = await setup();
    const host = await getThreeHost(game as unknown as GameLike);
    const baseline = { ...renderer.info.memory };
    let made: { isDisposed: boolean } | undefined;
    let freed = 0;
    let total = 0;
    vi.spyOn(host, 'mountForScene').mockImplementation((_events, stage) => {
      made = stage;
      stage.scene.traverse((n) => {
        const g = (n as THREE.Mesh).geometry;
        if (!g) return;
        total++;
        g.addEventListener('dispose', () => freed++);
      });
      throw new Error('mount failed');
    });
    const { scene } = makeScene(game);
    scene.create({ ending: 'big-rip', found: [], onBack: () => undefined });
    await flush();
    expect(made?.isDisposed).toBe(true);
    expect(total).toBeGreaterThan(0);
    expect(freed).toBe(total);
    expect(renderer.info.memory).toEqual(baseline);
  });
});
