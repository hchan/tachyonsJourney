import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../../story/chapters';
import { beatArt } from '../../story/types';
import { ChapterStage, type ClearBand } from './ChapterStage';
import { duskSkyPixels } from './backdropPixels';
import {
  BACKDROP_IDS,
  MAX_BACKDROP_TEXTURE,
  MAX_FADE_HZ,
  buildBackdrop,
  fadeLevel,
  glowPixels,
  REDSHIFT_LAYERS,
  redshiftLook,
  galaxyPixels,
  placePlanet,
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
  it('the pixel painters import neither three.js nor Phaser', () => {
    const source = readFileSync(new URL('./backdropPixels.ts', import.meta.url), 'utf8');
    const imported = [...source.matchAll(/\b(?:from|import)\s*\(?\s*'([^']+)'/g)].map((m) => m[1]!);
    expect(imported.length).toBeGreaterThan(0);
    expect(imported.filter((name) => /^(three|phaser)(\/|$)/.test(name))).toEqual([]);
  });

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

  it('sun-aside: the Sun stands to the upper right, with an orbit passing through Earth', () => {
    const g = buildBackdrop(THREE, 'sun-aside');
    expect(BACKDROP_IDS).toContain('sun-aside');
    // The chapter camera: at z = 8, looking straight ahead, 16:9.
    const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 200);
    camera.position.set(0, 0, 8);
    camera.updateMatrixWorld();
    g.updateMatrixWorld(true);
    /** Pixels of a 1280x720 picture. */
    const onScreen = (v: THREE.Vector3): THREE.Vector2 => {
      v.project(camera);
      return new THREE.Vector2((v.x + 1) * 640, (1 - v.y) * 360);
    };
    const sun = meshes(g).find((m) => m.geometry instanceof THREE.PlaneGeometry)!;
    const at = onScreen(sun.getWorldPosition(new THREE.Vector3()));
    // Clear of Tachyon (middle), the Menu button (top right) and the caption box (bottom).
    expect(at.x).toBeGreaterThan(960);
    expect(at.x).toBeLessThan(1120);
    expect(at.y).toBeGreaterThan(180);
    expect(at.y).toBeLessThan(320);
    const rings = meshes(g).filter((m) => m.geometry instanceof THREE.RingGeometry);
    expect(rings.length).toBeGreaterThanOrEqual(3);
    for (const ring of rings)
      expect(onScreen(ring.getWorldPosition(new THREE.Vector3())).distanceTo(at)).toBeLessThan(2);
    /** How near the middle of any orbit band comes to a point of the picture. */
    const gap = (x: number, y: number): number => {
      const point = new THREE.Vector2(x, y);
      return Math.min(
        ...rings.flatMap((ring) => {
          const { innerRadius, outerRadius } = (ring.geometry as THREE.RingGeometry).parameters;
          const radius = (innerRadius + outerRadius) / 2;
          return Array.from({ length: 1440 }, (_, i) => {
            const a = (i * Math.PI) / 720;
            const v = new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0);
            return onScreen(v.applyMatrix4(ring.matrixWorld)).distanceTo(point);
          });
        }),
      );
    };
    expect(gap(640, 150)).toBeLessThan(10); // Earth in a wide window: above Tachyon
    expect(gap(324, 350)).toBeLessThan(10); // and in a small one: beside him
    freeAll(g);
  });

  it.each([
    ['star-system', 24.375, 26],
    ['sun-aside', 30, 32],
  ])('%s: a solid Sun, no star on its face, and a halo breathing behind it', (id, wide, size) => {
    const g = buildBackdrop(THREE, id);
    const planes = meshes(g).filter((m) => m.geometry instanceof THREE.PlaneGeometry);
    expect(planes.map((m) => (m.geometry as THREE.PlaneGeometry).parameters.width)).toEqual([
      wide,
      size,
    ]);
    const [halo, sun] = planes;
    expect(sun!.position.toArray()).toEqual(halo!.position.toArray());
    // Both can still be dimmed by opacity, as the Big Freeze ending does.
    for (const m of planes) expect(m.material.transparent).toBe(true);
    const update = g.userData.update as (t: number, reduced?: boolean) => void;
    const glows = new Set<number>();
    for (let t = 0; t < 10; t++) {
      update(t);
      // Faded, the disc would mix with the dark sky behind and turn a muddy grey.
      expect(sun!.material.opacity).toBe(1);
      glows.add(halo!.material.opacity);
    }
    expect(glows.size).toBeGreaterThan(1);
    // Drawn stars, halo, Sun: at one depth and render order, three.js draws the older object first.
    expect(g.getObjectByName('stars')!.renderOrder).toBeLessThan(halo!.renderOrder);
    expect(halo!.renderOrder).toBe(sun!.renderOrder);
    expect(halo!.id).toBeLessThan(sun!.id);
    freeAll(g);
  });

  it('star-system keeps its Sun in the middle and its three bands', () => {
    const g = buildBackdrop(THREE, 'star-system');
    const [, sun] = meshes(g).filter((m) => m.geometry instanceof THREE.PlaneGeometry);
    expect(sun!.position.toArray()).toEqual([0, 0, -46]);
    expect((sun!.geometry as THREE.PlaneGeometry).parameters.width).toBe(26);
    const rings = meshes(g).filter((m) => m.geometry instanceof THREE.RingGeometry);
    expect(
      rings.map((r) => {
        const { innerRadius, outerRadius } = (r.geometry as THREE.RingGeometry).parameters;
        return [(innerRadius + outerRadius) / 2, r.material.color.getHex(), r.material.opacity];
      }),
    ).toEqual([
      [14.3, 0x9ec5ff, 0.55],
      [20.4, 0xc8b8ff, 0.55],
      [27.3, 0xffe2a8, 0.55],
    ]);
    for (const r of rings) expect(r.position.toArray()).toEqual([0, 0, -44]);
    freeAll(g);
  });

  it('ignores a non-finite elapsed time instead of poisoning its state', () => {
    for (const id of ['star-system', 'sun-aside', 'cosmic-web']) {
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
    for (const id of ['star-system', 'sun-aside', 'cosmic-web', 'lensing']) {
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

  const meshes = (
    root: THREE.Object3D,
  ): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] => {
    const found: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
    root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh)
        found.push(o as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>);
    });
    return found;
  };

  it.each(BACKDROP_IDS)('%s filters its textures smoothly, with mipmaps', (id) => {
    const g = buildBackdrop(THREE, id);
    let seen = 0;
    g.traverse((o) => {
      const map = ((o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined)?.map as
        THREE.DataTexture | null | undefined;
      if (!map) return;
      seen++;
      expect(map.magFilter).toBe(THREE.LinearFilter);
      expect(map.minFilter).toBe(THREE.LinearMipmapLinearFilter);
      expect(map.generateMipmaps).toBe(true);
    });
    expect(seen).toBeGreaterThan(0);
    freeAll(g);
  });

  it('stars differ in size, tint and brightness, the same way every time for an id', () => {
    const read = (id: string) => {
      const g = buildBackdrop(THREE, id);
      const stars = g.children[0] as THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
      const sizes = new Set<number>(stars.geometry.getAttribute('starSize')?.array);
      const tints = new Set<string>();
      const lights = new Set<number>();
      const colour = stars.geometry.getAttribute('color');
      const all = colour ? [...colour.array] : [];
      for (let i = 0; i < all.length; i += 3) {
        const [r, green, b] = [all[i]!, all[i + 1]!, all[i + 2]!];
        const top = Math.max(r, green, b);
        tints.add(`${(r / top).toFixed(2)},${(b / top).toFixed(2)}`);
        lights.add(Math.round(top * 10));
      }
      // The size only shows if the shader reads it: apply the patch to three's own shader.
      const shader = { vertexShader: THREE.ShaderLib.points.vertexShader };
      stars.material.onBeforeCompile(shader as never, undefined as never);
      // Starlight adds, so a dim star is never a dark speck on a bright glow.
      expect(stars.material.blending).toBe(THREE.AdditiveBlending);
      freeAll(g);
      return { sizes, tints, lights, all, shader: shader.vertexShader };
    };
    const a = read('nebula');
    expect(a.sizes.size).toBeGreaterThanOrEqual(3);
    expect(a.shader).toContain('gl_PointSize = size * starSize;');
    expect(a.tints.size).toBeGreaterThanOrEqual(4);
    expect(a.lights.size).toBeGreaterThanOrEqual(4);
    expect(read('nebula').all).toEqual(a.all);
    expect(read('lensing').all).not.toEqual(a.all);
  });

  it('a galaxy has a soft core and fades out before its square edge', () => {
    const size = 256;
    for (const seed of [1, 2, 3]) {
      const px = galaxyPixels(seed, size);
      const alpha = (x: number, y: number) => px[(y * size + x) * 4 + 3]!;
      expect(alpha(size / 2, size / 2)).toBeGreaterThan(180);
      let step = 0;
      for (let y = size / 2 - 16; y < size / 2 + 16; y++)
        for (let x = size / 2 - 16; x < size / 2 + 16; x++)
          step = Math.max(
            step,
            Math.abs(alpha(x + 1, y) - alpha(x, y)),
            Math.abs(alpha(x, y + 1) - alpha(x, y)),
          );
      // No hard-edged square: neighbouring pixels in the core are close.
      expect(step).toBeLessThan(48);
      for (let i = 0; i < size; i++) {
        for (const [x, y] of [
          [i, 0],
          [i, size - 1],
          [0, i],
          [size - 1, i],
        ] as const)
          expect(alpha(x, y)).toBe(0);
      }
    }
  });

  it('the planet is lit from the upper left', () => {
    const g = buildBackdrop(THREE, 'planet');
    const planet = meshes(g).find((m) => m.geometry instanceof THREE.SphereGeometry)!;
    const { data, width, height } = planet.material.map!.image as {
      data: Uint8Array;
      width: number;
      height: number;
    };
    const normal = planet.geometry.getAttribute('normal');
    const uv = planet.geometry.getAttribute('uv');
    const mean = (side: 1 | -1): number => {
      let sum = 0;
      let count = 0;
      for (let i = 0; i < normal.count; i++) {
        // side 1: the upper left of the face we see; -1: the lower right.
        if (normal.getZ(i) < 0.3 || normal.getX(i) * side > -0.4 || normal.getY(i) * side < 0.3)
          continue;
        const x = Math.min(width - 1, Math.floor(uv.getX(i) * width));
        const y = Math.min(height - 1, Math.floor(uv.getY(i) * height));
        const k = (y * width + x) * 4;
        sum += data[k]! + data[k + 1]! + data[k + 2]!;
        count++;
      }
      return sum / count;
    };
    expect(mean(1)).toBeGreaterThan(mean(-1) * 2);
    freeAll(g);
  });

  it('the planet looks round, with its rim of air centred on it', () => {
    const g = buildBackdrop(THREE, 'planet');
    // The chapter camera: at z = 8, looking straight ahead, 16:9.
    const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 200);
    camera.position.set(0, 0, 8);
    camera.updateMatrixWorld();
    g.updateMatrixWorld(true);
    /** Screen points (y in the same unit as x) of a mesh's vertices. */
    const onScreen = (mesh: THREE.Mesh): THREE.Vector2[] => {
      const position = mesh.geometry.getAttribute('position');
      return Array.from({ length: position.count }, (_, i) => {
        const v = new THREE.Vector3().fromBufferAttribute(position, i);
        v.applyMatrix4(mesh.matrixWorld).project(camera);
        return new THREE.Vector2(v.x * 640, v.y * 360);
      });
    };
    /** Width of the outline along the direction `turn`, and the middle of that span. */
    const span = (points: THREE.Vector2[], turn: number): [number, number] => {
      const along = points.map((p) => p.x * Math.cos(turn) + p.y * Math.sin(turn));
      const lo = Math.min(...along);
      const hi = Math.max(...along);
      return [hi - lo, (hi + lo) / 2];
    };
    const planet = onScreen(meshes(g).find((m) => m.geometry instanceof THREE.SphereGeometry)!);
    // Where the air's picture draws the planet's edge: its plane reaches 1.3 planet radii out.
    const air = meshes(g).find((m) => m.geometry instanceof THREE.PlaneGeometry)!;
    const edge = (air.geometry as THREE.PlaneGeometry).parameters.width / 2 / 1.3;
    const rim = Array.from({ length: 180 }, (_, i) => {
      const a = (i * Math.PI) / 90;
      const v = new THREE.Vector3(Math.cos(a) * edge, Math.sin(a) * edge, 0);
      v.applyMatrix4(air.matrixWorld).project(camera);
      return new THREE.Vector2(v.x * 640, v.y * 360);
    });
    const turns = Array.from({ length: 18 }, (_, i) => (i * Math.PI) / 18);
    const widths = turns.map((t) => span(planet, t)[0]);
    expect(Math.max(...widths) / Math.min(...widths)).toBeLessThan(1.04);
    for (const t of turns) {
      expect(Math.abs(span(planet, t)[1] - span(rim, t)[1])).toBeLessThan(6);
      // The limb of a near ball is about 2% wider than a flat circle of the same size.
      expect(Math.abs(span(planet, t)[0] - span(rim, t)[0])).toBeLessThan(12);
    }
    freeAll(g);
  });

  it('moves the planet to show as the disc asked for, and nothing in another backdrop', () => {
    const drawn = (root: THREE.Object3D): number[][] => {
      const out: number[][] = [];
      root.updateMatrixWorld(true);
      root.traverse((o) => out.push([...o.matrixWorld.elements]));
      return out;
    };
    const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 200);
    camera.position.set(0, 0, 8);
    camera.updateMatrixWorld();
    // Half the picture's height on the z = 0 plane.
    const half = 8 * Math.tan(THREE.MathUtils.degToRad(20));
    const disc = { x: 2, y: 0.5, r: 0.6 };
    const planet = buildBackdrop(THREE, 'planet');
    const usual = drawn(planet);
    placePlanet(THREE, planet, disc);
    planet.updateMatrixWorld(true);
    const ball = meshes(planet).find((m) => m.geometry instanceof THREE.SphereGeometry)!;
    const position = ball.geometry.getAttribute('position');
    const box = new THREE.Box2();
    for (let i = 0; i < position.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(position, i);
      v.applyMatrix4(ball.matrixWorld).project(camera);
      box.expandByPoint(new THREE.Vector2(v.x * half * camera.aspect, v.y * half));
    }
    const centre = box.getCenter(new THREE.Vector2());
    expect(centre.x).toBeCloseTo(disc.x, 1);
    expect(centre.y).toBeCloseTo(disc.y, 1);
    expect(box.getSize(new THREE.Vector2()).y / 2).toBeCloseTo(disc.r, 1);
    placePlanet(THREE, planet);
    expect(drawn(planet)).toEqual(usual);
    freeAll(planet);

    const galaxies = buildBackdrop(THREE, 'galaxies');
    const before = drawn(galaxies);
    placePlanet(THREE, galaxies, disc);
    expect(drawn(galaxies)).toEqual(before);
    freeAll(galaxies);
  });

  describe('star-core is the inside of a star', () => {
    /** Half the picture the chapter camera sees at `z`: at z = 8, 40 degrees high, 16:9. */
    const halfView = (z: number): [number, number] => {
      const y = (8 - z) * Math.tan(THREE.MathUtils.degToRad(20));
      return [(y * 16) / 9, y];
    };
    const gas = (root: THREE.Object3D) => meshes(root).find((m) => !m.material.transparent)!;
    /** The sRGB colour of the gas seen at (x, y) on screen, each -1..1, y up. */
    const seen = (root: THREE.Object3D, x: number, y: number): [number, number, number] => {
      const mesh = gas(root);
      const { width: w, height: h } = (mesh.geometry as THREE.PlaneGeometry).parameters;
      const { data, width, height } = mesh.material.map!.image as {
        data: Uint8Array;
        width: number;
        height: number;
      };
      const [halfX, halfY] = halfView(mesh.position.z);
      const u = (x * halfX - mesh.position.x) / w + 0.5;
      const v = (y * halfY - mesh.position.y) / h + 0.5;
      const i = (Math.round(v * (height - 1)) * width + Math.round(u * (width - 1))) * 4;
      return [data[i]!, data[i + 1]!, data[i + 2]!];
    };
    /** Relative luminance, as the contrast rule counts it. */
    const luminance = (rgb: readonly number[]): number => {
      const [r, g, b] = rgb.map((c) => {
        const s = c / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    /** Mean luminance of the gas over a box of the screen. */
    const mean = (root: THREE.Object3D, x0: number, x1: number, y0: number, y1: number): number => {
      let sum = 0;
      for (let i = 0; i <= 40; i++)
        for (let j = 0; j <= 40; j++)
          sum += luminance(seen(root, x0 + ((x1 - x0) * i) / 40, y0 + ((y1 - y0) * j) / 40));
      return sum / 41 ** 2;
    };

    it('has no night sky or star points', () => {
      const g = buildBackdrop(THREE, 'star-core');
      const points: THREE.Object3D[] = [];
      g.traverse((o) => {
        if ((o as THREE.Points).isPoints) points.push(o);
      });
      expect(points).toEqual([]);
      freeAll(g);
    });

    it('fills the whole view with gas, with room to spare', () => {
      const g = buildBackdrop(THREE, 'star-core');
      const mesh = gas(g);
      expect(mesh).toBeDefined();
      expect(mesh.material.opacity).toBe(1);
      const { width, height } = (mesh.geometry as THREE.PlaneGeometry).parameters;
      const [halfX, halfY] = halfView(mesh.position.z);
      expect(width / 2 - Math.abs(mesh.position.x)).toBeGreaterThan(halfX * 1.05);
      expect(height / 2 - Math.abs(mesh.position.y)).toBeGreaterThan(halfY * 1.05);
      const { data } = mesh.material.map!.image as { data: Uint8Array };
      for (let i = 3; i < data.length; i += 4) expect(data[i]!).toBeGreaterThanOrEqual(254);
      freeAll(g);
    });

    it('glows brightest above the middle and deepens towards the edges', () => {
      const g = buildBackdrop(THREE, 'star-core');
      const heart = mean(g, -0.12, 0.12, 0.3, 0.52);
      expect(heart).toBeGreaterThan(0.6);
      for (const x of [-0.98, 0.78])
        for (const y of [-0.98, 0.78]) {
          const corner = mean(g, x, x + 0.2, y, y + 0.2);
          expect(corner).toBeLessThan(heart / 4);
          // Still gas, not the dark of space.
          expect(corner).toBeGreaterThan(luminance([11, 14, 42]) * 2);
        }
      // The blue-white heart: more blue than red there.
      const [r, , b] = seen(g, 0, 0.4);
      expect(b).toBeGreaterThan(r);
      freeAll(g);
    });

    it('is deep enough behind the characters for them to stand out', () => {
      const g = buildBackdrop(THREE, 'star-core');
      // Where the two characters stand, above the dialogue box.
      for (const x of [-0.25, 0.25]) {
        const behind = mean(g, x - 0.12, x + 0.12, -0.45, 0.15);
        const contrast = (hex: number) =>
          (luminance([hex >> 16, (hex >> 8) & 255, hex & 255]) + 0.05) / (behind + 0.05);
        expect(contrast(0xf4f32d)).toBeGreaterThan(4);
        expect(contrast(0xa9d4f5)).toBeGreaterThan(3);
        expect(contrast(0x8a4dff)).toBeGreaterThan(1.5);
      }
      freeAll(g);
    });

    it('churns in soft cells, with no hard edge and no saturated red', () => {
      const g = buildBackdrop(THREE, 'star-core');
      const { data, width, height } = gas(g).material.map!.image as {
        data: Uint8Array;
        width: number;
        height: number;
      };
      let step = 0;
      let red = 0;
      for (let y = 0; y < height - 1; y++)
        for (let x = 0; x < width - 1; x++) {
          const i = (y * width + x) * 4;
          for (let k = 0; k < 3; k++)
            step = Math.max(
              step,
              Math.abs(data[i + k]! - data[i + 4 + k]!),
              Math.abs(data[i + k]! - data[i + width * 4 + k]!),
            );
          const colour = new THREE.Color().setRGB(
            data[i]! / 255,
            data[i + 1]! / 255,
            data[i + 2]! / 255,
          );
          const top = Math.max(colour.r, colour.g, colour.b);
          const low = Math.min(colour.r, colour.g, colour.b);
          const hsl = { h: 0, s: 0, l: 0 };
          colour.getHSL(hsl, THREE.LinearSRGBColorSpace);
          const hue = hsl.h * 360;
          if ((hue >= 345 || hue <= 20) && top - low > 0.7 * top) red++;
        }
      expect(step).toBeLessThan(32);
      expect(red).toBe(0);
      // Cells: along a ring round the heart, the gas rises and falls many times.
      const ring = Array.from({ length: 360 }, (_, k) => {
        const a = (k * Math.PI) / 180;
        return luminance(seen(g, Math.cos(a) * 0.55, 0.15 + Math.sin(a) * 0.65));
      });
      let turns = 0;
      for (let k = 0; k < 360; k++) {
        const rise = ring[k]! - ring[(k + 359) % 360]!;
        const next = ring[(k + 1) % 360]! - ring[k]!;
        if (rise > 0 !== next > 0) turns++;
      }
      expect(turns).toBeGreaterThan(12);
      freeAll(g);
    });
  });

  it.each(['star-system', 'sun-aside', 'wormhole', 'lensing'])('%s rings have soft edges', (id) => {
    const g = buildBackdrop(THREE, id);
    const rings = meshes(g).filter((m) => m.geometry instanceof THREE.RingGeometry);
    expect(rings.length).toBeGreaterThan(0);
    for (const ring of rings) {
      expect(ring.material.vertexColors).toBe(true);
      const colour = ring.geometry.getAttribute('color');
      expect(colour.itemSize).toBe(4);
      const alphas = Array.from({ length: colour.count }, (_, i) => colour.getW(i));
      expect(Math.max(...alphas)).toBeGreaterThan(0.8);
      expect(alphas[0]).toBe(0);
      expect(alphas.at(-1)).toBe(0);
    }
    freeAll(g);
  });
});

describe("woodland, the ground under Molly's home", () => {
  const chapter = CHAPTERS.find((c) => c.id === 'ch08-dinosaurs-to-mammals')!;
  const home = beatArt(chapter.art, chapter.beats.find((b) => b.id === 'ch08.home')!.art)!;

  /** The free part of the picture as measured in the game, as in ChapterStage.test.ts. */
  const BANDS: readonly (readonly [string, ClearBand])[] = [
    ['1280x720', { top: 0.054, bottom: 574 / 720 }],
    ['640x360', { top: 0.094, bottom: 229 / 360 }],
    ['480x270', { top: 0.126, bottom: 122 / 270 }],
    ['1280x720, largest text', { top: 0.111, bottom: 432 / 720 }],
    ['640x360, largest text', { top: 0.18, bottom: 178 / 360 }],
    ['480x270, largest text', { top: 0.256, bottom: 120 / 270 }],
  ];

  function build(band?: ClearBand): ChapterStage {
    const stage = new ChapterStage(THREE, home);
    if (band) stage.frame(band);
    stage.camera.updateMatrixWorld();
    stage.scene.updateMatrixWorld(true);
    return stage;
  }

  /** Whether ground is drawn at this place on screen (x and y in -1..1, y up). */
  function groundAt(stage: ChapterStage, x: number, y: number): boolean {
    const ground: THREE.Object3D[] = [];
    stage.slots[0]!.root.traverse((o) => {
      if (o.name === 'ground') ground.push(o);
    });
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(x, y), stage.camera);
    return ray.intersectObjects(ground, false).length > 0;
  }

  it('is the backdrop of the last beat only', () => {
    expect(BACKDROP_IDS).toContain('woodland');
    expect(home.backdrop).toBe('woodland');
    expect(chapter.art?.backdrop).toBe('planet');
    expect(beatArt(chapter.art, chapter.beats[0]!.art)!.backdrop).toBe('planet');
  });

  it.each(BANDS)('%s: every foot is on the ground, lifted or not', (_, band) => {
    const stage = build(band);
    const floating: string[] = [];
    stage.slots.slice(1).forEach((slot, i) => {
      const box = new THREE.Box3().setFromObject(slot.root);
      const middle = (box.min.x + box.max.x) / 2;
      const quarter = (box.max.x - box.min.x) / 4;
      for (const x of [middle - quarter, middle, middle + quarter]) {
        // A little above the foot: the horizon is higher than the feet, not just level with them.
        const at = new THREE.Vector3(x, box.min.y + 0.08, 0).project(stage.camera);
        if (!groundAt(stage, at.x, at.y)) floating.push(`${i} at ${at.x}, ${at.y}`);
      }
    });
    expect(floating).toEqual([]);
    stage.dispose();
  });

  it('has sky above, and ground past both sides and the bottom', () => {
    const stage = build();
    for (const x of [-0.95, -0.5, 0, 0.5, 0.95]) expect(groundAt(stage, x, 0.65)).toBe(false);
    for (const [x, y] of [
      [-1.4, -0.4],
      [1.4, -0.4],
      [0, -1.4],
      [-1.4, -1.4],
      [1.4, -1.4],
    ] as const)
      expect(groundAt(stage, x, y), `${x}, ${y}`).toBe(true);
    stage.dispose();
  });

  it('has a few stars, all of them in the sky', () => {
    const stage = build();
    const stars = stage.slots[0]!.root.getObjectByName('stars') as THREE.Points;
    const position = stars.geometry.getAttribute('position');
    expect(position.count).toBeGreaterThanOrEqual(8);
    expect(position.count).toBeLessThanOrEqual(60);
    for (let i = 0; i < position.count; i++) {
      const at = new THREE.Vector3()
        .fromBufferAttribute(position, i)
        .applyMatrix4(stars.matrixWorld)
        .project(stage.camera);
      expect(groundAt(stage, at.x, at.y)).toBe(false);
      expect(at.y).toBeGreaterThan(0.45);
    }
    stage.dispose();
  });

  it("keeps every hill 3 to 1 darker than Molly's body, all but a thin lit crest", () => {
    // docs/art/STYLE-BIBLE.md asks for 3 to 1. When the stage lifts, any ridge can be behind her.
    const molly = new THREE.Color(0x9c6b3c);
    const luminance = (r: number, g: number, b: number): number =>
      0.2126 * r + 0.7152 * g + 0.0722 * b;
    const body = luminance(molly.r, molly.g, molly.b);

    const g = buildBackdrop(THREE, 'woodland');
    const ridges = g.children.filter((o): o is THREE.Mesh => o.name === 'ground');
    expect(ridges).toHaveLength(4);
    for (const [n, mesh] of ridges.entries()) {
      // Vertex colours are held as linear light, which is what luminance is made from.
      const position = mesh.geometry.getAttribute('position');
      const colour = mesh.geometry.getAttribute('color');
      // World units in one pixel of a 1280x720 picture, at this ridge's depth (camera at z 8).
      const pixel = ((8 - position.getZ(0)) * Math.tan((20 * Math.PI) / 180)) / 360;
      const column = (i: number): number => Math.round(position.getX(i) * 1000);
      const crest = new Map<number, number>();
      for (let i = 0; i < position.count; i++)
        crest.set(column(i), Math.max(crest.get(column(i)) ?? -Infinity, position.getY(i)));
      let worst = Infinity;
      let lit = Infinity;
      for (let i = 0; i < position.count; i++) {
        const depth = (crest.get(column(i))! - position.getY(i)) / pixel;
        if (depth < 0.5) continue;
        lit = Math.min(lit, depth);
        const under = luminance(colour.getX(i), colour.getY(i), colour.getZ(i));
        worst = Math.min(worst, (body + 0.05) / (under + 0.05));
      }
      expect(lit, `lit band of ridge ${n}, in pixels`).toBeLessThan(8);
      expect(worst, `ratio on ridge ${n}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('paints a solid dusk sky: page dark at the top, warm low down, never a strong red', () => {
    const [w, h] = [64, 216];
    const px = duskSkyPixels(w, h);
    const at = (share: number): number[] => {
      // Texture row 0 is the bottom; `share` is measured down from the top.
      const i = (Math.round((1 - share) * (h - 1)) * w + w / 2) * 4;
      return [...px.slice(i, i + 4)];
    };
    const top = at(0);
    for (const [k, page] of [11, 14, 42].entries())
      expect(Math.abs(top[k]! - page)).toBeLessThan(4);
    const [r, g, b] = at(0.36);
    expect(r!).toBeGreaterThan(b!);
    expect(r! + g! + b!).toBeGreaterThan(top[0]! + top[1]! + top[2]! + 150);
    for (let i = 0; i < px.length; i += 4) {
      expect(px[i + 3]).toBeGreaterThanOrEqual(254);
      expect(px[i]! > 170 && px[i + 1]! < 80 && px[i + 2]! < 80).toBe(false);
    }
  });
});
