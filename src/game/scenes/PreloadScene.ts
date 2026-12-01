import Phaser from 'phaser';
import { AUDIO, FONTS, IMAGES, SPRITESHEETS } from '../assets';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../core/design';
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

  constructor() {
    super(SceneKey.Preload);
  }

  preload(): void {
    const x = (DESIGN_WIDTH - BAR_WIDTH) / 2;
    const y = (DESIGN_HEIGHT - BAR_HEIGHT) / 2;
    const bar = this.add.graphics();
    this.bar = bar;
    bar.lineStyle(2, 0xffffff, 1).strokeRect(x, y, BAR_WIDTH, BAR_HEIGHT);

    const onProgress = (value: number): void => {
      bar.fillStyle(0xffffff, 1).fillRect(x + 2, y + 2, (BAR_WIDTH - 4) * value, BAR_HEIGHT - 4);
    };
    this.load.on(Phaser.Loader.Events.PROGRESS, onProgress);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.load.off(Phaser.Loader.Events.PROGRESS, onProgress);
      this.bar?.destroy();
      this.bar = undefined;
    });

    queueManifest(this.load);
  }

  create(): void {
    // A failed font must not trap the player on the loading screen: carry on with fallbacks.
    void loadFonts()
      .catch(() => undefined)
      .then(() => {
        if (this.scene.isActive())
          this.scene.start(
            (this.registry.get('startScene') as string | undefined) ?? SceneKey.Title,
          );
      });
  }
}
