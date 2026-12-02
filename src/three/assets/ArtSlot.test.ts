import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThreeStage } from '../ThreeStage';
import { ART_CATALOG } from './artCatalog';
import { ART_FADE_MS, ArtSlot } from './ArtSlot';
import type { GltfLike, GltfSource } from './GltfAssets';

class TestStage extends ThreeStage {
  readonly camera = new THREE.PerspectiveCamera();
}

/** Stand-in for renderer.info.memory: +1 per resource created, -1 on its dispose event. */
const memory = { geometries: 0, materials: 0 };
function track<T extends THREE.BufferGeometry | THREE.Material>(r: T): T {
  const key = r instanceof THREE.BufferGeometry ? 'geometries' : 'materials';
  memory[key] += 1;
  (r as THREE.EventDispatcher<{ dispose: object }>).addEventListener('dispose', () => {
    memory[key] -= 1;
  });
  return r;
}

const placeholder = (): THREE.Object3D =>
  new THREE.Mesh(track(new THREE.BoxGeometry()), track(new THREE.MeshBasicMaterial()));

function modelSource(gate?: Promise<void>): GltfSource {
  return {
    async loadAsync(): Promise<GltfLike> {
      const scene = new THREE.Group();
      scene.add(
        new THREE.Mesh(track(new THREE.SphereGeometry()), track(new THREE.MeshStandardMaterial())),
      );
      if (gate) await gate;
      return { scene };
    },
  };
}

const catalog = { thing: { modelId: 'thing-model' } };
const base = {
  three: THREE,
  placeholder,
  catalog,
  resolveUrl: (id: string) => `${id}.glb`,
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  memory.geometries = 0;
  memory.materials = 0;
});

describe('ArtSlot placeholderDispose', () => {
  it('uses the handed-over disposer once and leaves the placeholder resources alone', () => {
    const stage = new TestStage(THREE);
    const mesh = placeholder() as THREE.Mesh;
    const disposer = vi.fn();
    new ArtSlot({ ...base, stage, id: 'x', placeholder: () => mesh, placeholderDispose: disposer });
    stage.dispose();
    expect(disposer).toHaveBeenCalledTimes(1);
    expect(memory.geometries).toBe(1);
    expect(memory.materials).toBe(1);
  });
});

