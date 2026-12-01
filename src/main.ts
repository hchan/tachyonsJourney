import Phaser from 'phaser';
import { PHASE1_SCENES } from './game/scenes/registry';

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

// Dev shortcut: ?scene=fusion jumps straight to the fusion mini-game after preload.
const target = new URLSearchParams(window.location.search).get('scene');
if (target === 'fusion') game.registry.set('startScene', 'minigame-fusion');
