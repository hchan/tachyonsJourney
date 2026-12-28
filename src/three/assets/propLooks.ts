/**
 * Procedural story props (T-0632, reshaped by T-1939): a table from prop id to a toy-like
 * model and its two main colours. Unknown ids get a plain banded ball. Every call builds
 * fresh geometry and materials; nothing is cached, because the ArtSlot that receives the
 * object disposes them. No textures: colour is painted into a vertex attribute.
 *
 * The shading matches the cast (`cast/castMaterial.ts`): warm key light from upper left, one
 * soft shadow step, cool rim on the lower right. It ignores the scene lights.
 */
import type * as THREE from 'three';
import type { ThreeModule } from '../ThreeStage';

export type PropModel =
  | 'acorn'
  | 'earth'
  | 'string'
  | 'rock'
  | 'ring'
  | 'crystal'
  | 'white-dwarf'
  | 'banded-planet'
  | 'tree'
  | 'blackboard'
  | 'star'
  | 'box'
  | 'black-hole'
  | 'asteroid'
  | 'burrow'
  | 'ball';

export interface PropLook {
  readonly model: PropModel;
  /** Main colour. */
  readonly color: number;
  /** Second colour: cap, land, bands, chalk and so on. */
  readonly accent: number;
}

export const DEFAULT_PROP_LOOK: PropLook = { model: 'ball', color: 0x88aaff, accent: 0xffffff };

export const PROP_LOOKS: Readonly<Record<string, PropLook>> = {
  acorn: { model: 'acorn', color: 0xc98a45, accent: 0x7a4e28 },
  earth: { model: 'earth', color: 0x2f74dd, accent: 0x57b552 },
  'cosmic-string': { model: 'string', color: 0xffd04d, accent: 0xfff6cf },
  rock: { model: 'rock', color: 0x9a98a6, accent: 0x6d6a7c },
  ring: { model: 'ring', color: 0xf2bd45, accent: 0x8fe4ff },
  crystal: { model: 'crystal', color: 0x5fd3e0, accent: 0xd9fbff },
  'white-dwarf': { model: 'white-dwarf', color: 0xeef4ff, accent: 0xa9c4ff },
  'goldilocks-planet': { model: 'banded-planet', color: 0x2f8fd8, accent: 0x5fc47a },
  'acorn-tree': { model: 'tree', color: 0x55a83e, accent: 0x8a5a32 },
  blackboard: { model: 'blackboard', color: 0x2f5a48, accent: 0xf2f1e4 },
  'distant-star': { model: 'star', color: 0xffe27a, accent: 0xfff8d8 },
  box: { model: 'box', color: 0xc8914f, accent: 0xf0dca8 },
  'black-hole': { model: 'black-hole', color: 0x05040a, accent: 0xffb44d },
  asteroid: { model: 'asteroid', color: 0x9a7f68, accent: 0x66503f },
  burrow: { model: 'burrow', color: 0x62ad45, accent: 0xa4683a },
};

/** The look for a prop id, or the default when the id is not in the table. */
export function propLookFor(id: string): PropLook {
  return Object.hasOwn(PROP_LOOKS, id) ? PROP_LOOKS[id]! : DEFAULT_PROP_LOOK;
}

/** How far (radians) a flat prop rocks to each side instead of turning edge-on. */
export const PROP_SWAY = 0.35;

const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ materials */

const VERTEX_SHADER = /* glsl */ `
varying vec3 vColor3;
varying vec3 vNormalView;
varying vec3 vViewDir;
void main() {
#ifdef USE_COLOR
  vColor3 = color;
#else
  vColor3 = vec3(1.0);
#endif
  vNormalView = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vViewDir = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

const TOON_FRAGMENT_SHADER = /* glsl */ `
uniform float uShade;
uniform float uRim;
uniform float uShine;
varying vec3 vColor3;
varying vec3 vNormalView;
varying vec3 vViewDir;
void main() {
  vec3 n = normalize(vNormalView);
  vec3 key = normalize(vec3(-0.5, 0.6, 0.6));
  // One soft shadow step, shaded in output colour space like the cast.
  float shade = mix(1.0 - uShade, 1.0, smoothstep(-0.3, 0.5, dot(n, key)));
  vec3 col = linearToOutputTexel(vec4(vColor3, 1.0)).rgb * shade;
  float edge = pow(1.0 - clamp(dot(n, normalize(vViewDir)), 0.0, 1.0), 2.5);
  float away = smoothstep(-0.2, 0.7, dot(n.xy, vec2(0.6, -0.8)));
  col += vec3(0.55, 0.7, 1.0) * edge * away * uRim;
  // A soft round highlight for glossy toys (gold, crystal).
  vec3 h = normalize(key + normalize(vViewDir));
  col += vec3(1.0, 0.97, 0.88) * smoothstep(0.93, 0.99, dot(n, h)) * uShine;
  gl_FragColor = vec4(col, 1.0);
}
`;

const HALO_FRAGMENT_SHADER = /* glsl */ `
uniform float uStrength;
uniform float uPower;
uniform float uEdge;
varying vec3 vColor3;
varying vec3 vNormalView;
varying vec3 vViewDir;
void main() {
  float facing = abs(dot(normalize(vNormalView), normalize(vViewDir)));
  float a = uStrength * pow(clamp(facing / uEdge, 0.0, 1.0), uPower);
  gl_FragColor = vec4(linearToOutputTexel(vec4(vColor3, 1.0)).rgb, a);
}
`;

const DISC_VERTEX_SHADER = /* glsl */ `
attribute float alpha;
varying vec3 vColor3;
varying float vAlpha;
void main() {
  vColor3 = color;
  vAlpha = alpha;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const DISC_FRAGMENT_SHADER = /* glsl */ `
varying vec3 vColor3;
varying float vAlpha;
void main() {
  gl_FragColor = vec4(linearToOutputTexel(vec4(vColor3, 1.0)).rgb, vAlpha);
}
`;

interface ToonOptions {
  readonly shade?: number;
  readonly rim?: number;
  readonly shine?: number;
}

function toon(three: ThreeModule, o: ToonOptions = {}): THREE.ShaderMaterial {
  return new three.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: TOON_FRAGMENT_SHADER,
    vertexColors: true,
    uniforms: {
      uShade: { value: o.shade ?? 0.3 },
      uRim: { value: o.rim ?? 0.45 },
      uShine: { value: o.shine ?? 0 },
    },
  });
}

/** Solid mesh from painted parts: one geometry, one material. */
function solid(
  three: ThreeModule,
  parts: THREE.BufferGeometry[],
  options?: ToonOptions,
): THREE.Mesh {
  return new three.Mesh(merge(three, parts), toon(three, options));
}

/**
 * A soft glow: an additive shell of `geo`. `inner` is the radius of what it surrounds as a
 * share of the shell radius; the glow is brightest there and fades to nothing at the outside.
 * Only back faces are drawn, so the solid object inside stays untouched.
 */
function halo(
  three: ThreeModule,
  geo: THREE.BufferGeometry,
  color: number,
  strength: number,
  inner: number,
  power = 2,
): THREE.Mesh {
  const c = new three.Color(color);
  paint(three, geo, () => c);
  const mat = new three.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: HALO_FRAGMENT_SHADER,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: three.BackSide,
    blending: three.AdditiveBlending,
    uniforms: {
      uStrength: { value: strength },
      uPower: { value: power },
      uEdge: { value: Math.sqrt(1 - inner * inner) },
    },
  });
  return new three.Mesh(geo, mat);
}

