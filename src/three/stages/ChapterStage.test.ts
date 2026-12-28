import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../../story/chapters';
import { beatArt, type ChapterArt, type StagedArt } from '../../story/types';
import { PROP_LOOKS } from '../assets/propLooks';
import type { GltfLike, GltfSource } from '../assets/GltfAssets';
import { EAR_RADIUS, EAR_Y, SPEAK_SCALE, sharedCastGeometryRefs } from '../cast/CastOrb';
import { BOB_AMPLITUDE, CAST_IDS, CAST_LOOKS, type CastId } from '../cast/castLooks';
import { ChapterStage, type ClearBand } from './ChapterStage';
import { REDUCED_MOTION_FACTOR } from './PlanetStage';
import { BACKDROP_IDS, starPositions } from './backdrops';

const art: ChapterArt = {
  backdrop: 'sky-a',
  props: [
    { id: 'rock', slot: 'left' },
    { id: 'ring', slot: 'right' },
  ],
  cast: ['tachyon'],
};

/** Counts geometries, materials and textures like renderer.info.memory: up on first sight, down on dispose. */
function countMemory(stage: ChapterStage): { live: number } {
  const state = { live: 0 };
  const seen = new Set<object>();
  const watch = (r: THREE.BufferGeometry | THREE.Material | THREE.Texture) => {
    if (seen.has(r)) return;
    seen.add(r);
    state.live++;
    r.addEventListener('dispose', () => state.live--);
  };
  stage.scene.traverse((o) => {
    const h = o as THREE.Mesh;
    if (h.geometry) watch(h.geometry);
    const mats = Array.isArray(h.material) ? h.material : h.material ? [h.material] : [];
    for (const m of mats) {
      watch(m);
      for (const v of Object.values(m)) if (v instanceof THREE.Texture) watch(v);
    }
  });
  return state;
}

describe('ChapterStage cast orbs', () => {
  const castOf = (ids: string[]) => ({ backdrop: 'sky-a', props: [], cast: ids }) as ChapterArt;
  const find = (stage: ChapterStage, name: string) => {
    let hit: THREE.Mesh | undefined;
    stage.scene.traverse((o) => {
      if (o.name === name) hit = o as THREE.Mesh;
    });
    return hit;
  };

  it('draws a known cast id as a CastOrb with a ShaderMaterial', () => {
    const stage = new ChapterStage(THREE, castOf(['ingrid']));
    expect((find(stage, 'cast-ingrid')?.material as THREE.Material).type).toBe('ShaderMaterial');
    stage.dispose();
  });

  it('keeps the stand-in for an unknown cast id', () => {
    const stage = new ChapterStage(THREE, castOf(['nobody']));
    expect(find(stage, 'cast-nobody')).toBeUndefined();
    expect(sharedCastGeometryRefs()).toBe(0);
    stage.dispose();
  });

  it('frees the shared geometry and the orb material exactly once', () => {
    const stage = new ChapterStage(THREE, castOf(['ingrid', 'tera']));
    expect(sharedCastGeometryRefs()).toBe(2);
    const mat = find(stage, 'cast-ingrid')!.material as THREE.Material;
    let disposed = 0;
    mat.addEventListener('dispose', () => disposed++);
    stage.dispose();
    expect(sharedCastGeometryRefs()).toBe(0);
    expect(disposed).toBe(1);
  });

  it('moves the orb by time, and less under reduced motion', () => {
    const stage = new ChapterStage(THREE, castOf(['ingrid']));
    const orb = find(stage, 'cast-ingrid')!;
    const swing = (reduced: boolean) => {
      stage.setReducedMotion(reduced);
      let lo = Infinity;
      let hi = -Infinity;
      for (let t = 0; t < 2600; t += 100) {
        stage.update(t);
        lo = Math.min(lo, orb.position.y);
        hi = Math.max(hi, orb.position.y);
      }
      return hi - lo;
    };
    const normal = swing(false);
    expect(normal).toBeGreaterThan(0);
    expect(swing(true)).toBeLessThan(normal);
    stage.dispose();
  });
});

describe('ChapterStage.highlightSpeaker', () => {
  const art2 = { backdrop: 'sky-a', props: [], cast: ['ingrid', 'tera', 'nobody'] } as ChapterArt;
  let t = 0;
  /** Advance the stage clock well past the 200 ms tween, in small steps. */
  const run = (stage: ChapterStage): void => {
    for (let i = 0; i < 20; i++) stage.update((t += 50));
  };
  const glowOf = (stage: ChapterStage, name: string): number => {
    let v = -1;
    stage.scene.traverse((o) => {
      if (o.name === name)
        v = ((o as THREE.Mesh).material as THREE.ShaderMaterial).uniforms['uGlow']!.value;
    });
    return v;
  };

  it('lights exactly one orb, and nobody for null, the narrator or an off-stage id', () => {
    const stage = new ChapterStage(THREE, art2);
    stage.highlightSpeaker('tera');
    run(stage);
    expect(glowOf(stage, 'cast-tera')).toBe(1);
    expect(glowOf(stage, 'cast-ingrid')).toBe(0);
    stage.highlightSpeaker('ingrid');
    run(stage);
    expect(glowOf(stage, 'cast-tera')).toBe(0);
    expect(glowOf(stage, 'cast-ingrid')).toBe(1);
    for (const none of [null, 'narrator', 'molly']) {
      stage.highlightSpeaker(none);
      run(stage);
      expect(glowOf(stage, 'cast-ingrid')).toBe(0);
      stage.highlightSpeaker('ingrid');
      run(stage);
    }
    stage.dispose();
  });

  it('lights garry-green for the speaker garry, and both for harry-and-helen not joined', () => {
    const art = {
      backdrop: 'sky-a',
      props: [],
      cast: ['harry', 'helen', 'garry-green'],
    } as ChapterArt;
    const stage = new ChapterStage(THREE, art);
    stage.highlightSpeaker('garry');
    run(stage);
    expect(glowOf(stage, 'cast-garry-green')).toBe(1);
    expect(glowOf(stage, 'cast-harry')).toBe(0);
    const glows = () =>
      ['cast-harry', 'cast-helen', 'cast-garry-green'].map((n) => glowOf(stage, n));
    stage.highlightSpeaker('harry-and-helen');
    run(stage);
    expect(glows()).toEqual([1, 1, 0]);
    // Tera is not on this stage.
    stage.highlightSpeaker('girl-tachyon');
    run(stage);
    expect(glows()).toEqual([0, 0, 0]);
    stage.dispose();
  });
});

