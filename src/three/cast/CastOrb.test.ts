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
      // Only Molly has parts beyond the sphere: her two ears.
      expect(o.mesh.children).toHaveLength(o.id === 'molly' ? 2 : 0);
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

  it('takes a mood on its own material, and gives it up again', () => {
    const orb = new CastOrb(THREE, 'tachyon');
    const material = orb.mesh.material as THREE.ShaderMaterial;
    const sad = (): unknown => material.uniforms['uSad']!.value;
    expect(sad()).toBe(0);
    orb.setMood('sad');
    orb.update(1000, false);
    expect(sad()).toBe(1);
    expect(orb.mesh.material).toBe(material);
    orb.setMood(undefined);
    expect(sad()).toBe(0);
    orb.dispose();
    expect(sharedCastGeometryRefs()).toBe(0);
  });

  describe("Molly's ears", () => {
    const uniforms = (mesh: unknown): THREE.ShaderMaterial['uniforms'] =>
      ((mesh as THREE.Mesh).material as THREE.ShaderMaterial).uniforms;

    it('are two child meshes above the body, on its sphere and one material of their own', () => {
      const orb = new CastOrb(THREE, 'molly');
      const [left, right] = orb.mesh.children as THREE.Mesh[];
      expect(left!.position.x).toBeLessThan(0);
      expect(right!.position.x).toBe(-left!.position.x);
      for (const ear of [left!, right!]) {
        expect(ear.name).toBe('cast-molly-ear');
        expect(ear.geometry).toBe(orb.mesh.geometry);
        expect(ear.material).toBe(left!.material);
        expect(ear.material).not.toBe(orb.mesh.material);
        // It sticks out of the unit body, but not so far that neighbours or boxes are crowded.
        const reach = Math.hypot(ear.position.x, ear.position.y) + ear.scale.x;
        expect(reach).toBeGreaterThan(1.2);
        expect(Math.abs(ear.position.x) + ear.scale.x).toBeLessThan(1.2);
        expect(ear.position.y).toBeGreaterThan(0.5);
      }
      expect(sharedCastGeometryRefs()).toBe(1);
      orb.dispose();
    });

    it('bob, grow and light up with the body', () => {
      const orb = new CastOrb(THREE, 'molly');
      orb.setBaseScale(0.5);
      orb.update(0, false);
      const ear = orb.mesh.children[0] as THREE.Mesh;
      const before = ear.getWorldPosition(new THREE.Vector3());
      orb.setSpeaking(true);
      orb.update(1000, false);
      orb.mesh.updateMatrixWorld(true);
      expect(uniforms(ear)['uGlow']!.value).toBe(1);
      expect(ear.getWorldScale(new THREE.Vector3()).x).toBeCloseTo(
        ear.scale.x * 0.5 * SPEAK_SCALE,
      );
      const after = ear.getWorldPosition(new THREE.Vector3());
      expect(after.y - orb.mesh.position.y).toBeCloseTo(ear.position.y * orb.mesh.scale.y);
      expect(after.y).not.toBeCloseTo(before.y);
      orb.dispose();
    });

    it('are freed with her, once', () => {
      const orb = new CastOrb(THREE, 'molly');
      let freed = 0;
      (orb.mesh.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.Material>).material.addEventListener(
        'dispose',
        () => freed++,
      );
      orb.dispose();
      orb.dispose();
      expect(freed).toBe(1);
      expect(sharedCastGeometryRefs()).toBe(0);
    });

    it('leave nothing behind when the second ear cannot be built', () => {
      let meshes = 0;
      let made = 0;
      let freed = 0;
      const broken = {
        ...THREE,
        Mesh: class extends THREE.Mesh {
          constructor(g: THREE.BufferGeometry, m: THREE.Material) {
            super(g, m);
            if (++meshes === 3) throw new Error('ear failed');
          }
        },
        ShaderMaterial: class extends THREE.ShaderMaterial {
          constructor(p: THREE.ShaderMaterialParameters) {
            super(p);
            made++;
            this.addEventListener('dispose', () => freed++);
          }
        },
      } as unknown as typeof THREE;
      expect(() => new CastOrb(broken, 'molly')).toThrow('ear failed');
      expect(made).toBe(2);
      expect(freed).toBe(2);
      expect(sharedCastGeometryRefs()).toBe(0);
    });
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
