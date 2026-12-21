/**
 * Boot wiring, moved out of main.ts so it can be tested. `bootGame` takes its environment and
 * the game factory; main.ts supplies the real Phaser game and window. Behaviour is unchanged.
 */
import { Director } from './Director';
import { closeTitleOnStart } from './scenes/adapters';
import { connectSynth } from './audio/connectSynth';
import type { AudioContextLike } from './audio/SynthHost';
import { browserCanRender, createBootGuard, markStartedAfterTitle, onTitleCreated } from './bootGuard';
import type { BootGuard, GuardWindow, StartedGame } from './bootGuard';
import { createShell } from './shell';
import { saveWarningGetter, showSaveWarning } from './ui/SaveWarning';
import { uiRootFor } from './ui/uiRoot';
import { createWinMoment } from './ui/WinMoment';
import { MINIGAME_SCENES } from './scenes/minigameMap';
import { SceneKey } from './scenes/keys';
import { LAZY_SCENE_LOADERS, lazySceneRunner, prefetchAfterTitle } from './scenes/lazyScenes';
import { parseMiniGameJump } from './devJump';
import { CHAPTERS } from '../story/chapters/index';
import { REDUCED_MOTION_REGISTRY_KEY } from './reducedMotionRead';
import type { StorageLike } from '../core/save';

/** Phaser's Core.Events.DESTROY. */
const DESTROY_EVENT = 'destroy';

/** The slice of the Phaser game that boot wiring touches (structural, so tests can fake it). */
export interface BootGame extends StartedGame {
  readonly events: StartedGame['events'] & { on?(event: string, fn: () => void): unknown };
  readonly registry: { set(key: string, value: unknown): unknown; get(key: string): unknown };
  readonly scene: StartedGame['scene'] & {
    add(key: string, scene: unknown): unknown;
    start(key: string, data?: object): unknown;
    stop(key: string): unknown;
    pause(key: string): unknown;
    resume(key: string): unknown;
    isPaused(key: string): boolean;
  };
}

export interface BootWindow extends GuardWindow {
  localStorage: StorageLike;
  location: { search: string; reload(): void };
  AudioContext: new () => unknown;
}

/** Overridable builders; the defaults are the real ones. */
export interface BootParts {
  createShell: typeof createShell;
  connectSynth: typeof connectSynth;
  createWinMoment: typeof createWinMoment;
  uiRootFor: (game: never) => { el: HTMLElement };
}

export interface BootDeps {
  doc: Document;
  win: BootWindow;
  /** Builds the Phaser game; may throw. */
  createGame(): BootGame;
  /** True in a dev build (the chapter-jump parameters). */
  dev: boolean;
  /** True in a VITE_E2E build (the QA probe). */
  e2e: boolean;
  parts?: Partial<BootParts>;
  /** Random source in [0, 1) for the per-start mini-game seed; defaults to `Math.random`. */
  random?(): number;
  /** Imports the probe installer (E2E builds only; leave unset otherwise so the chunk is dropped). */
  loadProbe?(): Promise<(opts: { enabled: boolean; win: object; doc: Document; game: never }) => unknown>;
}

export interface Booted {
  game: BootGame;
  guard: BootGuard;
  director: Director;
  /** Resolves when the optional E2E probe has been installed (or at once). */
  probeReady: Promise<void>;
}

