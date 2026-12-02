import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => {
  class Scene {
    readonly sceneKey: unknown;
    constructor(key?: unknown) {
      this.sceneKey = key;
    }
  }
  return { default: { Scene, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } } };
});

import { SCENE_KEYS, SceneKey } from './keys';
import { LAZY_SCENE_LOADERS } from './lazyScenes';
import { PHASE1_SCENES } from './registry';

function eagerKeys(): string[] {
  return PHASE1_SCENES.map((s) => {
    const Ctor = s as unknown as new () => { sceneKey: string };
    return new Ctor().sceneKey;
  });
}

describe('scene keys', () => {
  it('has unique values', () => {
    const values = Object.values(SceneKey);
    expect(new Set(values).size).toBe(values.length);
    expect(new Set(SCENE_KEYS).size).toBe(SCENE_KEYS.length);
  });

  it('registers every key exactly once, eagerly or lazily', () => {
    const eager = eagerKeys();
    const lazy = Object.keys(LAZY_SCENE_LOADERS);
    expect(new Set(eager).size).toBe(eager.length);
    const registered = new Set([...eager, ...lazy]);
    expect(registered.size).toBe(eager.length + lazy.length);
    for (const key of SCENE_KEYS) expect(registered.has(key), key).toBe(true);
  });
});
