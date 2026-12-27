import { describe, expect, it, vi } from 'vitest';
import type Phaser from 'phaser';
import type { SceneRunner } from '../Director';
import { SceneKey } from './keys';
import {
  PREFETCH_SCENES,
  lazySceneRunner,
  prefetchAfterTitle,
  type LazySceneRunner,
} from './lazyScenes';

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
    expect(t.log).toEqual([
      'add minigame-fusion',
      'start minigame-fusion',
      'start minigame-fusion',
    ]);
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

describe('ending scenes on a failed chunk', () => {
  function endingSetup() {
    const log: string[] = [];
    const started: unknown[] = [];
    const errors: unknown[] = [];
    const lazy = lazySceneRunner({
      loaders: {
        [SceneKey.Ending]: async () => Promise.reject(new Error('offline')),
        [SceneKey.EndingChoice]: async () => Promise.reject(new Error('offline')),
      },
      add: (key) => void log.push(`add ${key}`),
      runner: {
        start: (key, data) => {
          log.push(`start ${key}`);
          started.push(data);
        },
        stop: (key) => void log.push(`stop ${key}`),
      },
      onError: (_k, e) => void errors.push(e),
      fallbackKey: SceneKey.MiniGame,
    });
    return { log, errors, lazy, started };
  }
  const tick = () => new Promise((r) => setTimeout(r, 0));

  it('a failed Ending starts the Title, not the mini-game placeholder, and stop follows it', async () => {
    const t = endingSetup();
    t.lazy.start(SceneKey.Ending, { ending: 'x' });
    await tick();
    expect(t.log).toEqual(['start title']);
    t.lazy.stop(SceneKey.Ending);
    expect(t.log.at(-1)).toBe('stop title');
  });

  it('a failed Ending starts the Title with the ending-unavailable notice', async () => {
    const t = endingSetup();
    t.lazy.start(SceneKey.Ending, { ending: 'x' });
    await tick();
    expect(t.started).toEqual([{ notice: 'ending-unavailable' }]);
  });

  it('a failed EndingChoice calls onDone so the story carries on', async () => {
    const t = endingSetup();
    const onDone = vi.fn();
    t.lazy.start(SceneKey.EndingChoice, { onDone });
    await tick();
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(t.log).toEqual([]);
  });

  it('a quiet prefetch failure is silent and can be retried', async () => {
    const t = endingSetup();
    expect(await t.lazy.ensure(SceneKey.Ending, true)).toBe(false);
    expect(t.errors).toHaveLength(0);
    expect(await t.lazy.ensure(SceneKey.Ending)).toBe(false);
    expect(t.errors).toHaveLength(1);
  });

  it('prefetches both ending scenes', () => {
    expect(PREFETCH_SCENES).toEqual([SceneKey.EndingChoice, SceneKey.Ending]);
  });
});

describe('prefetchAfterTitle', () => {
  function fakeGame() {
    const handlers = new Map<string, () => void>();
    const titleHandlers = new Map<string, () => void>();
    let registered = false;
    let active = false;
    const game = {
      events: { once: (e: string, fn: () => void) => void handlers.set(e, fn) },
      scene: {
        getScene: () =>
          registered
            ? { events: { once: (e: string, fn: () => void) => void titleHandlers.set(e, fn) } }
            : null,
        isActive: () => active,
      },
    };
    return {
      game,
      ready: () => {
        registered = true;
        handlers.get('ready')?.();
      },
      titleCreate: () => {
        const fn = titleHandlers.get('create');
        titleHandlers.delete('create'); // once() semantics
        fn?.();
      },
      setActive: (v: boolean) => (active = v),
    };
  }
  function fakeLazy() {
    const calls: [string, boolean | undefined][] = [];
    const lazy = {
      ensure: (key: string, quiet?: boolean) => {
        calls.push([key, quiet]);
        return Promise.resolve(true);
      },
    } as unknown as LazySceneRunner;
    return { lazy, calls };
  }

  it('waits for READY (Title unknown before it), then for Title create, and prefetches once quietly', () => {
    const f = fakeGame();
    const l = fakeLazy();
    prefetchAfterTitle(f.game, l.lazy);
    expect(f.game.scene.getScene()).toBeNull();
    f.ready();
    expect(l.calls).toEqual([]);
    f.titleCreate();
    f.titleCreate();
    f.titleCreate();
    expect(l.calls).toEqual(PREFETCH_SCENES.map((k) => [k, true]));
  });

  it('prefetches at READY if the Title is already running', () => {
    const f = fakeGame();
    const l = fakeLazy();
    f.setActive(true);
    prefetchAfterTitle(f.game, l.lazy);
    f.ready();
    expect(l.calls).toEqual(PREFETCH_SCENES.map((k) => [k, true]));
  });
});

describe('quiet is per caller', () => {
  it('a real start that joins a failing quiet prefetch still reports the error', async () => {
    const errors: unknown[] = [];
    const lazy = lazySceneRunner({
      loaders: { [SceneKey.Ending]: async () => Promise.reject(new Error('offline')) },
      add: () => undefined,
      runner: { start: () => undefined, stop: () => undefined },
      onError: (_k, e) => void errors.push(e),
      fallbackKey: SceneKey.MiniGame,
    });
    const quiet = lazy.ensure(SceneKey.Ending, true);
    const loud = lazy.ensure(SceneKey.Ending);
    expect(await quiet).toBe(false);
    expect(await loud).toBe(false);
    expect(errors).toHaveLength(1);
  });
});

