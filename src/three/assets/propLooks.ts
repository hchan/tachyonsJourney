/**
 * Procedural placeholder looks for props (T-0632): a table from prop id to a simple shape
 * and colour. Unknown ids get the default icosahedron. Every call builds fresh geometry and
 * materials; nothing is cached, because the ArtSlot that receives the object disposes them.
 */
import type * as THREE from 'three';
import type { ThreeModule } from '../ThreeStage';

export type PropShape = 'sphere' | 'torus' | 'box' | 'cone' | 'icosahedron';

/** Surface pattern code, drawn as vertex colours by `paintPattern` (T-1741). */
export type PropPattern = 'bands' | 'spots' | 'rim';

export interface PropLook {
  readonly shape: PropShape;
  readonly color: number;
  /** A second colour adds a small cap on top of the shape. */
  readonly capColor?: number;
  /** Second colour for the pattern (T-1729). Painted into vertex colours. */
  readonly accent: number;
  /** Which simple pattern the accent is meant for. */
  readonly pattern: PropPattern;
}

export const DEFAULT_PROP_LOOK: PropLook = {
  shape: 'icosahedron',
  color: 0x88aaff,
  accent: 0xffffff,
  pattern: 'rim',
};

export const PROP_LOOKS: Readonly<Record<string, PropLook>> = {
  acorn: {
    shape: 'sphere',
    color: 0x8b5a2b,
    capColor: 0x5c3b1a,
    accent: 0xd9a55b,
    pattern: 'spots',
  },
  earth: { shape: 'sphere', color: 0x2f6fdd, accent: 0x4fae5a, pattern: 'spots' },
  'cosmic-string': { shape: 'torus', color: 0xffd966, accent: 0xfff4c2, pattern: 'bands' },
  rock: { shape: 'icosahedron', color: 0x8a8a8a, accent: 0x5c5c66, pattern: 'spots' },
  ring: { shape: 'torus', color: 0xd9b36c, accent: 0x8f6b3a, pattern: 'bands' },
  crystal: { shape: 'cone', color: 0x7fe0e0, accent: 0xe8ffff, pattern: 'rim' },
  'white-dwarf': { shape: 'sphere', color: 0xdde8ff, accent: 0x9fb8ff, pattern: 'rim' },
  'goldilocks-planet': { shape: 'sphere', color: 0x2fa89a, accent: 0xe6d98a, pattern: 'bands' },
  'acorn-tree': { shape: 'cone', color: 0x4f9a3c, accent: 0x2b5e2a, pattern: 'spots' },
  blackboard: { shape: 'box', color: 0x2f4a3f, accent: 0xd8d8c8, pattern: 'rim' },
  'distant-star': { shape: 'icosahedron', color: 0xfff0b0, accent: 0xffffff, pattern: 'rim' },
  box: { shape: 'box', color: 0xc08040, accent: 0x5a4a3a, pattern: 'bands' },
  'black-hole': {
    shape: 'sphere',
    color: 0x0a0a12,
    capColor: 0x3a2a5a,
    accent: 0x8a5cff,
    pattern: 'rim',
  },
  asteroid: { shape: 'icosahedron', color: 0x7a6a5a, accent: 0xa89a8a, pattern: 'spots' },
};

/** The look for a prop id, or the default when the id is not in the table. */
export function propLookFor(id: string): PropLook {
  return Object.hasOwn(PROP_LOOKS, id) ? PROP_LOOKS[id]! : DEFAULT_PROP_LOOK;
}

function geometryFor(three: ThreeModule, shape: PropShape, size: number): THREE.BufferGeometry {
  switch (shape) {
    case 'sphere':
      return new three.SphereGeometry(size, 24, 16);
    case 'torus':
      return new three.TorusGeometry(size, size * 0.12, 8, 32);
    case 'box':
      return new three.BoxGeometry(size * 1.4, size * 1.4, size * 1.4);
    case 'cone':
      return new three.ConeGeometry(size * 0.8, size * 1.8, 6);
    default:
      return new three.IcosahedronGeometry(size, 1);
  }
}

/**
 * Paints the base colour and the accent into a `color` vertex attribute (no texture, so no
 * extra GPU resource: the geometry's dispose frees it). 'bands' are horizontal stripes,
 * 'spots' are scattered faces (the caller passes non-indexed geometry, so all three vertices of
 * a triangle share one colour, T-1745), 'rim' is the top edge.
 */
function paintPattern(three: ThreeModule, geo: THREE.BufferGeometry, look: PropLook): void {
  const pos = geo.getAttribute('position');
  const base = new three.Color(look.color);
  const accent = new three.Color(look.accent);
  geo.computeBoundingBox();
  const box = geo.boundingBox!;
  const height = box.max.y - box.min.y || 1;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) - box.min.y) / height;
    let useAccent: boolean;
    if (look.pattern === 'bands') useAccent = Math.floor(t * 5) % 2 === 1;
    else if (look.pattern === 'spots')
      useAccent = (Math.imul(Math.floor(i / 3) + 1, 2654435761) >>> 0) % 4 === 0;
    else useAccent = t > 0.8;
    const c = useAccent ? accent : base;
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new three.BufferAttribute(colors, 3));
}

function materialFor(
  three: ThreeModule,
  color: number,
  vertexColors = false,
): THREE.MeshStandardMaterial {
  // With vertex colours the base colour lives in the attribute, so the material tint is white.
  return new three.MeshStandardMaterial({
    color: vertexColors ? 0xffffff : color,
    roughness: 0.8,
    flatShading: true,
    vertexColors,
  });
}

/** Builds the placeholder for a prop id. The caller (an ArtSlot) adopts its resources. */
export function buildPropLook(three: ThreeModule, id: string, size: number): THREE.Object3D {
  const look = propLookFor(id);
  let bodyGeo = geometryFor(three, look.shape, size);
  if (look.pattern === 'spots') {
    // Indexed geometry shares vertices between faces; split them so each face paints flat.
    // Already non-indexed shapes (IcosahedronGeometry) are used as they are: toNonIndexed() would
    // warn and return the same object, and disposing it would free the geometry we keep.
    if (bodyGeo.getIndex() !== null) {
      const flat = bodyGeo.toNonIndexed();
      // Keep the shape name (toNonIndexed returns a plain BufferGeometry). This geometry must never
      // be serialised: ObjectLoader would rebuild it from the copied type with default sizes.
      (flat as { type: string }).type = bodyGeo.type;
      bodyGeo.dispose();
      bodyGeo = flat;
    }
  }
  paintPattern(three, bodyGeo, look);
  const body = new three.Mesh(bodyGeo, materialFor(three, look.color, true));
  if (look.capColor === undefined) return body;
  const group = new three.Group();
  group.add(body);
  const cap = new three.Mesh(
    new three.SphereGeometry(size * 0.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    materialFor(three, look.capColor),
  );
  cap.position.y = size * 0.75;
  group.add(cap);
  return group;
}