describe('ArtSlot', () => {
  it('ships with an empty catalog', () => {
    expect(Object.keys(ART_CATALOG)).toHaveLength(0);
  });

  it('empty catalog: keeps the placeholder, warns once, memory returns to baseline', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const stage = new TestStage(THREE);
    const slot = new ArtSlot({ ...base, stage, id: 'thing', catalog: {} });
    expect(memory).toEqual({ geometries: 1, materials: 1 });
    await slot.load();
    await slot.load();
    expect(slot.showingPlaceholder).toBe(true);
    expect(warn).toHaveBeenCalledTimes(1);
    slot.dispose();
    stage.dispose();
    expect(memory).toEqual({ geometries: 0, materials: 0 });
  });

  it('rejecting source: keeps the placeholder, warns once, frees', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const stage = new TestStage(THREE);
    const source: GltfSource = { loadAsync: () => Promise.reject(new Error('boom')) };
    const slot = new ArtSlot({ ...base, stage, id: 'thing', source });
    await slot.load();
    expect(slot.showingPlaceholder).toBe(true);
    expect(slot.root.children[0]?.visible).toBe(true);
    expect(warn).toHaveBeenCalledTimes(1);
    slot.dispose();
    stage.dispose();
    expect(memory).toEqual({ geometries: 0, materials: 0 });
  });

  it('loaded: hides the placeholder, fades the model in by time, frees everything', async () => {
    const stage = new TestStage(THREE);
    const slot = new ArtSlot({ ...base, stage, id: 'thing', source: modelSource() });
    await slot.load();
    expect(slot.showingPlaceholder).toBe(false);
    expect(slot.root.children[0]?.visible).toBe(false);
    const mesh = slot.root.children[1]!.children[0] as THREE.Mesh;
    const mat = mesh.material as THREE.Material;
    slot.update(1000);
    expect(mat.opacity).toBe(0);
    slot.update(1000 + ART_FADE_MS / 2);
    expect(mat.opacity).toBeCloseTo(0.5);
    slot.update(1000 + ART_FADE_MS);
    expect(mat.opacity).toBe(1);
    expect(memory).toEqual({ geometries: 2, materials: 2 });
    slot.dispose();
    stage.dispose();
    expect(memory).toEqual({ geometries: 0, materials: 0 });
  });

  it('late result after shutdown is freed and never shown', async () => {
    const stage = new TestStage(THREE);
    let open!: () => void;
    const gate = new Promise<void>((resolve) => (open = resolve));
    const slot = new ArtSlot({ ...base, stage, id: 'thing', source: modelSource(gate) });
    const done = slot.load();
    slot.dispose();
    stage.dispose();
    open();
    await done;
    expect(slot.showingPlaceholder).toBe(true);
    expect(memory).toEqual({ geometries: 0, materials: 0 });
  });

  it('times out after 8 s, keeps the placeholder, frees a result that arrives later', async () => {
    vi.useFakeTimers();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const stage = new TestStage(THREE);
    let open!: () => void;
    const gate = new Promise<void>((resolve) => (open = resolve));
    const slot = new ArtSlot({ ...base, stage, id: 'thing', source: modelSource(gate) });
    const done = slot.load();
    await vi.advanceTimersByTimeAsync(8000);
    await done;
    expect(slot.showingPlaceholder).toBe(true);
    expect(warn).toHaveBeenCalledTimes(1);
    open();
    await vi.advanceTimersByTimeAsync(0);
    expect(slot.showingPlaceholder).toBe(true);
    slot.dispose();
    stage.dispose();
    expect(memory).toEqual({ geometries: 0, materials: 0 });
  });

  it('frees a model texture and restores material state after the fade', async () => {
    const stage = new TestStage(THREE);
    const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    let texFreed = 0;
    tex.addEventListener('dispose', () => texFreed++);
    const source: GltfSource = {
      async loadAsync(): Promise<GltfLike> {
        const scene = new THREE.Group();
        const mat = track(new THREE.MeshStandardMaterial({ map: tex, opacity: 0.8 }));
        scene.add(new THREE.Mesh(track(new THREE.SphereGeometry()), mat));
        return { scene };
      },
    };
    const slot = new ArtSlot({ ...base, stage, id: 'thing', source });
    await slot.load();
    const mat = (slot.root.children[1]!.children[0] as THREE.Mesh).material as THREE.Material;
    slot.update(0);
    slot.update(ART_FADE_MS);
    expect(mat.transparent).toBe(false);
    expect(mat.opacity).toBe(0.8);
    expect(texFreed).toBe(0);
    stage.dispose();
    expect(texFreed).toBe(1);
    expect(memory).toEqual({ geometries: 0, materials: 0 });
  });

  it('a second load() returns the same promise; stage dispose disposes the slot', async () => {
    const stage = new TestStage(THREE);
    const loadAsync = vi.fn(modelSource().loadAsync);
    const slot = new ArtSlot({ ...base, stage, id: 'thing', source: { loadAsync } });
    const first = slot.load();
    expect(slot.load()).toBe(first);
    await first;
    expect(loadAsync).toHaveBeenCalledTimes(1);
    stage.dispose();
    expect(slot.root.children).toHaveLength(0);
  });

  it('reduced motion given as a function is read when the model loads', async () => {
    const stage = new TestStage(THREE);
    let reduced = false;
    const slot = new ArtSlot({
      ...base,
      stage,
      id: 'thing',
      source: modelSource(),
      reducedMotion: () => reduced,
    });
    reduced = true;
    await slot.load();
    const mat = (slot.root.children[1]!.children[0] as THREE.Mesh).material as THREE.Material;
    expect(mat.transparent).toBe(false);
    expect(mat.opacity).toBe(1);
    stage.dispose();
  });
});