describe('ChapterStage joined pair', () => {
  const joinedArt: StagedArt = {
    backdrop: 'star-core',
    props: [],
    cast: ['tachyon', 'harry', 'helen'],
    joined: ['harry', 'helen'],
  };
  let t = 0;
  const run = (stage: ChapterStage): void => {
    for (let i = 0; i < 20; i++) stage.update((t += 50));
  };
  const mesh = (stage: ChapterStage, name: string): THREE.Mesh =>
    stage.scene.getObjectByName(name) as THREE.Mesh;
  const glow = (stage: ChapterStage, name: string): number =>
    (mesh(stage, name).material as THREE.ShaderMaterial).uniforms['uGlow']!.value;
  const lit = (stage: ChapterStage): number[] =>
    ['cast-tachyon', 'cast-harry', 'cast-helen'].map((n) => glow(stage, n));
  const x = (stage: ChapterStage, name: string): number =>
    mesh(stage, name).getWorldPosition(new THREE.Vector3()).x;

  it('harry-and-helen lights both, and the narrator lights nobody', () => {
    const stage = new ChapterStage(THREE, joinedArt);
    stage.highlightSpeaker('harry-and-helen');
    run(stage);
    expect(lit(stage)).toEqual([0, 1, 1]);
    stage.highlightSpeaker('narrator');
    run(stage);
    expect(lit(stage)).toEqual([0, 0, 0]);
    stage.highlightSpeaker('tachyon');
    run(stage);
    expect(lit(stage)).toEqual([1, 0, 0]);
    stage.dispose();
  });

  it('girl-tachyon lights tera, who is the same character', () => {
    const stage = new ChapterStage(THREE, {
      backdrop: 'wormhole',
      props: [],
      cast: ['tachyon', 'tera'],
    });
    stage.highlightSpeaker('girl-tachyon');
    run(stage);
    expect(glow(stage, 'cast-tera')).toBe(1);
    expect(glow(stage, 'cast-tachyon')).toBe(0);
    stage.dispose();
  });

  it('presses the two together, overlapping slightly, with the row still centred', () => {
    const stage = new ChapterStage(THREE, joinedArt);
    stage.scene.updateMatrixWorld(true);
    const r = mesh(stage, 'cast-harry').scale.x;
    const gap = x(stage, 'cast-helen') - x(stage, 'cast-harry');
    expect(gap).toBeLessThan(2 * r);
    // The seam is at half the gap: it must stay outside each face (half a radius wide, and some).
    expect(gap / 2).toBeGreaterThan(0.7 * r);
    expect(x(stage, 'cast-tachyon') + x(stage, 'cast-helen')).toBeCloseTo(0, 6);
    expect(x(stage, 'cast-harry') - x(stage, 'cast-tachyon')).toBeGreaterThan(2 * r);
    stage.dispose();
  });

  it('bobs the two as one shape', () => {
    const stage = new ChapterStage(THREE, joinedArt);
    for (let ms = 0; ms <= 3000; ms += 100) {
      stage.update(ms);
      expect(mesh(stage, 'cast-helen').position.y).toBe(mesh(stage, 'cast-harry').position.y);
    }
    stage.dispose();
  });

  it('adds one soft glow behind the pair, and none without one', () => {
    const count = (stage: ChapterStage): THREE.Object3D[] =>
      stage.scene.children.filter((o) => o.name === 'joined-glow');
    const stage = new ChapterStage(THREE, joinedArt);
    expect(count(stage)).toHaveLength(1);
    const halo = count(stage)[0] as THREE.Mesh;
    expect(halo.position.z).toBeLessThan(0);
    const material = halo.material as THREE.MeshBasicMaterial;
    expect(material.depthWrite).toBe(false);
    const opacity = material.opacity;
    run(stage);
    expect(material.opacity).toBe(opacity);
    stage.dispose();
    const plain = new ChapterStage(THREE, { ...joinedArt, joined: undefined });
    expect(count(plain)).toHaveLength(0);
    plain.dispose();
  });

  it('frees everything, the glow included, over two restarts', () => {
    for (let cycle = 0; cycle < 2; cycle++) {
      const stage = new ChapterStage(THREE, joinedArt);
      const mem = countMemory(stage);
      const halo = stage.scene.getObjectByName('joined-glow') as THREE.Mesh;
      let freed = 0;
      const material = halo.material as THREE.MeshBasicMaterial;
      for (const res of [halo.geometry, material, material.map!]) {
        (res as THREE.EventDispatcher<{ dispose: object }>).addEventListener(
          'dispose',
          () => freed++,
        );
      }
      stage.update(0);
      stage.dispose();
      expect(freed).toBe(3);
      expect(mem.live).toBe(0);
      expect(sharedCastGeometryRefs()).toBe(0);
    }
  });
});

