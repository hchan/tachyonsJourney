import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));

const { EndingBackdropStage, loadEndingBackdropKit } =
  await import('../../game/scenes/EndingScene');
import { ThreeStage, type ThreeModule } from '../ThreeStage';
import { MemoryRenderer } from '../testing/memoryRenderer';
import { ChapterStage } from './ChapterStage';
import { PlanetStage } from './PlanetStage';
import { StringStage } from './StringStage';

const kit = await loadEndingBackdropKit();

/** One factory per ThreeStage subclass in src. The scan test below keeps this list honest. */
const FACTORIES: Record<string, (reducedMotion?: boolean) => ThreeStage> = {
  PlanetStage: (reducedMotion = false) => new PlanetStage(THREE, { reducedMotion }),
  ChapterStage: (reducedMotion = false) =>
    new ChapterStage(
      THREE,
      {
        backdrop: 'sky-a',
        props: [
          { id: 'rock', slot: 'left' },
          { id: 'ring', slot: 'right' },
        ],
        cast: ['tachyon'],
      },
      { reducedMotion },
    ),
  EndingBackdropStage: (reducedMotion = false) =>
    new EndingBackdropStage(THREE, kit, 'ending-a', reducedMotion),
  StringStage: (reducedMotion = false) => new StringStage(THREE, { reducedMotion }),
};

/** Builds, renders once, disposes. Returns every way the stage broke the disposal contract. */
function disposalProblems(make: () => ThreeStage): string[] {
  const renderer = new MemoryRenderer();
  const baseline = { ...renderer.info.memory };
  const stage = make();
  renderer.render(stage.scene);
  const problems: string[] = [];
  if (renderer.materials === 0 && renderer.info.memory.geometries === 0) {
    problems.push('rendered nothing');
  }
  stage.dispose();
  const after = renderer.info.memory;
  if (after.geometries !== baseline.geometries) problems.push(`geometries ${after.geometries}`);
  if (after.textures !== baseline.textures) problems.push(`textures ${after.textures}`);
  if (renderer.materials !== 0) problems.push(`${renderer.materials} material(s) not disposed`);
  return problems;
}

/** Flattens every node's pose and material opacity into numbers, so any visible change shows up. */
function signature(stage: ThreeStage): number[] {
  const out: number[] = [];
  stage.scene.traverse((n) => {
    out.push(n.position.x, n.position.y, n.position.z, n.rotation.x, n.rotation.y, n.rotation.z);
    out.push(n.scale.x, n.scale.y, n.scale.z);
    const m = (n as THREE.Mesh).material as THREE.Material | undefined;
    if (m) out.push(m.opacity);
  });
  return out;
}

/** Total change of the signature, sampled every 0.5 s over 10 s of loop time. */
function motionOver10s(make: (reducedMotion: boolean) => ThreeStage, reduced: boolean): number {
  const stage = make(reduced);
  let total = 0;
  stage.update(0, 0);
  let prev = signature(stage);
  for (let t = 500; t <= 10_000; t += 500) {
    stage.update(t, 500);
    const next = signature(stage);
    next.forEach((v, i) => (total += Math.abs(v - (prev[i] ?? v))));
    prev = next;
  }
  stage.dispose();
  return total;
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.ts$/.test(name) && !/\.test\.ts$/.test(name) ? [path] : [];
  });
}

/** Names of every class that extends ThreeStage, directly or through another subclass or an alias. */
function stageClassNames(texts: string[]): string[] {
  const bases = new Set<string>(['ThreeStage']);
  const found = new Set<string>();
  for (const text of texts) {
    for (const m of text.matchAll(/\bThreeStage\s+as\s+(\w+)/g)) bases.add(m[1]!);
  }
  for (let grew = true; grew;) {
    grew = false;
    for (const text of texts) {
      for (const m of text.matchAll(/class\s+(\w+)\s+extends\s+(\w+)\b/g)) {
        if (!bases.has(m[2]!) || found.has(m[1]!)) continue;
        found.add(m[1]!);
        bases.add(m[1]!);
        grew = true;
      }
    }
  }
  return [...found].sort();
}

