import Phaser from 'phaser';
import { SceneKey } from './keys';

/** First scene: nothing to load, hands straight to Preload (audio stays locked until the first tap). */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SceneKey.Boot);
  }

  create(): void {
    this.scene.start(SceneKey.Preload);
  }
}
