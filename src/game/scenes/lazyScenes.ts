import type Phaser from 'phaser';
import type { SceneRunner } from '../Director';
import { SceneKey } from './keys';

type SceneType = Phaser.Types.Scenes.SceneType;

/** Dynamic imports of the mini-game and set-piece scene classes, one chunk each. */
export const LAZY_SCENE_LOADERS: Readonly<Partial<Record<SceneKey, () => Promise<SceneType>>>> = {
  [SceneKey.Wormhole]: async () => (await import('./setpieces/WormholeScene')).WormholeScene,
  [SceneKey.Fusion]: async () => (await import('../minigames/fusion/FusionGame')).FusionGame,
  [SceneKey.Dodge]: async () => (await import('../minigames/dodge/DodgeGame')).DodgeGame,
  [SceneKey.ColourPick]: async () => (await import('../minigames/colourpick/ColourPickGame')).ColourPickGame,
  [SceneKey.Zone]: async () => (await import('../minigames/zone/ZoneBandGame')).ZoneBandGame,
  [SceneKey.Timing]: async () => (await import('../minigames/timing/TimingRingGame')).TimingRingGame,
  [SceneKey.Ratio]: async () => (await import('../minigames/ratio/RatioMixerGame')).RatioMixerGame,
  [SceneKey.Platformer]: async () => (await import('../minigames/platformer/PlatformerGame')).PlatformerGame,
  [SceneKey.StringPath]: async () => (await import('../minigames/string/StringGame')).StringGame,
  [SceneKey.Spin]: async () => (await import('../minigames/spinpair/SpinPairGame')).SpinPairGame,
  [SceneKey.Kitchen]: async () => (await import('../minigames/kitchen/StarKitchenGame')).StarKitchenGame,
  [SceneKey.Barcode]: async () => (await import('../minigames/barcode/StarBarcodeGame')).StarBarcodeGame,
  [SceneKey.Fossils]: async () => (await import('../minigames/fossils/FossilLayersGame')).FossilLayersGame,
  [SceneKey.Redshift]: async () => (await import('../minigames/redshift/RedshiftGame')).RedshiftGame,
};

/**
 * Set-piece scenes. Their start data is a step's `onDone` callback, not mini-game data, so the
 * placeholder mini-game cannot stand in: if the chunk fails, skip the set piece instead.
 */
export const SKIP_ON_FAILURE: ReadonlySet<SceneKey> = new Set<SceneKey>([SceneKey.Wormhole]);

export interface LazySceneOptions {
  readonly loaders: Readonly<Partial<Record<SceneKey, () => Promise<SceneType>>>>;
  /** Phaser `game.scene.add(key, scene)`; called at most once per key. */
  readonly add: (key: SceneKey, scene: SceneType) => void;
  readonly runner: SceneRunner;
  /** Called when a chunk fails to load (offline, stale deploy). Never throws. */
  readonly onError: (key: SceneKey, error: unknown) => void;
  /**
   * Scene started instead when a chunk fails, so the Director is never stuck: the always-loaded
   * placeholder mini-game takes the same data and offers retry and skip.
   */
  readonly fallbackKey: SceneKey;
}

export interface LazySceneRunner extends SceneRunner {
  /** Loads and registers a scene without starting it. Resolves false if the import failed. */
  ensure(key: SceneKey): Promise<boolean>;
}

/**
 * A SceneRunner that loads mini-game scenes on first use. Same shape as before, so the
 * Director does not change. Latest start wins; a stop before the import resolves cancels it.
 */
export function lazySceneRunner(options: LazySceneOptions): LazySceneRunner {
  const { loaders, add, runner, onError, fallbackKey } = options;
  const added = new Set<SceneKey>();
  const loading = new Map<SceneKey, Promise<boolean>>();
  /** Start requests waiting for a chunk. Presence means "start when ready". */
  const wanted = new Map<SceneKey, object | undefined>();
  /** Keys whose chunk failed and which are showing the fallback instead. */
  const substituted = new Set<SceneKey>();

  function ensure(key: SceneKey): Promise<boolean> {
    const loader = loaders[key];
    if (loader === undefined || added.has(key)) return Promise.resolve(true);
    const existing = loading.get(key);
    if (existing) return existing;
    const promise = (async () => {
      try {
        add(key, await loader());
        added.add(key);
        return true;
      } catch (error) {
        onError(key, error);
        return false;
      } finally {
        loading.delete(key); // a failed import can be retried by the next start
      }
    })();
    loading.set(key, promise);
    return promise;
  }

  return {
    ensure,
    start(key, data) {
      if (loaders[key] === undefined || added.has(key)) {
        runner.start(key, data);
        return;
      }
      const alreadyWaiting = wanted.has(key);
      wanted.set(key, data);
      if (alreadyWaiting) return;
      void ensure(key).then((ok) => {
        if (!wanted.has(key)) return; // stopped while loading
        const latest = wanted.get(key);
        wanted.delete(key);
        if (ok) {
          runner.start(key, latest);
        } else if (SKIP_ON_FAILURE.has(key)) {
          (latest as { onDone?: () => void } | undefined)?.onDone?.();
        } else {
          substituted.add(key);
          runner.start(fallbackKey, latest);
        }
      });
    },
    stop(key) {
      wanted.delete(key);
      if (substituted.delete(key)) runner.stop(fallbackKey);
      else runner.stop(key);
    },
    pause: runner.pause ? (key) => runner.pause?.(substituted.has(key) ? fallbackKey : key) : undefined,
    resume: runner.resume ? (key) => runner.resume?.(substituted.has(key) ? fallbackKey : key) : undefined,
  };
}