describe('a pause pressed while a scene loads', () => {
  const tick = () => new Promise((r) => setTimeout(r, 0));

  /** Loads that resolve or reject only when the test says so. */
  function gate() {
    let release: () => void = () => {};
    let fail: () => void = () => {};
    const loader = () =>
      new Promise<SceneType>((resolve, reject) => {
        release = () => resolve(scene);
        fail = () => reject(new Error('offline'));
      });
    return { loader, release: () => release(), fail: () => fail() };
  }

  function pauseSetup() {
    const log: string[] = [];
    const gates = { fusion: gate(), dodge: gate(), trailer: gate(), wormhole: gate(), ending: gate() };
    const lazy = lazySceneRunner({
      loaders: {
        [SceneKey.Fusion]: gates.fusion.loader,
        [SceneKey.Dodge]: gates.dodge.loader,
        [SceneKey.Trailer]: gates.trailer.loader,
        [SceneKey.Wormhole]: gates.wormhole.loader,
        [SceneKey.Ending]: gates.ending.loader,
      },
      add: () => undefined,
      runner: {
        start: (key) => void log.push(`start ${key}`),
        stop: (key) => void log.push(`stop ${key}`),
        pause: (key) => void log.push(`pause ${key}`),
        resume: (key) => void log.push(`resume ${key}`),
      },
      onError: () => undefined,
      fallbackKey: SceneKey.MiniGame,
    });
    return { log, lazy, gates };
  }

  it('is applied right after the delayed start', async () => {
    const t = pauseSetup();
    t.lazy.start(SceneKey.Fusion, {});
    t.lazy.pause?.(SceneKey.Fusion);
    expect(t.log).toEqual([]);
    t.gates.fusion.release();
    await tick();
    expect(t.log).toEqual(['start minigame-fusion', 'pause minigame-fusion']);
    t.lazy.resume?.(SceneKey.Fusion);
    expect(t.log.at(-1)).toBe('resume minigame-fusion');
  });

  it('is forgotten on resume before the load ends', async () => {
    const t = pauseSetup();
    t.lazy.start(SceneKey.Fusion, {});
    t.lazy.pause?.(SceneKey.Fusion);
    t.lazy.resume?.(SceneKey.Fusion);
    t.gates.fusion.release();
    await tick();
    expect(t.log).toEqual(['start minigame-fusion']);
  });

  it('is forgotten on stop, so a later start of the same scene runs', async () => {
    const t = pauseSetup();
    t.lazy.start(SceneKey.Fusion, {});
    t.lazy.pause?.(SceneKey.Fusion);
    t.lazy.stop(SceneKey.Fusion);
    t.lazy.start(SceneKey.Fusion, {});
    t.gates.fusion.release();
    await tick();
    expect(t.log).toEqual(['stop minigame-fusion', 'start minigame-fusion']);
  });

  it('does not carry over to a second scene requested while the first loads', async () => {
    const t = pauseSetup();
    t.lazy.start(SceneKey.Fusion, {});
    t.lazy.pause?.(SceneKey.Fusion);
    // What the Director does to change step: stop the old key, then start the new one.
    t.lazy.stop(SceneKey.Fusion);
    t.lazy.start(SceneKey.Dodge, {});
    t.gates.fusion.release();
    t.gates.dodge.release();
    await tick();
    expect(t.log).toEqual(['stop minigame-fusion', 'start minigame-dodge']);
  });

  it('pauses the second scene when the pause comes after it was requested', async () => {
    const t = pauseSetup();
    t.lazy.start(SceneKey.Fusion, {});
    t.lazy.stop(SceneKey.Fusion);
    t.lazy.start(SceneKey.Dodge, {});
    t.lazy.pause?.(SceneKey.Dodge);
    t.gates.fusion.release();
    t.gates.dodge.release();
    await tick();
    expect(t.log).toEqual(['stop minigame-fusion', 'start minigame-dodge', 'pause minigame-dodge']);
  });

  it('is applied to the fallback mini-game when the load fails', async () => {
    const t = pauseSetup();
    t.lazy.start(SceneKey.Fusion, {});
    t.lazy.pause?.(SceneKey.Fusion);
    t.gates.fusion.fail();
    await tick();
    expect(t.log).toEqual(['start minigame-placeholder', 'pause minigame-placeholder']);
    t.lazy.resume?.(SceneKey.Fusion);
    expect(t.log.at(-1)).toBe('resume minigame-placeholder');
  });

  it('never pauses the Title that stands in for a failed Ending', async () => {
    const t = pauseSetup();
    t.lazy.start(SceneKey.Ending, {});
    t.lazy.pause?.(SceneKey.Ending);
    t.gates.ending.fail();
    await tick();
    expect(t.log).toEqual(['start title']);
  });

  it.each([
    [SceneKey.Trailer, 'trailer'],
    [SceneKey.Wormhole, 'wormhole'],
  ] as const)('holds the skip of a failed %s until resume, once', async (key, name) => {
    const t = pauseSetup();
    const onDone = vi.fn();
    t.lazy.start(key, { onDone });
    t.lazy.pause?.(key);
    t.gates[name].fail();
    await tick();
    expect(onDone).not.toHaveBeenCalled();
    t.lazy.resume?.(key);
    expect(onDone).toHaveBeenCalledTimes(1);
    t.lazy.resume?.(key);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('drops a held skip on stop', async () => {
    const t = pauseSetup();
    const onDone = vi.fn();
    t.lazy.start(SceneKey.Wormhole, { onDone });
    t.lazy.pause?.(SceneKey.Wormhole);
    t.gates.wormhole.fail();
    await tick();
    t.lazy.stop(SceneKey.Wormhole);
    t.lazy.resume?.(SceneKey.Wormhole);
    expect(onDone).not.toHaveBeenCalled();
  });
});