describe('ChapterStage leaving friend', () => {
  const donum: StagedArt = { backdrop: 'planet', props: [], cast: ['tachyon', 'garry-green'] };
  const mesh = (stage: ChapterStage, id: string): THREE.Mesh =>
    stage.scene.getObjectByName(`cast-${id}`) as THREE.Mesh;
  const material = (stage: ChapterStage, id: string): THREE.ShaderMaterial =>
    mesh(stage, id).material as THREE.ShaderMaterial;
  const at = (stage: ChapterStage, id: string): { x: number; r: number } => {
    stage.scene.updateMatrixWorld(true);
    return {
      x: mesh(stage, id).getWorldPosition(new THREE.Vector3()).x,
      r: mesh(stage, id).getWorldScale(new THREE.Vector3()).x,
    };
  };
  const shown = (stage: ChapterStage, id: string): boolean => {
    let o: THREE.Object3D | null = mesh(stage, id);
    while (o && o.visible) o = o.parent;
    return o === null;
  };
  /** How solid the orb is drawn: 1 until it starts to fade. */
  const alpha = (stage: ChapterStage, id: string): number => {
    const m = material(stage, id);
    return m.blending === THREE.CustomBlending ? m.blendAlpha : 1;
  };
  /** Frames of 20 ms from `from` for `ms`; `each` looks at every one. Returns the end time. */
  const run = (stage: ChapterStage, from: number, ms: number, each?: () => void): number => {
    for (let t = from + 20; t <= from + ms; t += 20) {
      stage.update(t);
      each?.();
    }
    return from + ms;
  };

  it('fades him out, then moves the one who stays to where he would stand alone', () => {
    const alone = new ChapterStage(THREE, { ...donum, cast: ['tachyon'] });
    const stage = new ChapterStage(THREE, donum);
    stage.update(0);
    const before = at(stage, 'tachyon');
    stage.leave('garry-green');
    const t = run(stage, 0, 500);
    expect(shown(stage, 'garry-green')).toBe(true);
    expect(alpha(stage, 'garry-green')).toBeGreaterThan(0);
    expect(alpha(stage, 'garry-green')).toBeLessThan(1);
    expect(material(stage, 'garry-green').transparent).toBe(true);
    expect(at(stage, 'tachyon').x).toBeCloseTo(before.x, 6);
    run(stage, t, 3000);
    expect(shown(stage, 'garry-green')).toBe(false);
    expect(shown(stage, 'tachyon')).toBe(true);
    expect(at(stage, 'tachyon').x).toBeCloseTo(at(alone, 'tachyon').x, 6);
    expect(at(stage, 'tachyon').r).toBeCloseTo(at(alone, 'tachyon').r, 6);
    alone.dispose();
    stage.dispose();
  });

  it.each([
    ['garry-green', ['tachyon', 'garry-green']],
    ['tachyon', ['tachyon', 'harry', 'helen']],
    ['harry', ['tachyon', 'harry', 'helen']],
    ['molly', ['tachyon', 'tera', 'harry', 'helen', 'molly']],
  ])('%s leaving %j makes no overlap and no jump', (who, cast) => {
    const stage = new ChapterStage(THREE, { ...donum, cast });
    const smaller = new ChapterStage(THREE, { ...donum, cast: cast.filter((c) => c !== who) });
    stage.update(0);
    stage.leave(who);
    let last = cast.map((id) => at(stage, id).x);
    run(stage, 0, 4000, () => {
      const seen = cast.filter((id) => shown(stage, id)).map((id) => at(stage, id));
      seen.forEach((a, i) => {
        const b = seen[i + 1];
        if (b) expect(b.x - a.x).toBeGreaterThan(a.r + b.r);
      });
      const now = cast.map((id) => at(stage, id).x);
      now.forEach((x, i) => expect(Math.abs(x - last[i]!)).toBeLessThan(0.15));
      last = now;
    });
    for (const id of cast.filter((c) => c !== who)) {
      expect(at(stage, id).x).toBeCloseTo(at(smaller, id).x, 6);
      expect(at(stage, id).r).toBeCloseTo(at(smaller, id).r, 6);
    }
    stage.dispose();
    smaller.dispose();
  });

  it('leaves at once, before any frame, for a stage that arrives late', () => {
    for (const reducedMotion of [false, true]) {
      const stage = new ChapterStage(THREE, donum, { reducedMotion });
      stage.leave('garry-green', true);
      expect(shown(stage, 'garry-green')).toBe(false);
      expect(at(stage, 'tachyon').x).toBeCloseTo(0, 6);
      run(stage, 0, 2000);
      expect(shown(stage, 'garry-green')).toBe(false);
      expect(at(stage, 'tachyon').x).toBeCloseTo(0, 6);
      stage.dispose();
    }
  });

  it('under reduced motion only fades, shortly, and nobody moves', () => {
    const stage = new ChapterStage(THREE, donum, { reducedMotion: true });
    stage.update(0);
    const before = at(stage, 'tachyon');
    stage.leave('garry-green');
    const t = run(stage, 0, 100);
    expect(alpha(stage, 'garry-green')).toBeGreaterThan(0);
    expect(alpha(stage, 'garry-green')).toBeLessThan(1);
    run(stage, t, 3000, () => expect(at(stage, 'tachyon')).toEqual(before));
    expect(shown(stage, 'garry-green')).toBe(false);
    stage.dispose();
    const quick = new ChapterStage(THREE, donum, { reducedMotion: true });
    quick.update(0);
    quick.leave('garry-green');
    run(quick, 0, 400);
    expect(shown(quick, 'garry-green')).toBe(false);
    quick.dispose();
  });

  it('holds still when reduced motion turns on mid-way, and goes on from there when off', () => {
    const stage = new ChapterStage(THREE, donum);
    stage.update(0);
    const start = at(stage, 'tachyon').x;
    stage.leave('garry-green');
    let t = run(stage, 0, 1500);
    const held = at(stage, 'tachyon').x;
    expect(held).toBeGreaterThan(start);
    expect(held).toBeLessThan(0);
    stage.setReducedMotion(true);
    t = run(stage, t, 1000);
    expect(at(stage, 'tachyon').x).toBeCloseTo(held, 6);
    stage.setReducedMotion(false);
    stage.update(t + 20);
    expect(Math.abs(at(stage, 'tachyon').x - held)).toBeLessThan(0.15);
    run(stage, t + 20, 2000);
    expect(at(stage, 'tachyon').x).toBeCloseTo(0, 6);
    stage.dispose();
  });

  it('a friend who has gone is not lit and no longer blinks; those who stay still light up', () => {
    const stage = new ChapterStage(THREE, donum);
    stage.highlightSpeaker('garry');
    let t = run(stage, 0, 400);
    expect(material(stage, 'garry-green').uniforms['uGlow']!.value).toBe(1);
    stage.leave('garry-green');
    stage.highlightSpeaker('garry');
    t = run(stage, t, 3000);
    const uniforms = material(stage, 'garry-green').uniforms;
    expect(uniforms['uGlow']!.value).toBe(0);
    const still = [uniforms['uOpen']!.value, mesh(stage, 'garry-green').position.y];
    run(stage, t, 5000, () => {
      expect([uniforms['uOpen']!.value, mesh(stage, 'garry-green').position.y]).toEqual(still);
    });
    stage.highlightSpeaker('tachyon');
    run(stage, t + 5000, 400);
    expect(material(stage, 'tachyon').uniforms['uGlow']!.value).toBe(1);
    stage.dispose();
  });

  it("changes nothing on the other orbs' materials", () => {
    const stage = new ChapterStage(THREE, donum);
    stage.update(0);
    stage.leave('garry-green');
    run(stage, 0, 500);
    expect(material(stage, 'tachyon').transparent).toBe(false);
    expect(material(stage, 'tachyon').blending).toBe(THREE.NormalBlending);
    stage.dispose();
    const next = new ChapterStage(THREE, donum);
    next.update(0);
    expect(shown(next, 'garry-green')).toBe(true);
    expect(alpha(next, 'garry-green')).toBe(1);
    expect(material(next, 'garry-green').transparent).toBe(false);
    next.dispose();
  });

  it('frees everything when disposed in the middle of the fade, over two restarts', () => {
    for (let cycle = 0; cycle < 2; cycle++) {
      const stage = new ChapterStage(THREE, donum);
      const mem = countMemory(stage);
      stage.update(0);
      stage.leave('garry-green');
      run(stage, 0, 400);
      stage.dispose();
      expect(mem.live).toBe(0);
      expect(sharedCastGeometryRefs()).toBe(0);
      stage.leave('tachyon');
      stage.update(900);
    }
  });

  it('ignores someone not on stage, and a second call for the same one', () => {
    const stage = new ChapterStage(THREE, donum);
    stage.update(0);
    stage.leave('molly');
    stage.leave('garry-green');
    const t = run(stage, 0, 500);
    const faded = alpha(stage, 'garry-green');
    stage.leave('garry-green');
    stage.update(t);
    expect(alpha(stage, 'garry-green')).toBe(faded);
    expect(shown(stage, 'tachyon')).toBe(true);
    stage.dispose();
  });

  it('keeps Tachyon alone clear of the planet and whole on screen', () => {
    const stage = new ChapterStage(THREE, donum);
    stage.leave('garry-green', true);
    stage.resize(1280, 720);
    stage.camera.updateMatrixWorld();
    stage.scene.updateMatrixWorld(true);
    let planetLeft = Infinity;
    stage.slots[0]!.root.traverse((o) => {
      const sphere = o as THREE.Mesh;
      if (!(sphere.geometry instanceof THREE.SphereGeometry)) return;
      const position = sphere.geometry.getAttribute('position');
      for (let i = 0; i < position.count; i++) {
        const v = new THREE.Vector3().fromBufferAttribute(position, i);
        v.applyMatrix4(sphere.matrixWorld).project(stage.camera);
        planetLeft = Math.min(planetLeft, v.x);
      }
    });
    const { x, r } = at(stage, 'tachyon');
    const edge = new THREE.Vector3(x + r * SPEAK_SCALE, 0, 0).project(stage.camera).x;
    expect(Number.isFinite(planetLeft)).toBe(true);
    // Sixteen pixels of sky at least.
    expect(((planetLeft - edge) / 2) * 1280).toBeGreaterThan(16);
    stage.dispose();
  });
});

