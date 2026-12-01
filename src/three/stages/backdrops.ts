/**
 * Procedural backdrops for ChapterStage: stand-ins used until real art exists. Pure
 * functions of the backdrop id, so the same id always gives the same sky. The caller (the
 * stage) frees the geometry, material and texture through `collectGltfResources`.
 */
import type * as THREE from 'three';
import type { ThreeModule } from '../ThreeStage';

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

/** A starfield tinted by the id. Static: it never moves, so reduced motion needs nothing. */
export function buildBackdrop(three: ThreeModule, id: string): THREE.Object3D {
  const geometry = new three.BufferGeometry();
  geometry.setAttribute('position', new three.BufferAttribute(starPositions(id, 400), 3));
  const map = new three.DataTexture(dotPixels(), 16, 16, three.RGBAFormat);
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
  return group;
}
