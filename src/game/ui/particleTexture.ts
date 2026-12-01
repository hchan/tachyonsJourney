import type Phaser from 'phaser';

/** Key of the soft round spark texture drawn at runtime (no file, so no licence row). */
export const PARTICLE_KEY = 'particle';
const SIZE = 32;

/** The slice of a Phaser scene this helper needs; a test can fake it with a cast. */
export type ParticleHost = Pick<Phaser.Scene, 'textures' | 'make'>;

/** Draw the spark texture once. Idempotent: an existing texture is reused, never recreated. */
export function ensureParticleTexture(scene: ParticleHost): string {
  if (scene.textures.exists(PARTICLE_KEY)) return PARTICLE_KEY;
  const g = scene.make.graphics({}, false);
  g.fillStyle(0xffffff, 0.25);
  g.fillCircle(SIZE / 2, SIZE / 2, SIZE / 2);
  g.fillStyle(0xffffff, 0.6);
  g.fillCircle(SIZE / 2, SIZE / 2, SIZE / 3);
  g.fillStyle(0xffffff, 1);
  g.fillCircle(SIZE / 2, SIZE / 2, SIZE / 6);
  g.generateTexture(PARTICLE_KEY, SIZE, SIZE);
  g.destroy();
  return PARTICLE_KEY;
}