describe('ChapterStage moods', () => {
  const sadArt: StagedArt = {
    backdrop: 'nebula',
    props: [],
    cast: ['tachyon', 'harry'],
    moods: { tachyon: 'sad' },
  };
  const sad = (stage: ChapterStage): unknown[] =>
    ['cast-tachyon', 'cast-harry'].map(
      (n) =>
        ((stage.scene.getObjectByName(n) as THREE.Mesh).material as THREE.ShaderMaterial).uniforms[
          'uSad'
        ]!.value,
    );

  it('gives the mood to the one named, and the next stage is back to the default', () => {
    const stage = new ChapterStage(THREE, sadArt);
    stage.update(0);
    expect(sad(stage)).toEqual([1, 0]);
    stage.dispose();
    const next = new ChapterStage(THREE, { ...sadArt, moods: undefined });
    next.update(0);
    expect(sad(next)).toEqual([0, 0]);
    next.dispose();
    expect(sharedCastGeometryRefs()).toBe(0);
  });
});

describe('ChapterStage cast orbs after dispose and under a model', () => {
  const cast: ChapterArt = { backdrop: 'sky-a', props: [], cast: ['ingrid'] };

  it('update after dispose poses no orb', () => {
    const stage = new ChapterStage(THREE, cast);
    let orb: THREE.Object3D | undefined;
    stage.scene.traverse((o) => {
      if (o.name === 'cast-ingrid') orb = o;
    });
    stage.update(0);
    stage.update(700);
    stage.dispose();
    const y = orb!.position.y;
    stage.update(1300);
    expect(orb!.position.y).toBe(y);
  });

  it('a model loading over an orb, then dispose, frees the orb once', async () => {
    let orbMat: THREE.Material | undefined;
    const stageRef: { s?: ChapterStage } = {};
    const source: GltfSource = {
      async loadAsync(): Promise<GltfLike> {
        stageRef.s!.scene.traverse((o) => {
          if (o.name === 'cast-ingrid') orbMat = (o as THREE.Mesh).material as THREE.Material;
        });
        const scene = new THREE.Group();
        scene.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()));
        return { scene };
      },
    };
    const stage = new ChapterStage(THREE, cast, {
      catalog: { ingrid: { modelId: 'm' } },
      resolveUrl: (id) => id,
      source,
    });
    stageRef.s = stage;
    expect(sharedCastGeometryRefs()).toBe(1);
    await stage.loadArt();
    expect(stage.slots[1]!.showingPlaceholder).toBe(false);
    let disposed = 0;
    orbMat!.addEventListener('dispose', () => disposed++);
    stage.dispose();
    expect(sharedCastGeometryRefs()).toBe(0);
    expect(disposed).toBe(1);
  });
});

