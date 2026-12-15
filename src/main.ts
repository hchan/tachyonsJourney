import Phaser from 'phaser';
import { Director } from './game/Director';
import { closeTitleOnStart } from './game/scenes/adapters';
import { renderScalePluginEntry } from './game/renderScale';
import { connectSynth } from './game/audio/connectSynth';
import type { AudioContextLike } from './game/audio/SynthHost';
import { browserCanRender, createBootGuard, markStartedAfterTitle } from './game/bootGuard';
import { createShell } from './game/shell';
import { saveWarningGetter, showSaveWarning } from './game/ui/SaveWarning';
import { uiRootFor } from './game/ui/uiRoot';
import { createWinMoment } from './game/ui/WinMoment';
import { MINIGAME_SCENES } from './game/scenes/minigameMap';
import { SceneKey } from './game/scenes/keys';
import { LAZY_SCENE_LOADERS, lazySceneRunner, prefetchAfterTitle } from './game/scenes/lazyScenes';
import { PHASE1_SCENES } from './game/scenes/registry';
import { parseMiniGameJump } from './game/devJump';
import { CHAPTERS } from './story/chapters/index';
import { REDUCED_MOTION_REGISTRY_KEY } from './game/reducedMotionRead';

// A blocked or full storage shows one dismissible notice; the guard's in-memory fallback still takes over.
const saveWarning = saveWarningGetter(
  () => window.localStorage,
  () => showSaveWarning(document, document.body),
);
const guard = createBootGuard({
  doc: document,
  win: window,
  host: document.body,
  reload: () => window.location.reload(),
  getStorage: () => saveWarning.get(),
  canRender: () => browserCanRender(document),
});

const game = guard.boot(
  () =>
    new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game',
      transparent: true,
      width: 1280,
      height: 720,
      plugins: { scene: [renderScalePluginEntry] },
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      // The first scene in the list (Boot) starts automatically, then Preload, then Title.
      scene: [...PHASE1_SCENES],
    }),
);
if (!game) throw new Error('Game did not start'); // the fatal message is already showing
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
prefetchAfterTitle(game, lazy);
// Dev only: a full-id ?minigame= swaps in a one-step copy of its chapter.
const jump = import.meta.env.DEV
  ? parseMiniGameJump(window.location.search, CHAPTERS, MINIGAME_SCENES)
  : null;
const director = new Director(
  jump?.chapter ? CHAPTERS.map((c) => (c.id === jump.chapterId ? jump.chapter! : c)) : CHAPTERS,
  closeTitleOnStart(lazy, (key) => game.scene.isActive(key) || game.scene.isPaused(key)),
  guard.storage,
  { miniGameScenes: MINIGAME_SCENES },
);
game.registry.set('director', director);

// Settings, pause menu and registry flags, wired once outside any scene.
const shell = createShell({ doc: document, win: window, game, director });
const audio = connectSynth({
  win: window,
  game,
  doc: document,
  director,
  captions: { doc: document, parent: uiRootFor(game).el },
  // The real AudioContext fits the host's narrow slice; its event typing is wider.
  createContext: () => new window.AudioContext() as unknown as AudioContextLike,
});
const winMoment = createWinMoment({
  doc: document,
  parent: uiRootFor(game).el,
  events: game.events,
  reducedMotion: () => game.registry.get(REDUCED_MOTION_REGISTRY_KEY) === true,
});
game.events.once(Phaser.Core.Events.DESTROY, () => {
  guard.destroy();
  saveWarning.dispose();
  winMoment.destroy();
  shell.destroy();
  audio.destroy();
});

// Dev only: ?minigame=chNN opens that chapter's mini-game once the Title exists.
// Vite replaces import.meta.env.DEV with false in production, so this is dropped from the build.
if (import.meta.env.DEV) {
  if (jump) {
    game.scene.getScene(SceneKey.Title)?.events.once('create', () => {
      if (!director.startMiniGame(jump.chapterId)) {
        console.warn(`?minigame: no mini-game to start for ${jump.chapterId}`);
      }
    });
  }
}

// Dev shortcut: ?scene=fusion jumps straight to the fusion mini-game after preload.
const target = new URLSearchParams(window.location.search).get('scene');
if (target === 'fusion') {
  // Fusion is lazy: register it before Preload starts it.
  void lazy.ensure(SceneKey.Fusion).then((ok) => {
    if (ok) game.registry.set('startScene', SceneKey.Fusion);
  });
}

// QA probe: present only in a VITE_E2E build; the branch is dead code otherwise.
if (import.meta.env.VITE_E2E === '1') {
  void import('./game/debugProbe').then((m) =>
    m.installProbe({ enabled: true, win: window, doc: document, game }),
  );
}
