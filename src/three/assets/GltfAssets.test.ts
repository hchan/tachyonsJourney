import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EventEmitter } from 'node:events';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { SCENE_SHUTDOWN, getThreeHost, type RendererLike } from '../ThreeHost';
import { ThreeStage } from '../ThreeStage';
import {
  collectGltfResources,
  defaultSource,
  loadGltf,
  type GltfLike,
  type GltfSource,
} from './GltfAssets';

class TestStage extends ThreeStage {
  readonly camera = new THREE.PerspectiveCamera();
}

// Two triangles sharing one buffer, as a data URI.
function tinyGltf(): string {
  const floats = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]);
  const bytes = new Uint8Array(floats.buffer);
  const uri = `data:application/octet-stream;base64,${Buffer.from(bytes).toString('base64')}`;
  const mesh = { primitives: [{ attributes: { POSITION: 0 }, material: 0 }] };
  return JSON.stringify({
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0, 1] }],
    nodes: [{ mesh: 0 }, { mesh: 1 }],
    meshes: [mesh, mesh],
    materials: [{ pbrMetallicRoughness: {} }],
    buffers: [{ byteLength: bytes.length, uri }],
    bufferViews: [{ buffer: 0, byteLength: bytes.length }],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: 3,
        type: 'VEC3',
        min: [0, 0, 0],
        max: [1, 1, 0],
      },
    ],
  });
}

/** Parses with the real GLTFLoader, then gives the material a DataTexture (no image decoding in Node). */
class ParsingSource implements GltfSource {
  readonly live = new Set<object>();
  gate: Promise<void> | null = null;
  parsed: Promise<void> = Promise.resolve();
  private markParsed = (): void => {};
  constructor() {
    this.parsed = new Promise<void>((resolve) => (this.markParsed = resolve));
  }
  async loadAsync(): Promise<GltfLike> {
    const gltf = await new GLTFLoader().parseAsync(tinyGltf(), '');
    const mat = (gltf.scene.getObjectByProperty('isMesh', true) as THREE.Mesh)
      .material as THREE.MeshStandardMaterial;
    const tex = () => new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    mat.map = tex();
    mat.normalMap = tex();
    // A second scene, not under gltf.scene, with a material array.
    const extra = new THREE.Scene();
    extra.add(
      new THREE.Mesh(new THREE.BoxGeometry(), [
        Object.assign(new THREE.MeshStandardMaterial(), { map: tex() }),
        new THREE.MeshBasicMaterial(),
      ]),
    );
    (gltf as { scenes: THREE.Object3D[] }).scenes.push(extra);
    trackIndependently(gltf, this.live);
    this.markParsed();
    if (this.gate) await this.gate;
    return gltf;
  }
}

/**
 * Counts live resources via their 'dispose' events. Walks the graph itself, without the
 * function under test, so a resource collectGltfResources misses stays "live".
 */
function trackIndependently(gltf: GltfLike, live: Set<object>): void {
  const watch = (r: object): void => {
    if (live.has(r)) return;
    live.add(r);
    (r as THREE.EventDispatcher<{ dispose: object }>).addEventListener('dispose', () =>
      live.delete(r),
    );
  };
  for (const root of [gltf.scene, ...(gltf.scenes ?? [])]) {
    root.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      watch(node.geometry);
      for (const m of Array.isArray(node.material) ? node.material : [node.material]) {
        watch(m);
        for (const v of Object.values(m)) if (v instanceof THREE.Texture) watch(v);
      }
    });
  }
}