describe('ChapterStage', () => {
  it('builds a slot per backdrop, prop and cast member', () => {
    const stage = new ChapterStage(THREE, art);
    expect(stage.slots).toHaveLength(4);
    expect(stage.slots.every((s) => s.showingPlaceholder)).toBe(true);
    stage.dispose();
  });

  it('works with no art at all', () => {
    const stage = new ChapterStage(THREE, undefined);
    expect(stage.slots).toHaveLength(1);
    stage.dispose();
  });

  it('frees geometries, materials and textures over two enter/exit cycles', () => {
    for (let cycle = 0; cycle < 2; cycle++) {
      const stage = new ChapterStage(THREE, art);
      const mem = countMemory(stage);
      expect(mem.live).toBeGreaterThan(0);
      let textures = 0;
      stage.scene.traverse((o) => {
        const m = (o as THREE.Points).material as THREE.PointsMaterial | undefined;
        if (m?.map) textures++;
      });
      expect(textures).toBe(1);
      stage.dispose();
      expect(mem.live).toBe(0);
      expect(stage.isDisposed).toBe(true);
    }
  });

  it('draws each known prop id with its own shape and frees it all on dispose', () => {
    const many: ChapterArt = {
      backdrop: 'sky-a',
      props: [
        { id: 'earth', slot: 'a' },
        { id: 'acorn', slot: 'b' },
        { id: 'cosmic-string', slot: 'c' },
        { id: 'mystery', slot: 'd' },
      ],
      cast: [],
    };
    const stage = new ChapterStage(THREE, many);
    const mem = countMemory(stage);
    const meshCounts = stage.slots.slice(1).map((s) => {
      let n = 0;
      s.root.traverse((o) => {
        if (o instanceof THREE.Mesh && o.geometry.getAttribute('position')) n++;
      });
      return n;
    });
    expect(meshCounts).toHaveLength(4);
    for (const n of meshCounts) expect(n).toBeGreaterThanOrEqual(1);
    expect(mem.live).toBeGreaterThan(0);
    stage.dispose();
    expect(mem.live).toBe(0);
  });

  it('spins props from time and slows under reduced motion, without a jump', () => {
    const normal = new ChapterStage(THREE, art);
    const reduced = new ChapterStage(THREE, art, { reducedMotion: true });
    for (const s of [normal, reduced]) {
      s.update(0);
      s.update(5000);
    }
    const prop = (s: ChapterStage) => s.slots[1]!.root.rotation.y;
    expect(prop(normal)).toBeGreaterThan(0);
    expect(prop(reduced)).toBeCloseTo(prop(normal) * REDUCED_MOTION_FACTOR, 6);
    expect(normal.slots[0]!.root.rotation.y).toBe(0);
    normal.dispose();
    reduced.dispose();
  });

  it('drives the backdrop fade from loop time, and holds it at 1 under reduced motion', () => {
    const levels = (s: ChapterStage): number[] => {
      const out: number[] = [];
      s.scene.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | undefined;
        if (m && o.parent?.userData.update) out.push(m.opacity);
      });
      return out;
    };
    const nebula: ChapterArt = { backdrop: 'nebula', props: [], cast: [] };
    const normal = new ChapterStage(THREE, nebula);
    const reduced = new ChapterStage(THREE, nebula, { reducedMotion: true });
    const base = levels(reduced);
    const seen = new Set<number>();
    for (let t = 0; t <= 20000; t += 1000) {
      normal.update(t);
      reduced.update(t);
      for (const v of levels(normal)) seen.add(Math.round(v * 1000));
      expect(levels(reduced)).toEqual(base);
    }
    expect(seen.size).toBeGreaterThan(2);
    normal.dispose();
    reduced.dispose();
  });

  it.each([...BACKDROP_IDS])('backdrop %s frees all its memory on dispose', (id) => {
    const stage = new ChapterStage(THREE, { backdrop: id, props: [], cast: [] });
    const mem = countMemory(stage);
    expect(mem.live).toBeGreaterThan(0);
    stage.update(0);
    stage.update(3000);
    stage.dispose();
    expect(mem.live).toBe(0);
  });

  it('makes the same stars for the same id', () => {
    expect(starPositions('a', 10)).toEqual(starPositions('a', 10));
    expect(starPositions('a', 10)).not.toEqual(starPositions('b', 10));
  });

  describe('with catalogued models', () => {
    const catalog = { 'sky-a': { modelId: 'm' }, rock: { modelId: 'm' } };
    const one: ChapterArt = { backdrop: 'sky-a', props: [{ id: 'rock', slot: 'left' }], cast: [] };
    let live = 0;
    const track = <T extends THREE.BufferGeometry | THREE.Material>(r: T): T => {
      live++;
      (r as THREE.EventDispatcher<{ dispose: object }>).addEventListener('dispose', () => live--);
      return r;
    };
    function gated(): { source: GltfSource; open: () => void } {
      let open!: () => void;
      const gate = new Promise<void>((resolve) => (open = resolve));
      const source: GltfSource = {
        async loadAsync(): Promise<GltfLike> {
          await gate;
          const map = new THREE.DataTexture(new Uint8Array(4), 1, 1);
          const scene = new THREE.Group();
          const material = track(new THREE.MeshStandardMaterial({ map }));
          scene.add(new THREE.Mesh(track(new THREE.BoxGeometry()), material));
          live++;
          map.addEventListener('dispose', () => live--);
          return { scene };
        },
      };
      return { source, open };
    }
    const opts = (source: GltfSource) => ({ catalog, resolveUrl: (id: string) => id, source });

    it('frees placeholders, models and textures when disposed after the load', async () => {
      live = 0;
      const { source, open } = gated();
      const stage = new ChapterStage(THREE, one, opts(source));
      const mem = countMemory(stage);
      const loading = stage.loadArt();
      open();
      await loading;
      expect(stage.slots.some((s) => !s.showingPlaceholder)).toBe(true);
      stage.dispose();
      expect(mem.live).toBe(0);
      expect(live).toBe(0);
    });

    it('frees a model that arrives after dispose and never shows it', async () => {
      live = 0;
      const { source, open } = gated();
      const stage = new ChapterStage(THREE, one, opts(source));
      const mem = countMemory(stage);
      const loading = stage.loadArt();
      stage.dispose();
      open();
      await loading;
      expect(mem.live).toBe(0);
      expect(live).toBe(0);
      let meshes = 0;
      stage.scene.traverse((o) => {
        if (o instanceof THREE.Mesh) meshes++;
      });
      expect(meshes).toBe(0);
    });

    it('setReducedMotion reaches slots that are already built', async () => {
      const { source, open } = gated();
      const stage = new ChapterStage(THREE, one, opts(source));
      const loading = stage.loadArt();
      stage.setReducedMotion(true);
      open();
      await loading;
      const model = stage.slots[1]!.root.children[1]!.children[0] as THREE.Mesh;
      expect((model.material as THREE.Material).transparent).toBe(false);
      stage.dispose();
    });
  });
});

