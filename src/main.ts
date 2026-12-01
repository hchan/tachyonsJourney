import Phaser from 'phaser';
import { Director } from './game/Director';
import { closeTitleOnStart } from './game/scenes/adapters';
import { SceneKey } from './game/scenes/keys';
import { PHASE1_SCENES } from './game/scenes/registry';
import { CHAPTERS } from './story/chapters/index';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  transparent: true,
  width: 1280,
  height: 720,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  // The first scene in the list (Boot) starts automatically, then Preload, then Title.
  scene: [...PHASE1_SCENES],
});

// The Director owns the flow; the Title scene starts it through the registry.
const director = new Director(
  CHAPTERS,
  closeTitleOnStart(
    { start: (key, data) => game.scene.start(key, data), stop: (key) => game.scene.stop(key) },
    (key) => game.scene.isActive(key) || game.scene.isPaused(key),
  ),
  window.localStorage,
  { miniGameScenes: { 'ch02.game': SceneKey.Fusion } },
);
game.registry.set('director', director);

// Dev shortcut: ?scene=fusion jumps straight to the fusion mini-game after preload.
const target = new URLSearchParams(window.location.search).get('scene');
if (target === 'fusion') game.registry.set('startScene', 'minigame-fusion');