describe('every ThreeStage subclass disposes everything it made', () => {
  for (const [name, make] of Object.entries(FACTORIES)) {
    it(`${name} returns to baseline and disposes its materials`, () => {
      expect(disposalProblems(make)).toEqual([]);
    });
  }

  it('ChapterStage with the burrow and the oak returns memory to its earlier value', () => {
    const make = () =>
      new ChapterStage(THREE, {
        backdrop: 'planet',
        props: [
          { id: 'burrow', slot: 'ground' },
          { id: 'acorn-tree', slot: 'center' },
        ],
        cast: ['molly', 'tachyon'],
      });
    expect(disposalProblems(make)).toEqual([]);
    expect(disposalProblems(make)).toEqual([]);
  });

  it('the factory list matches the source scan for "extends ThreeStage"', () => {
    const texts = sourceFiles(join(process.cwd(), 'src')).map((f) => readFileSync(f, 'utf8'));
    expect(stageClassNames(texts)).toEqual(Object.keys(FACTORIES).sort());
  });

  it('the scan finds indirect and aliased subclasses in a text fixture', () => {
    const fixture = [
      'class A extends ThreeStage {}',
      'class B extends A {}',
      'class C extends B {}',
      "import { ThreeStage as TS } from './ThreeStage';\nclass D extends TS {}",
      'class Unrelated extends Other {}',
    ];
    expect(stageClassNames(fixture)).toEqual(['A', 'B', 'C', 'D']);
  });

  for (const [name, make] of Object.entries(FACTORIES)) {
    it(`${name} survives double dispose and update after dispose`, () => {
      const stage = make();
      stage.update(0, 0);
      stage.dispose();
      expect(() => stage.dispose()).not.toThrow();
      expect(() => stage.update(5000, 16)).not.toThrow();
      expect(stage.isDisposed).toBe(true);
    });

    it(`${name} moves less under reduced motion over 10 s`, () => {
      const normal = motionOver10s(make, false);
      const reduced = motionOver10s(make, true);
      expect(normal).toBeGreaterThan(0);
      expect(reduced).toBeLessThan(normal);
    });
  }

  it('fails a stub stage that ignores reduced motion', () => {
    class IgnoringStage extends ThreeStage {
      readonly camera: THREE.Camera;
      private readonly box: THREE.Mesh;
      constructor(three: ThreeModule) {
        super(three);
        this.camera = new three.PerspectiveCamera();
        this.box = new three.Mesh(
          this.own(new three.BoxGeometry()),
          this.own(new three.MeshBasicMaterial()),
        );
        this.scene.add(this.box);
      }
      override update(timeMs: number): void {
        this.box.rotation.y = timeMs / 1000;
      }
    }
    const make = (): ThreeStage => new IgnoringStage(THREE);
    expect(motionOver10s(make, true)).not.toBeLessThan(motionOver10s(make, false));
  });

  it('fails a stub stage that leaks a MeshBasicMaterial', () => {
    class LeakyStage extends ThreeStage {
      readonly camera: THREE.Camera;
      constructor(three: ThreeModule) {
        super(three);
        this.camera = new three.PerspectiveCamera();
        const geometry = this.own(new three.BoxGeometry());
        this.scene.add(new three.Mesh(geometry, new three.MeshBasicMaterial()));
      }
    }
    const problems = disposalProblems(() => new LeakyStage(THREE));
    expect(problems).toEqual(['1 material(s) not disposed']);
  });
});

describe('stage update ignores non-finite time', () => {
  const spinners: Record<string, () => { stage: ThreeStage; angles: () => number[] }> = {
    PlanetStage: () => {
      const stage = new PlanetStage(THREE);
      return { stage, angles: () => [stage.planet.rotation.y] };
    },
    ChapterStage: () => {
      const stage = new ChapterStage(THREE, {
        backdrop: 'sky-a',
        props: [{ id: 'rock', slot: 'left' }],
        cast: [],
      });
      return {
        stage,
        angles: () => stage.slots.map((s) => s.root.rotation.y),
      };
    },
  };
  for (const [name, make] of Object.entries(spinners)) {
    it(`${name} keeps spinning after NaN and Infinity`, () => {
      const { stage, angles } = make();
      stage.update(0, 0);
      stage.update(Number.NaN, 0);
      stage.update(Number.POSITIVE_INFINITY, 0);
      stage.update(1000, 0);
      const first = angles();
      stage.update(2000, 0);
      const second = angles();
      expect([...first, ...second].every(Number.isFinite)).toBe(true);
      expect(second).not.toEqual(first);
      stage.dispose();
    });
  }

  for (const [name, make] of Object.entries(spinners)) {
    it(`${name} resumes after a long pause with at most one 100 ms step`, () => {
      const { stage, angles } = make();
      try {
        stage.update(1000, 0);
        stage.update(2000, 0);
        const before = angles();
        stage.update(22_000, 0); // not 62 s: whole turns wrap to no change
        const after = angles();
        stage.update(23_000, 0);
        const oneStep = (() => {
          const ref = make();
          ref.stage.update(0, 0);
          ref.stage.update(100, 0);
          const r = ref.angles();
          ref.stage.dispose();
          return r;
        })();
        after.forEach((v, i) => {
          expect(Math.abs(v - before[i]!)).toBeLessThanOrEqual(Math.abs(oneStep[i]!) + 1e-9);
        });
      } finally {
        stage.dispose();
      }
    });
  }

  it('ChapterStage fade, orb blink and bob advance one 100 ms step after a long pause', async () => {
    const art = { backdrop: 'sky-a', props: [{ id: 'rock', slot: 'left' }], cast: ['ingrid'] };
    const source = {
      async loadAsync() {
        const scene = new THREE.Group();
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
        mesh.name = 'art-mesh';
        scene.add(mesh);
        return { scene };
      },
    };
    const catalog = { 'sky-a': { modelId: 'm' }, rock: { modelId: 'm' }, ingrid: { modelId: 'm' } };
    const sample = async (gapMs: number) => {
      const stage = new ChapterStage(THREE, art, { catalog, resolveUrl: (id) => id, source });
      await stage.loadArt();
      stage.update(0);
      stage.update(gapMs);
      let orb: THREE.Mesh | undefined;
      stage.scene.traverse((o) => {
        if (o.name === 'cast-ingrid') orb = o as THREE.Mesh;
      });
      let rock: THREE.Mesh | undefined;
      stage.slots[1]!.root.traverse((o) => {
        if (o.name === 'art-mesh') rock = o as THREE.Mesh;
      });
      const out = {
        opacity: (rock!.material as THREE.Material).opacity,
        uOpen: (orb!.material as THREE.ShaderMaterial).uniforms['uOpen']!.value as number,
        y: orb!.position.y,
      };
      stage.dispose();
      return out;
    };
    const oneStep = await sample(100);
    expect(oneStep.opacity).toBeGreaterThan(0);
    expect(oneStep.opacity).toBeLessThan(1);
    // 50_037 ms is not a whole number of bob or blink periods.
    expect(await sample(50_037)).toEqual(oneStep);
  });

  it('PlanetStage.update after dispose does nothing', () => {
    const stage = new PlanetStage(THREE);
    stage.update(0);
    stage.dispose();
    stage.update(5000);
    expect(stage.planet.rotation.y).toBe(0);
  });
});
