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
  /** Every scene in the file; `scene` is usually one of them. Both are scanned. */
  scenes?: THREE.Object3D[];
}

/** Anything that can load a glTF by URL (GLTFLoader, or a stand-in in tests). */
export interface GltfSource<T extends GltfLike = GltfLike> {
  loadAsync(url: string): Promise<T>;
}

function isDisposable(value: unknown): value is Disposable {
  return typeof (value as Disposable | null)?.dispose === 'function';
}

/** Frees the texture, then closes a decoded ImageBitmap (it holds memory outside three). */
function textureDisposer(texture: Disposable & { source?: { data?: unknown } }): Disposable {
  return {
    dispose() {
      texture.dispose();
      (texture.source?.data as { close?: () => void } | null | undefined)?.close?.();
    },
  };
}

/**
 * Every geometry, material, skeleton and material texture under `gltf.scene` and every
 * entry of `gltf.scenes`, each once. Textures come back wrapped so disposing also closes
 * an ImageBitmap source.
 *
 * The material scan covers direct texture slots only (`map`, `normalMap`, ...). Textures
 * held in arrays or in shader uniforms are not found.
 */
export function collectGltfResources(gltf: GltfLike): Set<Disposable> {
  const found = new Set<Disposable>();
  const textures = new Set<Disposable>();
  const roots = new Set<THREE.Object3D>([gltf.scene, ...(gltf.scenes ?? [])]);
  for (const root of roots) {
    root?.traverse((node) => {
      const holder = node as THREE.Object3D & {
        geometry?: Disposable;
        material?: Disposable | Disposable[];
        skeleton?: Disposable;
      };
      if (isDisposable(holder.geometry)) found.add(holder.geometry);
      if (isDisposable(holder.skeleton)) found.add(holder.skeleton);
      const materials = Array.isArray(holder.material) ? holder.material : [holder.material];
      for (const material of materials) {
        if (!isDisposable(material)) continue;
        found.add(material);
        for (const slot of Object.values(material)) {
          if ((slot as { isTexture?: boolean } | null)?.isTexture && isDisposable(slot)) {
            if (textures.has(slot)) continue;
            textures.add(slot);
            found.add(textureDisposer(slot));
          }
        }
      }
    });
  }
  return found;
}

/** The real loader, with the meshopt decoder so compressed models load. */
export async function defaultSource(): Promise<GltfSource> {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/libs/meshopt_decoder.module.js'),
  ]);
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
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
  if (stage.isDisposed) return null;
  // A rejected load yields no result object, so there is nothing partial to free here;
  // the error propagates and the stage keeps owning nothing from this call.
  const gltf = await loader.loadAsync(url);
  stage.adopt(collectGltfResources(gltf));
  return stage.isDisposed ? null : gltf;
}
