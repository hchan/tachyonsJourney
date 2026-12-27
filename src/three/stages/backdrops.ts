/**
 * Procedural backdrops for ChapterStage: stand-ins used until real art exists. Pure
 * functions of the backdrop id, so the same id always gives the same sky. The caller (the
 * stage) frees the geometry, material and texture through `collectGltfResources`.
 */
import type * as THREE from 'three';
import type { ThreeModule } from '../ThreeStage';
import { planetPixels } from './PlanetStage';

/** Small string hash (FNV-1a) used to seed positions and tints. */
export function hashId(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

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

/** Star positions (x, y, z triples) on a shell behind the action. */
export function starPositions(id: string, count: number): Float32Array {
  const rand = rng(hashId(id));
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = rand() * Math.PI * 2;
    const z = rand() * 2 - 1;
    const r = Math.sqrt(1 - z * z);
    const radius = 40 + rand() * 10;
    out[i * 3] = Math.cos(theta) * r * radius;
    out[i * 3 + 1] = Math.sin(theta) * r * radius;
    out[i * 3 + 2] = z * radius;
  }
  return out;
}

const TAU = Math.PI * 2;

function smoothstep(lo: number, hi: number, v: number): number {
  const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
}

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const bell = (d: number, width: number): number => Math.exp(-((d / width) ** 2));

/** Deterministic value in [0, 1) for a grid point. */
function hash2(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth value noise in [0, 1]. */
function noise(x: number, y: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = smoothstep(0, 1, x - x0);
  const ty = smoothstep(0, 1, y - y0);
  return mix(
    mix(hash2(x0, y0, seed), hash2(x0 + 1, y0, seed), tx),
    mix(hash2(x0, y0 + 1, seed), hash2(x0 + 1, y0 + 1, seed), tx),
    ty,
  );
}

/** Layered noise in [0, 1]: each octave twice as fine and half as strong. */
function fbm(x: number, y: number, seed: number, octaves: number): number {
  let sum = 0;
  let amp = 1;
  let total = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * noise(x * 2 ** o, y * 2 ** o, seed + o);
    total += amp;
    amp *= 0.5;
  }
  return sum / total;
}

/** One painted pixel: red, green, blue in 0..255 and alpha in 0..1. */
type Ink = [number, number, number, number];

/**
 * Fill an RGBA buffer from `ink`, which sets the pixel at (x, y). Alpha gets a tiny fixed
 * dither (under one step), so slow gradients do not show bands. Clear pixels stay clear.
 */
function paint(w: number, h: number, ink: (x: number, y: number, out: Ink) => void): Uint8Array {
  const data = new Uint8Array(w * h * 4);
  const out: Ink = [0, 0, 0, 0];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      ink(x, y, out);
      const i = (y * w + x) * 4;
      const a = Math.min(1, out[3]) * 255;
      const dither = a > 0.25 ? (hash2(x, y, 9001) - 0.5) * 1.5 : 0;
      data[i] = Math.min(255, Math.round(out[0]));
      data[i + 1] = Math.min(255, Math.round(out[1]));
      data[i + 2] = Math.min(255, Math.round(out[2]));
      data[i + 3] = Math.max(0, Math.min(255, Math.round(a + dither)));
    }
  }
  return data;
}

/** Paint a round picture: `ink` gets the offset from the middle in -1..1 (edge = 1). */
function paintRound(
  size: number,
  ink: (u: number, v: number, d: number, out: Ink) => void,
): Uint8Array {
  const n = Math.min(size, MAX_BACKDROP_TEXTURE);
  return paint(n, n, (x, y, out) => {
    const u = (x - (n - 1) / 2) / (n / 2);
    const v = (y - (n - 1) / 2) / (n / 2);
    ink(u, v, Math.hypot(u, v), out);
  });
}

const colour = (out: Ink, from: number[], to: number[], t: number): void => {
  for (let k = 0; k < 3; k++) out[k] = mix(from[k]!, to[k]!, t);
};

/** The sky's gentle star tints: white, pale blue, pale gold, pale lilac, pale peach. */
const STAR_TINTS = [
  [1, 1, 1],
  [0.62, 0.77, 1],
  [1, 0.86, 0.6],
  [0.82, 0.68, 1],
  [1, 0.74, 0.56],
] as const;

/** Stars by size: faint dust, middle stars and a few bright ones (point size in world units). */
const STAR_MIX = [
  { count: 1600, size: 0.55 },
  { count: 420, size: 1.05 },
  { count: 90, size: 2.4 },
] as const;
const STAR_COUNT = STAR_MIX.reduce((sum, m) => sum + m.count, 0);

/** Vertex colours (r, g, b triples): a gentle tint and a brightness for each star. */
export function starColors(id: string, count: number): Float32Array {
  const rand = rng(hashId(`${id}:colours`));
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const tint = STAR_TINTS[Math.floor(rand() * STAR_TINTS.length)]!;
    const light = 0.3 + 0.7 * rand() ** 2;
    out.set([tint[0] * light, tint[1] * light, tint[2] * light], i * 3);
  }
  return out;
}

/** RGBA pixels of a soft round dot, 16x16. */
export function dotPixels(): Uint8Array {
  const size = 16;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5) / 8;
      const a = Math.max(0, 1 - d);
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(a * a * 255);
    }
  }
  return data;
}

/** A round star with a soft halo (no spikes), 32x32. */
function starSpritePixels(): Uint8Array {
  return paintRound(32, (_u, _v, d, out) => {
    out[0] = out[1] = out[2] = 255;
    out[3] = (bell(d, 0.36) + 0.3 * bell(d, 0.65)) * (1 - smoothstep(0.75, 0.97, d));
  });
}

