/**
 * One scene's 3D content (ADR 0002). A stage never creates a renderer or an animation
 * loop: ThreeHost renders it from Phaser's loop. Everything a stage creates that holds
 * GPU memory (geometry, material, texture, render target, light shadow) goes through
 * `own()`, and `dispose()` frees all of it. ThreeHost calls `dispose()` when the owning
 * Phaser scene shuts down.
 *
 * three is only imported as a type here. The module instance comes from ThreeHost, which
 * loads it lazily, so three stays in its own chunk and chapters without 3D pay nothing.
 */
import type * as THREE from 'three';

/** The three.js module namespace, as loaded by ThreeHost. */
export type ThreeModule = typeof THREE;

/** Longest time one update may advance a stage clock (a pause or hidden tab must not jump). */
export const MAX_STEP_MS = 100;

/** Anything that frees GPU memory with `dispose()`. */
export interface Disposable {
  dispose(): void;
}

export abstract class ThreeStage {
  readonly scene: THREE.Scene;
  abstract readonly camera: THREE.Camera;

  private readonly owned: Disposable[] = [];
  private disposed = false;

  constructor(protected readonly three: ThreeModule) {
    this.scene = new three.Scene();
  }

  /** Number of resources this stage will free on `dispose()`. */
  get ownedCount(): number {
    return this.owned.length;
  }

  get isDisposed(): boolean {
    return this.disposed;
  }

  /**
   * Advance the stage. `timeMs` is Phaser's loop time, `deltaMs` the frame delta.
   * Motion must be a function of time, never a per-frame increment.
   */
  update(timeMs: number, deltaMs: number): void {
    void timeMs;
    void deltaMs;
  }

  /** Called by ThreeHost when the back canvas changes size (CSS pixels). */
  resize(width: number, height: number): void {
    const camera = this.camera;
    if (
      camera instanceof this.three.PerspectiveCamera &&
      Number.isFinite(width) &&
      Number.isFinite(height) &&
      width > 0 &&
      height > 0
    ) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
  }

  /**
   * Frees everything passed to `own()`, newest first. Safe to call twice. A throwing
   * resource does not stop the rest; the errors are rethrown as one AggregateError at the end.
   */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    const errors: unknown[] = [];
    try {
      this.scene.clear();
    } catch (error) {
      errors.push(error);
    }
    for (let i = this.owned.length - 1; i >= 0; i--) {
      try {
        this.owned[i]?.dispose();
      } catch (error) {
        errors.push(error);
      }
    }
    this.owned.length = 0;
    if (errors.length > 0) throw new AggregateError(errors, 'ThreeStage: dispose() had errors');
  }

  /**
   * Registers resources made outside the stage (a loaded GLTF) so `dispose()` frees them.
   * If the stage is already disposed (a load finished late) they are freed at once.
   */
  adopt(resources: Iterable<Disposable>): void {
    for (const resource of resources) {
      if (this.disposed) resource.dispose();
      else if (!this.owned.includes(resource)) this.owned.push(resource);
    }
  }

  /** Registers a resource to be freed by `dispose()` and returns it. */
  protected own<T extends Disposable>(resource: T): T {
    if (this.disposed) {
      throw new Error('ThreeStage: cannot own a resource after dispose()');
    }
    this.owned.push(resource);
    return resource;
  }
}