/** Additive, see-through paint with an `alpha` vertex attribute. */
function sheer(three: ThreeModule, blending: THREE.Blending): THREE.ShaderMaterial {
  return new three.ShaderMaterial({
    vertexShader: DISC_VERTEX_SHADER,
    fragmentShader: DISC_FRAGMENT_SHADER,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: three.DoubleSide,
    blending,
  });
}

/**
 * A flat glow behind a flat prop: a soft additive spot of `radius` at each point, merged into
 * one mesh. Overlapping spots make a band of light that follows a line without folding.
 */
function glow(
  three: ThreeModule,
  points: readonly (readonly [number, number, number])[],
  radius: number,
  color: number,
  strength: number,
  segments: readonly [number, number] = [32, 8],
): THREE.Mesh {
  const spot = new three.RingGeometry(0, radius, ...segments);
  const from = spot.getAttribute('position');
  const index = spot.getIndex()!;
  const c = new three.Color(color);
  const position: number[] = [];
  const colors: number[] = [];
  const alpha: number[] = [];
  const faces: number[] = [];
  points.forEach(([px, py, pz], n) => {
    for (let i = 0; i < from.count; i++) {
      position.push(px + from.getX(i), py + from.getY(i), pz);
      colors.push(c.r, c.g, c.b);
      const out = Math.min(1, Math.hypot(from.getX(i), from.getY(i)) / radius);
      alpha.push(strength * (1 - out) ** 2);
    }
    for (let i = 0; i < index.count; i++) faces.push(n * from.count + index.getX(i));
  });
  spot.dispose();
  const geo = new three.BufferGeometry();
  geo.setAttribute('position', new three.Float32BufferAttribute(position, 3));
  geo.setAttribute('color', new three.Float32BufferAttribute(colors, 3));
  geo.setAttribute('alpha', new three.Float32BufferAttribute(alpha, 1));
  geo.setIndex(faces);
  return new three.Mesh(geo, sheer(three, three.AdditiveBlending));
}

/* ------------------------------------------------------------------ geometry */

type Paint = (x: number, y: number, z: number, i: number) => THREE.Color;

function paint<G extends THREE.BufferGeometry>(three: ThreeModule, geo: G, fn: Paint): G {
  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const c = fn(pos.getX(i), pos.getY(i), pos.getZ(i), i);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new three.BufferAttribute(colors, 3));
  return geo;
}

/** One flat colour. */
function tint<G extends THREE.BufferGeometry>(three: ThreeModule, geo: G, color: number): G {
  const c = new three.Color(color);
  return paint(three, geo, () => c);
}

/** `color` scaled towards white (k > 0) or black (k < 0). */
function shift(three: ThreeModule, color: number, k: number): number {
  return new three.Color(color).lerp(new three.Color(k > 0 ? 0xffffff : 0x000000), Math.abs(k))
    .getHex();
}

/** Joins painted parts into one geometry and disposes the parts. */
function merge(three: ThreeModule, parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const names = ['position', 'normal', 'color'] as const;
  const data: Record<(typeof names)[number], number[]> = { position: [], normal: [], color: [] };
  const index: number[] = [];
  let offset = 0;
  for (const part of parts) {
    const count = part.getAttribute('position').count;
    for (const name of names) {
      const attr = part.getAttribute(name);
      for (let i = 0; i < count; i++) data[name].push(attr.getX(i), attr.getY(i), attr.getZ(i));
    }
    const own = part.getIndex();
    if (own) for (let i = 0; i < own.count; i++) index.push(offset + own.getX(i));
    else for (let i = 0; i < count; i++) index.push(offset + i);
    offset += count;
    part.dispose();
  }
  const geo = new three.BufferGeometry();
  for (const name of names)
    geo.setAttribute(name, new three.Float32BufferAttribute(data[name], 3));
  geo.setIndex(index);
  return geo;
}

/** Flat facets (crystals and gems): every triangle gets its own normal. */
function faceted(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const flat = geo.toNonIndexed();
  geo.dispose();
  flat.computeVertexNormals();
  return flat;
}

const smooth = (lo: number, hi: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
};

function hash3(x: number, y: number, z: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth value noise in [0, 1]. */
function noise(x: number, y: number, z: number): number {
  const [x0, y0, z0] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [tx, ty, tz] = [smooth(0, 1, x - x0), smooth(0, 1, y - y0), smooth(0, 1, z - z0)];
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const edge = (dy: number, dz: number) =>
    mix(hash3(x0, y0 + dy, z0 + dz), hash3(x0 + 1, y0 + dy, z0 + dz), tx);
  return mix(mix(edge(0, 0), edge(1, 0), ty), mix(edge(0, 1), edge(1, 1), ty), tz);
}

/**
 * A closed surface given by a radius per direction, with smooth seam-free normals.
 * `scale` squashes or stretches it per axis.
 */
function lumpy(
  three: ThreeModule,
  radius: (d: THREE.Vector3) => number,
  scale: readonly [number, number, number] = [1, 1, 1],
  segments: readonly [number, number] = [48, 32],
): THREE.BufferGeometry {
  const geo = new three.SphereGeometry(1, segments[0], segments[1]);
  const pos = geo.getAttribute('position');
  const nor = geo.getAttribute('normal');
  const at = (d: THREE.Vector3) => d.clone().multiplyScalar(radius(d));
  for (let i = 0; i < pos.count; i++) {
    const d = new three.Vector3().fromBufferAttribute(pos, i).normalize();
    const helper = new three.Vector3(Math.abs(d.y) < 0.9 ? 0 : 1, Math.abs(d.y) < 0.9 ? 1 : 0, 0);
    const u = helper.cross(d).normalize();
    const v = d.clone().cross(u);
    const p = at(d);
    const pu = at(d.clone().addScaledVector(u, 0.04).normalize()).sub(p);
    const pv = at(d.clone().addScaledVector(v, 0.04).normalize()).sub(p);
    const n = pu.cross(pv).normalize();
    if (n.dot(d) < 0) n.negate();
    pos.setXYZ(i, p.x, p.y, p.z);
    nor.setXYZ(i, n.x, n.y, n.z);
  }
  return geo.scale(...scale);
}

/** A box with rounded edges and corners. */
function roundedBox(
  three: ThreeModule,
  w: number,
  h: number,
  d: number,
  r: number,
): THREE.BufferGeometry {
  const geo = new three.BoxGeometry(w, h, d, 14, 14, 14);
  const pos = geo.getAttribute('position');
  const nor = geo.getAttribute('normal');
  const half = new three.Vector3(w / 2 - r, h / 2 - r, d / 2 - r);
  const p = new three.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    const core = p.clone().clamp(half.clone().negate(), half);
    const n = p.clone().sub(core).normalize();
    p.copy(core).addScaledVector(n, r);
    pos.setXYZ(i, p.x, p.y, p.z);
    nor.setXYZ(i, n.x, n.y, n.z);
  }
  return geo;
}

/** A turned shape from [radius, height] pairs listed from bottom to top. */
function lathe(
  three: ThreeModule,
  profile: readonly (readonly [number, number])[],
  segments = 48,
): THREE.BufferGeometry {
  return new three.LatheGeometry(
    profile.map(([x, y]) => new three.Vector2(x, y)),
    segments,
  );
}

