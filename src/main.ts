import Phaser from 'phaser';

class PlaceholderScene extends Phaser.Scene {
  constructor() {
    super('placeholder');
  }

  create(): void {
    this.add
      .text(640, 360, "Tachyon's Journey", { fontSize: '48px', color: '#ffffff' })
      .setOrigin(0.5);
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  transparent: true,
  width: 1280,
  height: 720,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: PlaceholderScene,
});