describe('ChapterStage framing at 1280x720', () => {
  const W = 1280;
  const H = 720;
  /**
   * Top of a normal-size dialogue box holding a speaker and two lines of text: it sits
   * 56 px above the bottom (DialogueBox.ts) and is about 100 px tall. A little spare.
   */
  const DIALOGUE_TOP = 540;

  interface Rect {
    name: string;
    left: number;
    right: number;
    top: number;
    bottom: number;
  }

  const project = (stage: ChapterStage, p: THREE.Vector3): { x: number; y: number } => {
    const v = p.clone().project(stage.camera);
    return { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H };
  };

  const rectOf = (stage: ChapterStage, name: string, points: THREE.Vector3[]): Rect => {
    const screen = points.map((p) => project(stage, p));
    return {
      name,
      left: Math.min(...screen.map((p) => p.x)),
      right: Math.max(...screen.map((p) => p.x)),
      top: Math.min(...screen.map((p) => p.y)),
      bottom: Math.max(...screen.map((p) => p.y)),
    };
  };

  /** Screen rectangles at the worst case: every orb as big as a speaker, at both ends of its bob. */
  function frame(art: ChapterArt): { cast: Rect[]; props: Rect[] } {
    const stage = new ChapterStage(THREE, art);
    stage.resize(W, H);
    stage.camera.updateMatrixWorld();
    stage.scene.updateMatrixWorld(true);
    const props = art.props.map((prop, i) => {
      const box = new THREE.Box3().setFromObject(stage.slots[1 + i]!.root);
      // A prop turns about its vertical axis, so take its widest reach to each side.
      const root = stage.slots[1 + i]!.root.position;
      const reach = Math.hypot(
        Math.max(box.max.x - root.x, root.x - box.min.x),
        Math.max(box.max.z, -box.min.z),
      );
      return rectOf(stage, prop.id, [
        new THREE.Vector3(root.x - reach, box.min.y, 0),
        new THREE.Vector3(root.x + reach, box.max.y, 0),
      ]);
    });
    const cast = art.cast.map((id, i) => {
      const slot = stage.slots[1 + art.props.length + i]!;
      const mesh = slot.root.children[0]!;
      const r = mesh.scale.x * SPEAK_SCALE;
      const c = slot.root.position;
      return rectOf(stage, id, [
        new THREE.Vector3(c.x - r, c.y + r + BOB_AMPLITUDE, 0),
        new THREE.Vector3(c.x + r, c.y - r - BOB_AMPLITUDE, 0),
      ]);
    });
    stage.dispose();
    return { cast, props };
  }

  const overlap = (a: Rect, b: Rect): boolean =>
    a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

  function problems(art: ChapterArt): string[] {
    const { cast, props } = frame(art);
    const all = [...cast, ...props];
    const out: string[] = [];
    for (const r of all) {
      if (r.left < 0 || r.right > W || r.top < 0 || r.bottom > H) out.push(`${r.name} is cut off`);
    }
    for (const r of cast) {
      if (r.bottom > DIALOGUE_TOP) out.push(`${r.name} reaches y=${Math.round(r.bottom)}`);
      // Big enough to read the face.
      if (r.right - r.left < 180) out.push(`${r.name} is only ${Math.round(r.right - r.left)}px`);
    }
    all.forEach((a, i) => {
      for (const b of all.slice(i + 1)) if (overlap(a, b)) out.push(`${a.name} overlaps ${b.name}`);
    });
    return out;
  }

  it.each(CHAPTERS.map((c) => [c.id, c.art!] as const))(
    '%s: whole cast above the dialogue box, nothing cut off or overlapping',
    (_id, art) => {
      expect(problems(art)).toEqual([]);
    },
  );

  const staged = CHAPTERS.flatMap((c) =>
    c.beats.filter((b) => b.art).map((b) => [b.id, beatArt(c.art, b.art)!] as const),
  );

  it.each(staged)(
    'beat %s: whole cast and props in frame, only a joined pair touching',
    (_id, art) => {
      const allowed = art.joined ? [`${art.joined[0]} overlaps ${art.joined[1]}`] : [];
      expect(problems(art)).toEqual(allowed);
    },
  );

  /** Clear sky kept between the planet's edge and a prop or a cast member. */
  const PLANET_GAP = 16;

  /** The planet backdrop on screen: a circle round the projected outline of its sphere. */
  function planetDisc(art: ChapterArt): { x: number; y: number; r: number } {
    const stage = new ChapterStage(THREE, art);
    stage.resize(W, H);
    stage.camera.updateMatrixWorld();
    stage.scene.updateMatrixWorld(true);
    const points: { x: number; y: number }[] = [];
    stage.slots[0]!.root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!(mesh.geometry instanceof THREE.SphereGeometry)) return;
      const position = mesh.geometry.getAttribute('position');
      for (let i = 0; i < position.count; i++) {
        const v = new THREE.Vector3().fromBufferAttribute(position, i);
        points.push(project(stage, v.applyMatrix4(mesh.matrixWorld)));
      }
    });
    stage.dispose();
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return { x: (l + r) / 2, y: (t + b) / 2, r: Math.max(r - l, b - t) / 2 };
  }

  const onPlanet = [
    ...CHAPTERS.filter((c) => c.art).map((c) => [c.id, c.art!] as const),
    ...staged,
  ].filter(([, art]) => art.backdrop === 'planet');

  it('finds the chapters that use the planet backdrop', () => {
    expect(onPlanet.length).toBeGreaterThanOrEqual(2);
  });

  it.each(onPlanet)('%s: no prop or cast member touches the planet', (_id, art) => {
    const planet = planetDisc(art);
    const { cast, props } = frame(art);
    // How far each outline stays from the planet's edge, in pixels; negative is on the disc.
    const clearance = [
      ...props.map((p) => {
        const dx = Math.max(p.left - planet.x, 0, planet.x - p.right);
        const dy = Math.max(p.top - planet.y, 0, planet.y - p.bottom);
        return [p.name, Math.hypot(dx, dy) - planet.r] as const;
      }),
      // Orbs are round: measure from the circle, not its square.
      ...cast.map((c) => {
        const x = (c.left + c.right) / 2;
        const y = (c.top + c.bottom) / 2;
        const r = (c.right - c.left) / 2;
        return [c.name, Math.hypot(x - planet.x, y - planet.y) - planet.r - r] as const;
      }),
    ];
    expect(clearance.filter(([, gap]) => gap < PLANET_GAP)).toEqual([]);
    // Moved aside, not out of the picture: whole, as a wide window's side bars look like sky.
    expect(planet.x + planet.r).toBeLessThan(W);
    expect(planet.y + planet.r).toBeLessThan(H);
    expect(planet.r).toBeGreaterThan(140);
  });

  it.each(
    CHAPTERS.filter((c) => c.art?.props.some((p) => p.slot === 'ground')).map(
      (c) => [c.id, c.art!] as const,
    ),
  )('%s: a ground prop stands low beside the cast', (_id, art) => {
    const { cast, props } = frame(art);
    const castTop = Math.min(...cast.map((c) => c.top));
    const castBottom = Math.max(...cast.map((c) => c.bottom));
    art.props.forEach((prop, i) => {
      if (prop.slot !== 'ground') return;
      const rect = props[i]!;
      expect((rect.top + rect.bottom) / 2).toBeGreaterThan(castTop);
      expect(rect.bottom).toBeGreaterThan(castBottom - 60);
      expect(rect.bottom).toBeLessThanOrEqual(DIALOGUE_TOP);
    });
  });

  /**
   * Screen width of the widest single piece of `color` in a slot: triangles that share a corner
   * belong to the same piece.
   */
  function widestPiece(stage: ChapterStage, slot: number, color: number): number {
    const want = new THREE.Color(color);
    const parent = new Map<string, string>();
    const find = (k: string): string => {
      const up = parent.get(k) ?? k;
      if (up === k) return k;
      const top = find(up);
      parent.set(k, top);
      return top;
    };
    const screenX = new Map<string, number>();
    stage.slots[slot]!.root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const position = mesh.geometry.getAttribute('position');
      const colors = mesh.geometry.getAttribute('color');
      const index = mesh.geometry.getIndex()!;
      for (let f = 0; f < index.count; f += 3) {
        const corners = [0, 1, 2].map((n) => index.getX(f + n));
        if (Math.abs(colors.getX(corners[0]!) - want.r) > 1e-4) continue;
        if (Math.abs(colors.getY(corners[0]!) - want.g) > 1e-4) continue;
        if (Math.abs(colors.getZ(corners[0]!) - want.b) > 1e-4) continue;
        const keys = corners.map((i) => {
          const v = new THREE.Vector3().fromBufferAttribute(position, i);
          const key = v
            .toArray()
            .map((n) => n.toFixed(4))
            .join();
          screenX.set(key, project(stage, v.applyMatrix4(mesh.matrixWorld)).x);
          return key;
        });
        for (const key of keys.slice(1)) parent.set(find(key), find(keys[0]!));
      }
    });
    const pieces = new Map<string, number[]>();
    for (const [key, x] of screenX) {
      const piece = pieces.get(find(key)) ?? [];
      piece.push(x);
      pieces.set(find(key), piece);
    }
    return Math.max(...[...pieces.values()].map((xs) => Math.max(...xs) - Math.min(...xs)));
  }

  it("ch08.home: the wooden front door is at least as wide as Molly's body", () => {
    const art = staged.find(([id]) => id === 'ch08.home')![1];
    const stage = new ChapterStage(THREE, art);
    stage.resize(W, H);
    stage.camera.updateMatrixWorld();
    stage.scene.updateMatrixWorld(true);
    const burrow = 1 + art.props.findIndex((p) => p.id === 'burrow');
    const molly = stage.slots[1 + art.props.length + art.cast.indexOf('molly')]!;
    const at = molly.root.position;
    const r = molly.root.children[0]!.scale.x;
    const body =
      project(stage, new THREE.Vector3(at.x + r, at.y, 0)).x -
      project(stage, new THREE.Vector3(at.x - r, at.y, 0)).x;
    expect(body).toBeGreaterThan(180);
    expect(widestPiece(stage, burrow, PROP_LOOKS.burrow!.accent)).toBeGreaterThanOrEqual(body);
    stage.dispose();
  });

  // Every prop shape, the two tallest (with a cap) included.
  const PROPS = ['black-hole', 'ring', 'acorn', 'acorn-tree'];

  it.each([1, 2, 3, 4, 5].flatMap((cast) => [0, 1, 2].map((props) => [cast, props] as const)))(
    'fits %i on stage with %i props',
    (cast, props) => {
      for (let first = 0; first < PROPS.length; first++) {
        const art: ChapterArt = {
          backdrop: 'sky-a',
          props: Array.from({ length: props }, (_, i) => ({
            id: PROPS[(first + i) % PROPS.length]!,
            slot: `s${i}`,
          })),
          cast: CAST_IDS.slice(0, cast),
        };
        expect(problems(art)).toEqual([]);
      }
    },
  );
});