/** A lathe through a smooth curve along the profile points, so the outline has no corners. */
function roundLathe(
  three: ThreeModule,
  profile: readonly (readonly [number, number])[],
): THREE.BufferGeometry {
  const curve = new three.SplineCurve(profile.map(([x, y]) => new three.Vector2(x, y)));
  return lathe(
    three,
    curve.getPoints(40).map((p) => [Math.max(0, p.x), p.y] as const),
  );
}

/** A round stroke from a to b with round ends, in one colour. */
function stroke(
  three: ThreeModule,
  points: readonly (readonly [number, number, number])[],
  radius: number,
  color: number,
  closed = false,
): THREE.BufferGeometry[] {
  const v = points.map((p) => new three.Vector3(...p));
  const curve = new three.CatmullRomCurve3(v, closed, 'catmullrom', 0.5);
  const tube = new three.TubeGeometry(curve, points.length * 8, radius, 8, closed);
  const ends = closed ? [] : [v[0]!, v[v.length - 1]!];
  return [
    tint(three, tube, color),
    ...ends.map((e) =>
      tint(three, new three.SphereGeometry(radius, 8, 6).translate(e.x, e.y, e.z), color),
    ),
  ];
}

/* ------------------------------------------------------------------ models */

type Builder = (three: ThreeModule, s: number, look: PropLook) => THREE.Object3D[];

/** A nut with a scaly cap, about 1.7 `s` tall, centred on the origin. */
function acornParts(three: ThreeModule, s: number, look: PropLook): THREE.BufferGeometry[] {
  const nut = roundLathe(three, [
    [0, -0.92 * s],
    [0.08 * s, -0.86 * s],
    [0.34 * s, -0.68 * s],
    [0.56 * s, -0.36 * s],
    [0.64 * s, 0],
    [0.6 * s, 0.28 * s],
    [0.4 * s, 0.42 * s],
    [0, 0.46 * s],
  ]);
  const skin = new three.Color(look.color);
  const light = new three.Color(shift(three, look.color, 0.3));
  // A pale shine stripe down the front left, like a polished nut.
  paint(three, nut, (x, y, z) =>
    z > 0 && Math.hypot((x + 0.3 * s) / (0.11 * s), (y + 0.2 * s) / (0.34 * s)) < 1 ? light : skin,
  );

  const capRim = 0.74 * s;
  const cap = roundLathe(three, [
    [0, 0.12 * s],
    [0.62 * s, 0.1 * s],
    [capRim, 0.18 * s],
    [0.72 * s, 0.34 * s],
    [0.56 * s, 0.56 * s],
    [0.3 * s, 0.7 * s],
    [0, 0.74 * s],
  ]);
  const parts = [nut, tint(three, cap, look.accent)];
  const scale = new three.Color(look.accent).lerp(new three.Color(look.color), 0.35).getHex();
  const rows: readonly (readonly [number, number, number])[] = [
    [0.7, 0.23, 22],
    [0.65, 0.4, 20],
    [0.5, 0.57, 15],
    [0.27, 0.69, 8],
  ];
  rows.forEach(([r, y, count], row) => {
    for (let i = 0; i < count; i++) {
      const a = ((i + (row % 2) / 2) / count) * TAU;
      const bump = new three.SphereGeometry(0.085 * s, 12, 8).translate(
        Math.sin(a) * r * s,
        y * s,
        Math.cos(a) * r * s,
      );
      parts.push(tint(three, bump, scale));
    }
  });
  parts.push(
    ...stroke(
      three,
      [
        [0, 0.7 * s, 0],
        [0.03 * s, 0.9 * s, 0],
        [0.16 * s, 1.04 * s, 0],
      ],
      0.09 * s,
      look.accent,
    ),
  );
  return parts;
}

const acorn: Builder = (three, s, look) => {
  // Small enough to carry, and low in its space so that it rests near the cast's feet.
  const geos = acornParts(three, s * 0.52, look);
  for (const g of geos) g.rotateZ(-0.3).translate(0, -0.33 * s, 0);
  return [solid(three, geos)];
};

const tree: Builder = (three, s, look) => {
  const bark = roundLathe(three, [
    [0, -1.22 * s],
    [0.46 * s, -1.2 * s],
    [0.26 * s, -1.04 * s],
    [0.19 * s, -0.7 * s],
    [0.2 * s, -0.2 * s],
    [0.28 * s, 0.1 * s],
    [0, 0.2 * s],
  ]);
  const parts = [tint(three, bark, look.accent)];
  parts.push(
    ...stroke(
      three,
      [
        [0, -0.55 * s, 0],
        [0.26 * s, -0.3 * s, 0.05 * s],
        [0.52 * s, -0.05 * s, 0.05 * s],
      ],
      0.09 * s,
      look.accent,
    ),
  );
  // Round leafy clumps: [x, y, z, radius]. Upper clumps are lighter.
  const clumps: readonly (readonly [number, number, number, number])[] = [
    [0, 0.42, 0, 0.72],
    [-0.62, 0.2, 0.08, 0.46],
    [0.64, 0.24, -0.05, 0.48],
    [-0.4, 0.72, -0.1, 0.46],
    [0.38, 0.76, 0.1, 0.46],
    [0, 0.96, -0.04, 0.42],
    [0.08, 0.12, 0.5, 0.42],
    [-0.1, 0.16, -0.5, 0.44],
  ];
  for (const [x, y, z, r] of clumps) {
    const leaf = lumpy(
      three,
      (d) => r * s * (1 + 0.08 * (noise(d.x * 3 + x * 5, d.y * 3, d.z * 3) - 0.5) * 2),
      [1, 0.92, 1],
      [48, 32],
    ).translate(x * s, y * s, z * s);
    const c = shift(three, look.color, y > 0.6 ? 0.06 : y > 0.3 ? -0.04 : -0.16);
    parts.push(tint(three, leaf, c));
  }
  // Little acorns hanging all round the crown.
  const nuts: readonly (readonly [number, number, number])[] = [
    [-0.55, 0.14, 0.52],
    [0.5, 0.5, 0.62],
    [0.56, -0.04, 0.38],
    [-0.14, 0.66, 0.73],
    [-0.9, 0.34, -0.3],
    [0.92, 0.32, -0.34],
    [0.1, 0.3, -0.95],
  ];
  // A grassy mound holds the roots, so the tree does not float.
  const mound = roundLathe(three, [
    [0, -1.4 * s],
    [0.6 * s, -1.38 * s],
    [0.82 * s, -1.27 * s],
    [0.72 * s, -1.1 * s],
    [0.45 * s, -0.95 * s],
    [0, -0.88 * s],
  ]);
  const low = new three.Color(shift(three, look.color, -0.16));
  const high = new three.Color(shift(three, look.color, 0.06));
  paint(three, mound, (_x, y) => low.clone().lerp(high, smooth(-1.36 * s, -0.95 * s, y)));
  parts.push(mound);
  for (const [x, y, z, r] of [
    [-0.58, -1.12, 0.4, 0.15],
    [0.42, -1.04, 0.44, 0.11],
    [0.68, -1.15, 0.2, 0.13],
  ] as const) {
    const tuft = new three.SphereGeometry(r * s, 16, 12).scale(1, 0.75, 1);
    parts.push(tint(three, tuft.translate(x * s, y * s, z * s), look.color));
  }
  const nutLook = PROP_LOOKS.acorn!;
  for (const [x, y, z] of nuts) {
    const nut = new three.SphereGeometry(0.13 * s, 16, 12).scale(1, 1.25, 1);
    nut.translate(x * s, y * s, z * s);
    parts.push(tint(three, nut, nutLook.color));
    const cap = new three.SphereGeometry(0.15 * s, 16, 8, 0, TAU, 0, Math.PI / 2);
    cap.translate(x * s, (y + 0.05) * s, z * s);
    parts.push(tint(three, cap, nutLook.accent));
  }
  return [solid(three, parts)];
};

