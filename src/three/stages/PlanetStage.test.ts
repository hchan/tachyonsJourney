import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AIR_SHELL,
  PlanetStage,
  REDUCED_MOTION_FACTOR,
  planetPixels,
  type PlanetOptions,
  type WordsBox,
} from './PlanetStage';

const surfaceOf = (stage: PlanetStage): THREE.DataTexture =>
  (stage.planet.material as THREE.MeshBasicMaterial).map as THREE.DataTexture;

function pixelsOf(texture: THREE.DataTexture): {
  data: Uint8Array;
  width: number;
  height: number;
} {
  return texture.image as { data: Uint8Array; width: number; height: number };
}

/** Largest colour step between neighbouring texels, along rows (with the seam) and down columns. */
function sharpestStep(data: Uint8Array, width: number, height: number): number {
  let worst = 0;
  const compare = (a: number, b: number): void => {
    for (let c = 0; c < 3; c++) worst = Math.max(worst, Math.abs(data[a + c]! - data[b + c]!));
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      compare(i, (y * width + ((x + 1) % width)) * 4);
      if (y + 1 < height) compare(i, i + width * 4);
    }
  }
  return worst;
}

/** Updates a stage every 100 ms (a stage clamps longer steps). */
function run(stage: PlanetStage, from: number, to: number): void {
  for (let t = from; t <= to; t += 100) stage.update(t);
}

function drift(options: PlanetOptions): number {
  const stage = new PlanetStage(THREE, options);
  run(stage, 0, 10_000);
  const shift = stage.cloudShift;
  stage.dispose();
  return shift;
}

describe('the planet surface', () => {
  it('has soft coasts, with no hard step even across the seam', () => {
    for (const seed of [3, 7, 11]) {
      expect(sharpestStep(planetPixels(seed, 768, 384), 768, 384)).toBeLessThan(120);
    }
  });

  it('has sea, land and ice, and stays opaque for the backdrops that share it', () => {
    const data = planetPixels(7, 256, 128);
    let sea = 0;
    let land = 0;
    let opaque = true;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 2]! > data[i + 1]! && data[i]! < 90) sea++;
      if (data[i + 1]! > data[i + 2]!) land++;
      if (data[i + 3] !== 255) opaque = false;
    }
    const texels = data.length / 4;
    expect(sea / texels).toBeGreaterThan(0.3);
    expect(land / texels).toBeGreaterThan(0.2);
    expect(opaque).toBe(true);
    // Top and bottom rows are polar ice.
    expect(data[0]).toBeGreaterThan(200);
    expect(data[data.length - 4]).toBeGreaterThan(200);
  });

  it('is large and smoothly filtered, so no blocks show on screen', () => {
    const stage = new PlanetStage(THREE);
    const texture = surfaceOf(stage);
    expect(pixelsOf(texture).width).toBeGreaterThanOrEqual(768);
    expect(texture.magFilter).toBe(THREE.LinearFilter);
    expect(texture.minFilter).toBe(THREE.LinearMipmapLinearFilter);
    expect(texture.generateMipmaps).toBe(true);
    stage.dispose();
  });

  it('carries clouds over part of the globe only', () => {
    const stage = new PlanetStage(THREE);
    const { data } = pixelsOf(surfaceOf(stage));
    let clear = 0;
    let cloudy = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] === 0) clear++;
      if (data[i]! > 100) cloudy++;
    }
    const texels = data.length / 4;
    expect(clear / texels).toBeGreaterThan(0.4);
    expect(cloudy / texels).toBeGreaterThan(0.05);
    stage.dispose();
  });
});

describe('the clouds', () => {
  it('drift slowly as time passes', () => {
    const shift = drift({});
    expect(shift).toBeGreaterThan(0);
    expect(shift).toBeLessThan(0.2); // in 10 s: well under a fifth of the way round
  });

  it('slow down with reduced motion, as the planet does', () => {
    expect(drift({ reducedMotion: true })).toBeCloseTo(drift({}) * REDUCED_MOTION_FACTOR, 8);
  });

  it('change speed at runtime without a jump', () => {
    const stage = new PlanetStage(THREE);
    run(stage, 0, 10_000);
    const before = stage.cloudShift;
    stage.setReducedMotion(true);
    run(stage, 10_000, 20_000);
    expect(stage.cloudShift - before).toBeCloseTo(before * REDUCED_MOTION_FACTOR, 8);
    stage.dispose();
  });
});

