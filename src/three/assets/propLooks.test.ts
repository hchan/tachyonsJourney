import * as THREE from 'three';
import { CHAPTERS } from '../../story/chapters';
import { describe, expect, it } from 'vitest';
import { collectGltfResources } from './GltfAssets';
import { DEFAULT_PROP_LOOK, PROP_LOOKS, buildPropLook, propLookFor } from './propLooks';

describe('propLooks', () => {
  it('looks up known ids', () => {
    expect(propLookFor('earth')).toBe(PROP_LOOKS.earth);
    expect(propLookFor('cosmic-string').shape).toBe('torus');
    expect(propLookFor('acorn').capColor).toBeDefined();
  });

  it('falls back to the icosahedron for unknown and inherited ids', () => {
    expect(propLookFor('no-such-prop')).toBe(DEFAULT_PROP_LOOK);
    expect(propLookFor('toString')).toBe(DEFAULT_PROP_LOOK);
    expect(DEFAULT_PROP_LOOK.shape).toBe('icosahedron');
  });

  it('builds a different geometry per shape', () => {
    const geo = (id: string) => (buildPropLook(THREE, id, 1) as THREE.Mesh).geometry.type;
    expect(geo('earth')).toBe('SphereGeometry');
    expect(geo('cosmic-string')).toBe('TorusGeometry');
    expect(geo('nope')).toBe('IcosahedronGeometry');
  });

  it('gives the acorn a cap and builds fresh resources every call', () => {
    const a = buildPropLook(THREE, 'acorn', 1);
    const b = buildPropLook(THREE, 'acorn', 1);
    expect(a.children).toHaveLength(2);
    expect((a.children[0] as THREE.Mesh).geometry).not.toBe((b.children[0] as THREE.Mesh).geometry);
  });

  it('has a look for every prop id the chapters use', () => {
    const missing = CHAPTERS.flatMap((c) => (c.art?.props ?? []).map((p) => p.id)).filter(
      (id) => !Object.hasOwn(PROP_LOOKS, id),
    );
    expect(missing).toEqual([]);
  });

  describe('accent and pattern data (T-1729)', () => {
    const all = { ...PROP_LOOKS, default: DEFAULT_PROP_LOOK };
    const hsl = (hex: number) => {
      const c = new THREE.Color(hex);
      const o = { h: 0, s: 0, l: 0 };
      c.getHSL(o);
      return { h: o.h * 360, s: o.s * 100 };
    };

    it('gives every look an accent colour and a pattern code', () => {
      for (const [id, look] of Object.entries(all)) {
        expect(look.accent, id).toBeTypeOf('number');
        expect(['bands', 'spots', 'rim'], id).toContain(look.pattern);
      }
    });

    it('has a distinct (colour, accent) pair per look and accent differs from colour', () => {
      const pairs = Object.values(all).map((l) => `${l.color}/${l.accent}`);
      expect(new Set(pairs).size).toBe(pairs.length);
      for (const [id, look] of Object.entries(all)) expect(look.accent, id).not.toBe(look.color);
    });

    it('has no saturated red accents (hue 345-20, saturation > 70%)', () => {
      for (const [id, look] of Object.entries(all)) {
        const { h, s } = hsl(look.accent);
        const red = (h >= 345 || h <= 20) && s > 70;
        expect(red, id).toBe(false);
      }
    });
  });

  describe('vertex colour pattern (T-1741)', () => {
    const colorsOf = (id: string) => {
      const mesh = (buildPropLook(THREE, id, 1) as THREE.Mesh).isMesh
        ? (buildPropLook(THREE, id, 1) as THREE.Mesh)
        : ((buildPropLook(THREE, id, 1) as THREE.Group).children[0] as THREE.Mesh);
      const attr = mesh.geometry.getAttribute('color');
      const count = (hex: number) => {
        const c = new THREE.Color(hex);
        let n = 0;
        for (let i = 0; i < attr.count; i++) {
          if (
            Math.abs(attr.getX(i) - c.r) < 1e-4 &&
            Math.abs(attr.getY(i) - c.g) < 1e-4 &&
            Math.abs(attr.getZ(i) - c.b) < 1e-4
          )
            n++;
        }
        return n;
      };
      return { mesh, count, total: attr.count };
    };

    it.each(Object.entries({ ...PROP_LOOKS, fallback: DEFAULT_PROP_LOOK }))(
      '%s has both its colour and its accent in the color attribute',
      (id, look) => {
        const { mesh, count, total } = colorsOf(id);
        expect((mesh.material as THREE.MeshStandardMaterial).vertexColors).toBe(true);
        expect(count(look.accent)).toBeGreaterThan(0);
        expect(count(look.color)).toBeGreaterThan(0);
        expect(count(look.accent) + count(look.color)).toBe(total);
      },
    );

    it('covers each pattern code in the table', () => {
      const patterns = new Set(Object.values(PROP_LOOKS).map((l) => l.pattern));
      expect([...patterns].sort()).toEqual(['bands', 'rim', 'spots']);
    });
  });

  describe.each(Object.keys(PROP_LOOKS))('dispose count for %s', (id) => {
    it('collects and frees one geometry and one material per mesh', () => {
      const obj = buildPropLook(THREE, id, 1);
      const meshes: THREE.Mesh[] = [];
      obj.traverse((n) => {
        if ((n as THREE.Mesh).isMesh) meshes.push(n as THREE.Mesh);
      });
      const capped = propLookFor(id).capColor !== undefined;
      expect(meshes.length).toBeGreaterThanOrEqual(capped ? 2 : 1);

      const found = [...collectGltfResources({ scene: obj })];
      const geometries = found.filter((r) => r instanceof THREE.BufferGeometry);
      const materials = found.filter((r) => r instanceof THREE.Material);
      expect(geometries).toHaveLength(meshes.length);
      expect(materials).toHaveLength(meshes.length);

      const fired = new Map<unknown, number>();
      for (const r of [...geometries, ...materials]) {
        (r as THREE.EventDispatcher<{ dispose: object }>).addEventListener('dispose', () =>
          fired.set(r, (fired.get(r) ?? 0) + 1),
        );
      }
      for (const r of found) r.dispose();
      for (const r of [...geometries, ...materials]) expect(fired.get(r)).toBe(1);
    });
  });
});
