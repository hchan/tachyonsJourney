import Phaser from 'phaser';
import { renderScalePluginEntry } from './game/renderScale';
import { bootGame } from './game/boot';
import { PHASE1_SCENES } from './game/scenes/registry';

const booted = bootGame({
  doc: document,
  win: window as never,
  dev: import.meta.env.DEV,
  e2e: import.meta.env.VITE_E2E === '1',
  createGame: () =>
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
    }) as never,
  // QA probe: present only in a VITE_E2E build; the branch is dead code otherwise.
  loadProbe:
    import.meta.env.VITE_E2E === '1'
      ? () => import('./game/debugProbe').then((m) => m.installProbe as never)
      : undefined,
});
if (!booted) throw new Error('Game did not start'); // the fatal message is already showing
