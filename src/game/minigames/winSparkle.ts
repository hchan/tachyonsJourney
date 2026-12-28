import type Phaser from 'phaser';
import { ensureParticleTexture } from '../ui/particleTexture';
import { REDUCED_MOTION_REGISTRY_KEY } from '../reducedMotionRead';

/** Sparks in the normal burst; the ticket caps it at 14. */
export const SPARKLE_COUNT = 12;
/** Longest a sparkle lives. */
export const SPARKLE_MS = 900;
const SPREAD = 120;
const DEPTH = 10;
/** Registry change event for the shared reduced-motion registry key (MiniGameScene's constant would pull Phaser into node tests). */
const CHANGE_EVENT = `changedata-${REDUCED_MOTION_REGISTRY_KEY}`;

export interface WinSparkle {
  /** Remove the sparks and their tweens now. Safe to call twice. */
  destroy(): void;
}

/** The slice of a scene this helper uses; a test fakes it with a cast. */
export type SparkleScene = Pick<
  Phaser.Scene,
  'add' | 'tweens' | 'events' | 'textures' | 'make' | 'registry'
>;

/**
 * A gentle win sparkle: soft sparks drift outward from (x, y) and fade out within 1 s. No
 * flashing, no red (white sparks). With `reduced` it is a single spark that fades in and out
 * in place. Removed on scene shutdown, or earlier when it finishes. `spread` is how far the
 * sparks drift, for a game with less room than usual.
 */
export function winSparkle(
  scene: SparkleScene,
  x: number,
  y: number,
  reduced: boolean,
  spread = SPREAD,
): WinSparkle {
  const key = ensureParticleTexture(scene);
  const count = reduced ? 1 : SPARKLE_COUNT;
  const sparks: Phaser.GameObjects.Image[] = [];
  let live = count;
  let done = false;
  const regEvents = scene.registry?.events;

  const destroy = (): void => {
    if (done) return;
    done = true;
    scene.events.off('shutdown', destroy);
    regEvents?.off(CHANGE_EVENT, onReducedChange);
    for (const s of sparks) {
      scene.tweens.killTweensOf(s);
      s.destroy();
    }
    sparks.length = 0;
  };
  // A live reduced-motion change to true settles the sparks at once. Fakes may lack a registry.
  const onReducedChange = (_parent: unknown, value: unknown): void => {
    if (value === true) destroy();
  };
  regEvents?.on(CHANGE_EVENT, onReducedChange);
  scene.events.once('shutdown', destroy);

  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const spark = scene.add
      .image(x, y, key)
      .setScale(reduced ? 3 : 0.6)
      .setDepth(DEPTH)
      .setAlpha(reduced ? 0 : 1);
    sparks.push(spark);
    const onComplete = (): void => {
      live -= 1;
      if (live <= 0) destroy();
    };
    if (reduced) {
      // One soft fade in and out, no movement.
      scene.tweens.add({
        targets: spark,
        alpha: 0.8,
        yoyo: true,
        duration: 500, // literal >= 500: the photosensitivity guard reads it; 2 x 500 = 1 s
        onComplete,
      });
    } else {
      scene.tweens.add({
        targets: spark,
        x: x + Math.cos(a) * spread,
        y: y + Math.sin(a) * spread,
        alpha: 0,
        duration: SPARKLE_MS,
        ease: 'Quad.easeOut',
        onComplete,
      });
    }
  }
  return { destroy };
}
