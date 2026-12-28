/**
 * The title planet: a toy-like world with soft coasts, drifting clouds and a thin air glow,
 * lit from the upper left, in front of a still star field. No asset files: the surface, the
 * clouds and the stars are all made in code from a seed.
 *
 * The planet is one mesh, so one draw: its geometry holds the surface sphere and the air
 * shell round it, and its one texture holds the surface colour (RGB) and the clouds (A).
 *
 * When asked to, the stage also floats Tachyon, the story's own orb, in the sky beside the planet.
 */
import type * as THREE from 'three';
import { CastOrb } from '../cast/CastOrb';
import { MAX_STEP_MS, ThreeStage, type ThreeModule } from '../ThreeStage';

export interface PlanetOptions {
  readonly radius?: number;
  /** Full turns per minute at normal motion. */
  readonly turnsPerMinute?: number;
  /** Reduced motion turns the planet and drifts the clouds at a quarter of the speed. */
  readonly reducedMotion?: boolean;
  /** Seed for the surface pattern. Same seed, same planet. */
  readonly seed?: number;
  /**
   * Where the words over the planet are now, or null when there are none. Asked on every
   * update, and the planet is calmed behind them.
   */
  readonly words?: () => WordsBox | null;
  /**
   * The sky Tachyon may float in, or null when there is none to show him in. Asked on every
   * update. Left out, the stage has no Tachyon at all.
   */
  readonly tachyon?: () => SkyRoom | null;
}

