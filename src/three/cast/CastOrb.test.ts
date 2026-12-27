import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CAST_IDS } from './castLooks';
import { CastOrb, SPEAK_SCALE, SPEAK_TWEEN_MS, sharedCastGeometryRefs } from './CastOrb';

function track(orbs: CastOrb[]): { live: number } {
  const state = { live: 0 };
  const seen = new Set<object>();
  for (const o of orbs) {
    for (const r of [o.mesh.geometry, o.mesh.material as THREE.Material]) {
      if (seen.has(r)) continue;
      seen.add(r);
      state.live++;
      r.addEventListener('dispose', () => state.live--);
    }
  }
  return state;
}

describe('CastOrb', () => {
  it('is one mesh, round enough to show no corners, sharing one geometry', () => {
    const orbs = CAST_IDS.map((id) => new CastOrb(THREE, id));
    const geo = orbs[0]!.mesh.geometry as THREE.SphereGeometry;
    expect(geo.parameters.widthSegments).toBeGreaterThanOrEqual(48);
    expect(geo.parameters.heightSegments).toBeGreaterThanOrEqual(32);
    // Still cheap: five orbs stay under 16k triangles.
    expect(geo.index!.count / 3).toBeLessThanOrEqual(3200);
    for (const o of orbs) {
      expect(o.mesh).toBeInstanceOf(THREE.Mesh);
      expect(o.mesh.children).toHaveLength(0);
      expect(o.mesh.geometry).toBe(geo);
    }
    expect(new Set(orbs.map((o) => o.mesh.material)).size).toBe(orbs.length);
    expect(sharedCastGeometryRefs()).toBe(orbs.length);
    orbs.forEach((o) => o.dispose());
  });

  it('frees every geometry and material on dispose, geometry with the last user', () => {
    const orbs = CAST_IDS.map((id) => new CastOrb(THREE, id));
    const mem = track(orbs);
    expect(mem.live).toBe(CAST_IDS.length + 1);
    orbs.slice(1).forEach((o) => o.dispose());
    expect(mem.live).toBe(2); // first orb's material + shared geometry
    orbs[0]!.dispose();
    orbs[0]!.dispose();
    expect(mem.live).toBe(0);
    expect(sharedCastGeometryRefs()).toBe(0);
  });

  it('bobs and blinks as a function of time, less when reduced', () => {
    const orb = new CastOrb(THREE, 'tera', 1);
    orb.update(0, false);
    const open = orb.mesh.position.y;
    orb.update(1000, false);
    const full = Math.abs(orb.mesh.position.y - 1);
    orb.update(1000, true);
    expect(Math.abs(orb.mesh.position.y - 1)).toBeLessThan(full);
    expect(open).not.toBe(1000);
    orb.update(4000 - 700 + 80, false);
    const mat = orb.mesh.material as THREE.ShaderMaterial;
    expect(mat.uniforms['uOpen']!.value).toBeLessThan(0.1);
    orb.dispose();
  });

  describe('speaking', () => {
    const glow = (o: CastOrb): number =>
      (o.mesh.material as THREE.ShaderMaterial).uniforms['uGlow']!.value as number;

    it('brightens and grows by elapsed time, then settles back', () => {
      const orb = new CastOrb(THREE, 'tera');
      orb.setBaseScale(0.5);
      orb.update(0, false);
      expect(glow(orb)).toBe(0);
      orb.setSpeaking(true);
      orb.update(SPEAK_TWEEN_MS / 2, false);
      expect(glow(orb)).toBeCloseTo(0.5);
      expect(orb.mesh.scale.x).toBeGreaterThan(0.5);
      expect(orb.mesh.scale.x).toBeLessThan(0.5 * SPEAK_SCALE);
      orb.update(SPEAK_TWEEN_MS * 5, false);
      expect(glow(orb)).toBe(1);
      expect(orb.mesh.scale.x).toBeCloseTo(0.5 * SPEAK_SCALE);
      orb.setSpeaking(false);
      orb.update(SPEAK_TWEEN_MS * 10, false);
      expect(glow(orb)).toBe(0);
      expect(orb.mesh.scale.x).toBeCloseTo(0.5);
      orb.dispose();
    });

    it('changes only brightness under reduced motion', () => {
      const orb = new CastOrb(THREE, 'tera');
      orb.setBaseScale(0.5);
      orb.update(0, true);
      orb.setSpeaking(true);
      orb.update(1000, true);
      expect(glow(orb)).toBe(1);
      expect(orb.mesh.scale.x).toBeCloseTo(0.5);
      orb.dispose();
    });
  });

  it('setBaseScale applies no speaking growth under reduced motion', () => {
    const orb = new CastOrb(THREE, 'tera');
    orb.update(0, true);
    orb.setSpeaking(true);
    orb.update(1000, true);
    orb.setBaseScale(0.7);
    expect(orb.mesh.scale.x).toBeCloseTo(0.7);
    orb.dispose();
  });

  it('frees the material and the geometry ref when the constructor throws', () => {
    const disposed: THREE.Material[] = [];
    const broken = {
      ...THREE,
      Mesh: class {
        constructor() {
          throw new Error('mesh failed');
        }
      },
      ShaderMaterial: class extends THREE.ShaderMaterial {
        constructor(p: THREE.ShaderMaterialParameters) {
          super(p);
          this.addEventListener('dispose', () => disposed.push(this));
        }
      },
    } as unknown as typeof THREE;
    expect(() => new CastOrb(broken, 'harry')).toThrow('mesh failed');
    expect(disposed).toHaveLength(1);
    expect(sharedCastGeometryRefs()).toBe(0);
  });
});
