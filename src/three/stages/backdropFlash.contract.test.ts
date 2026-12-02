import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BACKDROP_IDS, buildBackdrop } from './backdrops';

const FPS = 60;
const SECONDS = 10;
const MAX_REVERSALS_PER_SECOND = 3;
const EPS = 1e-9;

type Update = (t: number, reducedMotion?: boolean) => void;

function materialsOf(root: THREE.Object3D): (THREE.Material & { opacity: number })[] {
  const out = new Set<THREE.Material & { opacity: number }>();
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material;
    for (const x of Array.isArray(m) ? m : m ? [m] : [])
      out.add(x as THREE.Material & { opacity: number });
  });
  return [...out];
}

function disposeAll(root: THREE.Object3D): void {
  const mats = new Set<THREE.Material>();
  root.traverse((o) => {
    const h = o as THREE.Mesh;
    h.geometry?.dispose();
    for (const m of Array.isArray(h.material) ? h.material : h.material ? [h.material] : []) {
      mats.add(m);
      for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose();
    }
  });
  for (const m of mats) m.dispose();
}

/** Worst count of opacity direction changes in any one-second window, over all materials. */
export function worstReversalsPerSecond(root: THREE.Object3D, reducedMotion = false): number {
  const update = root.userData.update as Update | undefined;
  const mats = materialsOf(root);
  const last = mats.map((m) => m.opacity);
  const dir = mats.map(() => 0);
  const perSecond = Array.from({ length: SECONDS }, () => mats.map(() => 0));
  for (let f = 1; f <= FPS * SECONDS; f++) {
    update?.(f / FPS, reducedMotion);
    const sec = Math.min(SECONDS - 1, Math.floor((f - 1) / FPS));
    mats.forEach((m, i) => {
      const d = m.opacity - (last[i] ?? 0);
      if (Math.abs(d) > EPS) {
        const s = Math.sign(d);
        if (dir[i] !== 0 && s !== dir[i]) (perSecond[sec] as number[])[i]!++;
        dir[i] = s;
        last[i] = m.opacity;
      }
    });
  }
  return Math.max(0, ...perSecond.flat());
}

/** A made-up backdrop that flashes at 5 Hz. */
function flasher(): THREE.Object3D {
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ transparent: true });
  group.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material));
  group.userData.update = (t: number): void => {
    material.opacity = 0.5 + 0.5 * Math.sin(t * 5 * Math.PI * 2);
  };
  return group;
}

describe('backdrop flash contract', () => {
  it('detects a 5 Hz flasher (the contract can fail)', () => {
    const g = flasher();
    expect(worstReversalsPerSecond(g)).toBeGreaterThan(MAX_REVERSALS_PER_SECOND);
    disposeAll(g);
  });

  it.each([...BACKDROP_IDS])('%s stays at or under 3 reversals per second', (id) => {
    const g = buildBackdrop(THREE, id);
    expect(worstReversalsPerSecond(g)).toBeLessThanOrEqual(MAX_REVERSALS_PER_SECOND);
    disposeAll(g);
  });

  it.each([...BACKDROP_IDS])('%s holds opacity and rotation still in reduced motion', (id) => {
    const g = buildBackdrop(THREE, id);
    const update = g.userData.update as Update | undefined;
    const snap = (): string =>
      JSON.stringify([
        materialsOf(g).map((m) => m.opacity),
        g.children.map((c) => [c.rotation.x, c.rotation.y, c.rotation.z]),
      ]);
    update?.(0, true);
    const before = snap();
    for (let f = 1; f <= FPS * SECONDS; f++) {
      update?.(f / FPS, true);
      expect(snap()).toBe(before);
    }
    disposeAll(g);
  });
});
