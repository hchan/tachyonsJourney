import Phaser from 'phaser';
import { SceneKey } from './keys';
import { FusionGame } from '../minigames/fusion/FusionGame';
import { BootScene } from './BootScene';
import { PreloadScene } from './PreloadScene';

/**
 * Compiling stubs for every Phase 1 scene. Each later ticket (T-0019, T-0022..T-0027)
 * adds its real scene file and swaps its entry in PHASE1_SCENES.
 */
interface StubOptions {
  readonly key: SceneKey;
  readonly label: string;
  /** Scene started straight away (Boot -> Preload -> Title). */
  readonly next?: SceneKey;
}

function stubScene({ key, label, next }: StubOptions): Phaser.Types.Scenes.SceneType {
  return class extends Phaser.Scene {
    constructor() {
      super(key);
    }

    create(): void {
      if (next) {
        this.scene.start(next);
        return;
      }
      // Stub only: real scenes show readable text as DOM text (T-0018).
      this.add
        .text(640, 360, label, { fontSize: '40px', color: '#ffffff', align: 'center' })
        .setOrigin(0.5);
    }
  };
}

export const PHASE1_SCENES: readonly Phaser.Types.Scenes.SceneType[] = [
  BootScene,
  PreloadScene,
  FusionGame,
  stubScene({ key: SceneKey.Title, label: "Tachyon's Journey\n(title stub)" }),
  stubScene({ key: SceneKey.Story, label: 'Story (stub)' }),
  stubScene({ key: SceneKey.BigBang, label: 'The Big Bang (stub)' }),
  stubScene({ key: SceneKey.MiniGame, label: 'Mini-game (stub)' }),
  stubScene({ key: SceneKey.Result, label: 'Result (stub)' }),
  stubScene({ key: SceneKey.Ending, label: 'Ending (stub)' }),
];
