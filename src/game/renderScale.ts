import Phaser from 'phaser';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../core/design';
import { computeRenderScale } from '../core/renderScale';

/**
 * Global scene plugin. The design space stays 1280x720 and Phaser stays in FIT
 * mode; the buffer is made 1280k x 720k and each main camera is zoomed by k, so
 * scenes keep drawing in 1280x720 world coordinates but render crisply.
 */
export class RenderScalePlugin extends Phaser.Plugins.ScenePlugin {
  boot(): void {
    const events = this.systems!.events;
    // START/CREATE stay registered across shutdowns: Phaser rebuilds the cameras (zoom 1) on
    // every start, so the zoom must be reapplied each time. SHUTDOWN needs no handler.
    events.on(Phaser.Scenes.Events.START, this.apply, this);
    events.on(Phaser.Scenes.Events.CREATE, this.apply, this);
    events.once(Phaser.Scenes.Events.DESTROY, this.release, this);
    watchGame(this.systems!.game);
  }

  private release(): void {
    this.systems?.events.off(Phaser.Scenes.Events.START, this.apply, this);
    this.systems?.events.off(Phaser.Scenes.Events.CREATE, this.apply, this);
  }

  private apply(): void {
    const scene = this.scene;
    if (!scene) return;
    zoomScene(scene, syncGameSize(scene.game));
  }
}

/** Games that already have their single RESIZE listener. */
const watched = new WeakSet<Phaser.Game>();

/** Installs exactly one scale RESIZE listener per game, removed when the game is destroyed. */
function watchGame(game: Phaser.Game): void {
  if (watched.has(game)) return;
  watched.add(game);
  const onResize = (): void => {
    const k = syncGameSize(game);
    // getScenes(true) skips paused and sleeping scenes (the Director pauses chapters under the
    // pause menu), which would keep the old zoom after resume. Include them.
    for (const scene of game.scene.getScenes(false)) {
      const sys = scene.sys;
      if (sys.isActive() || sys.isPaused() || sys.isSleeping()) zoomScene(scene, k);
    }
  };
  game.scale.on(Phaser.Scale.Events.RESIZE, onResize);
  game.events.once(Phaser.Core.Events.DESTROY, () => {
    game.scale.off(Phaser.Scale.Events.RESIZE, onResize);
    watched.delete(game);
  });
}

/** Computes k from the displayed canvas, resizes the buffer if needed, returns k. */
function syncGameSize(game: Phaser.Game): number {
  const scale = game.scale;
  const rect = game.canvas.getBoundingClientRect();
  const displayWidth = rect.width > 0 ? rect.width : scale.displaySize.width;
  const k = computeRenderScale({ displayWidth, dpr: window.devicePixelRatio || 1 });
  const wantW = Math.round(DESIGN_WIDTH * k);
  const wantH = Math.round(DESIGN_HEIGHT * k);
  if (scale.gameSize.width !== wantW || scale.gameSize.height !== wantH) {
    scale.setGameSize(wantW, wantH);
  }
  return k;
}

function zoomScene(scene: Phaser.Scene, k: number): void {
  const cam = scene.cameras?.main;
  if (cam) {
    cam.setZoom(k);
    cam.centerOn(DESIGN_WIDTH / 2, DESIGN_HEIGHT / 2);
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
