import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  BACKDROP_IDS,
  MAX_BACKDROP_TEXTURE,
  MAX_FADE_HZ,
  buildBackdrop,
  fadeLevel,
  glowPixels,
  REDSHIFT_LAYERS,
  redshiftLook,
} from './backdrops';

/** Free everything under the object; returns counts of what it freed. */
function freeAll(root: THREE.Object3D): { geometries: number; textures: number; edges: number[] } {
  const geos = new Set<THREE.BufferGeometry>();
  const texs = new Set<THREE.Texture>();
  const mats = new Set<THREE.Material>();
  root.traverse((o) => {
    const h = o as THREE.Mesh;
    if (h.geometry) geos.add(h.geometry);
    for (const m of Array.isArray(h.material) ? h.material : h.material ? [h.material] : []) {
      mats.add(m);
      for (const v of Object.values(m)) if (v instanceof THREE.Texture) texs.add(v);
    }
  });
  let live = geos.size + texs.size;
  const edges: number[] = [];
  for (const t of texs) {
    const img = t.image as { width: number; height: number };
    edges.push(Math.max(img.width, img.height));
    t.addEventListener('dispose', () => live--);
    t.dispose();
  }
  for (const g of geos) {
    g.addEventListener('dispose', () => live--);
    g.dispose();
  }
  for (const m of mats) m.dispose();
  expect(live).toBe(0);
  return { geometries: geos.size, textures: texs.size, edges };
}

