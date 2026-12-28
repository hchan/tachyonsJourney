import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  AUDIO,
  FONTS,
  FONT_KEYS,
  IMAGES,
  IMAGE_KEYS,
  SPRITESHEETS,
  SPRITESHEET_KEYS,
  allAssetPaths,
} from './assets';
import { SCREAM_FRAME_COUNT, screamState } from '../core/bigbangBeats';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../core/design';

const PUBLIC_DIR = resolve(__dirname, '../../public');

/** Width and height from the PNG's IHDR header. */
function pngSize(png: Buffer): { width: number; height: number } {
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

/** The alpha byte of every pixel of an 8-bit RGBA, non-interlaced PNG. */
function pngAlpha(png: Buffer): Uint8Array {
  expect([png[24], png[25], png[28]]).toEqual([8, 6, 0]);
  const { width, height } = pngSize(png);
  const chunks: Buffer[] = [];
  for (let at = 8; at < png.length; at += 12 + png.readUInt32BE(at)) {
    if (png.toString('ascii', at + 4, at + 8) === 'IDAT')
      chunks.push(png.subarray(at + 8, at + 8 + png.readUInt32BE(at)));
  }
  const raw = inflateSync(Buffer.concat(chunks));
  const alpha = new Uint8Array(width * height);
  // Each filter works byte by byte on its own channel, so alpha can be rebuilt alone.
  for (let y = 0; y < height; y++) {
    const row = y * (width * 4 + 1);
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const a = x > 0 ? alpha[i - 1]! : 0;
      const b = y > 0 ? alpha[i - width]! : 0;
      const c = x > 0 && y > 0 ? alpha[i - width - 1]! : 0;
      const [pa, pb, pc] = [Math.abs(b - c), Math.abs(a - c), Math.abs(a + b - 2 * c)];
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      const predicted = [0, a, b, (a + b) >> 1, paeth][raw[row]!]!;
      alpha[i] = raw[row + 1 + x * 4 + 3]! + predicted;
    }
  }
  return alpha;
}

const sheetFile = (key: keyof typeof SPRITESHEETS): Buffer =>
  readFileSync(resolve(PUBLIC_DIR, SPRITESHEETS[key].path));

describe('spritesheet frames match the pictures (T-2061)', () => {
  it.each(SPRITESHEET_KEYS)('%s: one row of frames that fills the PNG exactly', (key) => {
    const { frameWidth, frameHeight, frames } = SPRITESHEETS[key];
    const { width, height } = pngSize(sheetFile(key));
    expect(frameHeight).toBe(height);
    expect(frameWidth * frames).toBe(width);
  });

  it('the scream beats count as many faces as the sheet holds', () => {
    const { width } = pngSize(sheetFile('tachyonScreaming'));
    expect(SCREAM_FRAME_COUNT).toBe(width / SPRITESHEETS.tachyonScreaming.frameWidth);
    expect(SCREAM_FRAME_COUNT).toBe(SPRITESHEETS.tachyonScreaming.frames);
  });

  it('every scream frame is a whole face: nothing is cut, and it fits the screen at any angle', () => {
    const png = sheetFile('tachyonScreaming');
    const { frameWidth, frameHeight, frames } = SPRITESHEETS.tachyonScreaming;
    const { width, height } = pngSize(png);
    const alpha = pngAlpha(png);
    const largest = screamState(60000, DESIGN_WIDTH, DESIGN_HEIGHT, false).size;
    for (let frame = 0; frame < frames; frame++) {
      let edge = 0;
      let reach = 0;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < frameWidth; x++) {
          const a = alpha[y * width + frame * frameWidth + x]!;
          if (a === 0) continue;
          if (x === 0 || x === frameWidth - 1) edge++;
          reach = Math.max(reach, Math.hypot(x + 0.5 - frameWidth / 2, y + 0.5 - frameHeight / 2));
        }
      }
      expect(edge).toBe(0);
      expect(reach).toBeGreaterThan(0);
      expect((reach * largest) / frameHeight).toBeLessThanOrEqual(DESIGN_HEIGHT / 2);
    }
  });
});

describe('asset manifest', () => {
  it('lists every manifest path', () => {
    const expected =
      Object.keys(IMAGES).length +
      Object.keys(SPRITESHEETS).length +
      Object.keys(AUDIO).length +
      Object.keys(FONTS).length;
    expect(allAssetPaths()).toHaveLength(expected);
  });

  it('every path exists under public/', () => {
    const missing = allAssetPaths().filter((p) => !existsSync(resolve(PUBLIC_DIR, p)));
    expect(missing).toEqual([]);
  });

  it('no path is listed twice', () => {
    const paths = allAssetPaths();
    expect(paths.filter((p, i) => paths.indexOf(p) !== i)).toEqual([]);
  });

  it('asset keys are unique across images, spritesheets, audio and fonts', () => {
    const keys = [...IMAGE_KEYS, ...SPRITESHEET_KEYS, ...Object.keys(AUDIO), ...FONT_KEYS];
    const dupes = keys.filter((k, i) => keys.indexOf(k) !== i);
    expect(dupes).toEqual([]);
  });

  it('key lists match the records', () => {
    expect([...IMAGE_KEYS].sort()).toEqual(Object.keys(IMAGES).sort());
    expect([...SPRITESHEET_KEYS].sort()).toEqual(Object.keys(SPRITESHEETS).sort());
    expect([...FONT_KEYS].sort()).toEqual(Object.keys(FONTS).sort());
  });
});