/** Unit direction for a latitude and longitude in degrees; longitude 0 faces the camera. */
function direction(lat: number, lon: number): [number, number, number] {
  const [a, b] = [(lat * Math.PI) / 180, (lon * Math.PI) / 180];
  return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)];
}

/** Stylised continents as round patches: [latitude, longitude, radius] in degrees. */
const LAND: readonly (readonly [number, number, number])[] = [
  // North America and Greenland.
  [50, -102, 22], [62, -115, 17], [39, -92, 14], [23, -102, 9], [64, -150, 11], [14, -88, 6],
  [73, -40, 11],
  // South America.
  [-3, -62, 16], [-10, -48, 12], [-22, -60, 13], [-37, -66, 8], [-50, -71, 5],
  // Africa.
  [20, 2, 17], [19, 20, 18], [6, 18, 16], [6, -6, 11], [6, 40, 9], [-10, 25, 14], [-25, 25, 10],
  // Europe and Asia.
  [49, 9, 11], [40, -4, 6], [57, 36, 15], [56, 78, 25], [56, 112, 22], [38, 92, 18],
  [32, 52, 12], [21, 79, 10], [63, 145, 15], [28, 110, 13], [23, 47, 9],
  // Australia.
  [-25, 134, 15],
];

const earth: Builder = (three, s, look) => {
  const r = 1.1 * s;
  const sea = new three.Color(look.color);
  const green = new three.Color(look.accent);
  const sand = new three.Color(0xd8bd73);
  const white = new three.Color(0xf4f8ff);
  const land = LAND.map(([lat, lon, size]) => ({
    at: new three.Vector3(...direction(lat, lon)),
    size: (size * Math.PI) / 180,
  }));
  const deserts = [direction(22, 12), direction(24, 48), direction(-25, 134)].map(
    (d) => new three.Vector3(...d),
  );
  const geo = new three.SphereGeometry(r, 128, 96);
  const d = new three.Vector3();
  paint(three, geo, (x, y, z) => {
    d.set(x, y, z).normalize();
    const rough = (noise(d.x * 7, d.y * 7, d.z * 7) - 0.5) * 0.14;
    let inside = -1;
    for (const l of land) inside = Math.max(inside, l.size - l.at.angleTo(d) + rough);
    const c = sea.clone().lerp(green, smooth(-0.012, 0.012, inside));
    if (inside > 0) {
      const dry = Math.max(...deserts.map((p) => 0.22 - p.angleTo(d) + rough));
      c.lerp(sand, smooth(-0.03, 0.05, dry));
    }
    // Ice at both poles, then a few soft clouds.
    c.lerp(white, smooth(0.93, 0.95, Math.abs(d.y) + rough * 0.3));
    const cloud = noise(d.x * 3 + 9, d.y * 5.5, d.z * 3);
    return c.lerp(white, 0.6 * smooth(0.64, 0.86, cloud));
  });
  return [
    solid(three, [geo], { shade: 0.4, rim: 0.35 }),
    halo(three, new three.SphereGeometry(r * 1.14, 48, 32), 0x8fc8ff, 0.8, 1 / 1.14),
  ];
};

const bandedPlanet: Builder = (three, s, look) => {
  const r = 1.08 * s;
  const sea = new three.Color(look.color);
  const green = new three.Color(look.accent);
  const pale = new three.Color(0xd4f3e4);
  const deep = new three.Color(shift(three, look.color, -0.22));
  const geo = new three.SphereGeometry(r, 128, 96);
  paint(three, geo, (x, y, z) => {
    // Wavy soft bands from pole to pole.
    const wave =
      y / r + 0.07 * Math.sin((x / r) * 5 + (y / r) * 3) + 0.14 * (noise((x / r) * 3, (y / r) * 3, (z / r) * 3) - 0.5);
    const band = (at: number, half: number) => 1 - smooth(half - 0.025, half + 0.025, Math.abs(wave - at));
    const c = sea.clone();
    c.lerp(deep, band(-0.62, 0.11));
    c.lerp(green, Math.max(band(-0.2, 0.14), band(0.42, 0.12)));
    c.lerp(pale, Math.max(band(0.13, 0.05), band(0.88, 0.14), band(-0.92, 0.1)));
    return c;
  });
  geo.rotateZ(0.32);
  return [
    solid(three, [geo], { shade: 0.4, rim: 0.35 }),
    halo(three, new three.SphereGeometry(r * 1.14, 48, 32), 0x9ff0d8, 0.75, 1 / 1.14),
  ];
};

type Point = readonly [number, number, number];

/** A round thread along `curve`; `radius` gives its thickness from one end (0) to the other (1). */
function thread(
  three: ThreeModule,
  curve: THREE.Curve<THREE.Vector3>,
  radius: (t: number) => number,
  segments: number,
): THREE.BufferGeometry {
  const sides = 10;
  const geo = new three.TubeGeometry(curve, segments, 1, sides);
  const pos = geo.getAttribute('position');
  const p = new three.Vector3();
  for (let ring = 0; ring <= segments; ring++) {
    const centre = curve.getPointAt(ring / segments);
    const r = radius(ring / segments);
    for (let i = ring * (sides + 1); i < (ring + 1) * (sides + 1); i++) {
      p.fromBufferAttribute(pos, i).sub(centre).multiplyScalar(r).add(centre);
      pos.setXYZ(i, p.x, p.y, p.z);
    }
  }
  return geo;
}

/** The bright line of the cosmic string, from left to right. */
const STRING_LINE: readonly Point[] = [
  [-2.2, -0.3, 0], [-1.7, 0.04, 0.05], [-1.2, 0.14, 0], [-0.55, -0.14, 0], [0.4, -0.04, 0],
  [0.9, 0.22, 0], [1.45, 0.22, 0], [1.8, 0.3, -0.05], [2.2, 0.58, -0.1],
];

/**
 * The thin lines that join it, each drawn from its far end to where it meets another line. Three
 * meet the bright line at one spot.
 */
