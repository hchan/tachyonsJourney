import { EventEmitter } from 'node:events';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  GameEvent,
  SCENE_SHUTDOWN,
  getThreeHost,
  type CanvasLike,
  type GameLike,
  type HostView,
  type Rect,
  type RendererLike,
} from './ThreeHost';
import { PlanetStage } from './stages/PlanetStage';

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
      if (!(obj instanceof THREE.Mesh)) return;
      upload(obj.geometry, 'geometries');
      const materials: THREE.Material[] = Array.isArray(obj.material)
        ? obj.material
        : [obj.material];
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

async function setup() {
  const game: GameLike & { events: EventEmitter } = {
    events: new EventEmitter(),
    scale: new EventEmitter(),
    canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }) },
  };
  const renderer = new MemoryRenderer();
  const host = await getThreeHost(game, {
    view: new TestView(),
    loadThree: async () => THREE,
    createRenderer: () => renderer,
  });
  return { game, host, renderer };
}

describe('PlanetStage GPU memory', () => {
  it('returns geometries and textures to baseline when the scene shuts down', async () => {
    const { game, host, renderer } = await setup();
    const memory = renderer.info.memory;
    const baseline = { ...memory };
    const sceneEvents = new EventEmitter();

    const stage = new PlanetStage(THREE);
    host.mountForScene(sceneEvents, stage);
    game.events.emit(GameEvent.PostStep, 0, 16);
    expect(memory.geometries).toBeGreaterThan(baseline.geometries);
    expect(memory.textures).toBeGreaterThan(baseline.textures);

    sceneEvents.emit(SCENE_SHUTDOWN);
    expect(stage.isDisposed).toBe(true);
    expect(memory).toEqual(baseline);
    host.destroy();
  });

  it('stays at baseline over repeated enter and exit', async () => {
    const { game, host, renderer } = await setup();
    const baseline = { ...renderer.info.memory };
    for (let i = 0; i < 5; i++) {
      const sceneEvents = new EventEmitter();
      host.mountForScene(sceneEvents, new PlanetStage(THREE, { seed: i }));
      game.events.emit(GameEvent.PostStep, i * 100, 100);
      sceneEvents.emit(SCENE_SHUTDOWN);
      expect(renderer.info.memory).toEqual(baseline);
    }
    host.destroy();
  });
});
