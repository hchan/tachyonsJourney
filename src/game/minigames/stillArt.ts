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
  /**
   * One more Image of the same picture, drawn above those made before it. Removed with it. Throws
   * on a picture that was destroyed or replaced.
   */
  copy(): Phaser.GameObjects.Image;
  /**
   * Paints afresh in place of the old picture. Every image keeps its place and draw order. Does
   * nothing on a picture that was destroyed or replaced.
   */
  repaint(paint: StillPaint, box?: StillBox): void;
  /** Removes the images and the texture. Runs by itself on scene shutdown or destroy. */
  destroy(): void;
}

const made = new WeakMap<Phaser.Scene, Map<string, StillArt>>();

/** generateTexture lists the Graphics on Phaser's one baking camera, which nothing ever empties. */
function unlist(g: Phaser.GameObjects.Graphics): void {
  // Reached through the object, as this file takes only types from Phaser.
  const graphics = g.constructor as unknown as { TargetCamera?: { renderList?: unknown[] } };
  const list = graphics.TargetCamera?.renderList ?? [];
  const at = list.indexOf(g);
  if (at !== -1) list.splice(at, 1);
}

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
    unlist(g);
    g.destroy();
  };
  const show = (): Phaser.GameObjects.Image => {
    const image = scene.add.image(0, 0, key);
    image.setDisplayOrigin(-kept.x, -kept.y);
    images.push(image);
    // One that the caller destroys drops out: a repaint could not set a texture on it. (The
    // plainer fake images in the mini-game tests have no `once`.)
    (image as Partial<Phaser.GameObjects.Image>).once?.('destroy', () => {
      const at = images.indexOf(image);
      if (at !== -1) images.splice(at, 1);
    });
    return image;
  };
  /** False once destroyed, or once a later art took the name, and the key with it. */
  const current = (): boolean => arts.get(name) === art;

  bake(paint);
  const image = show();
  const art: StillArt = {
    key,
    image,
    copy() {
      if (!current()) throw new Error(`${key}: copy() of a picture that was destroyed or replaced`);
      return show();
    },
    repaint(draw, next) {
      if (!current()) return;
      kept = next ?? kept;
      bake(draw);
      // setTexture takes the new size, and with it a new origin: put ours back.
      for (const one of images) {
        one.setTexture(key);
        one.setDisplayOrigin(-kept.x, -kept.y);
      }
    },
    destroy() {
      // Leave a later art's texture alone.
      if (!current()) return;
      arts.delete(name);
      scene.events.off('shutdown', art.destroy);
      scene.events.off('destroy', art.destroy);
      for (const one of images.splice(0)) one.destroy();
      drop();
    },
  };
  arts.set(name, art);
  scene.events.once('shutdown', art.destroy);
  scene.events.once('destroy', art.destroy);
  return art;
}