const STRING_BRANCHES: readonly (readonly Point[])[] = [
  [[-0.5, 1.15, -0.1], [-0.24, 0.82, 0], [-0.2, 0.46, 0], [0.14, 0.24, 0], [0.4, -0.04, 0]],
  [[1.3, 1.12, 0.1], [0.96, 0.82, 0.05], [0.9, 0.48, 0], [0.56, 0.26, 0], [0.4, -0.04, 0]],
  [[-0.2, -1.12, 0.1], [-0.04, -0.74, 0], [0.3, -0.48, 0], [0.4, -0.04, 0]],
  [[-1.95, 0.9, -0.1], [-1.6, 0.68, 0], [-1.5, 0.38, 0], [-1.2, 0.14, 0]],
  [[1.9, -0.72, 0.1], [1.54, -0.5, 0.05], [1.62, -0.12, 0], [1.45, 0.22, 0]],
  [[-1.6, 0.68, 0], [-1.08, 0.58, 0], [-0.68, 0.7, 0], [-0.2, 0.46, 0]],
  [[-0.04, -0.74, 0], [-0.46, -0.54, 0], [-0.55, -0.14, 0]],
  [[0.9, 0.48, 0], [1.3, 0.54, 0], [1.45, 0.22, 0]],
  [[-0.2, 0.46, 0], [0.32, 0.68, 0], [0.9, 0.48, 0]],
  [[-0.04, -0.74, 0], [0.8, -0.66, 0], [1.54, -0.5, 0.05]],
];

/** Where many lines lead: the one spot. */
const STRING_SPOT: Point = [0.4, -0.04, 0];
/** The other places where lines join. */
const STRING_JOINTS: readonly Point[] = [
  [-1.2, 0.14, 0], [1.45, 0.22, 0], [-0.55, -0.14, 0], [-1.6, 0.68, 0], [-0.2, 0.46, 0],
  [-0.04, -0.74, 0], [0.9, 0.48, 0], [1.54, -0.5, 0.05],
];

/** A still web of light: one bright line, thin branches and a soft glow. No stripes, no pulse. */
const cosmicString: Builder = (three, s, look) => {
  const curveOf = (points: readonly Point[]) =>
    new three.CatmullRomCurve3(points.map(([x, y, z]) => new three.Vector3(x * s, y * s, z * s)));
  const line = curveOf(STRING_LINE);
  const branches = STRING_BRANCHES.map(curveOf);
  const bead = ([x, y, z]: Point, r: number) =>
    new three.SphereGeometry(r * s, 16, 12).translate(x * s, y * s, z * s);

  const parts = [
    // Thinner towards both ends.
    thread(three, line, (t) => (0.022 + 0.045 * Math.sin(Math.PI * t) ** 0.6) * s, 160),
    // Thinner towards the far end.
    ...branches.map((b) => thread(three, b, (t) => (0.018 + 0.018 * t) * s, 48)),
    bead(STRING_LINE[0]!, 0.03),
    bead(STRING_LINE[STRING_LINE.length - 1]!, 0.03),
    ...STRING_BRANCHES.slice(0, 5).map((b) => bead(b[0]!, 0.035)),
    ...STRING_JOINTS.map((at) => bead(at, 0.06)),
    bead(STRING_SPOT, 0.17),
  ].map((g) => tint(three, g, look.accent));

  const behind = 0.08 * s;
  const along = (curve: THREE.CatmullRomCurve3, count: number) =>
    curve.getSpacedPoints(count).map((p) => [p.x, p.y, p.z - behind] as const);
  const at = ([x, y, z]: Point) => [x * s, y * s, z * s - behind] as const;
  // The long runs are hundreds of faint overlapping spots, so each needs very few segments.
  const run = [16, 4] as const;
  return [
    // Unshaded: the lines are light, not cord.
    solid(three, parts, { shade: 0, rim: 0 }),
    glow(three, along(line, 70), 0.3 * s, look.color, 0.17, run),
    glow(
      three,
      branches.flatMap((b) => along(b, 18)),
      0.14 * s,
      look.color,
      0.15,
      run,
    ),
    glow(three, STRING_JOINTS.map(at), 0.28 * s, look.color, 0.5),
    glow(three, [at(STRING_SPOT)], 0.85 * s, look.color, 0.9),
  ];
};

/** A boulder with soft knobs and darker patches. */
function boulder(
  three: ThreeModule,
  r: number,
  seed: number,
  scale: readonly [number, number, number],
  look: PropLook,
): THREE.BufferGeometry {
  const knobs = (d: THREE.Vector3, f: number) => noise(d.x * f + seed, d.y * f, d.z * f) - 0.5;
  const geo = lumpy(three, (d) => r * (1 + 0.4 * knobs(d, 1.8) + 0.06 * knobs(d, 4)), scale, [
    64, 48,
  ]);
  const base = new three.Color(look.color);
  const dark = new three.Color(look.accent);
  return paint(three, geo, (x, y, z) =>
    base.clone().lerp(dark, smooth(0.56, 0.66, noise((x / r) * 3.2 + seed, (y / r) * 3.2, (z / r) * 3.2))),
  );
}

const rock: Builder = (three, s, look) => [
  solid(
    three,
    [
      boulder(three, 0.92 * s, 3, [1.08, 0.82, 0.95], look).translate(-0.1 * s, 0.05 * s, 0),
      boulder(three, 0.42 * s, 11, [1.1, 0.8, 1], look).translate(0.86 * s, -0.42 * s, 0.35 * s),
      boulder(three, 0.27 * s, 23, [1, 0.85, 1], look).translate(-0.9 * s, -0.55 * s, 0.45 * s),
    ],
    { shade: 0.4 },
  ),
];

const asteroid: Builder = (three, s, look) => {
  const r = 0.92 * s;
  // Craters: [latitude, longitude, radius in radians].
  const craters = (
    [
      [18, -22, 0.42], [-30, 28, 0.3], [40, 50, 0.24], [-12, -74, 0.26], [8, 112, 0.4],
      [-35, 185, 0.34], [45, 235, 0.3], [-52, -30, 0.22], [58, -40, 0.2],
    ] as const
  ).map(([lat, lon, size]) => ({ at: new three.Vector3(...direction(lat, lon)), size }));
  /** Distance to the nearest crater centre as a share of that crater's radius. */
  const near = (d: THREE.Vector3) => Math.min(...craters.map((c) => c.at.angleTo(d) / c.size));
  const bumps = (d: THREE.Vector3) => noise(d.x * 1.7 + 5, d.y * 1.7, d.z * 1.7) - 0.5;
  const geo = lumpy(
    three,
    (d) => {
      const t = near(d);
      const dip = t < 1 ? -0.14 * (1 - t * t) : 0;
      const lip = 0.06 * Math.exp(-(((t - 1.08) / 0.18) ** 2));
      return r * (1 + 0.36 * bumps(d) + dip + lip);
    },
    [1.34, 0.86, 1],
    [96, 72],
  );
  const base = new three.Color(look.color);
  const floor = new three.Color(look.accent);
  const rim = new three.Color(shift(three, look.color, 0.25));
  const d = new three.Vector3();
  paint(three, geo, (x, y, z) => {
    const t = near(d.set(x / 1.34, y / 0.86, z).normalize());
    const c = base.clone().lerp(floor, 1 - smooth(0.78, 0.94, t));
    return c.lerp(rim, smooth(0.86, 1, t) * (1 - smooth(1.14, 1.3, t)));
  });
  geo.rotateZ(0.24);
  const pebble = (size: number, x: number, y: number, seed: number) =>
    boulder(three, size * s, seed, [1.1, 0.85, 1], look).translate(x * s, y * s, 0.2 * s);
  return [
    solid(three, [geo, pebble(0.18, -1.45, 0.55, 7), pebble(0.13, 1.42, -0.55, 17)], {
      shade: 0.4,
    }),
  ];
};

