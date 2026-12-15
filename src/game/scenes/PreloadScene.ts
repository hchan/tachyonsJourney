import Phaser from 'phaser';
import { AUDIO, FONTS, IMAGES, SPRITESHEETS } from '../assets';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../core/design';
import { uiFont } from '../../core/uiScale';
import { uiRootFor } from '../ui/uiRoot';
import { SceneKey } from './keys';

const BAR_WIDTH = 480;
const BAR_HEIGHT = 24;

/** Queue every manifest image, spritesheet and audio file. Paths resolve against the site base. */
export function queueManifest(load: Phaser.Loader.LoaderPlugin): void {
  load.setPath(import.meta.env.BASE_URL);
  for (const [key, path] of Object.entries(IMAGES)) load.image(key, path);
  for (const [key, s] of Object.entries(SPRITESHEETS)) {
    load.spritesheet(key, s.path, { frameWidth: s.frameWidth, frameHeight: s.frameHeight });
  }
  // Loading decodes audio but plays nothing: the browser unlocks sound on the first tap.
  for (const [key, path] of Object.entries(AUDIO)) load.audio(key, path);
}

/** Registry key under which the keys of assets that failed to load are listed. */
export const MISSING_ASSETS_KEY = 'missingAssets';

/** Record the key of every file that fails to load. The returned array fills as errors arrive. */
export function trackMissingAssets(load: Phaser.Loader.LoaderPlugin): {
  missing: string[];
  stop: () => void;
} {
  const missing: string[] = [];
  const onError = (file: { key: string }): void => {
    if (!missing.includes(file.key)) missing.push(file.key);
  };
  load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, onError);
  return { missing, stop: () => load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, onError) };
}

/** Load the manifest fonts as CSS font faces, so DOM text can use them. */
export function loadFonts(baseUrl: string = import.meta.env.BASE_URL): Promise<unknown> {
  return Promise.all(
    Object.entries(FONTS).map(async ([family, path]) => {
      const face = new FontFace(family, `url(${baseUrl}${path})`);
      await face.load();
      document.fonts.add(face);
    }),
  );
}

export class PreloadScene extends Phaser.Scene {
  private bar?: Phaser.GameObjects.Graphics;
  private progressEl?: HTMLElement;
  private missing: string[] = [];
  /** Bumped in create, on shutdown and on destroy, so a stale font promise cannot start the next scene. */
  private runId = 0;

  constructor() {
    super(SceneKey.Preload);
  }

  preload(): void {
    // A re-run must never stack a second progressbar.
    this.progressEl?.remove();
    this.bar?.destroy();
    const x = (DESIGN_WIDTH - BAR_WIDTH) / 2;
    const y = (DESIGN_HEIGHT - BAR_HEIGHT) / 2;
    const bar = this.add.graphics();
    this.bar = bar;
    bar.lineStyle(2, 0xffffff, 1).strokeRect(x, y, BAR_WIDTH, BAR_HEIGHT);

    // DOM twin of the bar, so screen readers and zoom can reach the loading state. Static text.
    const label = document.createElement('div');
    label.setAttribute('role', 'progressbar');
    label.setAttribute('aria-label', 'Loading the universe...');
    label.setAttribute('aria-valuemin', '0');
    label.setAttribute('aria-valuemax', '100');
    label.setAttribute('aria-valuenow', '0');
    label.textContent = 'Loading the universe...';
    label.style.fontSize = uiFont(1);
    label.style.color = '#fff';
    label.style.position = 'absolute';
    label.style.left = '0';
    label.style.right = '0';
    label.style.top = '58%';
    label.style.textAlign = 'center';
    this.progressEl = label;
    uiRootFor(this.game).el.append(label);

    const onProgress = (value: number): void => {
      label.setAttribute('aria-valuenow', String(Math.round(value * 100)));
      bar.fillStyle(0xffffff, 1).fillRect(x + 2, y + 2, (BAR_WIDTH - 4) * value, BAR_HEIGHT - 4);
    };
    this.load.on(Phaser.Loader.Events.PROGRESS, onProgress);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.load.off(Phaser.Loader.Events.PROGRESS, onProgress);
      bar.destroy();
      if (this.bar === bar) this.bar = undefined;
      label.remove();
      this.progressEl = undefined;
    });

    // A missing file (an uncleared asset left out of a public build) never stops the game.
    const tracker = trackMissingAssets(this.load);
    this.missing = tracker.missing;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, tracker.stop);

    queueManifest(this.load);
  }

  create(): void {
    this.registry.set(MISSING_ASSETS_KEY, [...this.missing]);
    // A failed font must not trap the player on the loading screen: carry on with fallbacks.
    const runId = ++this.runId;
    // Systems.destroy emits DESTROY but not SHUTDOWN: a late font load must still be ignored.
    const onDestroy = (): void => {
      this.runId++;
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.runId++;
      this.events.off(Phaser.Scenes.Events.DESTROY, onDestroy);
    });
    this.events.once(Phaser.Scenes.Events.DESTROY, onDestroy);
    void loadFonts()
      .catch(() => undefined)
      .then(() => {
        if (runId === this.runId && this.scene.isActive())
          this.scene.start(
            (this.registry.get('startScene') as string | undefined) ?? SceneKey.Title,
          );
      });
  }
}
