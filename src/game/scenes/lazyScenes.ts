import type Phaser from 'phaser';
import type { SceneRunner } from '../Director';
import { SceneKey } from './keys';
import type { TitleNotice } from './TitleScene';

type SceneType = Phaser.Types.Scenes.SceneType;

/** Dynamic imports of the mini-game and set-piece scene classes, one chunk each. */
export const LAZY_SCENE_LOADERS: Readonly<Partial<Record<SceneKey, () => Promise<SceneType>>>> = {
  [SceneKey.Wormhole]: async () => (await import('./setpieces/WormholeScene')).WormholeScene,
  [SceneKey.Trailer]: async () => (await import('./setpieces/TrailerScene')).TrailerScene,
  [SceneKey.Fusion]: async () => (await import('../minigames/fusion/FusionGame')).FusionGame,
  [SceneKey.Dodge]: async () => (await import('../minigames/dodge/DodgeGame')).DodgeGame,
  [SceneKey.ColourPick]: async () =>
    (await import('../minigames/colourpick/ColourPickGame')).ColourPickGame,
  [SceneKey.Zone]: async () => (await import('../minigames/zone/ZoneBandGame')).ZoneBandGame,
  [SceneKey.Timing]: async () =>
    (await import('../minigames/timing/TimingRingGame')).TimingRingGame,
  [SceneKey.Ratio]: async () => (await import('../minigames/ratio/RatioMixerGame')).RatioMixerGame,
  [SceneKey.Platformer]: async () =>
    (await import('../minigames/platformer/PlatformerGame')).PlatformerGame,
  [SceneKey.StringPath]: async () => (await import('../minigames/string/StringGame')).StringGame,
  [SceneKey.Spin]: async () => (await import('../minigames/spinpair/SpinPairGame')).SpinPairGame,
  [SceneKey.Kitchen]: async () =>
    (await import('../minigames/kitchen/StarKitchenGame')).StarKitchenGame,
  [SceneKey.Barcode]: async () =>
    (await import('../minigames/barcode/StarBarcodeGame')).StarBarcodeGame,
  [SceneKey.Fossils]: async () =>
    (await import('../minigames/fossils/FossilLayersGame')).FossilLayersGame,
  [SceneKey.Redshift]: async () =>
    (await import('../minigames/redshift/RedshiftGame')).RedshiftGame,
  [SceneKey.Force]: async () => (await import('../minigames/force/ForceGame')).ForceGame,
  [SceneKey.EndingChoice]: async () => (await import('./EndingChoiceScene')).EndingChoiceScene,
  [SceneKey.Ending]: async () => (await import('./EndingScene')).EndingScene,
};

/**
 * Set-piece scenes. Their start data is a step's `onDone` callback, not mini-game data, so the
 * placeholder mini-game cannot stand in: if the chunk fails, skip the set piece instead.
 */
export const SKIP_ON_FAILURE: ReadonlySet<SceneKey> = new Set<SceneKey>([
  SceneKey.Wormhole,
  SceneKey.Trailer, // its data has `onDone`, so a failed chunk simply skips the trailer
  SceneKey.EndingChoice, // its data has `onDone`, so the story carries on to chapter 12
]);

/**
 * Scenes with no `onDone` and no mini-game data: if the chunk fails, the always-loaded scene named
 * here is started instead (no game over). A failed Ending lands the player on the Title.
 */
export const FALLBACK_ON_FAILURE: Readonly<Partial<Record<SceneKey, SceneKey>>> = {
  [SceneKey.Ending]: SceneKey.Title,
};

/** Start data for a fallback scene, so it can say why the player landed there. */
export const FALLBACK_DATA: Readonly<Partial<Record<SceneKey, { notice: TitleNotice }>>> = {
  [SceneKey.Ending]: { notice: 'ending-unavailable' },
};

/** Scenes prefetched quietly once the game is running. */
export const PREFETCH_SCENES: readonly SceneKey[] = [SceneKey.EndingChoice, SceneKey.Ending];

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
  /** Loads and registers a scene without starting it. Resolves false if the import failed; `quiet` skips `onError` (prefetch). */
  ensure(key: SceneKey, quiet?: boolean): Promise<boolean>;
}

interface LoadResult {
  ok: boolean;
  error?: unknown;
  /** Set once a non-quiet caller has reported the failure, so it is reported once per load. */
  reported?: boolean;
}

/**
 * A SceneRunner that loads mini-game scenes on first use. Same shape as before, so the
 * Director does not change. Latest start wins; a stop before the import resolves cancels it.
 * A pause before the import resolves is applied once the scene starts (T-1948).
 */
