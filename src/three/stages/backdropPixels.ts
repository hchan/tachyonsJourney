/**
 * The pixel painters behind the backdrops: noise, glows, galaxies, nebula, planet shading and
 * star colours. Plain number arrays in and out, with no three.js and no Phaser; `backdrops.ts`
 * makes the textures and the scene from them. The same seed always gives the same pixels.
 */
import { planetPixels } from './PlanetStage';

/** Largest texture edge a backdrop makes, in pixels. */
export const MAX_BACKDROP_TEXTURE = 512;

/** Small string hash (FNV-1a) used to seed positions and tints. */
export function hashId(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function rng(seed: number): () => number {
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

export const TAU = Math.PI * 2;

export function smoothstep(lo: number, hi: number, v: number): number {
  const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
}

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const bell = (d: number, width: number): number => Math.exp(-((d / width) ** 2));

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

const colour = (out: Ink, from: readonly number[], to: readonly number[], t: number): void => {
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
export function starSpritePixels(): Uint8Array {
  return paintRound(32, (_u, _v, d, out) => {
    out[0] = out[1] = out[2] = 255;
    out[3] = (bell(d, 0.36) + 0.3 * bell(d, 0.65)) * (1 - smoothstep(0.75, 0.97, d));
  });
}

/** RGBA pixels of a soft radial glow: `inner` colour at the middle fading to nothing. */
export function glowPixels(size: number, inner: [number, number, number]): Uint8Array {
  return paintRound(size, (_u, _v, d, out) => {
    [out[0], out[1], out[2]] = inner;
    out[3] = (1 - Math.min(1, d)) ** 2.2;
  });
}

/** The Big Bang: a cream heart, soft golden plumes and a violet fringe. */
export function bangPixels(seed: number, size: number): Uint8Array {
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

/** How high the heart of the star sits, in picture heights above the middle: over the heads. */
export const STAR_HEART_Y = 0.18;

/** The gas inside a star by heat: deep violet-brown, amber, gold, then warm white. */
const STAR_RAMP = [
  [0, [50, 24, 56]],
  [0.2, [90, 40, 50]],
  [0.4, [140, 79, 44]],
  [0.6, [222, 146, 54]],
  [0.76, [255, 208, 112]],
  [0.9, [255, 242, 208]],
] as const;

/** How bright a round cell of gas is at (x, y): one soft bubble to each grid square. */
function bubble(x: number, y: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  let near = 9;
  let next = 9;
  for (let j = y0 - 1; j <= y0 + 1; j++) {
    for (let i = x0 - 1; i <= x0 + 1; i++) {
      const dx = i + 0.15 + 0.7 * hash2(i, j, seed) - x;
      const dy = j + 0.15 + 0.7 * hash2(i, j, seed + 1) - y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < near) {
        next = near;
        near = d;
      } else if (d < next) next = d;
    }
  }
  return 0.8 * (1 - smoothstep(0.26, 0.76, near)) + 0.2 * smoothstep(0, 0.7, next - near);
}

/**
 * The inside of a star, filling the picture: round cells of glowing gas that churn round a
 * blue-white heart above the middle. It is deepest at the edges, and calmer and deeper low
 * in the middle, where the characters stand. Every pixel is solid.
 */
export function starCorePixels(seed: number, width: number, height: number): Uint8Array {
  const w = Math.min(width, MAX_BACKDROP_TEXTURE);
  const h = Math.min(height, MAX_BACKDROP_TEXTURE);
  return paint(w, h, (px, py, out) => {
    // Picture heights from the middle, y up (texture row 0 is the bottom).
    const x = (px / (w - 1) - 0.5) * (w / h);
    const y = py / (h - 1) - 0.5;
    const wx = fbm(x * 3 + 5, y * 3 + 5, seed + 1, 3) - 0.5;
    const wy = fbm(x * 3 + 11, y * 3 + 9, seed + 2, 3) - 0.5;

    // Seen from inside: the cells swirl round the heart and grow towards the viewer.
    const hx = x + wx * 0.07;
    const hy = y - STAR_HEART_Y + wy * 0.07;
    const r = Math.hypot(hx, hy);
    const turn = 0.3 * bell(r, 0.55);
    const grow = (r + 0.6) ** -0.2;
    const sx = (hx * Math.cos(turn) - hy * Math.sin(turn)) * grow;
    const sy = (hx * Math.sin(turn) + hy * Math.cos(turn)) * grow;
    const churn =
      0.75 * bubble(sx * 6.5, sy * 6.5, seed + 3) +
      0.25 * bubble(sx * 13, sy * 13, seed + 5) -
      0.45;

    const d = Math.hypot(x + wx * 0.04, (y - STAR_HEART_Y) * 1.15 + wy * 0.04);
    const cast = bell(Math.hypot(x / 1.5, y + 0.09), 0.26);
    const heart = bell(d, 0.12);
    const billow = fbm(x * 3.5 + wy * 2, y * 3.5 + wx * 2, seed + 7, 3) - 0.5;
    const heat =
      0.14 + 0.5 * bell(d, 0.6) + 0.14 * bell(d, 0.22) - 0.3 * cast + 0.5 * billow * (1 - cast);
    const tone = Math.min(
      0.9,
      Math.max(0, heat + churn * (0.34 - 0.13 * cast - 0.16 * bell(d, 0.3))),
    );

    let k = 1;
    while (k < STAR_RAMP.length - 1 && STAR_RAMP[k]![0] < tone) k++;
    const [lo, from] = STAR_RAMP[k - 1]!;
    const [hi, to] = STAR_RAMP[k]!;
    colour(out, from, to, (tone - lo) / (hi - lo));
    // A smooth warm halo, then the blue-white heart, so the middle glows with no hard shape.
    colour(out, [out[0], out[1], out[2]], STAR_RAMP[5][1], 0.7 * bell(d, 0.23) * (1 - cast) ** 2);
    colour(
      out,
      [out[0], out[1], out[2]],
      [208, 230, 255],
      Math.min(1, heart * (0.9 + 0.2 * churn)),
    );
    // Dither the colour: the picture is solid, so dithered alpha would not hide its bands.
    const dither = (hash2(px, py, 9002) - 0.5) * 1.5;
    for (let c = 0; c < 3; c++) out[c] = Math.max(0, out[c]! + dither);
    out[3] = 1;
  });
}

/** A round golden sun with a soft edge and a calm corona. */
export function sunPixels(seed: number, size: number): Uint8Array {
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
export function clusterPixels(seed: number, size: number): Uint8Array {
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
export function vortexPixels(seed: number, size: number): Uint8Array {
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
export function airPixels(size: number, reach: number): Uint8Array {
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

/** The 'woodland' evening sky by share of the picture's height, down from its top. */
const DUSK_RAMP = [
  [0, [11, 14, 42]],
  [0.08, [18, 21, 58]],
  [0.17, [46, 40, 92]],
  [0.25, [100, 68, 118]],
  [0.31, [168, 100, 116]],
  [0.37, [228, 158, 118]],
  [1, [228, 158, 118]],
] as const;

/**
 * The solid evening sky of the 'woodland' backdrop: the page colour at the top, so a window's bars
 * join it, warming to the horizon, with thin clouds low down.
 */
export function duskSkyPixels(width: number, height: number): Uint8Array {
  const w = Math.min(width, MAX_BACKDROP_TEXTURE);
  const h = Math.min(height, MAX_BACKDROP_TEXTURE);
  return paint(w, h, (px, py, out) => {
    const u = px / (w - 1);
    const v = 1 - py / (h - 1);
    let k = 1;
    while (k < DUSK_RAMP.length - 1 && DUSK_RAMP[k]![0] < v) k++;
    const [lo, from] = DUSK_RAMP[k - 1]!;
    const [hi, to] = DUSK_RAMP[k]!;
    colour(out, from, to, (v - lo) / (hi - lo));
    // The last of the sunset, over to one side.
    const glow = bell(Math.hypot((u - 0.66) / 2.4, v - 0.35), 0.11);
    colour(out, [out[0], out[1], out[2]], [250, 190, 126], 0.7 * glow);
    // Long thin clouds, darker than the glow behind them.
    const streak = smoothstep(0.55, 0.8, fbm(u * 5, v * 38, 41, 3)) * bell(v - 0.235, 0.05);
    colour(out, [out[0], out[1], out[2]], [66, 46, 98], 0.75 * streak);
    // Solid, and dithered in colour, so the slow evening shades show no bands.
    const grain = hash2(px, py, 9002) - 0.5;
    out[0] += grain;
    out[1] += grain;
    out[2] += grain;
    out[3] = 1;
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