describe('backdrops', () => {
  it.each([...BACKDROP_IDS, 'sky-a', 'backdrop-none'])('%s builds and frees cleanly', (id) => {
    const { geometries, textures, edges } = freeAll(buildBackdrop(THREE, id));
    expect(geometries).toBeGreaterThan(0);
    expect(textures).toBeGreaterThan(0);
    for (const e of edges) expect(e).toBeLessThanOrEqual(MAX_BACKDROP_TEXTURE);
  });

  it('new ids add more than the plain starfield', () => {
    expect(buildBackdrop(THREE, 'nebula').children.length).toBeGreaterThan(1);
    expect(buildBackdrop(THREE, 'sky-a').children.length).toBe(1);
  });

  it('star-system has a star and more than one orbit band', () => {
    const g = buildBackdrop(THREE, 'star-system');
    expect(BACKDROP_IDS).toContain('star-system');
    expect(g.children.length).toBeGreaterThan(2);
    const ring = g.children.find((c) => (c as THREE.Mesh).geometry instanceof THREE.RingGeometry);
    expect(ring).toBeDefined();
    const update = g.userData.update as (t: number, reduced?: boolean) => void;
    update(0);
    const z0 = ring!.rotation.z;
    update(10);
    expect(ring!.rotation.z).not.toBe(z0);
    const z1 = ring!.rotation.z;
    update(20, true);
    update(30, true);
    // Eased to rest, not cut: it keeps turning a little, then settles.
    expect(ring!.rotation.z).not.toBe(z1);
    for (let t = 30; t < 40; t += 0.5) update(t, true);
    const z3 = ring!.rotation.z;
    for (let t = 40; t < 50; t += 0.5) update(t, true);
    expect(Math.abs(ring!.rotation.z - z3)).toBeLessThan(1e-6);
    freeAll(g);
  });

  it('ignores a non-finite elapsed time instead of poisoning its state', () => {
    for (const id of ['star-system', 'cosmic-web']) {
      const g = buildBackdrop(THREE, id as (typeof BACKDROP_IDS)[number]);
      const update = g.userData.update as (t: number, reduced?: boolean) => void;
      update(0);
      update(1);
      update(Number.NaN);
      update(2);
      update(3);
      g.traverse((o) => {
        expect(Number.isFinite(o.rotation.z)).toBe(true);
      });
      const mats: THREE.Material[] = [];
      g.traverse((o) => {
        const m = (o as THREE.Mesh).material;
        if (m) mats.push(...(Array.isArray(m) ? m : [m]));
      });
      for (const m of mats) expect(Number.isFinite(m.opacity)).toBe(true);
      freeAll(g);
    }
  });

  it('toggling reduced motion mid-run does not snap rings, web or fade', () => {
    for (const id of ['star-system', 'cosmic-web', 'lensing']) {
      const g = buildBackdrop(THREE, id);
      const update = g.userData.update as (t: number, reduced?: boolean) => void;
      const rot: THREE.Object3D[] = [];
      const ops: THREE.MeshBasicMaterial[] = [];
      g.traverse((o) => {
        if ((o as THREE.Mesh).geometry instanceof THREE.RingGeometry || o.children.length === 2)
          rot.push(o);
        const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
        if (m && m.transparent) ops.push(m);
      });
      const step = 1 / 60;
      let t = 100;
      for (let i = 0; i < 30; i++) update((t += step));
      const before = rot.map((o) => o.rotation.z);
      const opBefore = ops.map((m) => m.opacity);
      update(t + step, true);
      rot.forEach((o, i) => {
        // At most one frame of full-speed motion (speeds are well under 1 rad/s).
        expect(Math.abs(o.rotation.z - before[i]!)).toBeLessThan(step);
      });
      ops.forEach((m, i) => expect(Math.abs(m.opacity - opBefore[i]!)).toBeLessThan(0.05));
      freeAll(g);
    }
  });

  it('cosmic-web has threads and knots, drifts with time, and holds still when reduced', () => {
    const g = buildBackdrop(THREE, 'cosmic-web');
    expect(BACKDROP_IDS).toContain('cosmic-web');
    expect(g.children.length).toBeGreaterThan(1);
    const web = g.children[1] as THREE.Group;
    expect(web.children.length).toBe(2);
    const update = g.userData.update as (t: number, reduced?: boolean) => void;
    update(0);
    const z0 = web.rotation.z;
    update(10);
    expect(web.rotation.z).not.toBe(z0);
    const z1 = web.rotation.z;
    update(20, true);
    update(30, true);
    expect(web.rotation.z).not.toBe(z1);
    freeAll(g);
  });

  it('lensing has a cluster and 3-5 thin arcs, fades, and holds still when reduced', () => {
    const g = buildBackdrop(THREE, 'lensing');
    const arcs = g.children.filter((c) => (c as THREE.Mesh).geometry instanceof THREE.RingGeometry);
    expect(arcs.length).toBeGreaterThanOrEqual(3);
    expect(arcs.length).toBeLessThanOrEqual(5);
    const mat = (arcs[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>).material;
    const update = g.userData.update as (t: number, reduced?: boolean) => void;
    update(0);
    const a = mat.opacity;
    update(3);
    expect(mat.opacity).not.toBe(a);
    for (let t = 3; t < 13; t += 0.5) update(t, true);
    expect(mat.opacity).toBeCloseTo(0.6);
    freeAll(g);
  });

  it('redshift-field: tint, size and alpha change steadily with depth', () => {
    let prev = redshiftLook(0);
    let dSize = 0;
    for (let i = 1; i <= 10; i++) {
      const cur = redshiftLook(i / 10);
      expect(cur.size).toBeLessThan(prev.size);
      expect(cur.alpha).toBeLessThan(prev.alpha);
      expect(cur.tint[0]).toBeGreaterThan(prev.tint[0]);
      expect(cur.tint[2]).toBeLessThan(prev.tint[2]);
      const step = prev.size - cur.size;
      if (dSize) expect(step).toBeCloseTo(dSize);
      dSize = step;
      prev = cur;
    }
    // Muted: never a saturated red.
    expect(redshiftLook(1).tint[1]).toBeGreaterThan(0.5);
  });

  it('redshift-field builds layers far to near, static, and frees cleanly', () => {
    const g = buildBackdrop(THREE, 'redshift-field');
    const mats = g.children
      .filter((c) => (c as THREE.Mesh).geometry instanceof THREE.PlaneGeometry)
      .map((c) => (c as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>).material);
    expect(mats.length).toBe(REDSHIFT_LAYERS);
    for (let i = 1; i < mats.length; i++) {
      expect(mats[i]!.opacity).toBeLessThan(mats[i - 1]!.opacity);
      expect(mats[i]!.color.r).toBeGreaterThan(mats[i - 1]!.color.r);
    }
    expect(g.userData.update).toBeUndefined();
    const freed = freeAll(g);
    expect(Math.max(...freed.edges)).toBeLessThanOrEqual(MAX_BACKDROP_TEXTURE);
  });

  it('wormhole: ring tunnel plus one thin string line, calm, still when reduced', () => {
    expect(BACKDROP_IDS).toContain('wormhole');
    const g = buildBackdrop(THREE, 'wormhole');
    const rings = g.children.filter(
      (c) => (c as THREE.Mesh).geometry instanceof THREE.RingGeometry,
    );
    expect(rings.length).toBeGreaterThanOrEqual(4);
    const lines = g.children.filter((c) => (c as THREE.Line).isLine === true);
    expect(lines.length).toBe(1);
    const update = g.userData.update as (t: number, reduced?: boolean) => void;
    update(0);
    const z0 = rings[0]!.rotation.z;
    update(10);
    expect(rings[0]!.rotation.z).not.toBe(z0);
    for (let t = 10; t < 20; t += 0.5) update(t, true);
    const z1 = rings[0]!.rotation.z;
    for (let t = 20; t < 30; t += 0.5) update(t, true);
    expect(Math.abs(rings[0]!.rotation.z - z1)).toBeLessThan(1e-6);
    const freed = freeAll(g);
    expect(Math.max(...freed.edges)).toBeLessThanOrEqual(MAX_BACKDROP_TEXTURE);
  });

  it('caps glow textures at 512 px', () => {
    expect(glowPixels(4096, [255, 255, 255]).length).toBe(512 * 512 * 4);
  });

  it('fade changes slowly: at most MAX_FADE_HZ cycles, even if a faster period is asked', () => {
    expect(MAX_FADE_HZ).toBeLessThanOrEqual(3);
    // Count direction changes over 60 s with a requested 0.1 s period (clamped).
    let turns = 0;
    let prev = fadeLevel(0, 0.1);
    let dir = 0;
    for (let t = 0.01; t <= 60; t += 0.01) {
      const v = fadeLevel(t, 0.1);
      const d = Math.sign(v - prev);
      if (d !== 0 && dir !== 0 && d !== dir) turns++;
      if (d !== 0) dir = d;
      prev = v;
    }
    expect(turns / 2 / 60).toBeLessThanOrEqual(MAX_FADE_HZ + 0.02);
    for (let t = 0; t < 10; t += 0.01) {
      const v = fadeLevel(t, 8);
      expect(v).toBeGreaterThanOrEqual(0.6);
      expect(v).toBeLessThanOrEqual(1);
    }
  });

  it('update fades the glow by time', () => {
    const g = buildBackdrop(THREE, 'bigbang-glow');
    const update = g.userData.update as (t: number) => void;
    const mesh = g.children[1] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
    update(0);
    const a = mesh.material.opacity;
    update(2);
    expect(mesh.material.opacity).not.toBe(a);
    freeAll(g);
  });

  it('update holds full brightness under reduced motion', () => {
    const g = buildBackdrop(THREE, 'bigbang-glow');
    const update = g.userData.update as (t: number, reduced?: boolean) => void;
    const mesh = g.children[1] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
    const base = mesh.material.opacity;
    update(0, true);
    const a = mesh.material.opacity;
    update(2, true);
    expect(mesh.material.opacity).toBe(a);
    expect(a).toBe(base);
    freeAll(g);
  });

  it('textures use the sRGB colour space', () => {
    for (const id of ['planet', 'nebula', 'galaxies', 'star-core', 'bigbang-glow']) {
      const g = buildBackdrop(THREE, id);
      g.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
        if (m?.map) expect(m.map.colorSpace).toBe(THREE.SRGBColorSpace);
      });
      freeAll(g);
    }
  });
});