/** Ids with a dedicated look. Any other id keeps the plain tinted starfield. */
export const BACKDROP_IDS = [
  'bigbang-glow',
  'nebula',
  'planet',
  'galaxies',
  'star-core',
  'star-system',
  'cosmic-web',
  'lensing',
  'redshift-field',
  'wormhole',
] as const;

/** Largest texture edge a backdrop makes, in pixels. */
export const MAX_BACKDROP_TEXTURE = 512;

/** Brightness cycles per second, at most (the flash limit is 3 per second; we stay far below). */
export const MAX_FADE_HZ = 0.25;

/** Seconds for fade and rotation to ease to or from rest when reduced motion toggles. */
const FADE_EASE_SECONDS = 0.5;

/**
 * Slow fade by time: brightness in [min, 1] following a sine of the elapsed seconds.
 * `periodSeconds` is clamped so the rate never exceeds MAX_FADE_HZ cycles per second.
 */
export function fadeLevel(elapsedSeconds: number, periodSeconds: number, min = 0.6): number {
  const period = Math.max(periodSeconds, 1 / MAX_FADE_HZ);
  const wave = 0.5 + 0.5 * Math.sin((elapsedSeconds / period) * Math.PI * 2);
  return min + (1 - min) * wave;
}

/** RGBA pixels of a soft radial glow: `inner` colour at the middle fading to nothing. */
export function glowPixels(size: number, inner: [number, number, number]): Uint8Array {
  return paintRound(size, (_u, _v, d, out) => {
    [out[0], out[1], out[2]] = inner;
    out[3] = (1 - Math.min(1, d)) ** 2.2;
  });
}

/** The Big Bang: a cream heart, soft golden plumes and a violet fringe. */
function bangPixels(seed: number, size: number): Uint8Array {
  return paintRound(size, (u, v, d, out) => {
    const wx = fbm(u * 3 + 11, v * 3, seed, 3) - 0.5;
    const wy = fbm(u * 3, v * 3 + 7, seed + 9, 3) - 0.5;
    const cloud = fbm((u + wx * 0.9) * 6, (v + wy * 0.9) * 6, seed + 21, 4);
    const plume = mix(1, 0.45 + 1.1 * smoothstep(0.25, 0.75, cloud), smoothstep(0.06, 0.34, d));
    colour(out, [255, 250, 232], [255, 204, 104], smoothstep(0.03, 0.22, d + wx * 0.12));
    const rose = smoothstep(0.24, 0.5, d + wy * 0.3);
    colour(out, [out[0], out[1], out[2]], [214, 138, 190], rose);
    const fringe = smoothstep(0.4, 0.68, d + wx * 0.3);
    colour(out, [out[0], out[1], out[2]], [130, 110, 232], fringe);
    out[3] = (0.6 * bell(d, 0.16) + 0.66 * bell(d, 0.42) * plume) * (1 - smoothstep(0.7, 0.98, d));
  });
}

/** The heart of a star: blue-white, with slow-looking convection cells and a soft halo. */
function starCorePixels(seed: number, size: number): Uint8Array {
  return paintRound(size, (u, v, d, out) => {
    const wob = fbm(u * 4, v * 4, seed, 3) - 0.5;
    const cells = fbm(u * 19 + wob, v * 19 - wob, seed + 5, 3);
    const body = 1 - smoothstep(0.2, 0.34, d + wob * 0.06);
    const heart = 1 - smoothstep(0.02, 0.3, d);
    const bright = 0.4 * smoothstep(0.3, 0.7, cells) + 0.75 * heart;
    colour(out, [142, 180, 255], [248, 252, 255], body * Math.min(1, bright));
    const halo = 0.55 * bell(d, 0.36) * (0.75 + 0.5 * cells) + 0.14 * bell(d, 0.65);
    out[3] = (body + (1 - body) * halo) * (1 - smoothstep(0.75, 0.98, d));
  });
}

/** A round golden sun with a soft edge and a calm corona. */
function sunPixels(seed: number, size: number): Uint8Array {
  return paintRound(size, (u, v, d, out) => {
    const cells = fbm(u * 16, v * 16, seed, 3);
    const disc = 1 - smoothstep(0.19, 0.25, d);
    colour(
      out,
      [255, 192, 92],
      [255, 240, 196],
      (1 - smoothstep(0.02, 0.25, d)) * 0.7 + cells * 0.3,
    );
    const corona = 0.6 * bell(d - 0.2, 0.17) + 0.2 * bell(d, 0.6);
    out[3] = (disc + (1 - disc) * corona) * (1 - smoothstep(0.7, 0.98, d));
  });
}

/** A galaxy cluster: a warm haze holding a handful of small round galaxies. */
function clusterPixels(seed: number, size: number): Uint8Array {
  const rand = rng(seed);
  const members = Array.from({ length: 16 }, () => {
    const at = rand() * TAU;
    const out = 0.08 + rand() * 0.48;
    return {
      u: Math.cos(at) * out,
      v: Math.sin(at) * out,
      turn: rand() * Math.PI,
      r: 0.022 + rand() * 0.028,
      glow: 0.35 + rand() * 0.45,
    };
  });
  return paintRound(size, (u, v, d, out) => {
    let light = 0;
    for (const m of members) {
      const du = u - m.u;
      const dv = v - m.v;
      if (du * du + dv * dv > 0.03) continue;
      const along = du * Math.cos(m.turn) + dv * Math.sin(m.turn);
      const across = dv * Math.cos(m.turn) - du * Math.sin(m.turn);
      light += m.glow * Math.exp(-((along / m.r) ** 2 + (across / (m.r * 0.6)) ** 2));
    }
    const haze = 0.34 * bell(d, 0.22) + 0.24 * bell(d, 0.5);
    colour(out, [224, 164, 128], [255, 236, 200], Math.min(1, light + 0.8 * bell(d, 0.18)));
    out[3] = (1 - Math.exp(-1.5 * (haze + light))) * (1 - smoothstep(0.75, 0.98, d));
  });
}