describe('ChapterStage with a tall dialogue box (T-2056)', () => {
  const W = 1280;
  const H = 720;
  const beats = CHAPTERS.flatMap((c) =>
    c.beats.map((b) => [b.id, beatArt(c.art, b.art)!] as const),
  );

  /*
   * The free part of the picture as measured in the game, as shares of its height: from under the
   * sound caption to the top of the box at its tallest.
   */
  const SMALL: readonly (readonly [string, ClearBand])[] = [
    ['640x360', { top: 0.094, bottom: 229 / 360 }],
    ['480x270', { top: 0.126, bottom: 122 / 270 }],
    ['1280x720, largest text', { top: 0.111, bottom: 432 / 720 }],
    ['640x360, largest text', { top: 0.18, bottom: 178 / 360 }],
    ['480x270, largest text', { top: 0.256, bottom: 120 / 270 }],
  ];
  const USUAL: ClearBand = { top: 0.054, bottom: 574 / 720 };

  interface Rect {
    name: string;
    left: number;
    right: number;
    top: number;
    bottom: number;
  }

  function build(art: StagedArt, band?: ClearBand): ChapterStage {
    const stage = new ChapterStage(THREE, art);
    stage.resize(W, H);
    if (band) stage.frame(band);
    stage.camera.updateMatrixWorld();
    stage.scene.updateMatrixWorld(true);
    return stage;
  }

  /** Where everybody and everything is on screen, speaking and at both ends of the bob. */
  function rects(stage: ChapterStage, art: StagedArt): Rect[] {
    const rect = (name: string, points: [number, number][]): Rect => {
      const screen = points.map(([x, y]) => new THREE.Vector3(x, y, 0).project(stage.camera));
      const xs = screen.map((v) => ((v.x + 1) / 2) * W);
      const ys = screen.map((v) => ((1 - v.y) / 2) * H);
      return {
        name,
        left: Math.min(...xs),
        right: Math.max(...xs),
        top: Math.min(...ys),
        bottom: Math.max(...ys),
      };
    };
    const props = art.props.map((prop, i) => {
      const root = stage.slots[1 + i]!.root;
      const box = new THREE.Box3().setFromObject(root);
      const at = root.getWorldPosition(new THREE.Vector3());
      // A prop turns about its vertical axis, so take its widest reach to each side.
      const reach = Math.hypot(
        Math.max(box.max.x - at.x, at.x - box.min.x),
        Math.max(box.max.z, -box.min.z),
      );
      return rect(prop.id, [
        [at.x - reach, box.min.y],
        [at.x + reach, box.max.y],
      ]);
    });
    const cast = art.cast.map((id, i) => {
      const mesh = stage.slots[1 + art.props.length + i]!.root.children[0]!;
      const at = mesh.getWorldPosition(new THREE.Vector3());
      const world = mesh.getWorldScale(new THREE.Vector3()).x;
      const r = world * SPEAK_SCALE;
      const bob = (BOB_AMPLITUDE * world) / mesh.scale.x;
      const up = CAST_LOOKS[id as CastId].animal ? r * (EAR_Y + EAR_RADIUS) : r;
      return rect(id, [
        [at.x - r, at.y + up + bob],
        [at.x + r, at.y - r - bob],
      ]);
    });
    return [...cast, ...props];
  }

  function problems(art: StagedArt, band: ClearBand): string[] {
    const stage = build(art, band);
    const all = rects(stage, art);
    stage.dispose();
    const out: string[] = [];
    all.forEach((a, i) => {
      if (a.bottom > band.bottom * H) out.push(`${a.name} is behind the box`);
      if (a.left < 0 || a.right > W || a.top < 0) out.push(`${a.name} is cut off`);
      // Big enough to read the face.
      if (i < art.cast.length && a.right - a.left < 110) out.push(`${a.name} is too small`);
      for (const b of all.slice(i + 1)) {
        const touch = a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        if (
          touch &&
          !(art.joined?.includes(a.name as CastId) && art.joined.includes(b.name as CastId))
        )
          out.push(`${a.name} overlaps ${b.name}`);
      }
    });
    return out;
  }

  it.each(SMALL)('%s: every story beat is clear of the box, whole and apart', (_size, band) => {
    const bad = beats.flatMap(([id, art]) => problems(art, band).map((p) => `${id}: ${p}`));
    expect(bad).toEqual([]);
  });

  /** How far right the planet backdrop's left edge is on screen. */
  function planetLeft(stage: ChapterStage): number {
    let left = W;
    stage.slots[0]!.root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!(mesh.geometry instanceof THREE.SphereGeometry)) return;
      const position = mesh.geometry.getAttribute('position');
      for (let i = 0; i < position.count; i++) {
        const v = new THREE.Vector3().fromBufferAttribute(position, i);
        v.applyMatrix4(mesh.matrixWorld).project(stage.camera);
        left = Math.min(left, ((v.x + 1) / 2) * W);
      }
    });
    return left;
  }

  it.each(SMALL)('%s: a lifted picture stands left of the planet', (_size, band) => {
    const onPlanet = beats.filter(([, art]) => art.backdrop === 'planet');
    expect(onPlanet.length).toBeGreaterThanOrEqual(2);
    const over = onPlanet.flatMap(([id, art]) => {
      const stage = build(art, band);
      const edge = planetLeft(stage);
      const all = rects(stage, art);
      stage.dispose();
      return all.filter((r) => r.right >= edge).map((r) => `${id}: ${r.name}`);
    });
    expect(over).toEqual([]);
  });

  /** The Menu button's left and lower edge as measured in the game, as shares of the picture. */
  const MENU: Readonly<Record<string, readonly [left: number, bottom: number]>> = {
    '640x360': [0.916, 0.144],
    '480x270': [0.887, 0.193],
    '1280x720, largest text': [0.912, 0.144],
    '640x360, largest text': [0.856, 0.228],
    '480x270, largest text': [0.808, 0.304],
  };

  /** The planet's sphere on screen. */
  function planet(stage: ChapterStage): Rect {
    const xs: number[] = [];
    const ys: number[] = [];
    stage.slots[0]!.root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!(mesh.geometry instanceof THREE.SphereGeometry)) return;
      const position = mesh.geometry.getAttribute('position');
      for (let i = 0; i < position.count; i++) {
        const v = new THREE.Vector3().fromBufferAttribute(position, i);
        v.applyMatrix4(mesh.matrixWorld).project(stage.camera);
        xs.push(((v.x + 1) / 2) * W);
        ys.push(((1 - v.y) / 2) * H);
      }
    });
    return {
      name: 'planet',
      left: Math.min(...xs),
      right: Math.max(...xs),
      top: Math.min(...ys),
      bottom: Math.max(...ys),
    };
  }

  const onPlanetBeats = beats.filter(([, art]) => art.backdrop === 'planet');

  it.each(SMALL)('%s: most of the planet is above the box, clear of it all', (size, band) => {
    const [menuLeft, menuBottom] = MENU[size]!;
    const bad = onPlanetBeats.flatMap(([id, art]) => {
      const stage = build(art, band);
      const p = planet(stage);
      const front = rects(stage, art);
      stage.dispose();
      const out: string[] = [];
      const d = p.bottom - p.top;
      const above = (band.bottom * H - p.top) / d;
      if (above < 2 / 3) out.push(`${above.toFixed(2)} of the planet is above the box`);
      // Still a planet, not a dot: the tightest case leaves it about a third of its usual size.
      if (d < 90) out.push(`planet is only ${Math.round(d)}px`);
      if (Math.abs((p.right - p.left) / d - 1) > 0.02) out.push('planet is not round');
      if (p.top < 0 || p.right > W) out.push('planet is cut off');
      // The planet is round, the Menu button is not: how near its nearest point comes.
      const dx = Math.max(menuLeft * W - (p.left + p.right) / 2, 0);
      const dy = Math.max((p.top + p.bottom) / 2 - menuBottom * H, 0);
      if (Math.hypot(dx, dy) <= d / 2) out.push('planet is under Menu');
      out.push(...front.filter((r) => r.right >= p.left).map((r) => `planet meets ${r.name}`));
      return out.map((problem) => `${id}: ${problem}`);
    });
    expect(bad).toEqual([]);
  });

  /** Where the parts of the planet backdrop are drawn. */
  const sky = (stage: ChapterStage): number[][] => {
    const out: number[][] = [];
    stage.scene.updateMatrixWorld(true);
    stage.slots[0]!.root.traverse((o) => out.push([...o.matrixWorld.elements]));
    return out;
  };

  it('puts the planet back exactly, and never moves the stars', () => {
    const [, art] = beats.find(([id]) => id === 'ch06.donum')!;
    const plain = build(art);
    const stage = build(art, SMALL[4]![1]);
    const stars = (s: ChapterStage): number[] =>
      s.scene.getObjectByName('stars')!.matrixWorld.elements;
    expect(stars(stage)).toEqual(stars(plain));
    expect(sky(stage)).not.toEqual(sky(plain));
    stage.frame(USUAL);
    expect(sky(stage)).toEqual(sky(plain));
    plain.dispose();
    stage.dispose();
  });

  const places = (stage: ChapterStage): number[] =>
    stage.slots.flatMap((slot) => {
      const at = slot.root.getWorldPosition(new THREE.Vector3());
      const size = slot.root.getWorldScale(new THREE.Vector3());
      return [...at.toArray(), size.x];
    });

  it('leaves the usual 1280x720 picture alone', () => {
    for (const [id, art] of beats) {
      const plain = build(art);
      const framed = build(art, USUAL);
      expect(places(framed), id).toEqual(places(plain));
      expect(framed.scene.children.length, id).toBe(plain.scene.children.length);
      plain.dispose();
      framed.dispose();
    }
  });

  it('goes back when the window grows again, and moves nothing but the front', () => {
    const [, art] = beats.find(([id]) => id === 'ch08.home')!;
    const plain = build(art);
    const stage = build(art, SMALL[1]![1]);
    expect(places(stage)).not.toEqual(places(plain));
    // The backdrop is not lifted.
    expect(places(stage).slice(0, 4)).toEqual(places(plain).slice(0, 4));
    stage.frame(USUAL);
    stage.scene.updateMatrixWorld(true);
    expect(places(stage)).toEqual(places(plain));
    plain.dispose();
    stage.dispose();
  });

  it('frees everything after lifting, and ignores a late call', () => {
    for (let visit = 0; visit < 2; visit++) {
      const [, art] = beats.find(([id]) => id === 'ch02.shine')!;
      const stage = new ChapterStage(THREE, art);
      const state = countMemory(stage);
      expect(state.live).toBeGreaterThan(0);
      stage.frame(SMALL[4]![1]);
      stage.dispose();
      expect(state.live).toBe(0);
      expect(sharedCastGeometryRefs()).toBe(0);
      stage.frame(SMALL[0]![1]);
      expect(stage.scene.children).toHaveLength(0);
    }
  });
});
