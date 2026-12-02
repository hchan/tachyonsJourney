import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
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

const PUBLIC_DIR = resolve(__dirname, '../../public');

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