const ring: Builder = (three, s, look) => {
  const gold = look.color;
  const parts = [
    tint(three, new three.TorusGeometry(0.72 * s, 0.19 * s, 24, 96), gold).translate(
      0,
      -0.22 * s,
      0,
    ),
    tint(
      three,
      lathe(three, [
        [0, 0.42 * s],
        [0.2 * s, 0.46 * s],
        [0.4 * s, 0.68 * s],
        [0.34 * s, 0.72 * s],
        [0, 0.72 * s],
      ]),
      gold,
    ),
  ];
  const gem = faceted(
    lathe(
      three,
      [
        [0, 0.58 * s],
        [0.44 * s, 0.86 * s],
        [0.28 * s, 1.08 * s],
        [0, 1.1 * s],
      ],
      8,
    ),
  );
  const blue = new three.Color(look.accent);
  const pale = new three.Color(shift(three, look.accent, 0.55));
  paint(three, gem, (_x, _y, _z, i) => (Math.floor(i / 6) % 2 === 0 ? blue : pale));
  parts.push(gem);
  for (const g of parts) g.translate(0, -0.1 * s, 0);
  return [solid(three, parts, { shine: 0.75 })];
};

const crystal: Builder = (three, s, look) => {
  const mound = lathe(three, [
    [0, -1.04 * s],
    [0.82 * s, -1.0 * s],
    [0.92 * s, -0.9 * s],
    [0.66 * s, -0.72 * s],
    [0, -0.64 * s],
  ]);
  tint(three, mound, PROP_LOOKS.rock!.accent);
  const parts: THREE.BufferGeometry[] = [];
  // Stubby six-sided points: [x, z, lean, width, height].
  const points: readonly (readonly [number, number, number, number, number])[] = [
    [0, 0, 0.04, 0.34, 1.75],
    [-0.45, 0.12, 0.42, 0.25, 1.2],
    [0.48, 0.05, -0.45, 0.27, 1.3],
    [0.18, 0.4, -0.18, 0.18, 0.72],
    [-0.14, -0.4, 0.2, 0.22, 1.1],
  ];
  const base = new three.Color(look.color);
  const light = new three.Color(look.accent);
  const mid = new three.Color(shift(three, look.color, 0.3));
  for (const [x, z, lean, w, h] of points) {
    const geo = faceted(
      lathe(
        three,
        [
          [0, 0],
          [w * s, 0.06 * s],
          [w * 1.06 * s, h * 0.72 * s],
          [0, h * s],
        ],
        6,
      ),
    );
    // Six faces round: paint each side its own tone, with bright tips.
    paint(three, geo, (px, py, pz, i) => {
      if (py > h * 0.73 * s && Math.floor(i / 6) % 2 === 0) return light;
      return Math.floor(i / 18) % 2 === 0 ? base : mid;
    });
    geo.rotateZ(lean).translate(x * s, -0.78 * s, z * s);
    parts.push(geo);
  }
  // The mound is its own mesh: stone has no glint.
  return [solid(three, parts, { shade: 0.34, shine: 0.5 }), solid(three, [mound])];
};

const whiteDwarf: Builder = (three, s, look) => {
  const r = 0.55 * s;
  const geo = new three.SphereGeometry(r, 64, 48);
  const base = new three.Color(look.color);
  const blue = new three.Color(look.accent);
  paint(three, geo, (x, y, z) =>
    base
      .clone()
      .lerp(blue, 0.5 * smooth(0.45, 0.8, noise((x / r) * 3, (y / r) * 3, (z / r) * 3))),
  );
  return [
    solid(three, [geo], { shade: 0.1, rim: 0.6 }),
    halo(three, new three.SphereGeometry(r * 1.4, 48, 32), look.color, 0.85, 1 / 1.4, 1.6),
    halo(three, new three.SphereGeometry(r * 2.4, 48, 32), look.accent, 0.5, 1 / 2.4, 2.2),
  ];
};

const blackboard: Builder = (three, s, look) => {
  const wood = 0xc28a4e;
  const chalk = look.accent;
  const [w, h] = [2.7 * s, 1.7 * s];
  const bar = 0.2 * s;
  const parts: THREE.BufferGeometry[] = [
    tint(three, roundedBox(three, w, h, 0.14 * s, 0.05 * s), look.color),
  ];
  for (const y of [h / 2, -h / 2])
    parts.push(tint(three, roundedBox(three, w + bar, bar, 0.28 * s, 0.09 * s), wood).translate(0, y, 0));
  for (const x of [w / 2, -w / 2])
    parts.push(tint(three, roundedBox(three, bar, h, 0.28 * s, 0.09 * s), wood).translate(x, 0, 0));
  for (const x of [-1, 1]) {
    const leg = roundedBox(three, 0.16 * s, 0.7 * s, 0.16 * s, 0.07 * s);
    leg.rotateZ(x * 0.2).translate(x * 1.0 * s, -h / 2 - 0.3 * s, 0);
    parts.push(tint(three, leg, shift(three, wood, -0.2)));
  }
  // Ledge with a stick of chalk.
  parts.push(
    tint(three, roundedBox(three, w * 0.7, 0.08 * s, 0.3 * s, 0.03 * s), wood).translate(
      0,
      -h / 2 + 0.13 * s,
      0.18 * s,
    ),
  );
  parts.push(
    tint(three, roundedBox(three, 0.3 * s, 0.09 * s, 0.09 * s, 0.04 * s), chalk).translate(
      0.55 * s,
      -h / 2 + 0.21 * s,
      0.24 * s,
    ),
  );
  // Chalk doodles: no words, only pictures.
  const z = 0.09 * s;
  const line = (pts: readonly (readonly [number, number])[], closed = false) =>
    parts.push(
      ...stroke(
        three,
        pts.map(([x, y]) => [x * s, y * s, z] as const),
        0.025 * s,
        chalk,
        closed,
      ),
    );
  const circle = (cx: number, cy: number, rx: number, ry: number): [number, number][] =>
    Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * TAU;
      return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
    });
  // A sun with rays.
  line(circle(-0.74, 0.22, 0.2, 0.2), true);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    line([
      [-0.74 + Math.cos(a) * 0.29, 0.22 + Math.sin(a) * 0.29],
      [-0.74 + Math.cos(a) * 0.41, 0.22 + Math.sin(a) * 0.41],
    ]);
  }
  // A planet on its orbit.
  line(circle(0.42, 0.14, 0.66, 0.32), true);
  line(circle(0.42, 0.14, 0.12, 0.12), true);
  parts.push(
    tint(three, new three.SphereGeometry(0.09 * s, 16, 12), chalk).translate(1.04 * s, 0.25 * s, z),
  );
  // Two wavy lines underneath.
  for (const y of [-0.34, -0.52])
    line(
      Array.from({ length: 9 }, (_, i) => [-1.05 + i * 0.17, y + (i % 2) * 0.07] as [number, number]),
    );
  return [solid(three, parts, { shade: 0.22, rim: 0.2 })];
};

/** Radius of a five-pointed star outline at angle `a`; a point faces up. */
function starRadius(a: number, outer: number, inner: number): number {
  const sector = TAU / 5;
  const from = Math.abs((((a - Math.PI / 2) % sector) + sector) % sector - sector / 2);
  // `t` runs from the tip (0) to the valley (36 degrees) along a straight edge.
  const t = sector / 2 - from;
  const [vx, vy] = [inner * Math.cos(sector / 2) - outer, inner * Math.sin(sector / 2)];
  return (outer * vy) / (Math.cos(t) * vy - Math.sin(t) * vx);
}

