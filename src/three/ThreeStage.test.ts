import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ThreeStage, type ThreeModule } from './ThreeStage';

class ProbeStage extends ThreeStage {
  readonly camera = new this.three.PerspectiveCamera(50, 1, 0.1, 10);
  readonly order: string[] = [];
  constructor(three: ThreeModule, failing: readonly string[]) {
    super(three);
    for (const name of ['a', 'b', 'c', 'd']) {
      this.own({
        dispose: () => {
          this.order.push(name);
          if (failing.includes(name)) throw new Error(`boom ${name}`);
        },
      });
    }
  }
}

describe('ThreeStage.dispose with a throwing resource', () => {
  it('frees every other resource newest first, then throws one AggregateError', () => {
    const stage = new ProbeStage(THREE, ['c', 'a']);
    let caught: unknown;
    try {
      stage.dispose();
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(AggregateError);
    expect((caught as AggregateError).errors.map((e: Error) => e.message)).toEqual([
      'boom c',
      'boom a',
    ]);
    expect(stage.order).toEqual(['d', 'c', 'b', 'a']);
    expect(stage.isDisposed).toBe(true);
    expect(stage.ownedCount).toBe(0);
    expect(() => stage.dispose()).not.toThrow();
    expect(stage.order).toHaveLength(4);
  });
});

class EdgeStage extends ThreeStage {
  readonly camera: THREE.Camera;
  constructor(three: ThreeModule, camera: THREE.Camera) {
    super(three);
    this.camera = camera;
  }
  addOwned(r: { dispose(): void }): void {
    this.own(r);
  }
}

describe('ThreeStage.resize edge cases', () => {
  it.each([
    [0, 100],
    [100, 0],
    [-10, 100],
    [100, -10],
    [Infinity, Infinity],
    [100, Infinity],
    [NaN, 100],
  ])('ignores %s x %s', (w, h) => {
    const camera = new THREE.PerspectiveCamera(50, 2, 0.1, 10);
    new EdgeStage(THREE, camera).resize(w, h);
    expect(camera.aspect).toBe(2);
  });

  it('updates a perspective camera for a valid size', () => {
    const camera = new THREE.PerspectiveCamera(50, 2, 0.1, 10);
    new EdgeStage(THREE, camera).resize(400, 200);
    expect(camera.aspect).toBe(2);
    new EdgeStage(THREE, camera).resize(300, 100);
    expect(camera.aspect).toBe(3);
  });

  it('ignores an orthographic camera', () => {
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    const before = camera.right;
    expect(() => new EdgeStage(THREE, camera).resize(800, 600)).not.toThrow();
    expect(camera.right).toBe(before);
  });
});

describe('ThreeStage.dispose when scene.clear throws', () => {
  it('collects the error and still frees every owned resource', () => {
    const stage = new EdgeStage(THREE, new THREE.PerspectiveCamera());
    const freed: string[] = [];
    stage.addOwned({ dispose: () => void freed.push('x') });
    stage.addOwned({ dispose: () => void freed.push('y') });
    const clearError = new Error('clear failed');
    stage.scene.clear = () => {
      throw clearError;
    };
    let caught: unknown;
    try {
      stage.dispose();
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(AggregateError);
    expect((caught as AggregateError).errors).toEqual([clearError]);
    expect(freed).toEqual(['y', 'x']);
    expect(stage.ownedCount).toBe(0);
    expect(stage.isDisposed).toBe(true);
  });
});

describe('ThreeStage.adopt edge cases', () => {
  it('is a no-op for an empty iterable', () => {
    const stage = new EdgeStage(THREE, new THREE.PerspectiveCamera());
    stage.adopt([]);
    stage.adopt(new Set());
    expect(stage.ownedCount).toBe(0);
    expect(stage.isDisposed).toBe(false);
  });

  it('frees a resource adopted twice once', () => {
    const stage = new EdgeStage(THREE, new THREE.PerspectiveCamera());
    let freed = 0;
    const r = { dispose: () => void freed++ };
    stage.adopt([r]);
    stage.adopt([r]);
    expect(stage.ownedCount).toBe(1);
    stage.dispose();
    expect(freed).toBe(1);
  });

  it('frees at once after dispose and keeps ownedCount 0', () => {
    const stage = new EdgeStage(THREE, new THREE.PerspectiveCamera());
    stage.dispose();
    let freed = 0;
    stage.adopt([{ dispose: () => void freed++ }]);
    expect(freed).toBe(1);
    expect(stage.ownedCount).toBe(0);
  });
});
