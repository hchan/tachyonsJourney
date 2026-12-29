/**
 * Procedural backdrops for ChapterStage: stand-ins used until real art exists. Pure
 * functions of the backdrop id, so the same id always gives the same sky. The caller (the
 * stage) frees the geometry, material and texture through `collectGltfResources`. The pixels
 * are painted in `backdropPixels.ts`.
 */
import type * as THREE from 'three';
import type { ThreeModule } from '../ThreeStage';
import {
  STAR_HEART_Y,
  TAU,
  airPixels,
  bangPixels,
  bell,
  clusterPixels,
  dotPixels,
  duskSkyPixels,
  galaxyPixels,
  glowPixels,
  hashId,
  litPlanetPixels,
  nebulaPixels,
  rng,
  smoothstep,
  starColors,
  starCorePixels,
  starPositions,
  starSpritePixels,
  sunPixels,
  vortexPixels,
} from './backdropPixels';

export {
  MAX_BACKDROP_TEXTURE,
  dotPixels,
  galaxyPixels,
  glowPixels,
  hashId,
  litPlanetPixels,
  nebulaPixels,
  starColors,
  starPositions,
} from './backdropPixels';

/** Stars by size: faint dust, middle stars and a few bright ones (point size in world units). */
const STAR_MIX = [
  { count: 1600, size: 0.55 },
  { count: 420, size: 1.05 },
  { count: 90, size: 2.4 },
] as const;
const STAR_COUNT = STAR_MIX.reduce((sum, m) => sum + m.count, 0);

/** Ids with a dedicated look. Any other id keeps the plain tinted starfield. */
export const BACKDROP_IDS = [
  'bigbang-glow',
  'nebula',
  'planet',
  'galaxies',
  'star-core',
  'star-system',
  'sun-aside',
  'cosmic-web',
  'lensing',
  'redshift-field',
  'wormhole',
  'woodland',
] as const;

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

/*
 * The planet of the 'planet' backdrop: low on the right, where the props hang above it and the
 * cast stand to its left, so each reads as its own thing (T-1959). It is whole, because a wide
 * window's side bars are sky-coloured and a planet cut by the frame would look sliced. It is near
 * enough that the stars, on their shell further out, cannot show through it.
 */
const PLANET_CENTRE = [17.6, -3.8, -30.4] as const;
const PLANET_RADIUS = 5.85;
/** The stage camera stands at (0, 0, EYE_Z), looking along -z. */
const EYE_Z = 8;
/** How far in front of the camera the planet's centre is. */
const PLANET_DEPTH = EYE_Z - PLANET_CENTRE[2];
/** The camera looks down on it, so the north pole leans away: ice seen edge-on is a white line. */
const PLANET_TILT = -0.35;

/** Where the flat pictures of the sky stand, and a Sun's orbit bands just in front of them. */
const BILLBOARD_Z = -46;
const ORBIT_Z = -44;
/** A Sun is further back than its bands, so it moves out by this to stay at their centre on screen. */
const SUN_OUT = (EYE_Z - BILLBOARD_Z) / (EYE_Z - ORBIT_Z);
/** The width of the halo behind a Sun, as a share of the width of its picture. */
const HALO_SHARE = 15 / 16;

/** One orbit band: radius, colour, radians per second and opacity. */
type Orbit = readonly [number, number, number, number];

const STAR_SYSTEM_ORBITS: readonly Orbit[] = [
  [14.3, 0x9ec5ff, 0.05, 0.55],
  [20.4, 0xc8b8ff, -0.035, 0.55],
  [27.3, 0xffe2a8, 0.025, 0.55],
];

/*
 * The 'sun-aside' Sun, at ORBIT_Z: up and to the right, clear of the character in the middle, the
 * Menu button and the caption box. The third band runs through Earth where it hangs in a wide
 * window, above the middle, and the fourth through where it stands in a small one, on the left.
 */
const SUN_ASIDE = [21, 6.3] as const;
const SUN_ASIDE_ORBITS: readonly Orbit[] = [
  [10, 0xc8b8ff, 0.06, 0.4],
  [18, 0xffe2a8, -0.045, 0.4],
  [27.6, 0x9ec5ff, 0.03, 0.8],
  [36.3, 0xc8b8ff, -0.02, 0.4],
];