/** The mouth of the wormhole: a soft blue light with a faint swirl. */
function vortexPixels(seed: number, size: number): Uint8Array {
  return paintRound(size, (u, v, d, out) => {
    const wob = fbm(u * 4, v * 4, seed, 3);
    const swirl = Math.sin(3 * Math.atan2(v, u) + d * 16 + wob * 5);
    colour(out, [170, 206, 255], [108, 84, 222], smoothstep(0.02, 0.36, d));
    out[3] =
      (0.55 * bell(d, 0.2) + 0.28 * bell(d, 0.45)) *
      (1 + 0.3 * swirl * smoothstep(0.03, 0.2, d)) *
      (1 - smoothstep(0.7, 0.98, d));
  });
}

/** A thin blue rim of air round a planet. The planet's edge is at 1/`reach` of the picture. */
function airPixels(size: number, reach: number): Uint8Array {
  return paintRound(size, (u, v, d, out) => {
    const r = d * reach;
    // Brighter on the lit side (upper left; texture row 0 is the bottom).
    const lit = 0.5 + 0.5 * ((v - u) / (Math.SQRT2 * Math.max(d, 1e-6)));
    colour(out, [70, 110, 210], [160, 205, 255], lit);
    out[3] = (0.15 + 0.55 * lit) * bell(r - 1, 0.09) * (1 - smoothstep(reach - 0.08, reach, r));
  });
}

/** RGBA pixels of a cloudy nebula: warped clouds in blue, violet and teal (no red). */
export function nebulaPixels(seed: number, width: number, height: number): Uint8Array {
  const w = Math.min(width, MAX_BACKDROP_TEXTURE);
  const h = Math.min(height, MAX_BACKDROP_TEXTURE);
  const rand = rng(seed);
  // Cloud banks spread from corner to corner, so no seed leaves the sky lopsided.
  const banks = [
    [0.27, 0.66],
    [0.4, 0.5],
    [0.55, 0.4],
    [0.72, 0.36],
    [0.66, 0.66],
    [0.3, 0.33],
  ].map(([x, y]) => ({
    x: x! + (rand() - 0.5) * 0.1,
    y: y! + 0.07 + (rand() - 0.5) * 0.08,
    r: 0.09 + rand() * 0.05,
  }));
  return paint(w, h, (px, py, out) => {
    const u = px / (w - 1);
    const v = py / (h - 1);
    const x = u * (w / h);
    const qx = fbm(x * 2.6, v * 2.6, seed + 1, 4) - 0.5;
    const qy = fbm(x * 2.6 + 9, v * 2.6 + 4, seed + 2, 4) - 0.5;
    const cloud = fbm((x + qx) * 4.5, (v + qy) * 4.5, seed + 3, 5);
    const wisp = 1 - Math.abs(fbm((x - qy) * 6, (v + qx) * 6, seed + 4, 4) * 2 - 1);
    let body = 0;
    for (const b of banks) {
      body += Math.exp(
        -(((u - b.x + qx * 0.25) * (w / h)) ** 2 + (v - b.y + qy * 0.25) ** 2) / (2 * b.r * b.r),
      );
    }
    body = Math.min(1, body);
    const dense = body * smoothstep(0.3, 0.72, cloud);
    const lane = smoothstep(0.52, 0.68, fbm((x + qy) * 3.5 + 20, (v - qx) * 3.5, seed + 6, 4));
    colour(out, [118, 82, 200], [56, 128, 205], smoothstep(-0.12, 0.14, qx));
    colour(out, [out[0], out[1], out[2]], [76, 184, 188], smoothstep(0.04, 0.2, qy));
    const knot = smoothstep(0.45, 0.95, dense * (0.4 + wisp ** 3));
    colour(out, [out[0], out[1], out[2]], [190, 170, 244], knot);
    const edge =
      smoothstep(0, 0.16, u) *
      smoothstep(0, 0.16, 1 - u) *
      smoothstep(0, 0.16, v) *
      smoothstep(0, 0.16, 1 - v);
    out[3] = (dense * 0.78 + body * wisp ** 5 * 0.3 + body * 0.08) * (1 - 0.6 * lane) * edge;
  });
}

/**
 * RGBA pixels of a spiral galaxy: a round soft core and two log-spiral arms, broken up by
 * clumps, with a fine speckle of stars. Tilt and turn come from the seed.
 */
