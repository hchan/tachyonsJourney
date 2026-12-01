/**
 * Typed manifest of the static assets under public/assets.
 * Paths are relative to the site base; every file needs a row in public/assets/LICENSES.md.
 * Frame sizes are measured from the PNG dimensions (strips are 400x400 frames).
 */

export const IMAGE_KEYS = ['redBall', 'blueBall', 'particle'] as const;
export const SPRITESHEET_KEYS = ['tachyonWatching', 'tachyonScreaming'] as const;
export const AUDIO_KEYS = ['music', 'explosion', 'mediumExplosion', 'tachyonScreaming'] as const;
export const FONT_KEYS = ['stoneyBilly', 'tangerineRegular', 'tangerineBold'] as const;

export type ImageKey = (typeof IMAGE_KEYS)[number];
export type SpritesheetKey = (typeof SPRITESHEET_KEYS)[number];
export type AudioKey = (typeof AUDIO_KEYS)[number];
export type FontKey = (typeof FONT_KEYS)[number];

export const IMAGES: Record<ImageKey, string> = {
  redBall: 'assets/img/redBall.png',
  blueBall: 'assets/img/blueBall.png',
  particle: 'assets/effects/particle.png',
};

export interface SpritesheetAsset {
  readonly path: string;
  readonly frameWidth: number;
  readonly frameHeight: number;
  readonly frames: number;
}

export const SPRITESHEETS: Record<SpritesheetKey, SpritesheetAsset> = {
  tachyonWatching: {
    path: 'assets/img/spritemap/tachyonWatching.png',
    frameWidth: 400,
    frameHeight: 400,
    frames: 4,
  },
  tachyonScreaming: {
    path: 'assets/img/spritemap/tachyonScreaming.png',
    frameWidth: 400,
    frameHeight: 400,
    frames: 12,
  },
};

export const AUDIO: Record<AudioKey, string> = {
  music: 'assets/music/loving-everything-i-find.mp3',
  explosion: 'assets/sound/explosion.mp3',
  mediumExplosion: 'assets/sound/mediumExplosion.ogg',
  tachyonScreaming: 'assets/sound/tachyonScreaming.ogg',
};

export const FONTS: Record<FontKey, string> = {
  stoneyBilly: 'assets/fonts/STONB___.TTF',
  tangerineRegular: 'assets/fonts/Tangerine_Regular.ttf',
  tangerineBold: 'assets/fonts/Tangerine_Bold.ttf',
};

/** Every manifest path, for tests and preloaders. */
export function allAssetPaths(): string[] {
  return [
    ...Object.values(IMAGES),
    ...Object.values(SPRITESHEETS).map((s) => s.path),
    ...Object.values(AUDIO),
    ...Object.values(FONTS),
  ];
}
