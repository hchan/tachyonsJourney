import Phaser from 'phaser';
import { Director } from './game/Director';
import { closeTitleOnStart } from './game/scenes/adapters';
import { renderScalePluginEntry } from './game/renderScale';
import { connectSynth } from './game/audio/connectSynth';
import type { AudioContextLike } from './game/audio/SynthHost';
import { createShell } from './game/shell';
import { MINIGAME_SCENES } from './game/scenes/minigameMap';
import { SceneKey } from './game/scenes/keys';
import { LAZY_SCENE_LOADERS, lazySceneRunner } from './game/scenes/lazyScenes';
import { PHASE1_SCENES } from './game/scenes/registry';
import { CHAPTERS } from './story/chapters/index';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  transparent: true,
  width: 1280,
  height: 720,
  plugins: { scene: [renderScalePluginEntry] },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  // The first scene in the list (Boot) starts automatically, then Preload, then Title.
  scene: [...PHASE1_SCENES],
});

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
const director = new Director(
  CHAPTERS,
  closeTitleOnStart(lazy, (key) => game.scene.isActive(key) || game.scene.isPaused(key)),
  window.localStorage,
  { miniGameScenes: MINIGAME_SCENES },
);
game.registry.set('director', director);

// Settings, pause menu and registry flags, wired once outside any scene.
const shell = createShell({ doc: document, win: window, game, director });
const audio = connectSynth({
  win: window,
  game,
  director,
  // The real AudioContext fits the host's narrow slice; its event typing is wider.
  createContext: () => new window.AudioContext() as unknown as AudioContextLike,
});
game.events.once(Phaser.Core.Events.DESTROY, () => {
  shell.destroy();
  audio.destroy();
});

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
