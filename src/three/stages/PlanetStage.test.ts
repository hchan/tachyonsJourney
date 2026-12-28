import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sharedCastGeometryRefs } from '../cast/CastOrb';
import { BLINK_DURATION_MS, BOB_AMPLITUDE, CAST_REDUCED_MOTION_FACTOR } from '../cast/castLooks';
import {
  AIR_SHELL,
  PlanetStage,
  REDUCED_MOTION_FACTOR,
  TACHYON_SMALLEST_PX,
  planetPixels,
  type PageBox,
  type PlanetOptions,
  type SkyRoom,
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

describe('Tachyon in the sky beside the planet (T-2117)', () => {
  const box = (left: number, top: number, right: number, bottom: number): PageBox => ({
    left,
    top,
    right,
    bottom,
  });

  /** A 16:9 picture `height` px tall, with the name's top at `nameTop` (a share of the height). */
  const room = (height: number, taken?: PageBox[], ceiling = 0.06 * height): SkyRoom => {
    const width = (height * 16) / 9;
    return {
      screen: box(0, 0, width, height),
      ceiling,
      taken: taken ?? [box(0.04 * width, 0.34 * height, 0.96 * width, 0.46 * height)],
    };
  };

  /** A stage sized to the sky it is given, updated once. */
  function shown(sky: () => SkyRoom | null, options: PlanetOptions = {}): PlanetStage {
    const stage = new PlanetStage(THREE, { ...options, tachyon: sky });
    const screen = sky()?.screen ?? box(0, 0, 1280, 720);
    stage.resize(screen.right - screen.left, screen.bottom - screen.top);
    stage.update(1000);
    return stage;
  }

  const orbOf = (stage: PlanetStage): THREE.Mesh | undefined =>
    stage.scene.getObjectByName('cast-tachyon') as THREE.Mesh | undefined;

  const isShown = (stage: PlanetStage): boolean => {
    let node: THREE.Object3D | null = orbOf(stage) ?? null;
    if (!node) return false;
    for (; node; node = node.parent) if (!node.visible) return false;
    return true;
  };

  /** His middle and radius as drawn, in the picture's CSS pixels. */
  function drawn(stage: PlanetStage, sky: SkyRoom): { x: number; y: number; r: number } {
    const width = sky.screen.right - sky.screen.left;
    const height = sky.screen.bottom - sky.screen.top;
    stage.scene.updateMatrixWorld(true);
    stage.camera.updateMatrixWorld(true);
    const orb = orbOf(stage)!;
    const middle = orb.getWorldPosition(new THREE.Vector3());
    const radius = orb.getWorldScale(new THREE.Vector3()).x;
    const toPage = (p: THREE.Vector3): { x: number; y: number } => {
      const n = p.clone().project(stage.camera);
      return { x: ((n.x + 1) / 2) * width, y: ((1 - n.y) / 2) * height };
    };
    const c = toPage(middle);
    const edge = toPage(middle.clone().add(new THREE.Vector3(radius, 0, 0)));
    return { x: c.x, y: c.y, r: edge.x - c.x };
  }

  it('is not there unless asked for', () => {
    const stage = new PlanetStage(THREE);
    stage.update(0);
    expect(orbOf(stage)).toBeUndefined();
    expect(stage.ownedCount).toBe(5);
    expect(sharedCastGeometryRefs()).toBe(0);
    stage.dispose();
  });

  it('floats at the upper right, 90 to 140 px across at 1280x720', () => {
    const sky = room(720);
    const stage = shown(() => sky);
    const at = drawn(stage, sky);
    expect(isShown(stage)).toBe(true);
    expect(at.r * 2).toBeGreaterThan(90);
    expect(at.r * 2).toBeLessThan(140);
    expect(at.x).toBeGreaterThan(900);
    expect(at.y).toBeLessThan(200);
    stage.dispose();
  });

  it('clears the planet, the screen edge, the caption line and every box, at each size', () => {
    for (const height of [270, 360, 720, 1080]) {
      for (const nameTop of [0.3, 0.34, 0.42]) {
        const width = (height * 16) / 9;
        const name = box(0.04 * width, nameTop * height, 0.96 * width, (nameTop + 0.12) * height);
        const sky = room(height, [name]);
        const stage = shown(() => sky);
        expect(isShown(stage)).toBe(true);
        const at = drawn(stage, sky);
        const reach = at.r * (1 + BOB_AMPLITUDE);
        expect(at.y - reach).toBeGreaterThan(sky.ceiling);
        expect(at.y + reach).toBeLessThan(name.top);
        expect(at.x + reach).toBeLessThan(width);
        const earth = height * 0.41; // the planet and its glow
        expect(Math.hypot(at.x - width / 2, at.y - height / 2) - reach).toBeGreaterThan(earth);
        stage.dispose();
      }
    }
  });

  it('counts from the screen, wherever it is on the page', () => {
    const still = room(720);
    const moved: SkyRoom = {
      screen: box(30, 90, 30 + 1280, 90 + 720),
      ceiling: still.ceiling + 90,
      taken: still.taken.map((b) => box(b.left + 30, b.top + 90, b.right + 30, b.bottom + 90)),
    };
    const a = shown(() => still);
    const b = shown(() => moved);
    expect(drawn(b, moved).x).toBeCloseTo(drawn(a, still).x, 6);
    expect(drawn(b, moved).y).toBeCloseTo(drawn(a, still).y, 6);
    a.dispose();
    b.dispose();
  });

  it('shrinks under words that come higher, and leaves when there is no room', () => {
    let sky = room(720);
    const stage = shown(() => sky);
    const full = drawn(stage, sky).r;
    sky = room(720, [box(0, 150, 1280, 300)]);
    stage.update(1100);
    expect(isShown(stage)).toBe(true);
    expect(drawn(stage, sky).r).toBeLessThan(full * 0.95);
    expect(drawn(stage, sky).r * 2).toBeGreaterThanOrEqual(TACHYON_SMALLEST_PX * 0.98);
    sky = room(720, [box(0, 60, 1280, 300)]);
    stage.update(1200);
    expect(isShown(stage)).toBe(false);
    sky = room(720);
    stage.update(1300);
    expect(isShown(stage)).toBe(true);
    expect(drawn(stage, sky).r).toBeCloseTo(full, 6);
    stage.dispose();
  });

  it('moves further out before it shrinks, when the words reach into its spot', () => {
    const plain = room(720);
    // A tall name at the largest text: up to the top of the sky, ending at 993 px.
    const name = box(275, 90, 993, 165);
    const sky = room(720, [name], 86);
    const a = shown(() => plain);
    const b = shown(() => sky);
    const at = drawn(b, sky);
    expect(isShown(b)).toBe(true);
    expect(at.r).toBeCloseTo(drawn(a, plain).r, 6);
    expect(at.x - at.r).toBeGreaterThan(name.right);
    expect(at.x + at.r).toBeLessThan(1280 - 15); // a scroll bar may be there
    a.dispose();
    b.dispose();
  });

  it('takes no notice of boxes elsewhere, or of empty ones', () => {
    const plain = room(720);
    const busy = room(720, [
      ...plain.taken,
      box(0, 0, 320, 80), // a caption in the other corner
      box(1200, 660, 1270, 710), // the Privacy link
      box(1000, 100, 1000, 100), // an empty status line
    ]);
    const a = shown(() => plain);
    const b = shown(() => busy);
    expect(drawn(b, busy)).toEqual(drawn(a, plain));
    a.dispose();
    b.dispose();
  });

  it('is left out while there is no sky to ask about', () => {
    let sky: SkyRoom | null = null;
    const stage = shown(() => sky);
    expect(isShown(stage)).toBe(false);
    sky = room(720);
    stage.update(1100);
    expect(isShown(stage)).toBe(true);
    sky = room(0);
    stage.update(1200);
    expect(isShown(stage)).toBe(false);
    stage.dispose();
  });

  it('faces us, turned a little down and towards the middle', () => {
    const sky = room(720);
    const stage = shown(() => sky);
    stage.scene.updateMatrixWorld(true);
    const orb = orbOf(stage)!;
    const face = new THREE.Vector3(0, 0, 1).applyQuaternion(
      orb.getWorldQuaternion(new THREE.Quaternion()),
    );
    const toCamera = stage.camera.position
      .clone()
      .sub(orb.getWorldPosition(new THREE.Vector3()))
      .normalize();
    const turn = face.angleTo(toCamera);
    expect(turn).toBeGreaterThan(0.2);
    expect(turn).toBeLessThan(0.6); // the whole face stays in view
    expect(face.x).toBeLessThan(toCamera.x);
    expect(face.y).toBeLessThan(toCamera.y);
    stage.dispose();
  });

  it('bobs and blinks as the cast does, and bobs less with reduced motion', () => {
    const travel = (reducedMotion: boolean): { bob: number; shut: number } => {
      const stage = shown(() => room(720), { reducedMotion });
      const orb = orbOf(stage)!;
      const open = (): number =>
        (orb.material as THREE.ShaderMaterial).uniforms['uOpen']!.value as number;
      let bob = 0;
      let shut = 1;
      for (let t = 1000 + BLINK_DURATION_MS / 4; t < 9000; t += BLINK_DURATION_MS / 4) {
        stage.update(t);
        bob = Math.max(bob, Math.abs(orb.position.y));
        shut = Math.min(shut, open());
      }
      stage.dispose();
      return { bob, shut };
    };
    const full = travel(false);
    const reduced = travel(true);
    expect(full.bob).toBeCloseTo(BOB_AMPLITUDE, 3);
    expect(reduced.bob).toBeCloseTo(BOB_AMPLITUDE * CAST_REDUCED_MOTION_FACTOR, 3);
    expect(full.shut).toBeLessThan(0.5);
    expect(reduced.shut).toBeLessThan(0.5);
  });

  it('frees the orb and its share of the sphere, twice over', () => {
    for (let round = 0; round < 2; round++) {
      const stage = shown(() => room(720));
      const orb = orbOf(stage)!;
      const freed = vi.fn();
      orb.geometry.addEventListener('dispose', freed);
      (orb.material as THREE.Material).addEventListener('dispose', freed);
      expect(sharedCastGeometryRefs()).toBe(1);
      stage.dispose();
      stage.dispose();
      expect(freed).toHaveBeenCalledTimes(2);
      expect(sharedCastGeometryRefs()).toBe(0);
    }
  });

  it('frees what it made when building fails after the orb', () => {
    const freed = vi.spyOn(THREE.ShaderMaterial.prototype, 'dispose');
    const textureFreed = vi.spyOn(THREE.DataTexture.prototype, 'dispose');
    const broken = {
      ...THREE,
      Group: class {
        constructor() {
          throw new Error('no group');
        }
      },
    } as unknown as typeof THREE;
    expect(() => new PlanetStage(broken, { tachyon: () => null })).toThrow('no group');
    expect(sharedCastGeometryRefs()).toBe(0);
    expect(freed).toHaveBeenCalledOnce();
    expect(textureFreed).toHaveBeenCalledOnce();
    freed.mockRestore();
    textureFreed.mockRestore();
  });
});