const star: Builder = (three, s, look) => {
  const [outer, inner] = [1.15 * s, 0.56 * s];
  const geo = new three.SphereGeometry(1, 120, 40).rotateX(Math.PI / 2);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const flat = Math.hypot(x, y);
    const a = Math.atan2(y, x);
    // Round off the very tips.
    const reach = Math.min(starRadius(a, outer, inner), outer * 0.9);
    const grow = flat ** 0.8;
    pos.setXYZ(i, Math.cos(a) * reach * grow, Math.sin(a) * reach * grow, z * 0.34 * s);
  }
  geo.computeVertexNormals();
  const gold = new three.Color(look.color);
  const pale = new three.Color(look.accent);
  paint(three, geo, (x, y) =>
    gold.clone().lerp(pale, 0.55 * (1 - smooth(0.1 * s, 0.75 * s, Math.hypot(x, y)))),
  );
  return [
    solid(three, [geo], { shade: 0.22, rim: 0.3, shine: 0.15 }),
    glow(three, [[0, 0, -0.36 * s]], 1.4 * s, look.color, 0.7),
  ];
};

const box: Builder = (three, s, look) => {
  const [w, h] = [1.45 * s, 1.1 * s];
  const card = look.color;
  const parts = [tint(three, roundedBox(three, w, h, w, 0.07 * s), card)];
  // Dark inside, seen between the open flaps.
  parts.push(
    tint(three, roundedBox(three, w * 0.9, 0.04 * s, w * 0.9, 0.015 * s), shift(three, card, -0.55))
      .translate(0, h / 2 + 0.01 * s, 0),
  );
  // Four flaps folded outwards.
  for (let i = 0; i < 4; i++) {
    const flap = roundedBox(three, w * 0.94, 0.07 * s, 0.56 * s, 0.03 * s);
    flap.translate(0, 0, 0.28 * s).rotateX(i % 2 === 0 ? -0.62 : -0.24);
    flap.translate(0, h / 2, w / 2 - 0.02 * s).rotateY((i * Math.PI) / 2);
    parts.push(tint(three, flap, shift(three, card, i % 2 === 0 ? 0.18 : 0.08)));
  }
  // Parcel tape down every side.
  for (let i = 0; i < 4; i++) {
    const tape = roundedBox(three, 0.3 * s, h * 0.96, 0.03 * s, 0.012 * s);
    tape.translate(0, 0, w / 2).rotateY((i * Math.PI) / 2);
    parts.push(tint(three, tape, look.accent));
  }
  for (const g of parts) g.translate(0, -0.14 * s, 0);
  return [solid(three, parts, { shade: 0.34, rim: 0.3 })];
};

/** A flat ring of glowing gas with soft inner and outer edges. */
function gasDisc(
  three: ThreeModule,
  inner: number,
  outer: number,
  stops: readonly number[],
): THREE.Mesh {
  const geo = new three.RingGeometry(inner, outer, 128, 24);
  const pos = geo.getAttribute('position');
  const colors = stops.map((hex) => new three.Color(hex));
  const alpha = new Float32Array(pos.count);
  paint(three, geo, (x, y, _z, i) => {
    const r = Math.hypot(x, y);
    const a = Math.atan2(y, x);
    const t = (r - inner) / (outer - inner);
    const at = Math.min(0.999, Math.max(0, t)) * (colors.length - 1);
    const k = Math.floor(at);
    const c = colors[k]!.clone().lerp(colors[k + 1]!, at - k);
    // Soft swirls.
    const swirl = noise(Math.cos(a + t * 3) * 3, Math.sin(a + t * 3) * 3, t * 7);
    c.lerp(colors[0]!, smooth(0.6, 0.85, swirl) * 0.45);
    alpha[i] = smooth(0, 0.08, t) * (1 - smooth(0.6, 1, t));
    return c;
  });
  geo.setAttribute('alpha', new three.BufferAttribute(alpha, 1));
  return new three.Mesh(geo, sheer(three, three.NormalBlending));
}

const blackHole: Builder = (three, s, look) => {
  const r = 0.66 * s;
  const hole = tint(three, new three.SphereGeometry(r, 64, 48), look.color);
  // The bright ring round the edge: light bent from behind.
  const rimRing = tint(
    three,
    new three.TorusGeometry(r * 1.1, r * 0.09, 16, 128),
    look.accent,
  );
  const inner = tint(
    three,
    new three.TorusGeometry(r * 1.03, r * 0.035, 12, 128),
    0xfff0c4,
  );
  const disc = gasDisc(three, r * 1.22, r * 2.7, [0xfff0c4, look.accent, 0xf08a3c, 0x8a5cff]);
  disc.rotation.set(-Math.PI / 2 + 0.2, 0, -0.1, 'ZXY');
  return [
    solid(three, [hole], { shade: 0, rim: 0 }),
    solid(three, [rimRing, inner], { shade: 0.05, rim: 0 }),
    halo(three, new three.SphereGeometry(r * 1.6, 48, 32), look.accent, 0.5, 1 / 1.45, 1.8),
    disc,
  ];
};

/**
 * A grassy mound round a big front door with a lit porthole: a small home that its owner fits
 * into. The door is round, cut flat where it meets the step. Its foot sits at the height of the
 * cast's feet on the ground beside them, clear of the dialogue box. It is shallow, so that it can
 * be wide without reaching its neighbour.
 */