/** A box on the page, in CSS pixels. */
export interface PageBox {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface SkyRoom {
  /** The screen the planet fills. */
  readonly screen: PageBox;
  /** Nothing may float above this line: the screen's top, or the foot of the room for captions. */
  readonly ceiling: number;
  /** Words and buttons to keep clear of. Empty ones, and ones scrolled away above, do not count. */
  readonly taken: readonly PageBox[];
}

/** Where the words over the planet are on the page, in CSS pixels. */
export interface WordsBox {
  /** Top and height of the screen the planet fills, so the planet's middle is half way down. */
  readonly screenTop: number;
  readonly screenHeight: number;
  /** Top of the first words and bottom of the last. */
  readonly top: number;
  readonly bottom: number;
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

type Noise = (x: number, y: number, z: number) => number;

/** Seeded 3D gradient noise, about -1 to 1. */
function gradientNoise(seed: number): Noise {
  const rand = rng(seed);
  const order = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  const perm = Uint8Array.from({ length: 512 }, (_, i) => order[i & 255]!);
  const fade = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
  const grad = (hash: number, x: number, y: number, z: number): number => {
    const h = hash & 15;
    const u = h < 8 ? x : y;
    const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
  };
  return (x, y, z) => {
    const fx = Math.floor(x);
    const fy = Math.floor(y);
    const fz = Math.floor(z);
    const xi = fx & 255;
    const yi = fy & 255;
    const zi = fz & 255;
    const dx = x - fx;
    const dy = y - fy;
    const dz = z - fz;
    const u = fade(dx);
    const a = perm[xi]! + yi;
    const b = perm[xi + 1]! + yi;
    const aa = perm[a]! + zi;
    const ab = perm[a + 1]! + zi;
    const ba = perm[b]! + zi;
    const bb = perm[b + 1]! + zi;
    const near = lerp(
      lerp(grad(perm[aa]!, dx, dy, dz), grad(perm[ba]!, dx - 1, dy, dz), u),
      lerp(grad(perm[ab]!, dx, dy - 1, dz), grad(perm[bb]!, dx - 1, dy - 1, dz), u),
      fade(dy),
    );
    const far = lerp(
      lerp(grad(perm[aa + 1]!, dx, dy, dz - 1), grad(perm[ba + 1]!, dx - 1, dy, dz - 1), u),
      lerp(grad(perm[ab + 1]!, dx, dy - 1, dz - 1), grad(perm[bb + 1]!, dx - 1, dy - 1, dz - 1), u),
      fade(dy),
    );
    return lerp(near, far, fade(dz));
  };
}

/** Octaves of noise, each twice as fine and half as strong. */
function octaves(noise: Noise, x: number, y: number, z: number, count: number): number {
  let sum = 0;
  let amp = 1;
  let f = 1;
  for (let i = 0; i < count; i++) {
    sum += amp * noise(x * f + i * 19.1, y * f + i * 7.3, z * f + i * 13.7);
    amp *= 0.5;
    f *= 2;
  }
  return sum;
}

/**
 * A value for every point of the globe, on a coarse longitude and latitude grid. It is
 * sampled in 3D on the unit sphere, so it has no seam in longitude and does not pinch at
 * the poles. The grids stay small because noise is smooth and slow to make.
 */
interface Field {
  readonly w: number;
  readonly h: number;
  readonly values: Float32Array;
}

function sphereField(w: number, h: number, at: (x: number, y: number, z: number) => number): Field {
  const values = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    // Same mapping as THREE.SphereGeometry: row 0 is the south pole.
    const theta = (1 - (j + 0.5) / h) * Math.PI;
    const ring = Math.sin(theta);
    const y = Math.cos(theta);
    for (let i = 0; i < w; i++) {
      const phi = ((i + 0.5) / w) * Math.PI * 2;
      values[j * w + i] = at(-Math.cos(phi) * ring, y, Math.sin(phi) * ring);
    }
  }
  return { w, h, values };
}

/**
 * Smooth reads of a field at the texels of a texture: wraps in longitude, clamps at the
 * poles. Pick a row, then read along it (this runs for every texel, so the sums that do not
 * change are done once).
 */
function reader(
  { w, h, values }: Field,
  width: number,
  height: number,
): (y: number) => (x: number) => number {
  const left = new Int32Array(width);
  const right = new Int32Array(width);
  const across = new Float32Array(width);
  for (let x = 0; x < width; x++) {
    const at = ((x + 0.5) / width) * w - 0.5;
    const x0 = Math.floor(at);
    left[x] = (x0 + w) % w;
    right[x] = (x0 + 1) % w;
    across[x] = at - x0;
  }
  return (y) => {
    const at = Math.min(h - 1, Math.max(0, ((y + 0.5) / height) * h - 0.5));
    const y0 = Math.floor(at);
    const ty = at - y0;
    const low = y0 * w;
    const high = Math.min(y0 + 1, h - 1) * w;
    return (x) => {
      const a = left[x]!;
      const b = right[x]!;
      const tx = across[x]!;
      const bottom = values[low + a]! + (values[low + b]! - values[low + a]!) * tx;
      const top = values[high + a]! + (values[high + b]! - values[high + a]!) * tx;
      return bottom + (top - bottom) * ty;
    };
  };
}

/** How fast a field changes per grid cell. Used to give coasts the same width everywhere. */
function slopes({ w, h, values }: Field): Field {
  const out = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    const up = Math.min(j + 1, h - 1) * w;
    const down = Math.max(j - 1, 0) * w;
    for (let i = 0; i < w; i++) {
      // The steeper side each way, so a ridge or a dip between two cells is not read as flat.
      const here = values[j * w + i]!;
      const dx = Math.max(
        Math.abs(values[j * w + ((i + 1) % w)]! - here),
        Math.abs(here - values[j * w + ((i + w - 1) % w)]!),
      );
      const dy = Math.max(Math.abs(values[up + i]! - here), Math.abs(here - values[down + i]!));
      out[j * w + i] = Math.hypot(dx, dy);
    }
  }
  return { w, h, values: out };
}

/** The value below which `share` of the field lies. */
function level(field: Field, share: number): number {
  const sorted = Float32Array.from(field.values).sort();
  return sorted[Math.floor(share * (sorted.length - 1))]!;
}