/** Starts the game. Returns null when the fatal message is showing instead. */
export function bootGame(deps: BootDeps): Booted | null {
  const { doc, win } = deps;
  const random = deps.random ?? Math.random;
  const parts = {
    createShell,
    connectSynth,
    createWinMoment,
    uiRootFor: uiRootFor as unknown as BootParts['uiRootFor'],
    ...deps.parts,
  };
  // A blocked or full storage shows one dismissible notice; the guard's in-memory fallback still takes over.
  const saveWarning = saveWarningGetter(
    () => win.localStorage,
    () => showSaveWarning(doc, doc.body),
  );
  const guard = createBootGuard({
    doc,
    win,
    host: doc.body,
    reload: () => win.location.reload(),
    getStorage: () => saveWarning.get(),
    canRender: () => browserCanRender(doc),
  });

  const game = guard.boot(deps.createGame);
  if (!game) return null; // the fatal message is already showing
  // Errors after the Title has started are only logged.
  markStartedAfterTitle(game, guard, SceneKey.Title);

  // The Director owns the flow; the Title scene starts it through the registry.
  const lazy = lazySceneRunner({
    loaders: LAZY_SCENE_LOADERS,
    add: (key, scene) => void game.scene.add(key, scene),
    runner: {
      start: (key, data) => game.scene.start(key, data),
      stop: (key) => game.scene.stop(key),
      pause: (key) => game.scene.pause(key),
      resume: (key) => game.scene.resume(key),
    },
    onError: (key, error) => console.error(`Could not load scene ${key}`, error),
    fallbackKey: SceneKey.MiniGame,
  });
  // Quietly fetch the ending chunks once the Title shows; a failure is silent and a later use tries again.
  prefetchAfterTitle(game as never, lazy);
  // Dev only: a full-id ?minigame= swaps in a one-step copy of its chapter.
  const jump = deps.dev ? parseMiniGameJump(win.location.search, CHAPTERS, MINIGAME_SCENES) : null;
  const director = new Director(
    jump?.chapter ? CHAPTERS.map((c) => (c.id === jump.chapterId ? jump.chapter! : c)) : CHAPTERS,
    closeTitleOnStart(lazy, (key) => game.scene.isActive(key) || game.scene.isPaused(key)),
    guard.storage,
    // A fresh 32-bit seed per start, so a replay gets a new layout (a retry inside the scene keeps its own).
    { miniGameScenes: MINIGAME_SCENES, seed: () => Math.floor(random() * 2 ** 32) },
  );
  game.registry.set('director', director);

  // Settings, pause menu and registry flags, wired once outside any scene.
  const shell = parts.createShell({ doc, win: win as never, game: game as never, director });
  const audio = parts.connectSynth({
    win: win as never,
    game: game as never,
    doc,
    director,
    captions: { doc, parent: parts.uiRootFor(game as never).el },
    // The real AudioContext fits the host's narrow slice; its event typing is wider.
    createContext: () => new win.AudioContext() as unknown as AudioContextLike,
  });
  const winMoment = parts.createWinMoment({
    doc,
    parent: parts.uiRootFor(game as never).el,
    events: game.events as never,
    reducedMotion: () => game.registry.get(REDUCED_MOTION_REGISTRY_KEY) === true,
  });
  game.events.once(DESTROY_EVENT, () => {
    guard.destroy();
    saveWarning.dispose();
    winMoment.destroy();
    shell.destroy();
    audio.destroy();
  });

  // Dev only: ?minigame=chNN opens that chapter's mini-game once the Title exists.
  if (deps.dev && jump) {
    onTitleCreated(game, SceneKey.Title, () => {
      if (!director.startMiniGame(jump.chapterId)) {
        console.warn(`?minigame: no mini-game to start for ${jump.chapterId}`);
      }
    });
  }

  // Dev shortcut: ?scene=fusion jumps straight to the fusion mini-game after preload.
  if (new URLSearchParams(win.location.search).get('scene') === 'fusion') {
    // Fusion is lazy: register it before Preload starts it.
    void lazy.ensure(SceneKey.Fusion).then((ok) => {
      if (ok) game.registry.set('startScene', SceneKey.Fusion);
    });
  }

  // QA probe: present only in a VITE_E2E build; the caller's loader is dead code otherwise.
  const probeReady =
    deps.e2e && deps.loadProbe
      ? deps.loadProbe().then((install) => void install({ enabled: true, win, doc, game: game as never }))
      : Promise.resolve();
  return { game, guard, director, probeReady };
}
