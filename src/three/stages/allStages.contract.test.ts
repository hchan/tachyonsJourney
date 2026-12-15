import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));

const { EndingBackdropStage, loadEndingBackdropKit } = await import('../../game/scenes/EndingScene');
import { ThreeStage, type ThreeModule } from '../ThreeStage';
import { MemoryRenderer } from '../testing/memoryRenderer';
import { ChapterStage } from './ChapterStage';
import { PlanetStage } from './PlanetStage';

const kit = await loadEndingBackdropKit();

/** One factory per ThreeStage subclass in src. The scan test below keeps this list honest. */
const FACTORIES: Record<string, () => ThreeStage> = {
  PlanetStage: () => new PlanetStage(THREE),
  ChapterStage: () =>
    new ChapterStage(THREE, {
      backdrop: 'sky-a',
      props: [
        { id: 'rock', slot: 'left' },
        { id: 'ring', slot: 'right' },
      ],
      cast: ['tachyon'],
    }),
  EndingBackdropStage: () => new EndingBackdropStage(THREE, kit, 'ending-a'),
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
  for (let grew = true; grew; ) {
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

  it('PlanetStage.update after dispose does nothing', () => {
    const stage = new PlanetStage(THREE);
    stage.update(0);
    stage.dispose();
    stage.update(5000);
    expect(stage.planet.rotation.y).toBe(0);
  });
});