const burrow: Builder = (three, s, look) => {
  const wood = look.accent;
  const stone = 0xecd3a0;
  const slab = 0xbcae98;
  const floor = -0.9;
  const mound = roundLathe(
    three,
    (
      [
        [0, floor],
        [1.17, floor],
        [1.29, -0.7],
        [1.29, -0.2],
        [1.27, 0.24],
        [1.15, 0.76],
        [0.86, 1.18],
        [0.46, 1.42],
        [0, 1.48],
      ] as const
    ).map(([x, y]) => [x * s, y * s] as const),
  ).scale(1, 1, 0.46);
  // Flattened after its normals are set, so that the hill keeps its round shading.
  const hill = mound.getAttribute('position');
  for (let i = 0; i < hill.count; i++) hill.setZ(i, hill.getZ(i) * 0.55);
  const grass = new three.Color(look.color);
  const dark = new three.Color(shift(three, look.color, -0.18));
  const light = new three.Color(shift(three, look.color, 0.14));
  paint(three, mound, (x, y, z) =>
    grass
      .clone()
      .lerp(light, smooth(0, 1.4 * s, y))
      .lerp(dark, smooth(0.55, 0.7, noise((x / s) * 3.4, (y / s) * 3.4, (z / s) * 3.4))),
  );
  const parts: THREE.BufferGeometry[] = [mound];
  const add = (geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number) =>
    parts.push(tint(three, geo.translate(x * s, y * s, z * s), color));
  const tuft = (r: number) => new three.SphereGeometry(r * s, 16, 12).scale(1, 0.8, 1);
  // Grass at both corners: [x, height above the floor, z, radius, shade].
  for (const [x, up, z, r, k] of [
    [-1.08, 0.17, 0.24, 0.2, -0.1],
    [-0.99, 0.07, 0.34, 0.13, 0.08],
    [1.07, 0.19, 0.24, 0.22, -0.1],
    [1.02, 0.07, 0.34, 0.12, 0.08],
  ] as const)
    add(tuft(r).scale(1, 1, 0.5), shift(three, look.color, k), x, floor + up, z);
  // Flowers: [x, y, z, petal colour].
  for (const [x, y, z, petal] of [
    [-0.93, 0.79, 0.15, 0xffffff],
    [-0.12, 1.3, 0.16, 0xe9a6e4],
    [0.78, 0.97, 0.16, 0xffffff],
  ] as const) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      add(tuft(0.055), petal, x + Math.cos(a) * 0.075, y + Math.sin(a) * 0.075, z);
    }
    add(tuft(0.05), 0xffd23f, x, y, z + 0.03);
  }

  const disc = (r: number, depth: number) =>
    new three.CylinderGeometry(r * s, r * s, depth * s, 48).rotateX(Math.PI / 2);
  const hoop = (r: number, tube: number, arc = TAU) =>
    new three.TorusGeometry(r * s, tube * s, 12, 64, arc);
  // The door stands a little right of the hill's middle, so that perspective shows it centred
  // at the left of the screen.
  const dx = 0.1;
  // A patch of bare earth and a stone step.
  add(new three.SphereGeometry(s, 32, 16).scale(1.24, 0.14, 0.2), 0xbf925f, 0, floor, 0.2);
  add(roundedBox(three, 1.96 * s, 0.14 * s, 0.14 * s, 0.06 * s), slab, dx, floor + 0.11, 0.33);

  // The door: its middle, the radius of its frame, the frame's thickness and the step's top.
  const [dy, ring, tube, sill] = [-0.11, 1.135, 0.047, floor + 0.16];
  const inside = ring - tube;
  const door = disc(ring, 0.2).translate(dx * s, dy * s, 0.24 * s);
  const leaf = door.getAttribute('position');
  for (let i = 0; i < leaf.count; i++) leaf.setY(i, Math.max(leaf.getY(i), sill * s));
  parts.push(tint(three, door, wood));
  for (const x of [-0.74, -0.38, 0.38, 0.74]) {
    const half = Math.sqrt(inside * inside - x * x) * 0.94;
    parts.push(
      ...stroke(
        three,
        [
          [(dx + x) * s, Math.max(sill + 0.06, dy - half) * s, 0.34 * s],
          [(dx + x) * s, (dy + half) * s, 0.34 * s],
        ],
        0.022 * s,
        shift(three, wood, -0.35),
      ),
    );
  }
  // The frame runs from the step, over the top and down to the step again.
  const dip = Math.asin((dy - sill) / ring);
  add(hoop(ring, tube, Math.PI + 2 * dip).rotateZ(-dip), stone, dx, dy, 0.34);
  for (const side of [-1, 1])
    add(
      new three.SphereGeometry(tube * s, 12, 8),
      stone,
      dx + side * ring * Math.cos(dip),
      sill,
      0.34,
    );
  add(
    new three.SphereGeometry(0.09 * s, 16, 12).scale(1, 1, 0.6),
    0xffd76a,
    dx + 0.89,
    dy - 0.14,
    0.35,
  );

  // The porthole in the door: its frame and cross.
  const [wy, wr] = [dy + 0.48, 0.25];
  add(hoop(wr + 0.02, 0.05), stone, dx, wy, 0.36);
  const bar = () => new three.CylinderGeometry(0.028 * s, 0.028 * s, 2 * wr * s, 8);
  add(bar().rotateZ(Math.PI / 2), wood, dx, wy, 0.36);
  add(bar(), wood, dx, wy, 0.36);
  // Lit from inside: the pane is unshaded and has a still, warm glow.
  const pane = tint(three, disc(wr, 0.1).translate(dx * s, wy * s, 0.31 * s), 0xffe27c);
  return [
    solid(three, parts, { shade: 0.34, rim: 0.3 }),
    solid(three, [pane], { shade: 0, rim: 0 }),
    glow(three, [[dx * s, wy * s, 0.41 * s]], 0.48 * s, 0xffa933, 0.5),
  ];
};

const ball: Builder = (three, s, look) => {
  const geo = new three.SphereGeometry(s, 64, 48);
  const base = new three.Color(look.color);
  const stripe = new three.Color(look.accent);
  paint(three, geo, (_x, y) => (y > 0.3 * s && y < 0.55 * s ? stripe : base));
  geo.rotateZ(0.3);
  return [solid(three, [geo])];
};

/**
 * `tilt` leans the top towards the viewer. With `sway` a prop rocks instead of turning: flat
 * things would be edge-on, and the burrow would hide its door.
 */
interface Model {
  readonly build: Builder;
  readonly tilt: number;
  readonly sway?: boolean;
}

const MODELS: Readonly<Record<PropModel, Model>> = {
  acorn: { build: acorn, tilt: 0.12, sway: true },
  earth: { build: earth, tilt: 0.25 },
  string: { build: cosmicString, tilt: 0.1, sway: true },
  rock: { build: rock, tilt: 0.3 },
  ring: { build: ring, tilt: 0.2, sway: true },
  crystal: { build: crystal, tilt: 0.3 },
  'white-dwarf': { build: whiteDwarf, tilt: 0.2 },
  'banded-planet': { build: bandedPlanet, tilt: 0.25 },
  tree: { build: tree, tilt: 0.12 },
  blackboard: { build: blackboard, tilt: 0.1, sway: true },
  star: { build: star, tilt: 0.15, sway: true },
  box: { build: box, tilt: 0.55 },
  'black-hole': { build: blackHole, tilt: 0.3, sway: true },
  asteroid: { build: asteroid, tilt: 0.2 },
  burrow: { build: burrow, tilt: 0.06, sway: true },
  ball: { build: ball, tilt: 0.2 },
};

/**
 * Wraps the meshes so that the prop keeps its tilt towards the viewer while its parent turns
 * about the y axis (ChapterStage turns the slot). The turn is read from the parent, so it
 * follows loop time and reduced motion. With `sway` the turn becomes a gentle rocking.
 */
function present(three: ThreeModule, parts: THREE.Object3D[], model: Model): THREE.Group {
  const group = new three.Group();
  group.add(...parts);
  const up = new three.Vector3(0, 1, 0);
  const lean = new three.Quaternion().setFromAxisAngle(new three.Vector3(1, 0, 0), model.tilt);
  const turned = new three.Quaternion();
  const update = group.updateMatrixWorld.bind(group);
  group.updateMatrixWorld = (force?: boolean) => {
    const turn = group.parent?.rotation.y ?? 0;
    const shown = model.sway ? PROP_SWAY * Math.sin(turn) : turn;
    group.quaternion
      .setFromAxisAngle(up, -turn)
      .multiply(lean)
      .multiply(turned.setFromAxisAngle(up, shown));
    update(force);
  };
  return group;
}

/** Builds the placeholder for a prop id. The caller (an ArtSlot) adopts its resources. */
export function buildPropLook(three: ThreeModule, id: string, size: number): THREE.Object3D {
  const look = propLookFor(id);
  const model = MODELS[look.model];
  return present(three, model.build(three, size, look), model);
}
