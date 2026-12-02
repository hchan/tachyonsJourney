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

import { SceneKey } from './keys';
import { LAZY_SCENE_LOADERS } from './lazyScenes';
import { PHASE1_SCENES } from './registry';

function keyOf(s: unknown): string {
  const Ctor = s as new () => { sceneKey: string };
  return new Ctor().sceneKey;
}

describe('PHASE1_SCENES', () => {
  it('starts with Boot then Preload (Phaser auto-starts entry 0)', () => {
    expect(keyOf(PHASE1_SCENES[0])).toBe(SceneKey.Boot);
    expect(keyOf(PHASE1_SCENES[1])).toBe(SceneKey.Preload);
  });

  it('holds no lazy-loaded scene', () => {
    const lazy = new Set(Object.keys(LAZY_SCENE_LOADERS));
    for (const s of PHASE1_SCENES) expect(lazy.has(keyOf(s)), keyOf(s)).toBe(false);
  });

  it('loads the ending scenes lazily', () => {
    const eager = PHASE1_SCENES.map(keyOf);
    for (const key of [SceneKey.EndingChoice, SceneKey.Ending]) {
      expect(eager).not.toContain(key);
      expect(LAZY_SCENE_LOADERS[key], key).toBeTypeOf('function');
    }
  });
});
