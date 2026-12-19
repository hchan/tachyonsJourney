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
  const n = Math.min(size, MAX_BACKDROP_TEXTURE);
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const d = Math.min(1, Math.hypot(x - (n - 1) / 2, y - (n - 1) / 2) / (n / 2));
      const a = (1 - d) ** 2.2;
      const i = (y * n + x) * 4;
      data[i] = inner[0];
      data[i + 1] = inner[1];
      data[i + 2] = inner[2];
      data[i + 3] = Math.round(a * 255);
    }
  }
  return data;
}

/** RGBA pixels of a cloudy nebula: summed soft blobs, blue and violet (no saturated red). */
export function nebulaPixels(seed: number, size: number): Uint8Array {
  const n = Math.min(size, MAX_BACKDROP_TEXTURE);
  const rand = rng(seed);
  const blobs = Array.from({ length: 7 }, () => ({
    x: (0.2 + rand() * 0.6) * n,
    y: (0.2 + rand() * 0.6) * n,
    r: (0.12 + rand() * 0.18) * n,
    hue: rand(),
  }));
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let a = 0;
      let mix = 0;
      for (const b of blobs) {
        const w = Math.exp(-(((x - b.x) ** 2 + (y - b.y) ** 2) / (2 * b.r * b.r)));
        a += w;
        mix += w * b.hue;
      }
      const t = a > 0 ? mix / a : 0;
      const i = (y * n + x) * 4;
      data[i] = Math.round(110 + 70 * t);
      data[i + 1] = Math.round(90 + 40 * (1 - t));
      data[i + 2] = Math.round(200 - 30 * t);
      data[i + 3] = Math.round(Math.min(1, a) * 150);
    }
  }
  return data;
}

/** RGBA pixels of a spiral galaxy: a bright core and two arms of dots. */
export function galaxyPixels(seed: number, size: number): Uint8Array {
  const n = Math.min(size, MAX_BACKDROP_TEXTURE);
  const rand = rng(seed);
  const data = new Uint8Array(n * n * 4);
  const put = (px: number, py: number, v: number): void => {
    const x = Math.round(px);
    const y = Math.round(py);
    if (x < 0 || y < 0 || x >= n || y >= n) return;
    const i = (y * n + x) * 4;
    data[i] = Math.min(255, (data[i] ?? 0) + 200 * v);
    data[i + 1] = Math.min(255, (data[i + 1] ?? 0) + 210 * v);
    data[i + 2] = Math.min(255, (data[i + 2] ?? 0) + 255 * v);
    data[i + 3] = Math.min(255, (data[i + 3] ?? 0) + 255 * v);
  };
  const c = n / 2;
  for (let k = 0; k < 1500; k++) {
    const arm = k % 2;
    const t = rand();
    const radius = t * c * 0.9;
    const angle = t * 5 + arm * Math.PI + (rand() - 0.5) * 0.5;
    put(c + Math.cos(angle) * radius, c + Math.sin(angle) * radius * 0.5, 0.5 + 0.5 * (1 - t));
  }
  for (let k = 0; k < 300; k++) {
    put(c + (rand() - 0.5) * c * 0.3, c + (rand() - 0.5) * c * 0.15, 0.8);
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
  tex.needsUpdate = true;
  return tex;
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
): THREE.MeshBasicMaterial {
  const material = new three.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    opacity,
  });
  const mesh = new three.Mesh(new three.PlaneGeometry(size, size), material);
  mesh.position.set(x, y, -46);
  group.add(mesh);
  return material;
}

/**
 * A backdrop for the id: a starfield always, plus a dedicated look for the ids in
 * BACKDROP_IDS. Textures are at most 512 px and are owned by the materials, so the
 * stage's resource collection frees them. The group's `userData.update(elapsedSeconds)`
 * applies a slow fade (held at full brightness when its second argument, reducedMotion, is true); the stage may call it, and without it the look is simply static.
 */