export function galaxyPixels(seed: number, size: number): Uint8Array {
  const n = Math.min(size, MAX_BACKDROP_TEXTURE);
  const rand = rng(seed);
  const tilt = 0.5 + rand() * 0.22;
  const turn = (rand() - 0.5) * 1.3;
  const phase = rand() * TAU;
  const wind = 2.7 + rand() * 0.7;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const armAt = (r: number): number => wind * Math.log(r + 0.07) + phase;

  // Speckle: little soft stars strewn along the arms, added up before the picture is made.
  const specks = new Float32Array(n * n);
  const pink = new Float32Array(n * n);
  for (let k = 0; k < Math.round(n * 1.6); k++) {
    const r = 0.2 + 0.64 * rand() ** 0.9;
    const at = armAt(r) + (k % 2) * Math.PI + (rand() - 0.5) * (rand() - 0.5) * 2.4;
    const du = Math.cos(at) * r;
    const dv = Math.sin(at) * r * tilt;
    const x = ((du * cos - dv * sin) * n) / 2 + (n - 1) / 2;
    const y = ((du * sin + dv * cos) * n) / 2 + (n - 1) / 2;
    const knot = rand() < 0.05;
    const wide = (knot ? 1.9 : 0.75 + rand() * 0.45) * (n / 512 + 0.35);
    const glow = (knot ? 0.4 : 0.15 + rand() * 0.45) * (1 - smoothstep(0.6, 0.9, r));
    const reach = Math.ceil(wide * 2);
    for (let py = Math.round(y) - reach; py <= Math.round(y) + reach; py++) {
      for (let px = Math.round(x) - reach; px <= Math.round(x) + reach; px++) {
        if (px < 0 || py < 0 || px >= n || py >= n) continue;
        const v = glow * Math.exp(-((px - x) ** 2 + (py - y) ** 2) / (wide * wide));
        specks[py * n + px]! += v;
        if (knot) pink[py * n + px]! += v;
      }
    }
  }

  return paint(n, n, (px, py, out) => {
    const u = (px - (n - 1) / 2) / (n / 2);
    const v = (py - (n - 1) / 2) / (n / 2);
    const du = u * cos + v * sin;
    const dv = (v * cos - u * sin) / tilt;
    const r = Math.hypot(du, dv);
    const edge = 1 - smoothstep(0.62, 0.98, r);
    const clump = fbm(du * 9 + 30, dv * 9 + 30, seed, 4);
    const bend = (fbm(du * 4 + 60, dv * 4 + 60, seed + 7, 3) - 0.5) * 1.5;
    const wave = 0.5 + 0.5 * Math.cos(2 * (Math.atan2(dv, du) - armAt(r) + bend));
    const arm = wave ** 2.5 * smoothstep(0.08, 0.34, r);
    const disc = Math.exp(-r / 0.44) * (0.22 + 1.6 * arm * (0.2 + 1.6 * clump * clump)) * edge;
    const core = bell(Math.hypot(du, dv * tilt ** 0.7), 0.14);
    const haze = 0.1 * bell(r, 0.45) * edge;
    const i = py * n + px;
    const speck = specks[i]!;
    colour(out, [142, 172, 255], [214, 224, 255], Math.min(1, speck + arm * clump * 0.7));
    colour(out, [out[0], out[1], out[2]], [222, 160, 240], Math.min(1, pink[i]! * 2));
    colour(out, [out[0], out[1], out[2]], [255, 234, 196], Math.min(1, bell(r, 0.25)));
    // Saturate gently, so the core stays a soft gradient and never a flat disc.
    out[3] = (1 - Math.exp(-1.6 * (disc + core * 0.75 + haze + speck * edge))) * edge;
  });
}

/** Direction the planet's light comes from: upper left, and a little towards the camera. */
const SUN_DIR = [-0.68, 0.6, 0.42] as const;

/**
 * The planet surface with the light baked in: one soft shade step from the upper left, a
 * cooler shadow side and a thin cool rim. `toEye` points from the planet to the camera.
 * The backdrop sphere never turns, so baked light stays put.
 */
export function litPlanetPixels(
  seed: number,
  width: number,
  height: number,
  toEye: readonly [number, number, number] = [0, 0, 1],
): Uint8Array {
  // Paint twice as fine and average, so coastlines are smooth and not stair-stepped.
  const fine = planetPixels(seed, width * 2, height * 2);
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = (y * width * 4 + x * 2) * 4;
      const b = a + width * 8;
      for (let k = 0; k < 4; k++) {
        data[(y * width + x) * 4 + k] =
          (fine[a + k]! + fine[a + 4 + k]! + fine[b + k]! + fine[b + 4 + k]! + 2) >> 2;
      }
    }
  }
  const sun = Math.hypot(...SUN_DIR);
  const eye = Math.hypot(...toEye);
  for (let y = 0; y < height; y++) {
    // SphereGeometry: texture row 0 is the bottom pole.
    const polar = (1 - (y + 0.5) / height) * Math.PI;
    for (let x = 0; x < width; x++) {
      const around = ((x + 0.5) / width) * TAU;
      const nx = -Math.cos(around) * Math.sin(polar);
      const ny = Math.cos(polar);
      const nz = Math.sin(around) * Math.sin(polar);
      const facing = (nx * SUN_DIR[0] + ny * SUN_DIR[1] + nz * SUN_DIR[2]) / sun;
      const day = smoothstep(-0.08, 0.3, facing);
      const light = mix(0.2, 0.92, day) + 0.16 * Math.max(0, facing);
      const rim = (1 - Math.max(0, (nx * toEye[0] + ny * toEye[1] + nz * toEye[2]) / eye)) ** 3;
      const glow = rim * (0.25 + 0.6 * day);
      const i = (y * width + x) * 4;
      data[i] = Math.min(255, data[i]! * light * mix(0.8, 1, day) + 70 * glow);
      data[i + 1] = Math.min(255, data[i + 1]! * light * mix(0.9, 1, day) + 130 * glow);
      data[i + 2] = Math.min(255, data[i + 2]! * light * mix(1.1, 1, day) + 210 * glow);
    }
  }
  return data;
}

/** Number of galaxy layers in the 'redshift-field' backdrop, near to far. */
export const REDSHIFT_LAYERS = 5;

