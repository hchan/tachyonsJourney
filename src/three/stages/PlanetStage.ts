/**
 * Spike stage (T-0020): one procedural planet, lit from the side, turning slowly.
 * No asset files: the surface is a small seeded DataTexture made in code.
 */
import type * as THREE from 'three';
import { ThreeStage, type ThreeModule } from '../ThreeStage';

export interface PlanetOptions {
  readonly radius?: number;
  /** Full turns per minute at normal motion. */
  readonly turnsPerMinute?: number;
  /** Reduced motion turns the planet at a quarter of the speed. */
  readonly reducedMotion?: boolean;
  /** Seed for the surface pattern. Same seed, same planet. */
  readonly seed?: number;
}

export const REDUCED_MOTION_FACTOR = 0.25;
const AXIAL_TILT_RAD = 0.41;

/** Planet spin angle in radians after `elapsedMs`. Pure function of time. */
export function planetAngle(
  elapsedMs: number,
  turnsPerMinute: number,
  reducedMotion: boolean,
): number {
  const factor = reducedMotion ? REDUCED_MOTION_FACTOR : 1;
  const turns = (Math.max(0, elapsedMs) / 60_000) * turnsPerMinute * factor;
  return (turns % 1) * Math.PI * 2;
}

/** Small seeded PRNG (mulberry32). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** RGBA pixels for an equirectangular planet surface: oceans, land, ice caps. */
export function planetPixels(seed: number, width: number, height: number): Uint8Array {
  const rand = rng(seed);
  // Coarse value-noise grid, wrapped horizontally so the seam does not show.
  const gw = 16;
  const gh = 8;
  const grid = Array.from({ length: gw * (gh + 1) }, () => rand());
  const at = (x: number, y: number): number => grid[(y % (gh + 1)) * gw + (x % gw)] ?? 0;
  const smooth = (t: number): number => t * t * (3 - 2 * t);

  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const v = (y / (height - 1)) * gh;
    const y0 = Math.floor(v);
    const ty = smooth(v - y0);
    const latitude = Math.abs(y / (height - 1) - 0.5) * 2; // 0 at equator, 1 at poles
    for (let x = 0; x < width; x++) {
      const u = (x / width) * gw;
      const x0 = Math.floor(u);
      const tx = smooth(u - x0);
      const top = at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx;
      const bottom = at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx;
      const n = top * (1 - ty) + bottom * ty;

      let r: number;
      let g: number;
      let b: number;
      if (latitude > 0.86) {
        [r, g, b] = [235, 240, 245]; // ice
      } else if (n > 0.55) {
        const hi = (n - 0.55) / 0.45;
        [r, g, b] = [70 + 90 * hi, 130 - 20 * hi, 60 + 10 * hi]; // land, greener low
      } else {
        const deep = n / 0.55;
        [r, g, b] = [20 + 20 * deep, 60 + 50 * deep, 140 + 60 * deep]; // ocean
      }
      const i = (y * width + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  return data;
}

/** Longest time one update may advance the spin (a pause or hidden tab must not jump). */
const MAX_STEP_MS = 100;

export class PlanetStage extends ThreeStage {
  readonly camera: THREE.PerspectiveCamera;
  readonly planet: THREE.Mesh;

  private readonly turnsPerMinute: number;
  /** Changeable at runtime; takes effect from the next update without a jump. */
  reducedMotion: boolean;
  private lastMs: number | null = null;
  private angle = 0;

  constructor(three: ThreeModule, options: PlanetOptions = {}) {
    super(three);
    const radius = options.radius ?? 1.6;
    this.turnsPerMinute = options.turnsPerMinute ?? 2;
    this.reducedMotion = options.reducedMotion ?? false;

    this.camera = new three.PerspectiveCamera(40, 16 / 9, 0.1, 100);
    this.camera.position.set(0, 0, 6);

    const width = 256;
    const height = 128;
    const texture = this.own(
      new three.DataTexture(
        planetPixels(options.seed ?? 7, width, height),
        width,
        height,
        three.RGBAFormat,
      ),
    );
    texture.colorSpace = three.SRGBColorSpace;
    texture.wrapS = three.RepeatWrapping;
    texture.needsUpdate = true;

    const geometry = this.own(new three.SphereGeometry(radius, 48, 32));
    const material = this.own(
      new three.MeshStandardMaterial({ map: texture, roughness: 0.9, metalness: 0 }),
    );
    this.planet = new three.Mesh(geometry, material);
    this.planet.rotation.z = AXIAL_TILT_RAD;

    const sun = this.own(new three.DirectionalLight(0xffffff, 2.2));
    sun.position.set(5, 2, 4);
    const ambient = this.own(new three.AmbientLight(0xffffff, 0.25));

    this.scene.add(this.planet, sun, ambient);
  }

  /** Reduced motion can change while the stage is shown; the spin slows without a jump. */
  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  override update(timeMs: number): void {
    if (this.isDisposed || !Number.isFinite(timeMs)) return;
    // Accumulate the angle from elapsed time so the speed can change without a jump.
    const dt = this.lastMs === null ? 0 : Math.min(Math.max(0, timeMs - this.lastMs), MAX_STEP_MS);
    this.lastMs = timeMs;
    this.angle =
      (this.angle + planetAngle(dt, this.turnsPerMinute, this.reducedMotion)) % (Math.PI * 2);
    this.planet.rotation.y = this.angle;
  }
}
