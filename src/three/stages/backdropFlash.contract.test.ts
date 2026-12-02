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

/** Opacity of every material plus rotation of every descendant (not just direct children). */
function motionSnapshot(root: THREE.Object3D): string {
  const rotations: number[][] = [];
  root.traverse((o) => {
    if (o !== root) rotations.push([o.rotation.x, o.rotation.y, o.rotation.z]);
  });
  return JSON.stringify([materialsOf(root).map((m) => m.opacity), rotations]);
}

/** A made-up backdrop whose nested child spins even in reduced motion. */
function nestedSpinner(): THREE.Object3D {
  const group = new THREE.Group();
  const holder = new THREE.Group();
  const inner = new THREE.Group();
  inner.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial()));
  holder.add(inner);
  group.add(holder);
  group.userData.update = (t: number): void => {
    inner.rotation.z = t;
  };
  return group;
}

describe('backdrop flash contract', () => {
  it('detects a 5 Hz flasher (the contract can fail)', () => {
    const g = flasher();
    try {
      expect(worstReversalsPerSecond(g)).toBeGreaterThan(MAX_REVERSALS_PER_SECOND);
    } finally {
      disposeAll(g);
    }
  });

  it('the snapshot sees a nested spinner (the reduced-motion check can fail)', () => {
    const g = nestedSpinner();
    try {
      const update = g.userData.update as Update;
      update(0, true);
      const before = motionSnapshot(g);
      update(1, true);
      expect(motionSnapshot(g)).not.toBe(before);
    } finally {
      disposeAll(g);
    }
  });

  it.each([...BACKDROP_IDS])('%s stays at or under 3 reversals per second', (id) => {
    const g = buildBackdrop(THREE, id);
    try {
      expect(worstReversalsPerSecond(g)).toBeLessThanOrEqual(MAX_REVERSALS_PER_SECOND);
    } finally {
      disposeAll(g);
    }
  });

  it.each([...BACKDROP_IDS])('%s holds opacity and rotation still in reduced motion', (id) => {
    const g = buildBackdrop(THREE, id);
    try {
      const update = g.userData.update as Update | undefined;
      update?.(0, true);
      const before = motionSnapshot(g);
      for (let f = 1; f <= FPS * SECONDS; f++) {
        update?.(f / FPS, true);
        expect(motionSnapshot(g)).toBe(before);
      }
    } finally {
      disposeAll(g);
    }
  });
});
