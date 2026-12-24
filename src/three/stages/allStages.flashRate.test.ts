import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));

const { EndingBackdropStage, loadEndingBackdropKit } =
  await import('../../game/scenes/EndingScene');
import { ThreeStage, type ThreeModule } from '../ThreeStage';
import { ChapterStage } from './ChapterStage';
import { PlanetStage } from './PlanetStage';
import { StringStage } from './StringStage';

const kit = await loadEndingBackdropKit();

const FPS = 60;
const SECONDS = 10;
const STEP_MS = 1000 / FPS;
const FLASH_DELTA = 0.1; // 10 % relative luminance
const MAX_FLASHES_PER_SECOND = 3;

/** Copy of the factory list in allStages.contract.test.ts (that file is not edited here). */
const FACTORIES: Record<string, (reducedMotion: boolean) => ThreeStage> = {
  PlanetStage: (reducedMotion) => new PlanetStage(THREE, { reducedMotion }),
  ChapterStage: (reducedMotion) =>
    new ChapterStage(
      THREE,
      {
        backdrop: 'sky-a',
        props: [
          { id: 'rock', slot: 'left' },
          { id: 'ring', slot: 'right' },
        ],
        cast: ['tachyon'],
      },
      { reducedMotion },
    ),
  EndingBackdropStage: (reducedMotion) =>
    new EndingBackdropStage(THREE, kit, 'ending-a', reducedMotion),
  StringStage: (reducedMotion) => new StringStage(THREE, { reducedMotion }),
};

function relLuminance(c: THREE.Color): number {
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
}

/** Mean relative luminance of the scene: lights, visible mesh colours (times opacity), background. */
function sceneLuminance(scene: THREE.Scene): number {
  let sum = 0;
  let count = 0;
  const bg = scene.background;
  if (bg instanceof THREE.Color) {
    sum += relLuminance(bg);
    count++;
  }
  scene.traverseVisible((o) => {
    const light = o as THREE.Light;
    if (light.isLight) {
      sum += relLuminance(light.color) * light.intensity;
      count++;
    }
    const m = (o as THREE.Mesh).material as
      | (THREE.Material & { color?: THREE.Color; emissive?: THREE.Color })
      | THREE.Material[]
      | undefined;
    for (const x of Array.isArray(m) ? m : m ? [m] : []) {
      const mat = x as THREE.Material & { color?: THREE.Color; emissive?: THREE.Color };
      let l = mat.color ? relLuminance(mat.color) : 0.5;
      if (mat.emissive) l += relLuminance(mat.emissive);
      sum += l * mat.opacity;
      count++;
    }
  });
  return count === 0 ? 0 : sum / count;
}

/** Worst number of flashes (rise then fall, each at least 10 %) in any 1 s window. */
function worstFlashesPerSecond(lums: number[]): number {
  const riseFrames: number[] = [];
  let ref = lums[0] ?? 0;
  let rising = false;
  for (let i = 1; i < lums.length; i++) {
    const v = lums[i]!;
    const base = Math.max(ref, 1e-6);
    if (v > ref) {
      if (!rising && (v - ref) / Math.max(v, 1e-6) >= FLASH_DELTA) {
        rising = true;
        ref = v;
        riseFrames.push(i);
      } else if (rising) ref = v;
    } else if (v < ref) {
      if (rising && (ref - v) / base >= FLASH_DELTA) {
        rising = false;
        ref = v;
      } else if (!rising) ref = v;
    }
  }
  let worst = 0;
  for (let a = 0; a < riseFrames.length; a++) {
    let n = 0;
    for (let b = a; b < riseFrames.length && riseFrames[b]! - riseFrames[a]! < FPS; b++) n++;
    worst = Math.max(worst, n);
  }
  return worst;
}

function flashesOf(make: () => ThreeStage): number {
  const stage = make();
  try {
    const lums: number[] = [];
    stage.update(0, 0);
    lums.push(sceneLuminance(stage.scene));
    for (let f = 1; f <= FPS * SECONDS; f++) {
      stage.update(f * STEP_MS, STEP_MS);
      lums.push(sceneLuminance(stage.scene));
    }
    return worstFlashesPerSecond(lums);
  } finally {
    stage.dispose();
  }
}

/** A test-local stage that flips its light between dim and bright 6 times a second. */
class StrobeStage extends ThreeStage {
  readonly camera: THREE.Camera;
  private readonly light: THREE.AmbientLight;
  constructor(three: ThreeModule) {
    super(three);
    this.camera = new three.PerspectiveCamera();
    this.light = new three.AmbientLight(0xffffff, 1);
    this.scene.add(this.light);
  }
  override update(timeMs: number): void {
    this.light.intensity = Math.floor((timeMs / 1000) * 12) % 2 === 0 ? 1 : 0.2;
  }
}

describe('3D stages stay under 3 flashes per second', () => {
  for (const [name, make] of Object.entries(FACTORIES)) {
    for (const reduced of [false, true]) {
      it(`${name} (${reduced ? 'reduced' : 'full'} motion) flashes at most ${MAX_FLASHES_PER_SECOND} times per second`, () => {
        expect(flashesOf(() => make(reduced))).toBeLessThanOrEqual(MAX_FLASHES_PER_SECOND);
      });
    }
  }

  it('the checker fails a strobe stage that flashes 6 times a second', () => {
    const flashes = flashesOf(() => new StrobeStage(THREE));
    expect(flashes).toBeGreaterThan(MAX_FLASHES_PER_SECOND);
  });

  it('the checker passes a slow 1 Hz pulse', () => {
    class Slow extends StrobeStage {
      override update(timeMs: number): void {
        const l = this.scene.children[0] as THREE.AmbientLight;
        l.intensity = Math.floor(timeMs / 500) % 2 === 0 ? 1 : 0.2;
      }
    }
    expect(flashesOf(() => new Slow(THREE))).toBeLessThanOrEqual(MAX_FLASHES_PER_SECOND);
  });
});
