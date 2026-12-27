/**
 * Still pictures for the mini-games. Phaser draws every shape of a Graphics object afresh each
 * frame, on screen or not, so a picture that never changes shape is painted once into a texture
 * and shown as an Image, which can then be moved, scaled and copied cheaply.
 *
 * The painting is done by the Canvas API (Graphics.generateTexture): it works under both
 * renderers and smooths the edges, but leaves out fillGradientStyle.
 */
import type Phaser from 'phaser';

/** The part of the paint function's coordinates that is kept. x and y may be below zero. */
export interface StillBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Draws the picture. It must not call g.clear(), which would drop the box's offset. */
export type StillPaint = (g: Phaser.GameObjects.Graphics) => void;

export interface StillArt {
  /** The texture's key: one for each scene and name. */
  readonly key: string;
  /** Shows the picture. setPosition(x, y) puts the paint's (0, 0) there, as on a Graphics. */
  readonly image: Phaser.GameObjects.Image;
  /** One more Image of the same picture, drawn above those made before it. Removed with it. */
  copy(): Phaser.GameObjects.Image;
  /** Paints afresh in place of the old picture. Every image keeps its place and draw order. */
  repaint(paint: StillPaint, box?: StillBox): void;
  /** Removes the images and the texture. Runs by itself on scene shutdown. */
  destroy(): void;
}

const made = new WeakMap<Phaser.Scene, Map<string, StillArt>>();

/**
 * Bakes `paint` into a texture and adds an Image of it to the scene, at (0, 0). Calling it again
 * with the same scene and name replaces the earlier picture, so nothing ever stacks up.
 */
export function stillArt(
  scene: Phaser.Scene,
  name: string,
  box: StillBox,
  paint: StillPaint,
): StillArt {
  const arts = made.get(scene) ?? new Map<string, StillArt>();
  made.set(scene, arts);
  arts.get(name)?.destroy();

  // Both are missing from the fake scene that the mini-game tests use.
  const sys = (scene as { sys?: Phaser.Scenes.Systems }).sys;
  const textures = (scene as { textures?: Phaser.Textures.TextureManager }).textures;
  const key = `still:${sys?.settings.key ?? ''}:${name}`;
  const images: Phaser.GameObjects.Image[] = [];
  let kept = box;

  const drop = (): void => {
    if (textures?.exists(key)) textures.remove(key);
  };
  const bake = (draw: StillPaint): void => {
    // generateTexture draws over a picture that has the same key, so the old one goes first.
    drop();
    const g = scene.add.graphics();
    g.translateCanvas(-kept.x, -kept.y);
    draw(g);
    g.generateTexture(key, Math.ceil(kept.width), Math.ceil(kept.height));
    g.destroy();
  };
  const copy = (): Phaser.GameObjects.Image => {
    const image = scene.add.image(0, 0, key);
    image.setDisplayOrigin(-kept.x, -kept.y);
    images.push(image);
    return image;
  };

  bake(paint);
  const image = copy();
  const art: StillArt = {
    key,
    image,
    copy,
    repaint(draw, next) {
      kept = next ?? kept;
      bake(draw);
      // setTexture takes the new size, and with it a new origin: put ours back.
      for (const one of images) {
        one.setTexture(key);
        one.setDisplayOrigin(-kept.x, -kept.y);
      }
    },
    destroy() {
      // A later art may have taken the name, and the key with it: leave that one alone.
      if (arts.get(name) !== art) return;
      arts.delete(name);
      scene.events.off('shutdown', art.destroy);
      for (const one of images.splice(0)) one.destroy();
      drop();
    },
  };
  arts.set(name, art);
  scene.events.once('shutdown', art.destroy);
  return art;
}
