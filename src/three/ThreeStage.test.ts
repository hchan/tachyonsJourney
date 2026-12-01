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