describe('the air, clouds and stars', () => {
  it('has a thin air shell round the planet, in the same mesh', () => {
    const stage = new PlanetStage(THREE, { radius: 2 });
    stage.planet.geometry.computeBoundingSphere();
    expect(stage.planet.geometry.boundingSphere!.radius).toBeCloseTo(2 * AIR_SHELL, 2);
    expect(AIR_SHELL).toBeGreaterThan(1);
    expect(AIR_SHELL).toBeLessThan(1.12);
    expect(stage.planet.geometry.getAttribute('aShell')).toBeDefined();
    stage.dispose();
  });

  it('spins about its own tilted axis', () => {
    const stage = new PlanetStage(THREE);
    const axis = (): THREE.Vector3 => new THREE.Vector3(0, 1, 0).applyEuler(stage.planet.rotation);
    const start = axis();
    run(stage, 0, 7000);
    expect(stage.planet.rotation.y).toBeGreaterThan(1);
    expect(axis().distanceTo(start)).toBeLessThan(1e-9);
    stage.dispose();
  });

  it('puts every shader addition into the three.js shaders it patches', () => {
    const stage = new PlanetStage(THREE);
    const compile = (object: THREE.Mesh | THREE.Points, source: THREE.ShaderLibShader) => {
      const shader = {
        uniforms: {} as Record<string, unknown>,
        vertexShader: source.vertexShader,
        fragmentShader: source.fragmentShader,
      };
      (object.material as THREE.Material).onBeforeCompile(shader as never, {} as never);
      return shader;
    };
    const planet = compile(stage.planet, THREE.ShaderLib.basic);
    expect(planet.vertexShader).toContain('vShell = aShell;');
    expect(planet.fragmentShader).toContain('uniform float uCloudShift;');
    expect(planet.fragmentShader).toContain('if ( vShell > 0.5 )');
    expect(Object.keys(planet.uniforms).sort()).toEqual([
      'uCloudShift',
      'uRadius',
      'uShell',
      'uWordsBottom',
      'uWordsTop',
    ]);
    const stars = compile(stage.stars, THREE.ShaderLib.points);
    expect(stars.vertexShader).toContain('attribute float aSize;');
    expect(stars.vertexShader).toContain('gl_PointSize = size * aSize;');
    expect(stars.fragmentShader).toContain('gl_PointCoord - 0.5');
    stage.dispose();
  });

  it('has stars of different sizes behind the planet', () => {
    const stage = new PlanetStage(THREE);
    const position = stage.stars.geometry.getAttribute('position');
    const size = stage.stars.geometry.getAttribute('aSize');
    expect(position.count).toBeGreaterThan(200);
    for (let i = 0; i < position.count; i++) expect(position.getZ(i)).toBeLessThan(-5);
    expect(new Set(Array.from(size.array)).size).toBeGreaterThan(20);
    stage.dispose();
  });

  it('frees every geometry, material and texture exactly once', () => {
    const stage = new PlanetStage(THREE);
    const made = new Set<THREE.EventDispatcher<{ dispose: object }>>();
    stage.scene.traverse((object) => {
      const drawn = object as THREE.Mesh;
      if (!drawn.material) return;
      const material = drawn.material as THREE.MeshBasicMaterial;
      made.add(drawn.geometry);
      made.add(material);
      if (material.map) made.add(material.map);
    });
    let freed = 0;
    for (const resource of made) resource.addEventListener('dispose', () => freed++);
    expect(made.size).toBe(5);
    expect(stage.ownedCount).toBe(5);
    stage.dispose();
    stage.dispose();
    expect(freed).toBe(5);
  });
});

describe('the calm patch behind the words', () => {
  afterEach(() => vi.unstubAllGlobals());

  /** Words from `titleTop` to 135 px lower, on a screen 720 px tall. */
  const words = (titleTop: number, screenHeight = 720): WordsBox => ({
    screenTop: 0,
    screenHeight,
    top: titleTop,
    bottom: titleTop + 135,
  });

  function uniformsOf(stage: PlanetStage): Record<string, { value: number }> {
    const uniforms: Record<string, { value: number }> = {};
    (stage.planet.material as THREE.Material).onBeforeCompile(
      { uniforms, vertexShader: '', fragmentShader: '' } as never,
      {} as never,
    );
    return uniforms;
  }

  it('follows the title when the text size or the buttons move it', () => {
    let box: WordsBox | null = null;
    const stage = new PlanetStage(THREE, { words: () => box });
    const uniforms = uniformsOf(stage);
    const radiusPx = (720 * 1.6) / (12 * Math.tan(Math.PI / 9));
    for (const titleTop of [244, 1]) {
      box = words(titleTop);
      stage.update(0);
      expect(uniforms['uWordsTop']!.value).toBeCloseTo((360 - titleTop) / radiusPx, 6);
      expect(uniforms['uWordsBottom']!.value).toBeCloseTo((360 - titleTop - 135) / radiusPx, 6);
    }
    stage.dispose();
  });

  it('stays where it was while the title screen is hidden or gone', () => {
    let box: WordsBox | null = words(100);
    const stage = new PlanetStage(THREE, { words: () => box });
    const uniforms = uniformsOf(stage);
    stage.update(0);
    const top = uniforms['uWordsTop']!.value;
    box = words(0, 0);
    stage.update(100);
    box = null;
    stage.update(200);
    expect(uniforms['uWordsTop']!.value).toBe(top);
    stage.dispose();
  });

  it('counts from the screen, wherever its top is on the page', () => {
    const at = (screenTop: number): number[] => {
      const box = words(200);
      const stage = new PlanetStage(THREE, {
        words: () => ({
          ...box,
          screenTop,
          top: box.top + screenTop,
          bottom: box.bottom + screenTop,
        }),
      });
      const uniforms = uniformsOf(stage);
      stage.update(0);
      stage.dispose();
      return [uniforms['uWordsTop']!.value, uniforms['uWordsBottom']!.value];
    };
    expect(at(90)).toEqual(at(0));
  });

  it('asks for no words after dispose, and never searches the page for them', () => {
    const querySelector = vi.fn(() => null);
    vi.stubGlobal('document', { querySelector });
    const ask = vi.fn(() => words(100));
    const stage = new PlanetStage(THREE, { words: ask });
    const silent = new PlanetStage(THREE);
    stage.update(0);
    silent.update(0);
    stage.dispose();
    silent.dispose();
    stage.update(100);
    expect(ask).toHaveBeenCalledOnce();
    expect(querySelector).not.toHaveBeenCalled();
  });
});