function smoothstep(from: number, to: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

type Rgb = readonly [number, number, number];

function blend(colour: [number, number, number], to: Rgb, amount: number): void {
  colour[0] += (to[0] - colour[0]) * amount;
  colour[1] += (to[1] - colour[1]) * amount;
  colour[2] += (to[2] - colour[2]) * amount;
}

const DEEP_SEA: Rgb = [24, 70, 148];
const SEA: Rgb = [34, 108, 184];
const SHALLOWS: Rgb = [60, 158, 204];
const SAND: Rgb = [226, 208, 146];
const GRASS: Rgb = [104, 176, 76];
const FOREST: Rgb = [50, 130, 72];
const HILLS: Rgb = [170, 150, 90];
const PEAKS: Rgb = [206, 196, 170];
const ICE: Rgb = [232, 242, 252];

/** RGBA pixels for an equirectangular planet surface: oceans, land, ice caps. */
export function planetPixels(seed: number, width: number, height: number): Uint8Array {
  const noise = gradientNoise(seed);
  const elevation = sphereField(256, 128, (x, y, z) => {
    // Bend the sample point a little so the coasts curl instead of looking like blobs.
    const bx = x + 0.12 * noise(x * 2.3 + 31, y * 2.3, z * 2.3);
    const by = y + 0.12 * noise(x * 2.3, y * 2.3 + 47, z * 2.3);
    const bz = z + 0.12 * noise(x * 2.3, y * 2.3, z * 2.3 + 59);
    return octaves(noise, bx * 1.35, by * 1.35, bz * 1.35, 3);
  });
  const woods = sphereField(128, 64, (x, y, z) =>
    octaves(noise, x * 3.1 + 101, y * 3.1, z * 3.1, 2),
  );
  const slope = slopes(elevation);
  const elevationRows = reader(elevation, width, height);
  const woodsRows = reader(woods, width, height);
  const slopeRows = reader(slope, width, height);
  const sea = level(elevation, 0.58);
  const cells = elevation.w / width; // field cells per texel
  const sandTexels = Math.max(1, width / 640);
  // Where the ground is nearly flat the distance estimate jumps about; this keeps it soft.
  const flattest = (0.7 * slope.values.reduce((sum, s) => sum + s, 0)) / slope.values.length;
  const coastHalf = 1.2; // texels of blend each side of the coast line

  const data = new Uint8Array(width * height * 4);
  const water: [number, number, number] = [0, 0, 0];
  const ground: [number, number, number] = [0, 0, 0];
  for (let y = 0; y < height; y++) {
    const latitude = Math.abs((y + 0.5) / height - 0.5) * 2; // 0 at equator, 1 at poles
    const elevationAt = elevationRows(y);
    const woodsAt = woodsRows(y);
    const slopeAt = slopeRows(y);
    for (let x = 0; x < width; x++) {
      const rise = elevationAt(x) - sea;
      const green = woodsAt(x);
      // Signed distance to the coast in texels, positive on land.
      const coast = rise / (Math.max(slopeAt(x), flattest) * cells);

      if (coast < coastHalf) {
        water[0] = DEEP_SEA[0];
        water[1] = DEEP_SEA[1];
        water[2] = DEEP_SEA[2];
        blend(water, SEA, smoothstep(-0.4, -0.12, rise));
        blend(water, SHALLOWS, smoothstep(-0.08, 0.0, rise));
      }
      if (coast > -coastHalf) {
        ground[0] = GRASS[0];
        ground[1] = GRASS[1];
        ground[2] = GRASS[2];
        blend(ground, FOREST, smoothstep(-0.05, 0.3, green));
        blend(ground, HILLS, smoothstep(0.28, 0.55, -green));
        blend(ground, HILLS, smoothstep(0.32, 0.46, rise));
        blend(ground, PEAKS, smoothstep(0.54, 0.64, rise));
        blend(ground, SAND, 0.85 * (1 - smoothstep(sandTexels * 0.3, sandTexels * 1.7, coast)));
      }
      const colour = coast >= coastHalf ? ground : water;
      if (coast > -coastHalf && coast < coastHalf) {
        blend(water, ground, smoothstep(-coastHalf, coastHalf, coast));
      }
      if (latitude > 0.7) blend(colour, ICE, smoothstep(0.82, 0.85, latitude + 0.07 * green));

      const i = (y * width + x) * 4;
      data[i] = colour[0];
      data[i + 1] = colour[1];
      data[i + 2] = colour[2];
      data[i + 3] = 255;
    }
  }
  return data;
}

const CLOUD_COUNT = 18;
/** Latitudes (radians) the clouds take turns at, so no part of the globe is left bare. */
const CLOUD_BANDS = [-0.75, 0.2, -0.3, 0.65] as const;

interface Puff {
  readonly longitude: number;
  readonly latitude: number;
  /** Angle from the middle to the edge, radians. */
  readonly radius: number;
}

/** Each cloud is a short row of round puffs, biggest in the middle, like a toy cloud. */
function cloudPuffs(seed: number): Puff[] {
  const rand = rng(seed ^ 0x5eed);
  const puffs: Puff[] = [];
  for (let c = 0; c < CLOUD_COUNT; c++) {
    const longitude = ((c + rand()) / CLOUD_COUNT) * Math.PI * 2;
    const latitude = CLOUD_BANDS[c % CLOUD_BANDS.length]! + (rand() - 0.5) * 0.3;
    const size = 0.065 + 0.05 * rand();
    const count = 4 + Math.floor(rand() * 3);
    for (let i = 0; i < count; i++) {
      const along = i / (count - 1) - 0.5; // -0.5 to 0.5
      const radius = size * (1.1 - 0.9 * Math.abs(along) + 0.25 * rand());
      puffs.push({
        longitude: longitude + (along * size * 3.2) / Math.cos(latitude),
        latitude: latitude + (rand() - 0.5) * size * 0.5,
        radius,
      });
    }
  }
  return puffs;
}

/** Puts cloud cover (0 clear, up to 235 thick) in the alpha channel of surface pixels. */
function addClouds(data: Uint8Array, seed: number, width: number, height: number): void {
  for (let i = 3; i < data.length; i += 4) data[i] = 0;
  const rowAngle = Math.PI / height;
  const columnAngle = (Math.PI * 2) / width;
  for (const puff of cloudPuffs(seed)) {
    const ring = Math.cos(puff.latitude);
    // Only the box of texels round the puff; row 0 is the south pole.
    const middle = (puff.latitude + Math.PI / 2) / rowAngle - 0.5;
    const reach = puff.radius / rowAngle;
    const centre = puff.longitude / columnAngle - 0.5;
    const spread = puff.radius / (ring * columnAngle);
    for (let y = Math.ceil(middle - reach); y <= middle + reach; y++) {
      if (y < 0 || y >= height) continue;
      const north = (y - middle) * rowAngle;
      for (let x = Math.ceil(centre - spread); x <= centre + spread; x++) {
        // Distance on the globe, so puffs stay round at every latitude.
        const east = (x - centre) * columnAngle * Math.cos(puff.latitude + north);
        const thickness = smoothstep(1, 0.6, Math.hypot(east, north) / puff.radius);
        const i = (y * width + ((x + width) % width)) * 4 + 3;
        // Puffs add up where they overlap, so a cloud reads as one soft shape.
        data[i] = Math.round(data[i]! + thickness * (235 - data[i]!));
      }
    }
  }
}

const SURFACE_WIDTH = 768;
const SURFACE_HEIGHT = 384;

/** The last surface made: the Title is entered often, and making one takes a moment. */
let lastSurface: { readonly seed: number; readonly pixels: Uint8Array } | undefined;

function surfacePixels(seed: number): Uint8Array {
  if (lastSurface?.seed !== seed) {
    const pixels = planetPixels(seed, SURFACE_WIDTH, SURFACE_HEIGHT);
    addClouds(pixels, seed, SURFACE_WIDTH, SURFACE_HEIGHT);
    lastSurface = { seed, pixels };
  }
  return lastSurface.pixels;
}

/** Outer radius of the air shell, as a share of the planet radius. */
export const AIR_SHELL = 1.065;
/** Turns the globe about its own axis, so that the first view has two continents in it. */
const FIRST_VIEW_RAD = 1.45;

/** The surface sphere and, round it, the air shell (inside faces only), as one geometry. */
function planetGeometry(three: ThreeModule, radius: number): THREE.BufferGeometry {
  const surface = new three.SphereGeometry(radius, 96, 64);
  const shell = new three.SphereGeometry(radius * AIR_SHELL, 96, 64);
  const merged = new three.BufferGeometry();
  for (const name of ['position', 'normal', 'uv'] as const) {
    const a = surface.getAttribute(name);
    const b = shell.getAttribute(name);
    const values = new Float32Array(a.array.length + b.array.length);
    values.set(a.array, 0);
    values.set(b.array, a.array.length);
    merged.setAttribute(name, new three.BufferAttribute(values, a.itemSize));
  }
  const count = surface.getAttribute('position').count;
  const which = new Float32Array(count * 2).fill(1, count);
  merged.setAttribute('aShell', new three.BufferAttribute(which, 1));

  const index = Array.from(surface.getIndex()!.array);
  const outer = shell.getIndex()!.array;
  // Reversed winding: only the far side of the shell is drawn, so it never covers the planet.
  for (let i = 0; i < outer.length; i += 3) {
    index.push(outer[i]! + count, outer[i + 2]! + count, outer[i + 1]! + count);
  }
  merged.setIndex(index);
  merged.rotateY(FIRST_VIEW_RAD);
  return merged;
}

const PLANET_VERTEX_HEAD = /* glsl */ `
attribute float aShell;
varying float vShell;
varying vec3 vViewPos;
varying vec3 vViewNormal;
varying vec3 vCentre;
`;

const PLANET_VERTEX_BODY = /* glsl */ `
vShell = aShell;
vViewPos = mvPosition.xyz;
vViewNormal = normalMatrix * normal;
vCentre = ( modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz;
`;

const PLANET_FRAGMENT_HEAD = /* glsl */ `
uniform float uCloudShift;
uniform float uWordsTop;
uniform float uWordsBottom;
uniform float uRadius;
uniform float uShell;
varying float vShell;
varying vec3 vViewPos;
varying vec3 vViewNormal;
varying vec3 vCentre;
`;

// Colours here are linear. The camera does not turn, so the sun is fixed in view space.
const PLANET_FRAGMENT_BODY = /* glsl */ `
vec3 sun = normalize( vec3( -0.56, 0.52, 0.64 ) );
vec3 air = vec3( 0.19, 0.48, 1.0 );
vec3 ray = normalize( vViewPos );
// The nearest point of this line of sight to the planet's middle.
vec3 closest = ray * dot( vCentre, ray ) - vCentre;
// The words lie over a band above the middle: fewer clouds there and no bright ground.
float up = closest.y / uRadius;
float calm = ( 1.0 - smoothstep( 0.0, 0.25, up - uWordsTop ) ) * smoothstep( -0.25, 0.0, up - uWordsBottom );
if ( vShell > 0.5 ) {
  // Thin glow outside the edge, by how close this line of sight passes to the planet.
  float height = ( length( closest ) - uRadius ) / ( uRadius * ( uShell - 1.0 ) );
  float glow = pow( clamp( 1.0 - height, 0.0, 1.0 ), 2.0 );
  float day = smoothstep( -0.6, 0.75, dot( normalize( closest ), sun ) );
  diffuseColor = vec4( air, glow * mix( 0.22, 0.95, day ) * ( 1.0 - 0.55 * calm ) );
} else {
  vec4 ground = texture2D( map, vMapUv );
  vec2 sky = vMapUv - vec2( uCloudShift, 0.0 );
  float cloud = texture2D( map, sky ).a * ( 1.0 - 0.85 * calm );
  float shadow = texture2D( map, sky + vec2( -0.007, 0.012 ) ).a * ( 1.0 - 0.85 * calm );
  vec3 colour = ground.rgb * ( 1.0 - 0.3 * shadow );
  colour = mix( colour, vec3( 0.93, 0.95, 1.0 ), cloud );

  vec3 n = normalize( vViewNormal );
  float facing = dot( n, sun );
  float lit = smoothstep( 0.0, 0.2, facing ); // one soft shade step
  colour *= mix( vec3( 0.17, 0.2, 0.42 ), vec3( 1.03, 0.98, 0.9 ), lit );
  colour *= 0.86 + 0.34 * max( facing, 0.0 );

  float rim = pow( 1.0 - clamp( dot( n, -ray ), 0.0, 1.0 ), 2.6 );
  colour = mix( colour, air, rim * mix( 0.14, 0.85, lit ) );

  // Behind the words, bright colours are pressed under a ceiling; dark ones hardly change.
  float light = max( dot( colour, vec3( 0.2126, 0.7152, 0.0722 ) ), 0.001 );
  float ceiling = 0.125;
  colour *= mix( 1.0, ceiling * ( 1.0 - exp( -light / ceiling ) ) / light, calm );
  diffuseColor = vec4( colour, 1.0 );
}
`;

const STAR_COUNT = 520;
const STAR_DEPTH = -10;
/** Half width and height of the star sheet: covers the view up to a very wide window. */
const STAR_SPREAD = { x: 20, y: 6.5 } as const;
const STAR_TINTS: readonly Rgb[] = [
  [1, 1, 1],
  [0.6, 0.74, 1],
  [1, 0.86, 0.55],
  [0.83, 0.68, 1],
];

/** Still stars: mostly small and faint, a few larger, in slightly different colours. */
function starField(three: ThreeModule, seed: number): THREE.BufferGeometry {
  const rand = rng(seed ^ 0x57a5);
  const position = new Float32Array(STAR_COUNT * 3);
  const colour = new Float32Array(STAR_COUNT * 3);
  const size = new Float32Array(STAR_COUNT);
  for (let i = 0; i < STAR_COUNT; i++) {
    position.set(
      [(rand() * 2 - 1) * STAR_SPREAD.x, (rand() * 2 - 1) * STAR_SPREAD.y, STAR_DEPTH],
      i * 3,
    );
    const tint = STAR_TINTS[Math.floor(rand() * STAR_TINTS.length)]!;
    const bright = 0.3 + 0.7 * rand() ** 2;
    colour.set([tint[0] * bright, tint[1] * bright, tint[2] * bright], i * 3);
    size[i] = 0.75 + 2.6 * rand() ** 7;
  }
  const geometry = new three.BufferGeometry();
  geometry.setAttribute('position', new three.BufferAttribute(position, 3));
  geometry.setAttribute('color', new three.BufferAttribute(colour, 3));
  geometry.setAttribute('aSize', new three.BufferAttribute(size, 1));
  return geometry;
}

/** Clouds drift this many turns per minute over the turning surface. */
const CLOUD_TURNS_PER_MINUTE = 0.45;

const CAMERA_FOV_DEG = 40;
const CAMERA_Z = 6;

/** Tachyon's size across, as a share of the picture's height: 120 px at 1280x720. */
const TACHYON_HEIGHT_SHARE = 1 / 6;
/** Smaller than this he no longer reads as a character, so he is left out. */
export const TACHYON_SMALLEST_PX = 36;
/** His middle: this far right of the picture's middle and down from its top, in picture heights. */
const TACHYON_ACROSS = 0.52;
const TACHYON_DOWN = 0.19;
/** Room he takes from his middle, in radii: the bob, and the stretch away from mid view. */
const TACHYON_REACH = 1.15;
const TACHYON_MARGIN_PX = 4;
/** Kept free at the right edge, where a scrolling screen has its bar. */
const TACHYON_EDGE_PX = 12;
/** Turns from facing the camera, in radians: towards the middle, and down towards the words. */
const TACHYON_TURN = 0.35;
const TACHYON_NOD = 0.2;

/**
 * Where Tachyon floats, in CSS pixels from the screen's top left corner: in the open sky at the
 * upper right of the planet (captions have the upper left). Where words reach into that spot he
 * moves out past their end, then shrinks until he fits, and is left out (null) when he cannot.
 * `planetShare` is the planet's radius, air and all, as a share of the picture's height.
 */
function tachyonSpot(
  room: SkyRoom,
  planetShare: number,
): { x: number; y: number; size: number } | null {
  const { screen, ceiling } = room;
  const width = screen.right - screen.left;
  const height = screen.bottom - screen.top;
  if (!(width > 0 && height > 0)) return null;
  const taken = room.taken.filter(
    (box) => box.right > box.left && box.bottom > box.top && box.bottom > ceiling,
  );
  const full = height * TACHYON_HEIGHT_SHARE;
  for (let size = full; size >= TACHYON_SMALLEST_PX; size *= 0.9) {
    const reach = (size / 2) * TACHYON_REACH + TACHYON_MARGIN_PX;
    const furthest = width - reach - TACHYON_EDGE_PX;
    const nearest = Math.min(width / 2 + TACHYON_ACROSS * height, furthest);
    const past = taken.map((box) => box.right - screen.left + reach);
    const highest = ceiling - screen.top + reach;
    for (const x of [nearest, ...past.filter((x) => x > nearest && x <= furthest)].sort(
      (a, b) => a - b,
    )) {
      let lowest = height - reach;
      for (const box of taken) {
        if (box.right - screen.left <= x - reach || box.left - screen.left >= x + reach) continue;
        lowest = Math.min(lowest, box.top - screen.top - reach);
      }
      const y = Math.min(Math.max(TACHYON_DOWN * height, highest), lowest);
      const clear = Math.hypot(x - width / 2, y - height / 2) - reach;
      if (y >= highest && clear >= planetShare * height) return { x, y, size };
    }
  }
  return null;
}

/**
 * The words' box in planet radii up from the middle of the planet, or null when there is no
 * box or its screen is not shown. The text size, the window and the number of buttons all
 * move the words (and their screen can scroll), so the stage asks each frame.
 * `radiusOfHeight` is the planet's radius as a share of the picture's height.
 */
function wordsBand(
  box: WordsBox | null,
  radiusOfHeight: number,
): { top: number; bottom: number } | null {
  if (!box || !(box.screenHeight > 0)) return null;
  const middle = box.screenTop + box.screenHeight / 2;
  const up = (y: number): number => (middle - y) / (box.screenHeight * radiusOfHeight);
  return { top: up(box.top), bottom: up(box.bottom) };
}

export class PlanetStage extends ThreeStage {
  readonly camera: THREE.PerspectiveCamera;
  readonly planet: THREE.Mesh;
  readonly stars: THREE.Points;

  private readonly turnsPerMinute: number;
  /** Changeable at runtime; takes effect from the next update without a jump. */
  reducedMotion: boolean;
  private lastMs: number | null = null;
  private angle = 0;
  private readonly cloudUniform = { value: 0 };
  // The calm band behind the words; these fit a 1280x720 window until the words are found.
  private readonly wordsTopUniform = { value: 0.44 };
  private readonly wordsBottomUniform = { value: -0.09 };
  private readonly radiusOfHeight: number;
  private readonly words: PlanetOptions['words'];
  private hero?: { orb: CastOrb; place: THREE.Group; room: () => SkyRoom | null };
  private readonly planetShare: number;
  private clockMs = 0;

  constructor(three: ThreeModule, options: PlanetOptions = {}) {
    super(three);
    const radius = options.radius ?? 1.6;
    const seed = options.seed ?? 7;
    this.turnsPerMinute = options.turnsPerMinute ?? 2;
    this.reducedMotion = options.reducedMotion ?? false;
    this.words = options.words;

    this.camera = new three.PerspectiveCamera(CAMERA_FOV_DEG, 16 / 9, 0.1, 100);
    this.camera.position.set(0, 0, CAMERA_Z);
    const halfView = Math.tan((CAMERA_FOV_DEG * Math.PI) / 360);
    this.radiusOfHeight = radius / (2 * CAMERA_Z * halfView);
    this.planetShare = Math.tan(Math.asin((radius * AIR_SHELL) / CAMERA_Z)) / (2 * halfView);

    const texture = this.own(
      new three.DataTexture(surfacePixels(seed), SURFACE_WIDTH, SURFACE_HEIGHT, three.RGBAFormat),
    );
    texture.colorSpace = three.SRGBColorSpace;
    texture.wrapS = three.RepeatWrapping;
    texture.magFilter = three.LinearFilter;
    texture.minFilter = three.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = 8;
    texture.needsUpdate = true;

    const geometry = this.own(planetGeometry(three, radius));
    const material = this.own(new three.MeshBasicMaterial({ map: texture, transparent: true }));
    material.onBeforeCompile = (shader) => {
      shader.uniforms['uCloudShift'] = this.cloudUniform;
      shader.uniforms['uWordsTop'] = this.wordsTopUniform;
      shader.uniforms['uWordsBottom'] = this.wordsBottomUniform;
      shader.uniforms['uRadius'] = { value: radius };
      shader.uniforms['uShell'] = { value: AIR_SHELL };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${PLANET_VERTEX_HEAD}`)
        .replace('#include <project_vertex>', `#include <project_vertex>\n${PLANET_VERTEX_BODY}`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${PLANET_FRAGMENT_HEAD}`)
        .replace('#include <map_fragment>', PLANET_FRAGMENT_BODY);
    };
    material.customProgramCacheKey = () => 'title-planet';
    this.planet = new three.Mesh(geometry, material);
    // Tilt last, so the planet spins about its own tilted axis.
    this.planet.rotation.order = 'ZYX';
    this.planet.rotation.z = AXIAL_TILT_RAD;

    const starGeometry = this.own(starField(three, seed));
    const starMaterial = this.own(
      new three.PointsMaterial({
        size: 0.12,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
      }),
    );
    starMaterial.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aSize;')
        .replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;');
      // Round dots with a soft edge instead of squares.
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n' +
          'diffuseColor.a *= 1.0 - smoothstep( 0.35, 1.0, length( gl_PointCoord - 0.5 ) * 2.0 );',
      );
    };
    starMaterial.customProgramCacheKey = () => 'title-stars';
    this.stars = new three.Points(starGeometry, starMaterial);

    this.scene.add(this.stars, this.planet);
    if (options.tachyon) this.addTachyon(three, options.tachyon);
  }

  /** The story's own orb, hidden until the sky has a place for it. */
  private addTachyon(three: ThreeModule, room: () => SkyRoom | null): void {
    try {
      const orb = this.own(new CastOrb(three, 'tachyon'));
      // The group places and sizes him; the orb inside keeps its own bob.
      const place = new three.Group();
      place.visible = false;
      place.add(orb.mesh);
      this.scene.add(place);
      this.hero = { orb, place, room };
    } catch (error) {
      try {
        this.dispose(); // a half-built stage: free what it has made
      } catch {
        // the first error is the one to report
      }
      throw error;
    }
  }

  private floatTachyon(): void {
    if (!this.hero) return;
    const { orb, place } = this.hero;
    const room = this.hero.room();
    const spot = room && tachyonSpot(room, this.planetShare);
    place.visible = !!spot;
    if (!room || !spot) return;
    const width = room.screen.right - room.screen.left;
    const height = room.screen.bottom - room.screen.top;
    // World units in one CSS pixel, at the planet's own depth.
    const unit = (2 * CAMERA_Z * Math.tan((CAMERA_FOV_DEG * Math.PI) / 360)) / height;
    place.position.set((spot.x - width / 2) * unit, (height / 2 - spot.y) * unit, 0);
    place.scale.setScalar((spot.size / 2) * unit);
    orb.update(this.clockMs, this.reducedMotion);
    // Away from mid view, a ball that faces straight ahead seems to look outward.
    orb.mesh.lookAt(this.camera.position);
    orb.mesh.rotateY(-TACHYON_TURN);
    orb.mesh.rotateX(TACHYON_NOD);
  }

  /** How far the clouds have drifted over the surface, in turns (0 to 1). */
  get cloudShift(): number {
    return this.cloudUniform.value;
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
    const drift = planetAngle(dt, CLOUD_TURNS_PER_MINUTE, this.reducedMotion) / (Math.PI * 2);
    this.cloudUniform.value = (this.cloudUniform.value + drift) % 1;
    const words = wordsBand(this.words?.() ?? null, this.radiusOfHeight);
    if (words) {
      this.wordsTopUniform.value = words.top;
      this.wordsBottomUniform.value = words.bottom;
    }
    this.clockMs += dt;
    this.floatTachyon();
  }
}