/**
 * Look of one redshift-field galaxy at `depth` in [0, 1] (0 near, 1 far). Farther means
 * smaller, dimmer and redder, so colour is never the only cue. The red is a muted warm
 * tone, never a saturated red. Each value changes steadily (linearly) with depth.
 */
export function redshiftLook(depth: number): {
  size: number;
  alpha: number;
  tint: [number, number, number];
} {
  const t = Math.min(1, Math.max(0, depth));
  return {
    size: 46 - 30 * t,
    alpha: 0.9 - 0.55 * t,
    tint: [0.78 + 0.22 * t, 0.86 - 0.2 * t, 1 - 0.5 * t],
  };
}

function dataTexture(
  three: ThreeModule,
  pixels: Uint8Array,
  w: number,
  h: number,
): THREE.DataTexture {
  const tex = new three.DataTexture(pixels, w, h, three.RGBAFormat);
  tex.colorSpace = three.SRGBColorSpace;
  // DataTexture defaults to nearest filtering with no mipmaps, which looks blocky.
  tex.magFilter = three.LinearFilter;
  tex.minFilter = three.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/** A square texture from one of the round painters. */
function roundTexture(three: ThreeModule, pixels: Uint8Array): THREE.DataTexture {
  const edge = Math.sqrt(pixels.length / 4);
  return dataTexture(three, pixels, edge, edge);
}

/** One camera-facing plane showing `map`, added at the back of the sky. */
function addBillboard(
  three: ThreeModule,
  group: THREE.Group,
  map: THREE.Texture,
  x: number,
  y: number,
  size: number,
  opacity: number,
  height = size,
): THREE.MeshBasicMaterial {
  const material = new three.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    opacity,
  });
  const mesh = new three.Mesh(new three.PlaneGeometry(size, height), material);
  mesh.position.set(x, y, -46);
  group.add(mesh);
  return material;
}

/** Glow across a band, at `t` from -1 (one edge) to 1 (the other): a bright line, soft sides. */
function bandAlpha(t: number): number {
  return (0.7 * bell(t, 0.3) + 0.3) * Math.max(0, 1 - t * t) ** 1.5;
}

const RADIAL_STEPS = 8;

/**
 * A ring (or an arc, with tapered ends) whose edges fade out through its vertex alpha.
 * Use it with a `vertexColors` material.
 */
function softRing(
  three: ThreeModule,
  radius: number,
  halfWidth: number,
  segments: number,
  start = 0,
  length = TAU,
): THREE.RingGeometry {
  const geometry = new three.RingGeometry(
    radius - halfWidth,
    radius + halfWidth,
    segments,
    RADIAL_STEPS,
    start,
    length,
  );
  const count = geometry.getAttribute('position').count;
  const colours = new Float32Array(count * 4).fill(1);
  for (let i = 0; i < count; i++) {
    const across = Math.floor(i / (segments + 1)) / RADIAL_STEPS;
    const along = (i % (segments + 1)) / segments;
    const ends = length >= TAU ? 1 : smoothstep(0, 0.28, along) * smoothstep(0, 0.28, 1 - along);
    colours[i * 4 + 3] = bandAlpha(across * 2 - 1) * ends;
  }
  geometry.setAttribute('color', new three.BufferAttribute(colours, 4));
  return geometry;
}

