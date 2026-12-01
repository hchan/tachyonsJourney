import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { ThreeStage } from '../ThreeStage';
import { collectGltfResources, loadGltf, type GltfLike, type GltfSource } from './GltfAssets';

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
    mat.map = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    track(gltf, this.live);
    this.markParsed();
    if (this.gate) await this.gate;
    return gltf;
  }
}

/** Counts live resources via their 'dispose' events. */
function track(gltf: GltfLike, live: Set<object>): void {
  for (const r of collectGltfResources(gltf.scene)) {
    live.add(r);
    (r as unknown as THREE.EventDispatcher<{ dispose: object }>).addEventListener('dispose', () =>
      live.delete(r),
    );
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
    return new ParsingSource().loadAsync().then((gltf) => {
      // 2 meshes share one material and one texture; geometries may be shared or not.
      const set = collectGltfResources(gltf.scene);
      const kinds = [...set].map((r) => r.constructor.name);
      expect(kinds.filter((k) => k === 'MeshStandardMaterial')).toHaveLength(1);
      expect(kinds.filter((k) => k === 'DataTexture')).toHaveLength(1);
      expect(kinds.filter((k) => k === 'BufferGeometry').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('frees everything on stage dispose, across 50 cycles', async () => {
    const live = new Set<object>();
    for (let i = 0; i < 50; i++) {
      const stage = new TestStage(THREE);
      const source = new ParsingSource();
      const gltf = await loadGltf(stage, 'x.glb', source);
      expect(gltf).not.toBeNull();
      track(gltf as GltfLike, live);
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
});
