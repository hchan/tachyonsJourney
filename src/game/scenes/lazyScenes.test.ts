import { describe, expect, it, vi } from 'vitest';
import type Phaser from 'phaser';
import type { SceneRunner } from '../Director';
import { SceneKey } from './keys';
import { lazySceneRunner } from './lazyScenes';

type SceneType = Phaser.Types.Scenes.SceneType;

function setup(loaderFor: () => Promise<SceneType>) {
  const log: string[] = [];
  const runner: SceneRunner = {
    start: (key) => void log.push(`start ${key}`),
    stop: (key) => void log.push(`stop ${key}`),
    pause: (key) => void log.push(`pause ${key}`),
    resume: (key) => void log.push(`resume ${key}`),
  };
  const errors: unknown[] = [];
  const loader = vi.fn(loaderFor);
  const lazy = lazySceneRunner({
    loaders: { [SceneKey.Fusion]: loader },
    add: (key) => void log.push(`add ${key}`),
    runner,
    onError: (_k, e) => void errors.push(e),
    fallbackKey: SceneKey.MiniGame,
  });
  return { log, lazy, loader, errors };
}

const scene = {} as SceneType;

describe('lazySceneRunner', () => {
  it('adds a scene once, then starts it; a second start does not add again', async () => {
    const t = setup(async () => scene);
    t.lazy.start(SceneKey.Fusion, {});
    await t.lazy.ensure(SceneKey.Fusion);
    await Promise.resolve();
    t.lazy.start(SceneKey.Fusion, {});
    expect(t.log).toEqual(['add minigame-fusion', 'start minigame-fusion', 'start minigame-fusion']);
    expect(t.loader).toHaveBeenCalledTimes(1);
  });

  it('start before the import resolves still starts exactly once', async () => {
    let release: (s: SceneType) => void = () => {};
    const t = setup(() => new Promise<SceneType>((r) => (release = r)));
    t.lazy.start(SceneKey.Fusion, { a: 1 });
    t.lazy.start(SceneKey.Fusion, { a: 2 });
    expect(t.log).toEqual([]);
    release(scene);
    await t.lazy.ensure(SceneKey.Fusion);
    await Promise.resolve();
    expect(t.log).toEqual(['add minigame-fusion', 'start minigame-fusion']);
  });

  it('a stop before the import resolves cancels the start', async () => {
    const t = setup(async () => scene);
    t.lazy.start(SceneKey.Fusion);
    t.lazy.stop(SceneKey.Fusion);
    await t.lazy.ensure(SceneKey.Fusion);
    await Promise.resolve();
    expect(t.log).toEqual(['stop minigame-fusion', 'add minigame-fusion']);
  });

  it('scenes without a loader pass straight through', () => {
    const t = setup(async () => scene);
    t.lazy.start(SceneKey.Story, {});
    expect(t.log).toEqual(['start story']);
  });

  it('a failed import reports, starts the fallback so the Director is not stuck, and can retry', async () => {
    let fail = true;
    const t = setup(async () => {
      if (fail) throw new Error('offline');
      return scene;
    });
    t.lazy.start(SceneKey.Fusion, {});
    await t.lazy.ensure(SceneKey.Fusion).catch(() => undefined);
    await new Promise((r) => setTimeout(r, 0));
    expect(t.errors).toHaveLength(1);
    expect(t.log).toEqual(['start minigame-placeholder']);
    t.lazy.stop(SceneKey.Fusion);
    expect(t.log.at(-1)).toBe('stop minigame-placeholder');

    fail = false;
    t.lazy.start(SceneKey.Fusion, {});
    await new Promise((r) => setTimeout(r, 0));
    expect(t.log.slice(-2)).toEqual(['add minigame-fusion', 'start minigame-fusion']);
  });
});

describe('LAZY_SCENE_LOADERS', () => {
  it('has a loader for the platformer and string scenes, keyed to their scene keys', async () => {
    const { LAZY_SCENE_LOADERS } = await import('./lazyScenes');
    // Literals match PLATFORMER_SCENE_KEY and STRING_SCENE_KEY; importing those needs a DOM.
    expect(SceneKey.Platformer).toBe('minigame-platformer');
    expect(SceneKey.StringPath).toBe('minigame-string');
    expect(LAZY_SCENE_LOADERS[SceneKey.Platformer]).toBeTypeOf('function');
    expect(LAZY_SCENE_LOADERS[SceneKey.StringPath]).toBeTypeOf('function');
  });
});
