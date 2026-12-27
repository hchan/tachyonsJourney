import { beforeEach, describe, expect, it } from 'vitest';
import type Phaser from 'phaser';
import { stillArt, type StillPaint } from './stillArt';
import { FakeEmitter } from './testing/sceneHarness';

type Call = [string, ...unknown[]];

interface FakeImage {
  key: string;
  origin: [number, number];
  alive: boolean;
}

/** A scene with only what stillArt uses: graphics, images, textures and events. */
function fakeScene(sceneKey = 'minigame-test') {
  const events = new FakeEmitter();
  const textures = new Map<string, { width: number; height: number; drawn: Call[] }>();
  const images: FakeImage[] = [];
  const graphics: { calls: Call[] }[] = [];
  const scene = {
    events,
    sys: { settings: { key: sceneKey } },
    textures: {
      exists: (key: string) => textures.has(key),
      remove: (key: string) => textures.delete(key),
    },
    add: {
      graphics: () => {
        const calls: Call[] = [];
        graphics.push({ calls });
        return {
          translateCanvas: (x: number, y: number) => calls.push(['translateCanvas', x, y]),
          fillRect: (...a: number[]) => calls.push(['fillRect', ...a]),
          generateTexture: (key: string, width: number, height: number) => {
            // As Phaser does: an old texture of that key is drawn over, not replaced.
            const old = textures.get(key);
            const drawn = [...(old?.drawn ?? []), ...calls];
            textures.set(key, { width, height, drawn });
            calls.push(['generateTexture', key, width, height]);
          },
          destroy: () => calls.push(['destroy']),
        };
      },
      image: (_x: number, _y: number, key: string) => {
        const image: FakeImage & Record<string, unknown> = {
          key,
          origin: [0, 0],
          alive: true,
          setDisplayOrigin: (x: number, y: number) => (image.origin = [x, y]),
          setTexture: (next: string) => {
            image.key = next;
            image.origin = [-1, -1];
          },
          destroy: () => (image.alive = false),
        };
        images.push(image);
        return image;
      },
    },
  };
  return { scene: scene as unknown as Phaser.Scene, events, textures, images, graphics };
}

const BOX = { x: -20, y: -140, width: 100.5, height: 60 };
const square =
  (size: number): StillPaint =>
  (g) =>
    g.fillRect(-size, -size, size * 2, size * 2);

describe('stillArt', () => {
  let f: ReturnType<typeof fakeScene>;
  beforeEach(() => {
    f = fakeScene();
  });

  it('paints once, moved so that art below zero is kept, and drops the Graphics', () => {
    const art = stillArt(f.scene, 'layer', BOX, square(3));
    expect(f.graphics).toHaveLength(1);
    expect(f.graphics[0]!.calls).toEqual([
      ['translateCanvas', 20, 140],
      ['fillRect', -3, -3, 6, 6],
      ['generateTexture', art.key, 101, 60],
      ['destroy'],
    ]);
    // The image's position is then where the paint's (0, 0) lands.
    expect(f.images[0]!.origin).toEqual([20, 140]);
  });

  it('keys the texture by scene and name', () => {
    const other = fakeScene('minigame-other');
    const keys = [
      stillArt(f.scene, 'layer', BOX, square(1)).key,
      stillArt(f.scene, 'glow', BOX, square(1)).key,
      stillArt(other.scene, 'layer', BOX, square(1)).key,
    ];
    expect(new Set(keys).size).toBe(3);
  });

  it('repaints in place of the old picture, also into another box', () => {
    const art = stillArt(f.scene, 'layer', BOX, square(3));
    const copy = art.copy() as unknown as FakeImage;
    art.repaint(square(5), { x: -8, y: 4, width: 16, height: 16 });
    expect(f.textures.size).toBe(1);
    expect(f.images).toHaveLength(2);
    // Nothing of the old picture is left under the new one.
    expect(f.textures.get(art.key)!.drawn).toEqual([
      ['translateCanvas', 8, -4],
      ['fillRect', -5, -5, 10, 10],
    ]);
    for (const image of [f.images[0]!, copy]) {
      expect(image.alive).toBe(true);
      expect(image.origin).toEqual([8, -4]);
    }
  });

  it('replaces the picture when the same name is made again on the same scene', () => {
    stillArt(f.scene, 'layer', BOX, square(3)).copy();
    const next = stillArt(f.scene, 'layer', BOX, square(5));
    expect(f.textures.size).toBe(1);
    expect(f.textures.get(next.key)!.drawn).toHaveLength(2);
    expect(f.images.filter((i) => i.alive)).toHaveLength(1);
    expect(f.events.listenerCount()).toBe(1);
  });

  it('removes its images and texture, once, and stops listening', () => {
    const art = stillArt(f.scene, 'layer', BOX, square(3));
    art.copy();
    art.destroy();
    art.destroy();
    expect(f.textures.size).toBe(0);
    expect(f.images.map((i) => i.alive)).toEqual([false, false]);
    expect(f.events.listenerCount()).toBe(0);
  });

  it('cleans up by itself on scene shutdown, run after run', () => {
    for (let run = 0; run < 2; run++) {
      stillArt(f.scene, 'sky', BOX, square(3));
      stillArt(f.scene, 'hills', BOX, square(4)).copy();
      expect(f.textures.size).toBe(2);
      f.events.emit('shutdown');
      expect(f.textures.size).toBe(0);
      expect(f.images.some((i) => i.alive)).toBe(false);
      expect(f.events.listenerCount()).toBe(0);
    }
  });

  it('leaves the newer picture alone when an old handle is destroyed', () => {
    const old = stillArt(f.scene, 'layer', BOX, square(3));
    const next = stillArt(f.scene, 'layer', BOX, square(5));
    old.destroy();
    expect(f.textures.has(next.key)).toBe(true);
    expect(f.images.at(-1)!.alive).toBe(true);
  });
});
