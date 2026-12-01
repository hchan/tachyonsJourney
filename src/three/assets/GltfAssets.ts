/**
 * Lazy GLB/glTF loading for a ThreeStage (docs/art/GPU-ART.md). GLTFLoader is imported
 * dynamically so the main chunk does not grow. Every geometry, material and texture the
 * model holds is collected once (shared ones are not freed twice) and adopted by the
 * stage, so stage `dispose()` frees them. If the stage was disposed while the load was in
 * flight, the result is freed at once and `null` is returned.
 */
import type * as THREE from 'three';
import type { Disposable, ThreeStage } from '../ThreeStage';

/** The part of a glTF result this module needs. */
export interface GltfLike {
  scene: THREE.Object3D;
}

/** Anything that can load a glTF by URL (GLTFLoader, or a stand-in in tests). */
export interface GltfSource<T extends GltfLike = GltfLike> {
  loadAsync(url: string): Promise<T>;
}

function isDisposable(value: unknown): value is Disposable {
  return typeof (value as Disposable | null)?.dispose === 'function';
}

/** Every geometry, material and material texture under `root`, each once. */
export function collectGltfResources(root: THREE.Object3D): Set<Disposable> {
  const found = new Set<Disposable>();
  root.traverse((node) => {
    const holder = node as THREE.Object3D & {
      geometry?: Disposable;
      material?: Disposable | Disposable[];
    };
    if (isDisposable(holder.geometry)) found.add(holder.geometry);
    const materials = Array.isArray(holder.material) ? holder.material : [holder.material];
    for (const material of materials) {
      if (!isDisposable(material)) continue;
      found.add(material);
      for (const slot of Object.values(material)) {
        if ((slot as { isTexture?: boolean } | null)?.isTexture && isDisposable(slot)) {
          found.add(slot);
        }
      }
    }
  });
  return found;
}

async function defaultSource(): Promise<GltfSource> {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  return new GLTFLoader();
}

/**
 * Loads `url` and hands its GPU resources to `stage`. Returns the glTF, or `null` if the
 * stage was disposed before the load finished (resources are already freed then).
 * `source` is for tests.
 */
export async function loadGltf<T extends GltfLike = GltfLike>(
  stage: ThreeStage,
  url: string,
  source?: GltfSource<T>,
): Promise<T | null> {
  const loader = source ?? ((await defaultSource()) as unknown as GltfSource<T>);
  const gltf = await loader.loadAsync(url);
  stage.adopt(collectGltfResources(gltf.scene));
  return stage.isDisposed ? null : gltf;
}