export function lazySceneRunner(options: LazySceneOptions): LazySceneRunner {
  const { loaders, add, runner, onError, fallbackKey } = options;
  const added = new Set<SceneKey>();
  const loading = new Map<SceneKey, Promise<LoadResult>>();
  /** Start requests waiting for a chunk. Presence means "start when ready". */
  const wanted = new Map<SceneKey, object | undefined>();
  /** Keys whose chunk failed and which are showing the fallback instead. */
  const substituted = new Map<SceneKey, SceneKey>();
  /** Keys paused while their chunk was loading: Phaser has no scene to pause yet. */
  const pausedEarly = new Set<SceneKey>();
  /** Skips of failed chunks that arrived during a pause: run on resume, so nothing moves under it. */
  const heldSkips = new Map<SceneKey, () => void>();

  /** Starts a scene that had to wait for its chunk, then applies a pause pressed meanwhile. */
  function startLate(key: SceneKey, target: SceneKey, data: object | undefined): void {
    runner.start(target, data);
    // Read after the start: a resume or stop during it clears the pause.
    if (pausedEarly.delete(key)) runner.pause?.(target);
  }

  /** One shared load per key; the error is kept so each caller decides whether to report it. */
  function load(key: SceneKey): Promise<LoadResult> {
    const loader = loaders[key];
    if (loader === undefined || added.has(key)) return Promise.resolve({ ok: true });
    const existing = loading.get(key);
    if (existing) return existing;
    const promise = (async () => {
      try {
        add(key, await loader());
        added.add(key);
        return { ok: true };
      } catch (error) {
        return { ok: false, error };
      } finally {
        loading.delete(key); // a failed import can be tried again by the next start
      }
    })();
    loading.set(key, promise);
    return promise;
  }

  async function ensure(key: SceneKey, quiet = false): Promise<boolean> {
    const result = await load(key);
    if (!result.ok && !quiet && !result.reported) {
      result.reported = true;
      onError(key, result.error);
    }
    return result.ok;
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
          startLate(key, key, latest);
        } else if (SKIP_ON_FAILURE.has(key)) {
          const skip = (): void => (latest as { onDone?: () => void } | undefined)?.onDone?.();
          if (pausedEarly.delete(key)) heldSkips.set(key, skip);
          else skip();
        } else {
          const alt = FALLBACK_ON_FAILURE[key];
          substituted.set(key, alt ?? fallbackKey);
          // The Title has no pause menu (showing it closes the menu), so it is never paused.
          if (alt !== undefined) pausedEarly.delete(key);
          startLate(key, alt ?? fallbackKey, alt === undefined ? latest : FALLBACK_DATA[key]);
        }
      });
    },
    stop(key) {
      wanted.delete(key);
      pausedEarly.delete(key);
      heldSkips.delete(key);
      const alt = substituted.get(key);
      substituted.delete(key);
      runner.stop(alt ?? key);
    },
    pause: runner.pause
      ? (key) => {
          if (wanted.has(key)) pausedEarly.add(key);
          else runner.pause?.(substituted.get(key) ?? key);
        }
      : undefined,
    resume: runner.resume
      ? (key) => {
          pausedEarly.delete(key);
          const skip = heldSkips.get(key);
          heldSkips.delete(key);
          if (skip) skip();
          else if (!wanted.has(key)) runner.resume?.(substituted.get(key) ?? key);
        }
      : undefined,
  };
}

/** The slice of a Phaser game that `prefetchAfterTitle` needs (structural, so tests can fake it). */
export interface PrefetchGame {
  readonly events: { once(event: string, fn: () => void): unknown };
  readonly scene: {
    getScene(key: string): { events: { once(event: string, fn: () => void): unknown } } | null;
    isActive(key: string): boolean;
  };
}

/**
 * Quietly prefetches `PREFETCH_SCENES` once the Title has been created. The scene manager only
 * knows the Title after the game's READY event, so wait for that, then hook the Title's `create`
 * (or prefetch at once if it is already running). A failed prefetch is silent.
 */
export function prefetchAfterTitle(game: PrefetchGame, lazy: LazySceneRunner): void {
  const prefetch = (): void => {
    for (const key of PREFETCH_SCENES) void lazy.ensure(key, true);
  };
  game.events.once('ready', () => {
    if (game.scene.isActive(SceneKey.Title)) prefetch();
    else game.scene.getScene(SceneKey.Title)?.events.once('create', prefetch);
  });
}