/** A round thing as the stage camera sees it, measured on the z = 0 plane. */
export interface Disc {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

/** A ball looks this much further from the middle than its centre alone would. */
const PLANET_OUT =
  (EYE_Z * PLANET_DEPTH) / (PLANET_DEPTH * PLANET_DEPTH - PLANET_RADIUS * PLANET_RADIUS);

/** Where the planet usually shows. */
export const PLANET_DISC: Disc = {
  x: PLANET_CENTRE[0] * PLANET_OUT,
  y: PLANET_CENTRE[1] * PLANET_OUT,
  r: (EYE_Z * PLANET_RADIUS) / Math.sqrt(PLANET_DEPTH * PLANET_DEPTH - PLANET_RADIUS ** 2),
};

/**
 * Poses the planet's holder (the ball first, then its rim of air) with the ball's centre at
 * `x`, `y` and its usual depth; `size` is a share of the usual size. Far from the middle of the
 * view a ball projects as an egg. So the holder faces the camera, x pointing away from the
 * middle, and is narrowed by the cosine of that angle.
 */
function posePlanet(
  three: ThreeModule,
  globe: THREE.Object3D,
  x: number,
  y: number,
  size: number,
): void {
  const centre = new three.Vector3(x, y, PLANET_CENTRE[2]);
  const eye = new three.Vector3(0, 0, EYE_Z);
  const sight = centre.clone().sub(eye).normalize();
  const outward = new three.Vector3(x, y, 0);
  outward.addScaledVector(sight, -outward.dot(sight)).normalize();
  const back = sight.clone().negate();
  const up = back.clone().cross(outward);
  globe.position.copy(centre);
  globe.quaternion.setFromRotationMatrix(new three.Matrix4().makeBasis(outward, up, back));
  globe.scale.set(-sight.z * size, size, size); // the camera looks along -z
  const [sphere, air] = globe.children as [THREE.Object3D, THREE.Object3D];
  // The surface is not turned with its holder, so its baked light still comes from the upper left.
  const tilt = new three.Quaternion().setFromAxisAngle(new three.Vector3(1, 0, 0), PLANET_TILT);
  sphere.quaternion.copy(globe.quaternion).invert().multiply(tilt);
  // The rim of air sits just behind, on the same line of sight, its lit side upper left.
  air.position.z = -0.05 * centre.distanceTo(eye);
  air.rotation.z = -Math.atan2(outward.y, outward.x);
}

/**
 * Moves the planet of a 'planet' backdrop to show as `disc`, or back to its usual place with
 * none. The stars stay. Any other backdrop is left alone.
 */
export function placePlanet(three: ThreeModule, backdrop: THREE.Object3D, disc?: Disc): void {
  const globe = backdrop.getObjectByName('planet');
  if (!globe) return;
  if (!disc) return posePlanet(three, globe, PLANET_CENTRE[0], PLANET_CENTRE[1], 1);
  // The radius and centre that show as the disc: the two sums above, the other way round.
  const radius = (disc.r * PLANET_DEPTH) / Math.hypot(EYE_Z, disc.r);
  const out = (EYE_Z * PLANET_DEPTH) / (PLANET_DEPTH * PLANET_DEPTH - radius * radius);
  posePlanet(three, globe, disc.x / out, disc.y / out, radius / PLANET_RADIUS);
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
  mesh.position.set(x, y, BILLBOARD_Z);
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
  const sizes = new Float32Array(STAR_COUNT);
  let next = 0;
  for (const { count, size } of STAR_MIX) sizes.fill(size, next, (next += count));
  return starPoints(three, id, starPositions(id, STAR_COUNT), starColors(id, STAR_COUNT), sizes);
}

/** Round stars at the places, tinted by the id, each with its own colour and point size. */
function starPoints(
  three: ThreeModule,
  id: string,
  positions: Float32Array,
  colors: Float32Array,
  sizes: Float32Array,
): THREE.Points {
  const hue = (hashId(id) % 360) / 360;
  const geometry = new three.BufferGeometry();
  geometry.setAttribute('position', new three.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new three.BufferAttribute(colors, 3));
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

/*
 * The 'woodland' backdrop (T-2120): soft hills, ferns and low plants at dusk, round Molly's home.
 * It is drawn as flat shapes and not as one picture, so it stays sharp. Places are given in the
 * pixels of a 1280x720 picture. The far ridge is high enough that the feet of the cast and props
 * are on the ground however far the stage lifts them for a tall text panel.
 */
/** Half the height the stage camera sees, per unit of distance (its fov is 40 degrees). */
const VIEW = Math.tan((20 * Math.PI) / 180);
const SKY_Z = -47;
/** The farthest ridge; each nearer one stands HILL_STEP in front of the one behind. */
const HILL_Z = -46.6;
const HILL_STEP = 0.2;
/** Towards the sides the ground sinks this far into the dusk, so it never looks sliced. */
const EDGE_DUSK = 0.6;
const DUSK = [11, 14, 42] as const;
const WOODLAND_STARS = 18;
const SPRIGS = 22;

type Rgb = readonly [number, number, number];

interface Hills {
  /** Where the ground lies between the hills, down from the top of the picture. */
  readonly base: number;
  /** Each hill: where its top is across, how far it rises and how wide it is. */
  readonly tops: readonly (readonly [number, number, number])[];
  /** The crest, which catches the last light, the slope under it and the ground low down. */
  readonly shades: readonly [Rgb, Rgb, Rgb];
}

/** Far to near. The oak of ch08.home stands on the middle hill of the second ridge. */
const HILLS: readonly Hills[] = [
  {
    base: 264,
    tops: [
      [-250, 60, 220],
      [90, 68, 170],
      [430, 40, 140],
      [990, 78, 190],
      [1340, 60, 200],
    ],
    shades: [
      [132, 104, 150],
      [48, 36, 78],
      [36, 30, 68],
    ],
  },
  {
    base: 318,
    tops: [
      [-300, 60, 260],
      [110, 66, 200],
      [640, 62, 180],
      [1210, 74, 190],
      [1600, 60, 260],
    ],
    shades: [
      [96, 142, 138],
      [22, 44, 68],
      [19, 36, 60],
    ],
  },
  {
    base: 438,
    tops: [
      [-200, 50, 200],
      [200, 40, 230],
      [990, 62, 220],
      [1500, 50, 200],
    ],
    shades: [
      [82, 138, 112],
      [19, 46, 50],
      [16, 37, 46],
    ],
  },
  {
    base: 604,
    tops: [
      [40, 96, 210],
      [1250, 110, 220],
    ],
    shades: [
      [56, 110, 92],
      [22, 48, 38],
      [14, 32, 40],
    ],
  },
];

/** How far down the picture the ridge runs at `x`. */
function ridge({ base, tops }: Hills, x: number): number {
  return tops.reduce((y, [at, rise, wide]) => y - rise * bell(x - at, wide), base);
}

/** Flat coloured shapes gathered into one mesh. Corners go round anticlockwise, to face us. */
function sketch(three: ThreeModule) {
  const positions: number[] = [];
  const colours: number[] = [];
  const tint = new three.Color();

  const point = (x: number, y: number, z: number, rgb: Rgb): void => {
    const half = (EYE_Z - z) * VIEW;
    positions.push((((x / 640 - 1) * 16) / 9) * half, (1 - y / 360) * half, z);
    const k = EDGE_DUSK * smoothstep(430, 670, Math.abs(x - 640));
    const [r, g, b] = rgb.map((c, i) => (c + (DUSK[i]! - c) * k) / 255) as [number, number, number];
    tint.setRGB(r, g, b, three.SRGBColorSpace);
    colours.push(tint.r, tint.g, tint.b);
  };

  /** An oval of half sizes (rx, ry), turned anticlockwise by `turn`; half a `sweep` is a dome. */
  const oval = (
    x: number,
    y: number,
    rx: number,
    ry: number,
    z: number,
    rgb: Rgb,
    turn = 0,
    sweep = TAU,
  ): void => {
    const sides = 16;
    const rim = (i: number): [number, number] => {
      const dx = rx * Math.cos((i / sides) * sweep);
      const dy = ry * Math.sin((i / sides) * sweep);
      return [
        x + dx * Math.cos(turn) - dy * Math.sin(turn),
        y - dx * Math.sin(turn) - dy * Math.cos(turn),
      ];
    };
    for (let i = 0; i < sides; i++) {
      point(x, y, z, rgb);
      point(...rim(i), z, rgb);
      point(...rim(i + 1), z, rgb);
    }
  };

  const mesh = (name: string, material: THREE.Material): THREE.Mesh => {
    const geometry = new three.BufferGeometry();
    geometry.setAttribute('position', new three.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new three.Float32BufferAttribute(colours, 3));
    const made = new three.Mesh(geometry, material);
    made.name = name;
    return made;
  };

  return { point, oval, mesh };
}

type Sketch = ReturnType<typeof sketch>;

/** One ridge and all the ground below it, to well past the sides and the bottom of the picture. */
function addRidge(
  three: ThreeModule,
  group: THREE.Group,
  hills: Hills,
  z: number,
  material: THREE.Material,
): void {
  const { point, mesh } = sketch(three);
  const [crest, slope, low] = hills.shades;
  const rows = (x: number): readonly (readonly [number, Rgb])[] => {
    const top = ridge(hills, x);
    return [
      [top, crest],
      [top + 7, slope],
      [top + 170, low],
      [1100, low],
    ];
  };
  for (let x = -640; x < 1920; x += 16) {
    const left = rows(x);
    const right = rows(x + 16);
    for (let i = 0; i + 1 < left.length; i++) {
      const [a, b] = [left[i]!, left[i + 1]!];
      const [c, d] = [right[i]!, right[i + 1]!];
      point(x, a[0], z, a[1]);
      point(x, b[0], z, b[1]);
      point(x + 16, d[0], z, d[1]);
      point(x, a[0], z, a[1]);
      point(x + 16, d[0], z, d[1]);
      point(x + 16, c[0], z, c[1]);
    }
  }
  group.add(mesh('ground', material));
}

/** A plant colour on these hills: `lift` of the way from the slope to the lit crest. */
function leaf({ shades: [crest, slope] }: Hills, lift: number): Rgb {
  return slope.map((c, i) => c + (crest[i]! - c) * lift) as unknown as Rgb;
}

/** A fern frond from (x, y): it sets off at `turn` (0 is right) and droops towards its tip. */
function frond(
  { oval }: Sketch,
  x: number,
  y: number,
  turn: number,
  length: number,
  z: number,
  rgb: Rgb,
  leaflets = 8,
): void {
  const along = (t: number): [number, number] => [
    x + Math.cos(turn) * length * t,
    y - Math.sin(turn) * length * t + 0.5 * length * Math.abs(Math.cos(turn)) * t * t,
  ];
  for (let i = 0; i <= leaflets; i++) {
    const t = i / (leaflets + 1);
    const [px, py] = along(t);
    const [qx, qy] = along(t + 1 / (leaflets + 1));
    const heading = Math.atan2(py - qy, qx - px);
    const step = Math.hypot(qx - px, qy - py);
    oval((px + qx) / 2, (py + qy) / 2, step * 0.62, length * 0.022 * (1.4 - t), z, rgb, heading);
    if (i === 0) continue;
    const size = length * 0.14 * (1 - 0.6 * t);
    for (const side of [1, -1]) {
      const out = heading + side;
      const cx = px + Math.cos(out) * size * 0.85;
      const cy = py - Math.sin(out) * size * 0.85;
      oval(cx, cy, size, size * 0.42, z, rgb, out);
    }
  }
}

/** A clump of fronds `size` long, growing from (x, y). */
function fern(pen: Sketch, x: number, y: number, size: number, z: number, rgb: Rgb): void {
  const lit = rgb.map((c) => c + 20) as unknown as Rgb;
  const fronds = [
    [2.75, 0.8],
    [2.2, 1],
    [0.95, 1],
    [0.4, 0.82],
    [1.75, 0.92],
    [1.3, 0.8],
  ] as const;
  fronds.forEach(([turn, share], i) => {
    frond(pen, x, y, turn, size * share, z + i * 0.004, i < 4 ? rgb : lit);
  });
}

/** A leafy bush `r` across its middle mound, flat underneath, standing on the line y. */
function shrub({ oval }: Sketch, x: number, y: number, r: number, z: number, rgb: Rgb): void {
  const lit = rgb.map((c) => c + 18) as unknown as Rgb;
  oval(x - r, y, r * 0.8, r * 0.75, z, rgb, 0, Math.PI);
  oval(x + r * 0.95, y, r * 0.75, r * 0.65, z, rgb, 0, Math.PI);
  oval(x, y, r, r * 1.2, z + 0.004, rgb, 0, Math.PI);
  // Leaves standing out round the top, so that it is not taken for a cloud.
  for (const turn of [0.5, 1.05, 1.6, 2.15, 2.7])
    oval(x + Math.cos(turn) * r, y - Math.sin(turn) * r * 1.2, r * 0.38, r * 0.17, z, rgb, turn);
  for (const [dx, dy, turn] of [
    [-0.45, 0.65, 2.3],
    [0.15, 0.85, 1.2],
    [0.5, 0.4, 0.6],
  ] as const)
    oval(x + dx * r, y - dy * r, r * 0.34, r * 0.15, z + 0.008, lit, turn);
}

/** Ferns: across, down, frond length and the ridge they grow on. */
const FERNS = [
  [36, 566, 124, 3],
  [1238, 560, 138, 3],
  [150, 640, 90, 3],
  [1110, 648, 98, 3],
  [1130, 452, 70, 2],
  [62, 430, 58, 2],
] as const;

/** Bushes: across, size and the ridge whose crest they stand on. */
const SHRUBS = [
  [52, 14, 0],
  [1046, 12, 0],
  [78, 22, 1],
  [196, 15, 1],
  [1118, 17, 1],
  [1190, 24, 1],
  [456, 12, 1],
  [868, 15, 1],
  [1040, 24, 2],
  [30, 28, 2],
] as const;

function addWoodland(three: ThreeModule, group: THREE.Group, seed: number): void {
  const sky = new three.Mesh(
    new three.PlaneGeometry(80, 2 * (EYE_Z - SKY_Z) * VIEW),
    new three.MeshBasicMaterial({ map: dataTexture(three, duskSkyPixels(384, 216), 384, 216) }),
  );
  sky.position.z = SKY_Z;
  group.add(sky);

  // A few stars, high up where the evening is darkest.
  const rand = rng(seed);
  const z = SKY_Z + 0.2;
  const half = (EYE_Z - z) * VIEW;
  const places = new Float32Array(WOODLAND_STARS * 3);
  const colours = new Float32Array(WOODLAND_STARS * 3);
  const sizes = new Float32Array(WOODLAND_STARS);
  for (let i = 0; i < WOODLAND_STARS; i++) {
    // One in each slice across, so they never bunch up.
    const x = ((i + rand()) / WOODLAND_STARS) * 1280;
    const y = 18 + rand() * 120;
    places.set([(((x / 640 - 1) * 16) / 9) * half, (1 - y / 360) * half, z], i * 3);
    colours.fill(0.45 + 0.55 * rand(), i * 3, i * 3 + 3);
    sizes[i] = i % 5 === 2 ? 1.9 : 0.9 + 0.3 * rand();
  }
  const stars = starPoints(three, 'woodland', places, colours, sizes);
  group.add(stars);

  const material = new three.MeshBasicMaterial({ vertexColors: true });
  HILLS.forEach((hills, i) => addRidge(three, group, hills, HILL_Z + i * HILL_STEP, material));

  // Everything that grows stands just in front of its own ridge and behind the next.
  const plants = sketch(three);
  for (const [x, y, size, on] of FERNS)
    fern(plants, x, y, size, HILL_Z + on * HILL_STEP + 0.05, leaf(HILLS[on]!, 0.45));
  for (const [x, r, on] of SHRUBS) {
    // The lowest crest under it, so that neither end hangs in the air on a slope.
    const y = Math.max(...[-r, 0, r].map((dx) => ridge(HILLS[on]!, x + dx))) + 4;
    shrub(plants, x, y, r, HILL_Z + on * HILL_STEP + 0.05, leaf(HILLS[on]!, 0.1));
  }
  // Tiny fern sprigs over the ground, two curled fronds each, smaller further off. Their
  // leaflets are few and apart, so that they are not blobs, and no blade stands up like grass.
  for (let i = 0; i < SPRIGS; i++) {
    const on = 1 + (i % 3);
    const x = ((i + rand()) / SPRIGS) * 1360 - 40;
    const y = ridge(HILLS[on]!, x) + 30 + rand() * 90;
    const size = 22 + on * 7;
    const at = HILL_Z + on * HILL_STEP + 0.05;
    frond(plants, x, y, 2.3, size, at, leaf(HILLS[on]!, 0.4), 5);
    frond(plants, x, y, 0.75, size * 0.85, at, leaf(HILLS[on]!, 0.4), 5);
  }
  group.add(plants.mesh('plants', material));
}

/**
 * A backdrop for the id: a starfield (but not inside a star, where there is no sky, nor in the
 * evening of 'woodland', which has its own), plus a dedicated look for the ids in BACKDROP_IDS.
 * Textures are at most 512 px, smoothly filtered,
 * and owned by the materials, so the stage's resource collection frees them. The group's
 * `userData.update(elapsedSeconds)` applies a slow fade (held at full brightness when its second
 * argument, reducedMotion, is true); the stage may call it, and without it the look is simply
 * static.
 */
export function buildBackdrop(three: ThreeModule, id: string): THREE.Object3D {
  const group = new three.Group();
  // Inside a star there is no sky; the evening has its own few stars, above its hills.
  if (id !== 'star-core' && id !== 'woodland') group.add(starfield(three, id));

  const seed = hashId(id);
  const fading: { material: THREE.Material & { opacity: number }; base: number; period: number }[] =
    [];
  const fade = (m: THREE.MeshBasicMaterial, period: number): void => {
    fading.push({ material: m, base: m.opacity, period });
  };

  const rings: { mesh: THREE.Mesh; speed: number }[] = [];
  let web: { group: THREE.Group; speed: number } | undefined;

  /**
   * A solid Sun whose orbit bands are centred on (x, y). Faded, it would mix with the sky into a
   * muddy grey, so a halo behind it breathes instead: made first, so drawn first at the same
   * depth. The stars are drawn before both, so none sits on its face.
   */
  const sunAndOrbits = (x: number, y: number, size: number, orbits: readonly Orbit[]): void => {
    const [across, down] = [x * SUN_OUT, y * SUN_OUT];
    const halo = roundTexture(three, glowPixels(128, [255, 176, 82]));
    fade(addBillboard(three, group, halo, across, down, size * HALO_SHARE, 0.45), 8);
    const map = roundTexture(three, sunPixels(seed, 256));
    addBillboard(three, group, map, across, down, size, 1);
    group.getObjectByName('stars')!.renderOrder = -1;
    for (const [radius, color, speed, opacity] of orbits) {
      const mesh = new three.Mesh(
        softRing(three, radius, 0.85, 160),
        softMaterial(three, color, opacity),
      );
      mesh.position.set(x, y, ORBIT_Z);
      mesh.rotation.x = -1.1;
      group.add(mesh);
      rings.push({ mesh, speed });
    }
  };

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
    // The camera's direction from the ball, as its tilted surface sees it, for the baked light.
    const tilt = new three.Quaternion().setFromAxisAngle(new three.Vector3(1, 0, 0), PLANET_TILT);
    const toEye = new three.Vector3(0, 0, EYE_Z)
      .sub(new three.Vector3(...PLANET_CENTRE))
      .applyQuaternion(tilt.invert())
      .toArray();
    const tex = dataTexture(three, litPlanetPixels(seed, 512, 256, toEye), 512, 256);
    tex.wrapS = three.RepeatWrapping;
    tex.anisotropy = 4;
    const globe = new three.Group();
    globe.name = 'planet';
    group.add(globe);
    const sphere = new three.Mesh(
      new three.SphereGeometry(PLANET_RADIUS, 96, 64),
      new three.MeshBasicMaterial({ map: tex }),
    );
    globe.add(sphere);
    const reach = 1.3;
    const edge = PLANET_RADIUS * 2 * reach * 1.05;
    const air = new three.Mesh(
      new three.PlaneGeometry(edge, edge),
      new three.MeshBasicMaterial({
        map: roundTexture(three, airPixels(256, reach)),
        transparent: true,
        depthWrite: false,
      }),
    );
    globe.add(air);
    placePlanet(three, group);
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
    // Solid gas, bigger than the view, so there is no edge and no sky; then the breathing heart.
    const gas = new three.Mesh(
      new three.PlaneGeometry(80, 45),
      new three.MeshBasicMaterial({
        map: dataTexture(three, starCorePixels(seed, 384, 216), 384, 216),
      }),
    );
    gas.position.z = -47;
    group.add(gas);
    const heart = roundTexture(three, glowPixels(128, [222, 238, 255]));
    fade(addBillboard(three, group, heart, 0, 45 * STAR_HEART_Y, 30, 0.45, 22), 8);
  } else if (id === 'star-system') {
    sunAndOrbits(0, 0, 26, STAR_SYSTEM_ORBITS);
  } else if (id === 'sun-aside') {
    sunAndOrbits(...SUN_ASIDE, 32, SUN_ASIDE_ORBITS);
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
  } else if (id === 'woodland') {
    addWoodland(three, group, seed);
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
