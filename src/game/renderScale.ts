import Phaser from 'phaser';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../core/design';
import { computeRenderScale } from '../core/renderScale';

/**
 * Global scene plugin. The design space stays 1280x720 and Phaser stays in FIT
 * mode; the buffer is made 1280k x 720k and each main camera is zoomed by k, so
 * scenes keep drawing in 1280x720 world coordinates but render crisply.
 */
export class RenderScalePlugin extends Phaser.Plugins.ScenePlugin {
  private k = 1;

  boot(): void {
    const events = this.systems!.events;
    events.on(Phaser.Scenes.Events.START, this.apply, this);
    events.on(Phaser.Scenes.Events.CREATE, this.apply, this);
    events.once(Phaser.Scenes.Events.SHUTDOWN, this.release, this);
    events.once(Phaser.Scenes.Events.DESTROY, this.release, this);
    this.systems!.game.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this);
  }

  private release(): void {
    this.systems?.events.off(Phaser.Scenes.Events.START, this.apply, this);
    this.systems?.events.off(Phaser.Scenes.Events.CREATE, this.apply, this);
    this.systems?.game.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this);
  }

  private onResize(): void {
    this.apply();
  }

  private apply(): void {
    const scene = this.scene;
    if (!scene) return;
    const scale = scene.scale;
    const canvas = scene.game.canvas;
    const rect = canvas.getBoundingClientRect();
    const displayWidth = rect.width > 0 ? rect.width : scale.displaySize.width;
    const k = computeRenderScale({ displayWidth, dpr: window.devicePixelRatio || 1 });
    const wantW = Math.round(DESIGN_WIDTH * k);
    const wantH = Math.round(DESIGN_HEIGHT * k);
    if (k !== this.k || scale.gameSize.width !== wantW || scale.gameSize.height !== wantH) {
      this.k = k;
      if (scale.gameSize.width !== wantW || scale.gameSize.height !== wantH) {
        scale.setGameSize(wantW, wantH);
      }
    }
    const cam = scene.cameras?.main;
    if (cam) {
      cam.setZoom(k);
      cam.centerOn(DESIGN_WIDTH / 2, DESIGN_HEIGHT / 2);
    }
  }
}

export const RENDER_SCALE_PLUGIN_KEY = 'RenderScalePlugin';

/** Phaser config entry for `plugins.scene`. */
export const renderScalePluginEntry = {
  key: RENDER_SCALE_PLUGIN_KEY,
  plugin: RenderScalePlugin,
  mapping: 'renderScale',
  start: true,
};