/** Soft glowing strips along the paths (x, y points): thinner mid-way, fading out at both ends. */
function softStrips(
  three: ThreeModule,
  paths: readonly (readonly (readonly [number, number])[])[],
  halfWidth: number,
  z: number,
  pinch: number,
): THREE.BufferGeometry {
  const position: number[] = [];
  const colours: number[] = [];
  const index: number[] = [];
  const across = [-1, -0.5, -0.2, 0, 0.2, 0.5, 1];
  for (const path of paths) {
    const base = position.length / 3;
    path.forEach(([x, y], i) => {
      const [ax, ay] = path[Math.max(0, i - 1)]!;
      const [bx, by] = path[Math.min(path.length - 1, i + 1)]!;
      const len = Math.hypot(bx - ax, by - ay) || 1;
      const thin = 1 - pinch * Math.sin((i / (path.length - 1)) * Math.PI);
      const along = i / (path.length - 1);
      const ends = smoothstep(0, 0.2, along) * smoothstep(0, 0.2, 1 - along);
      for (const t of across) {
        position.push(
          x - ((by - ay) / len) * t * halfWidth * thin,
          y + ((bx - ax) / len) * t * halfWidth * thin,
          z,
        );
        colours.push(1, 1, 1, bandAlpha(t) * ends);
      }
    });
    for (let i = 0; i < path.length - 1; i++) {
      for (let j = 0; j < across.length - 1; j++) {
        const a = base + i * across.length + j;
        const b = a + across.length;
        index.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const geometry = new three.BufferGeometry();
  geometry.setAttribute('position', new three.BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('color', new three.BufferAttribute(new Float32Array(colours), 4));
  geometry.setIndex(index);
  return geometry;
}

/** A material for softRing and softStrips geometry. */
function softMaterial(three: ThreeModule, color: number, opacity: number): THREE.MeshBasicMaterial {
  return new three.MeshBasicMaterial({
    color,
    opacity,
    vertexColors: true,
    transparent: true,
    side: three.DoubleSide,
    depthWrite: false,
  });
}

/**
 * The stars, one set of points: each star has its own size, tint and brightness. three.js
 * points share one size, so the vertex shader is told to scale it by `starSize`.
 */
function starfield(three: ThreeModule, id: string): THREE.Points {
  const hue = (hashId(id) % 360) / 360;
  const sizes = new Float32Array(STAR_COUNT);
  let next = 0;
  for (const { count, size } of STAR_MIX) sizes.fill(size, next, (next += count));
  const geometry = new three.BufferGeometry();
  geometry.setAttribute('position', new three.BufferAttribute(starPositions(id, STAR_COUNT), 3));
  geometry.setAttribute('color', new three.BufferAttribute(starColors(id, STAR_COUNT), 3));
  geometry.setAttribute('starSize', new three.BufferAttribute(sizes, 1));
  const material = new three.PointsMaterial({
    map: roundTexture(three, starSpritePixels()),
    size: 1,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    color: new three.Color().setHSL(hue, 0.25, 0.92),
    // Starlight only adds, so a dim star never shows as a dark speck on a bright glow.
    blending: three.AdditiveBlending,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = `attribute float starSize;\n${shader.vertexShader.replace(
      'gl_PointSize = size;',
      'gl_PointSize = size * starSize;',
    )}`;
  };
  const stars = new three.Points(geometry, material);
  stars.name = 'stars';
  return stars;
}

/**
 * A backdrop for the id: a starfield always, plus a dedicated look for the ids in
 * BACKDROP_IDS. Textures are at most 512 px, smoothly filtered, and owned by the materials,
 * so the stage's resource collection frees them. The group's `userData.update(elapsedSeconds)`
 * applies a slow fade (held at full brightness when its second argument, reducedMotion, is
 * true); the stage may call it, and without it the look is simply static.
 */
export function buildBackdrop(three: ThreeModule, id: string): THREE.Object3D {
  const group = new three.Group();
  group.add(starfield(three, id));

  const seed = hashId(id);
  const fading: { material: THREE.Material & { opacity: number }; base: number; period: number }[] =
    [];
  const fade = (m: THREE.MeshBasicMaterial, period: number): void => {
    fading.push({ material: m, base: m.opacity, period });
  };

  const rings: { mesh: THREE.Mesh; speed: number }[] = [];
  let web: { group: THREE.Group; speed: number } | undefined;

  if (id === 'bigbang-glow') {
    // Raised a little, so the characters below stand against its darker fringe.
    const m = addBillboard(
      three,
      group,
      roundTexture(three, bangPixels(seed, 256)),
      0,
      4,
      84,
      0.95,
    );
    fade(m, 8);
  } else if (id === 'nebula') {
    const m = addBillboard(
      three,
      group,
      dataTexture(three, nebulaPixels(seed, 384, 216), 384, 216),
      0,
      0,
      86,
      0.9,
      48.4,
    );
    fade(m, 12);
  } else if (id === 'planet') {
    // Low on the right: the props hang above it and the cast stand to its left, so each reads
    // as its own thing (T-1959). It is whole, because a wide window's side bars are sky-coloured
    // and a planet cut by the frame would look sliced. It is near enough that the stars, on
    // their shell further out, cannot show through it.
    const centre = new three.Vector3(17.6, -3.8, -30.4);
    const radius = 5.85;
    const eye = new three.Vector3(0, 0, 8);
    // The camera looks down on it, so the north pole leans away: ice seen edge-on is a white line.
    const tilt = new three.Quaternion().setFromAxisAngle(new three.Vector3(1, 0, 0), -0.35);
    const toEye = eye.clone().sub(centre).applyQuaternion(tilt.clone().invert()).toArray();
    const tex = dataTexture(three, litPlanetPixels(seed, 512, 256, toEye), 512, 256);
    tex.wrapS = three.RepeatWrapping;
    tex.anisotropy = 4;
    // Far from the middle of the view a ball projects as an egg. So its holder faces the
    // camera, x pointing away from the middle, and is narrowed by the cosine of that angle.
    const sight = centre.clone().sub(eye).normalize();
    const outward = new three.Vector3(centre.x, centre.y, 0);
    outward.addScaledVector(sight, -outward.dot(sight)).normalize();
    const back = sight.clone().negate();
    const up = back.clone().cross(outward);
    const globe = new three.Group();
    globe.position.copy(centre);
    globe.quaternion.setFromRotationMatrix(new three.Matrix4().makeBasis(outward, up, back));
    globe.scale.x = -sight.z; // the camera looks along -z
    group.add(globe);
    const sphere = new three.Mesh(
      new three.SphereGeometry(radius, 96, 64),
      new three.MeshBasicMaterial({ map: tex }),
    );
    // The surface is not turned with its holder, so its baked light still comes from the upper left.
    sphere.quaternion.copy(globe.quaternion).invert().multiply(tilt);
    globe.add(sphere);
    // The rim of air sits just behind, on the same line of sight.
    const reach = 1.3;
    const air = new three.Mesh(
      new three.PlaneGeometry(radius * 2 * reach * 1.05, radius * 2 * reach * 1.05),
      new three.MeshBasicMaterial({
        map: roundTexture(three, airPixels(256, reach)),
        transparent: true,
        depthWrite: false,
      }),
    );
    air.position.z = -0.05 * centre.distanceTo(eye);
    air.rotation.z = -Math.atan2(outward.y, outward.x); // its lit side stays upper left
    globe.add(air);
  } else if (id === 'galaxies') {
    // Size on screen, place and picture size for each.
    const looks: [number, number, number, number][] = [
      [54, -15, 8, 512],
      [36, 21, -5, 384],
      [21, 17, 14, 256],
    ];
    looks.forEach(([size, x, y, pixels], i) => {
      const m = addBillboard(
        three,
        group,
        roundTexture(three, galaxyPixels(seed + i, pixels)),
        x,
        y,
        size,
        0.95,
      );
      fade(m, 10 + i * 3);
    });
  } else if (id === 'star-core') {
    const map = roundTexture(three, starCorePixels(seed, 384));
    const m = addBillboard(three, group, map, 0, 4, 58, 0.95);
    fade(m, 6);
  } else if (id === 'star-system') {
    const m = addBillboard(three, group, roundTexture(three, sunPixels(seed, 256)), 0, 0, 26, 1);
    fade(m, 7);
    // Three orbit bands (radius, colour, radians per second).
    const bands: [number, number, number][] = [
      [14.3, 0x9ec5ff, 0.05],
      [20.4, 0xc8b8ff, -0.035],
      [27.3, 0xffe2a8, 0.025],
    ];
    for (const [radius, color, speed] of bands) {
      const mesh = new three.Mesh(
        softRing(three, radius, 0.85, 160),
        softMaterial(three, color, 0.55),
      );
      mesh.position.set(0, 0, -44);
      mesh.rotation.x = -1.1;
      group.add(mesh);
      rings.push({ mesh, speed });
    }
  } else if (id === 'cosmic-web') {
    // Faint threads joining knots: each knot links to its two nearest neighbours.
    const rand = rng(seed);
    const knots: [number, number][] = Array.from({ length: 36 }, () => [
      (rand() - 0.5) * 80,
      (rand() - 0.5) * 50,
    ]);
    const links = new Map<string, [number, number]>();
    knots.forEach(([x, y], i) => {
      const near = knots
        .map(([nx, ny], j) => ({ j, d: i === j ? Infinity : Math.hypot(nx - x, ny - y) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 2);
      for (const { j } of near) links.set(`${Math.min(i, j)}-${Math.max(i, j)}`, [i, j]);
    });
    // Each thread bows and wavers; clumps of dust gather along it.
    const dust: number[] = [];
    const threads = [...links.values()].map(([i, j]) => {
      const [ax, ay] = knots[i]!;
      const [bx, by] = knots[j]!;
      const bow = (rand() - 0.5) * 0.45;
      const cx = (ax + bx) / 2 - (by - ay) * bow;
      const cy = (ay + by) / 2 + (bx - ax) * bow;
      const waves = 1 + Math.floor(rand() * 2);
      const sway = (rand() - 0.5) * 1.4;
      const length = Math.hypot(bx - ax, by - ay) || 1;
      const at = (t: number): [number, number] => {
        const off = (Math.sin(t * Math.PI * waves) * sway) / length;
        return [
          (1 - t) ** 2 * ax + 2 * t * (1 - t) * cx + t * t * bx - (by - ay) * off,
          (1 - t) ** 2 * ay + 2 * t * (1 - t) * cy + t * t * by + (bx - ax) * off,
        ];
      };
      for (let k = 0; k < 28; k++) {
        const t = rand();
        const [x, y] = at(t);
        // Thickest near the knots.
        const spread = 1 + 3 * Math.abs(t - 0.5);
        dust.push(x + (rand() - rand()) * spread, y + (rand() - rand()) * spread, 0);
      }
      return Array.from({ length: 25 }, (_, k) => at(k / 24));
    });
    const segs = threads.flatMap((path) =>
      path.slice(1).flatMap(([x, y], k) => [path[k]![0], path[k]![1], 0, x, y, 0]),
    );
    const webGroup = new three.Group();
    webGroup.position.z = -46;
    const lineGeo = new three.BufferGeometry();
    lineGeo.setAttribute('position', new three.BufferAttribute(new Float32Array(segs), 3));
    const lineMat = new three.LineBasicMaterial({
      color: 0x8fa8ff,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
    });
    const lines = new three.LineSegments(lineGeo, lineMat);
    const glow = softMaterial(three, 0x7d86e8, 0.2);
    lines.add(new three.Mesh(softStrips(three, threads, 1.3, 0, 0.55), glow));
    const haze = softMaterial(three, 0x6b5fd0, 0.14);
    lines.add(new three.Mesh(softStrips(three, threads, 2.4, -0.1, 0.3), haze));
    const dustGeo = new three.BufferGeometry();
    dustGeo.setAttribute('position', new three.BufferAttribute(new Float32Array(dust), 3));
    const dustMat = new three.PointsMaterial({
      map: dataTexture(three, dotPixels(), 16, 16),
      color: 0xb9c4ff,
      size: 0.7,
      transparent: true,
      depthWrite: false,
      opacity: 0.6,
    });
    lines.add(new three.Points(dustGeo, dustMat));
    webGroup.add(lines);
    const knotGeo = new three.BufferGeometry();
    knotGeo.setAttribute(
      'position',
      new three.BufferAttribute(new Float32Array(knots.flatMap(([x, y]) => [x, y, 0])), 3),
    );
    const knotMat = new three.PointsMaterial({
      map: roundTexture(three, glowPixels(64, [214, 214, 255])),
      size: 5.5,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    });
    const knotPoints = new three.Points(knotGeo, knotMat);
    const haloMat = new three.PointsMaterial({
      map: roundTexture(three, glowPixels(64, [150, 140, 236])),
      size: 15,
      transparent: true,
      depthWrite: false,
      opacity: 0.3,
    });
    knotPoints.add(new three.Points(knotGeo, haloMat));
    webGroup.add(knotPoints);
    group.add(webGroup);
    fading.push({ material: lineMat, base: lineMat.opacity, period: 9 });
    fade(glow, 9);
    fade(haze, 12);
    fading.push({ material: haloMat, base: haloMat.opacity, period: 11 });
    fading.push({ material: dustMat, base: dustMat.opacity, period: 10 });
    fading.push({ material: knotMat, base: knotMat.opacity, period: 11 });
    web = { group: webGroup, speed: 0.012 };
  } else if (id === 'lensing') {
    // A soft cluster with thin arcs of bent light around it (gravitational lensing).
    const m = addBillboard(
      three,
      group,
      roundTexture(three, clusterPixels(seed, 384)),
      0,
      0,
      34,
      0.95,
    );
    fade(m, 9);
    const rand = rng(seed);
    const arcCount = 3 + Math.floor(rand() * 3);
    for (let i = 0; i < arcCount; i++) {
      const radius = 11 + i * 2.6;
      const start = rand() * Math.PI * 2;
      const mat = softMaterial(three, i % 2 === 0 ? 0xaecbff : 0xd9c8ff, 0.6);
      const arc = new three.Mesh(softRing(three, radius, 0.6, 64, start, 1.2 + rand() * 0.9), mat);
      arc.position.set(0, 0, -45);
      group.add(arc);
      fade(mat, 8 + i * 2);
    }
  } else if (id === 'redshift-field') {
    // Galaxies from near (blue-white, big, bright) to far (warm, small, faint). Static.
    const rand = rng(seed);
    // Each in its own part of the sky, clear of the characters.
    const places = [
      [-21, 7],
      [23, -5],
      [8, 11],
      [27, 13],
      [-3, -1],
    ] as const;
    places.forEach(([x, y], i) => {
      const look = redshiftLook(i / (REDSHIFT_LAYERS - 1));
      const m = addBillboard(
        three,
        group,
        roundTexture(three, galaxyPixels(seed + i, i < 2 ? 384 : 192)),
        x + (rand() - 0.5) * 3,
        y + (rand() - 0.5) * 3,
        look.size * 0.9,
        look.alpha,
      );
      m.color.setRGB(look.tint[0], look.tint[1], look.tint[2]);
    });
  } else if (id === 'wormhole') {
    // A slow tunnel: open arcs of cool light, each ring a different radius (so a different size), turning gently
    // (still under reduced motion), with one thin glowing string line through the middle.
    const map = roundTexture(three, vortexPixels(seed, 384));
    const m = addBillboard(three, group, map, 3.5, 2.5, 56, 0.8);
    fade(m, 10);
    const rand = rng(seed);
    const count = 6;
    for (let i = 0; i < count; i++) {
      const radius = 6 + i * 3.2;
      const mat = softMaterial(three, i % 2 === 0 ? 0x9ec5ff : 0xc8b8ff, 0.44 - i * 0.035);
      const ring = new three.Mesh(
        softRing(three, radius, 1.1, 96, rand() * Math.PI, 4.6 + rand()),
        mat,
      );
      ring.position.set((count - 1 - i) * 0.7, (count - 1 - i) * 0.5, -46 + i * 0.5);
      group.add(ring);
      rings.push({ mesh: ring, speed: (i % 2 === 0 ? 1 : -1) * (0.03 + i * 0.006) });
      fade(mat, 9 + i);
    }
    const points = Array.from({ length: 81 }, (_, k) => {
      const x = (k / 80 - 0.5) * 70;
      return [x, Math.sin(x * 0.12) * 1.5] as const;
    });
    const lineGeo = new three.BufferGeometry();
    lineGeo.setAttribute(
      'position',
      new three.BufferAttribute(new Float32Array(points.flatMap(([x, y]) => [x, y, -45])), 3),
    );
    const lineMat = new three.LineBasicMaterial({
      color: 0xfff0c8,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const line = new three.Line(lineGeo, lineMat);
    // The glow is the line's child, so whoever hides the line hides its glow too.
    const glow = softMaterial(three, 0xffe6b0, 0.28);
    line.add(new three.Mesh(softStrips(three, [points], 0.55, -45, 0), glow));
    group.add(line);
    fading.push({ material: lineMat, base: lineMat.opacity, period: 7 });
    fade(glow, 7);
  }

  if (fading.length > 0 || rings.length > 0) {
    // Own state, so a runtime reduced-motion toggle eases instead of cutting: the angle is
    // accumulated with a speed multiplier that eases to rest (and back), and the fade blends.
    // Reduced motion already on at the first update means still from the first frame.
    let last: number | undefined;
    let blend = 0; // 0 = normal fade, 1 = held at full brightness
    let motion = 1; // rotation speed multiplier, 1 = full speed, 0 = at rest
    let webAngle = 0;
    const ringAngles = rings.map(() => 0);
    group.userData.update = (elapsedSeconds: number, reducedMotion = false): void => {
      if (!Number.isFinite(elapsedSeconds)) return; // one NaN would poison the angles for good
      const dt = last === undefined ? 0 : Math.max(0, elapsedSeconds - last);
      if (last === undefined) {
        blend = reducedMotion ? 1 : 0;
        motion = reducedMotion ? 0 : 1;
      }
      last = elapsedSeconds;
      const ease = 1 - Math.exp(-dt / FADE_EASE_SECONDS);
      blend += ((reducedMotion ? 1 : 0) - blend) * ease;
      motion += ((reducedMotion ? 0 : 1) - motion) * ease;
      if (web) {
        webAngle += dt * web.speed * motion;
        web.group.rotation.z = webAngle;
      }
      rings.forEach((r, i) => {
        ringAngles[i] = (ringAngles[i] ?? 0) + dt * r.speed * motion;
        r.mesh.rotation.z = ringAngles[i] ?? 0;
      });
      for (const f of fading) {
        const level = fadeLevel(elapsedSeconds, f.period);
        f.material.opacity = f.base * (level + (1 - level) * blend);
      }
    };
  }
  return group;
}