describe('loadGltf', () => {
  // three's FileLoader reports progress with a browser ProgressEvent, which Node lacks.
  beforeAll(() => {
    vi.stubGlobal(
      'ProgressEvent',
      class extends Event {
        constructor(type: string, init: object = {}) {
          super(type);
          Object.assign(this, init);
        }
      },
    );
  });

  it('collects each geometry, material and texture once', () => {
    const source = new ParsingSource();
    return source.loadAsync().then((gltf) => {
      const set = collectGltfResources(gltf);
      const kinds = [...set].map((r) => r.constructor.name);
      // Scene 1: one shared standard material. Second scene: one more, plus a basic one.
      expect(kinds.filter((k) => k === 'MeshStandardMaterial')).toHaveLength(2);
      expect(kinds.filter((k) => k === 'MeshBasicMaterial')).toHaveLength(1);
      expect(kinds.filter((k) => k === 'BoxGeometry')).toHaveLength(1);
      // map + normalMap on the shared material (once), one map in the second scene.
      expect(set.size).toBe(source.live.size);
    });
  });

  it('frees everything on stage dispose, across 50 cycles', async () => {
    for (let i = 0; i < 50; i++) {
      const stage = new TestStage(THREE);
      const source = new ParsingSource();
      const gltf = await loadGltf(stage, 'x.glb', source);
      expect(gltf).not.toBeNull();
      const live = source.live;
      expect(live.size).toBeGreaterThan(0);
      expect(stage.ownedCount).toBe(live.size);
      stage.dispose();
      expect(live.size).toBe(0);
    }
  });

  it('frees the result at once when the stage is disposed mid-load', async () => {
    const stage = new TestStage(THREE);
    const source = new ParsingSource();
    let open!: () => void;
    source.gate = new Promise<void>((resolve) => (open = resolve));
    const pending = loadGltf(stage, 'x.glb', source);
    await source.parsed;
    stage.dispose();
    expect(source.live.size).toBeGreaterThan(0);
    open();
    expect(await pending).toBeNull();
    expect(source.live.size).toBe(0);
    expect(stage.ownedCount).toBe(0);
  });

  it('collects a SkinnedMesh skeleton and closes an ImageBitmap source', () => {
    const bone = new THREE.Bone();
    const mesh = new THREE.SkinnedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    mesh.add(bone);
    mesh.bind(new THREE.Skeleton([bone]));
    const skeletonDispose = vi.spyOn(mesh.skeleton, 'dispose');
    const close = vi.fn();
    const tex = new THREE.Texture({ close } as unknown as ImageBitmap);
    (mesh.material as THREE.MeshBasicMaterial).map = tex;
    const scene = new THREE.Scene();
    scene.add(mesh);
    const set = collectGltfResources({ scene });
    for (const r of set) r.dispose();
    expect(skeletonDispose).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledOnce();
  });

  it('returns null without loading when the stage is already disposed', async () => {
    const stage = new TestStage(THREE);
    stage.dispose();
    const loadAsync = vi.fn();
    expect(await loadGltf(stage, 'x.glb', { loadAsync })).toBeNull();
    expect(loadAsync).not.toHaveBeenCalled();
  });

  it('adopting the same resource twice does not inflate ownedCount', () => {
    const stage = new TestStage(THREE);
    const geo = new THREE.BufferGeometry();
    stage.adopt([geo, geo]);
    stage.adopt([geo]);
    expect(stage.ownedCount).toBe(1);
  });

  it('returns host memory to baseline through ThreeHost', async () => {
    const memory = { geometries: 0, textures: 0 };
    const renderer = {
      domElement: { style: {} },
      info: { memory },
      setPixelRatio() {},
      setSize() {},
      render() {},
      dispose() {},
      forceContextLoss() {},
    } as unknown as RendererLike;
    const game = {
      events: new EventEmitter(),
      scale: new EventEmitter(),
      canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }) },
    };
    const host = await getThreeHost(game, {
      view: {
        attach() {},
        detach() {},
        measure: () => ({ left: 0, top: 0, width: 100, height: 100 }),
        devicePixelRatio: () => 1,
      },
      loadThree: async () => THREE,
      createRenderer: () => renderer,
    });
    const sceneEvents = new EventEmitter();
    const stage = new TestStage(THREE);
    host.mountForScene(sceneEvents, stage);
    const source = new ParsingSource();
    await loadGltf(stage, 'x.glb', source);
    // Fake GPU bookkeeping: each tracked resource counts up on upload, down on dispose.
    for (const r of source.live) {
      const isGeo = r instanceof THREE.BufferGeometry;
      const isTex = r instanceof THREE.Texture;
      if (!isGeo && !isTex) continue;
      memory[isGeo ? 'geometries' : 'textures'] += 1;
      (r as THREE.EventDispatcher<{ dispose: object }>).addEventListener('dispose', () => {
        memory[isGeo ? 'geometries' : 'textures'] -= 1;
      });
    }
    expect(memory.geometries).toBeGreaterThan(0);
    expect(memory.textures).toBe(3);
    sceneEvents.emit(SCENE_SHUTDOWN);
    expect(memory).toEqual({ geometries: 0, textures: 0 });
    host.destroy();
  });
});

describe('defaultSource', () => {
  it('has the meshopt decoder set so compressed models load', async () => {
    const loader = (await defaultSource()) as unknown as GLTFLoader & {
      meshoptDecoder: { supported?: boolean } | null;
    };
    expect(loader.meshoptDecoder).not.toBeNull();
  });
});