export function buildBackdrop(three: ThreeModule, id: string): THREE.Object3D {
  const geometry = new three.BufferGeometry();
  geometry.setAttribute('position', new three.BufferAttribute(starPositions(id, 400), 3));
  const map = new three.DataTexture(dotPixels(), 16, 16, three.RGBAFormat);
  map.colorSpace = three.SRGBColorSpace;
  map.needsUpdate = true;
  const hue = (hashId(id) % 360) / 360;
  const material = new three.PointsMaterial({
    map,
    size: 1.4,
    transparent: true,
    depthWrite: false,
    color: new three.Color().setHSL(hue, 0.3, 0.85),
  });
  const group = new three.Group();
  group.add(new three.Points(geometry, material));

  const seed = hashId(id);
  const fading: { material: THREE.Material & { opacity: number }; base: number; period: number }[] =
    [];
  const fade = (m: THREE.MeshBasicMaterial, period: number): void => {
    fading.push({ material: m, base: m.opacity, period });
  };

  const rings: { mesh: THREE.Mesh; speed: number }[] = [];
  let web: { group: THREE.Group; speed: number } | undefined;

  if (id === 'bigbang-glow') {
    const m = addBillboard(
      three,
      group,
      dataTexture(three, glowPixels(256, [255, 236, 190]), 256, 256),
      0,
      0,
      90,
      0.9,
    );
    fade(m, 8);
  } else if (id === 'nebula') {
    const m = addBillboard(
      three,
      group,
      dataTexture(three, nebulaPixels(seed, 256), 256, 256),
      0,
      0,
      100,
      0.8,
    );
    fade(m, 12);
  } else if (id === 'planet') {
    const tex = dataTexture(three, planetPixels(seed, 256, 128), 256, 128);
    tex.wrapS = three.RepeatWrapping;
    const sphere = new three.Mesh(
      new three.SphereGeometry(12, 24, 16),
      new three.MeshBasicMaterial({ map: tex }),
    );
    sphere.position.set(10, -4, -40);
    group.add(sphere);
  } else if (id === 'galaxies') {
    const sizes = [60, 40, 30];
    const spots: [number, number][] = [
      [-14, 8],
      [22, -10],
      [30, 22],
    ];
    sizes.forEach((size, i) => {
      const [x, y] = spots[i] ?? [0, 0];
      const m = addBillboard(
        three,
        group,
        dataTexture(three, galaxyPixels(seed + i, 256), 256, 256),
        x,
        y,
        size,
        0.85,
      );
      fade(m, 10 + i * 3);
    });
  } else if (id === 'star-core') {
    const m = addBillboard(
      three,
      group,
      dataTexture(three, glowPixels(256, [190, 215, 255]), 256, 256),
      0,
      0,
      70,
      0.95,
    );
    fade(m, 6);
  } else if (id === 'star-system') {
    const m = addBillboard(
      three,
      group,
      dataTexture(three, glowPixels(128, [255, 232, 170]), 128, 128),
      0,
      0,
      22,
      1,
    );
    fade(m, 7);
    // Three orbit bands (inner radius, outer radius, colour, radians per second).
    const bands: [number, number, number, number][] = [
      [14, 14.6, 0x9ec5ff, 0.05],
      [20, 20.8, 0xc8b8ff, -0.035],
      [27, 27.6, 0xffe2a8, 0.025],
    ];
    for (const [inner, outer, color, speed] of bands) {
      const mesh = new three.Mesh(
        new three.RingGeometry(inner, outer, 96),
        new three.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.55,
          side: three.DoubleSide,
          depthWrite: false,
        }),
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
    const segs: number[] = [];
    knots.forEach(([x, y], i) => {
      const near = knots
        .map(([nx, ny], j) => ({ j, d: i === j ? Infinity : Math.hypot(nx - x, ny - y) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 2);
      for (const { j } of near) segs.push(x, y, 0, knots[j]![0], knots[j]![1], 0);
    });
    const webGroup = new three.Group();
    webGroup.position.z = -46;
    const lineGeo = new three.BufferGeometry();
    lineGeo.setAttribute('position', new three.BufferAttribute(new Float32Array(segs), 3));
    const lineMat = new three.LineBasicMaterial({
      color: 0x8fa8ff,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    webGroup.add(new three.LineSegments(lineGeo, lineMat));
    const knotGeo = new three.BufferGeometry();
    knotGeo.setAttribute(
      'position',
      new three.BufferAttribute(new Float32Array(knots.flatMap(([x, y]) => [x, y, 0])), 3),
    );
    const knotMat = new three.PointsMaterial({
      map: dataTexture(three, glowPixels(64, [200, 205, 255]), 64, 64),
      size: 4,
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    });
    webGroup.add(new three.Points(knotGeo, knotMat));
    group.add(webGroup);
    fading.push({ material: lineMat, base: lineMat.opacity, period: 9 });
    fading.push({ material: knotMat, base: knotMat.opacity, period: 11 });
    web = { group: webGroup, speed: 0.012 };
  } else if (id === 'lensing') {
    // A soft cluster with thin arcs of bent light around it (gravitational lensing).
    const m = addBillboard(
      three,
      group,
      dataTexture(three, glowPixels(256, [255, 226, 170]), 256, 256),
      0,
      0,
      34,
      0.9,
    );
    fade(m, 9);
    const rand = rng(seed);
    const arcCount = 3 + Math.floor(rand() * 3);
    for (let i = 0; i < arcCount; i++) {
      const radius = 11 + i * 2.6;
      const start = rand() * Math.PI * 2;
      const mat = new three.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xaecbff : 0xd9c8ff,
        transparent: true,
        opacity: 0.6,
        side: three.DoubleSide,
        depthWrite: false,
      });
      const arc = new three.Mesh(
        new three.RingGeometry(radius, radius + 0.35, 64, 1, start, 0.9 + rand() * 0.9),
        mat,
      );
      arc.position.set(0, 0, -45);
      group.add(arc);
      fade(mat, 8 + i * 2);
    }
  } else if (id === 'redshift-field') {
    // Galaxies from near (blue-white, big, bright) to far (warm, small, faint). Static.
    const rand = rng(seed);
    for (let i = 0; i < REDSHIFT_LAYERS; i++) {
      const look = redshiftLook(i / (REDSHIFT_LAYERS - 1));
      const m = addBillboard(
        three,
        group,
        dataTexture(three, galaxyPixels(seed + i, 128), 128, 128),
        (i - (REDSHIFT_LAYERS - 1) / 2) * 15 + (rand() - 0.5) * 6,
        (rand() - 0.5) * 30,
        look.size,
        look.alpha,
      );
      m.color.setRGB(look.tint[0], look.tint[1], look.tint[2]);
    }
  } else if (id === 'wormhole') {
    // A slow tunnel: open arcs of cool light, each ring a different radius (so a different size), turning gently
    // (still under reduced motion), with one thin glowing string line through the middle.
    const m = addBillboard(
      three,
      group,
      dataTexture(three, glowPixels(256, [170, 190, 255]), 256, 256),
      0,
      0,
      60,
      0.7,
    );
    fade(m, 10);
    const rand = rng(seed);
    const count = 6;
    for (let i = 0; i < count; i++) {
      const radius = 6 + i * 3.2;
      const mat = new three.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x9ec5ff : 0xc8b8ff,
        transparent: true,
        opacity: 0.5 - i * 0.04,
        side: three.DoubleSide,
        depthWrite: false,
      });
      const ring = new three.Mesh(
        new three.RingGeometry(radius, radius + 0.4, 64, 1, rand() * Math.PI, 4.6 + rand()),
        mat,
      );
      ring.position.set(0, 0, -46 + i * 0.5);
      group.add(ring);
      rings.push({ mesh: ring, speed: (i % 2 === 0 ? 1 : -1) * (0.03 + i * 0.006) });
      fade(mat, 9 + i);
    }
    const points = Array.from({ length: 41 }, (_, k) => {
      const x = (k / 40 - 0.5) * 70;
      return [x, Math.sin(x * 0.12) * 1.5, -45] as const;
    });
    const lineGeo = new three.BufferGeometry();
    lineGeo.setAttribute('position', new three.BufferAttribute(new Float32Array(points.flat()), 3));
    const lineMat = new three.LineBasicMaterial({
      color: 0xfff0c8,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    group.add(new three.Line(lineGeo, lineMat));
    fading.push({ material: lineMat, base: lineMat.opacity, period: 7 });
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
