import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { displacement, harmonicCount, tugEnvelope } from '../../core/stringResonance';
import { CastOrb, sharedCastGeometryRefs } from '../cast/CastOrb';
import { MemoryRenderer } from '../testing/memoryRenderer';
import { MAX_FADE_HZ } from './backdrops';
import { STRING_AMPLITUDE, STRING_Y, StringStage, type StringStageState } from './StringStage';

const FRAME = 16;
const IDLE: StringStageState = { progress: 0, tugs: 0, msSinceTug: 0, reachedCount: 0 };
/** Shortest time between two brightness turns at MAX_FADE_HZ. */
const HALF_CYCLE_MS = 1000 / (2 * MAX_FADE_HZ);

const named = <T extends THREE.Object3D>(stage: StringStage, name: string): T => {
  const found = stage.scene.getObjectByName(name);
  if (!found) throw new Error(`no ${name}`);
  return found as T;
};
const line = (s: StringStage) => named<THREE.Line>(s, 'string-line');
const bead = (s: StringStage) => named<THREE.Mesh>(s, 'string-bead');
const lineMaterial = (s: StringStage) => line(s).material as THREE.LineBasicMaterial;

/** Height of every string point above the resting line. */
function shape(stage: StringStage): number[] {
  const p = line(stage).geometry.getAttribute('position');
  return Array.from({ length: p.count }, (_, i) => p.getY(i) - STRING_Y);
}
const reach = (values: number[]): number => Math.max(...values.map(Math.abs));
const maxChange = (a: number[], b: number[]): number =>
  Math.max(...a.map((v, i) => Math.abs(v - b[i]!)));

function brightness(stage: StringStage): number {
  const m = lineMaterial(stage);
  return (0.2126 * m.color.r + 0.7152 * m.color.g + 0.0722 * m.color.b) * m.opacity;
}

/** Runs the stage in `step` ms frames from `from` to `to`, sending `state(t)` before each. */
function run(
  stage: StringStage,
  from: number,
  to: number,
  state: (t: number) => StringStageState,
  each: (t: number) => void = () => {},
  step = FRAME,
): void {
  for (let t = from; t <= to; t += step) {
    stage.setState(state(t));
    stage.update(t);
    each(t);
  }
}

/** State with tugs at the given times (ms, ascending). */
const tugsAt =
  (times: number[]) =>
  (t: number): StringStageState => {
    const past = times.filter((x) => x <= t);
    return { ...IDLE, tugs: past.length, msSinceTug: t - (past.at(-1) ?? 0) };
  };

/** Times at which the brightness changes direction. */
function brightnessTurns(samples: [number, number][]): number[] {
  const turns: number[] = [];
  let dir = 0;
  for (let i = 1; i < samples.length; i++) {
    const d = samples[i]![1] - samples[i - 1]![1];
    if (Math.abs(d) <= 1e-9) continue;
    const sign = Math.sign(d);
    if (dir !== 0 && sign !== dir) turns.push(samples[i]![0]);
    dir = sign;
  }
  return turns;
}

const gaps = (times: number[]): number[] => times.slice(1).map((t, i) => t - times[i]!);

describe('StringStage layout', () => {
  it('puts tachyon on the left and tera on the right, with the string between, high and far', () => {
    const stage = new StringStage(THREE);
    stage.update(0);
    const left = named(stage, 'cast-tachyon');
    const right = named(stage, 'cast-tera');
    const p = line(stage).geometry.getAttribute('position');
    expect(left.position.x).toBeLessThan(p.getX(0));
    expect(right.position.x).toBeGreaterThan(p.getX(p.count - 1));
    expect(p.getX(0)).toBeLessThan(0);
    expect(p.getX(p.count - 1)).toBeGreaterThan(0);
    expect(STRING_Y).toBeGreaterThan(2);
    expect(p.getZ(0)).toBeLessThan(0);
    // In view, in the top third of the screen, well above the 2D playfield's middle.
    stage.camera.updateMatrixWorld();
    const onScreen = new THREE.Vector3(0, STRING_Y, p.getZ(0)).project(stage.camera);
    expect(onScreen.y).toBeGreaterThan(1 / 3);
    expect(onScreen.y + STRING_AMPLITUDE / 6).toBeLessThan(1);
    expect(named(stage, 'backdrop-wormhole')).toBeDefined();
    stage.dispose();
  });

  it('rides the bead along the string at progress', () => {
    const stage = new StringStage(THREE);
    const p = line(stage).geometry.getAttribute('position');
    for (const progress of [0, 0.5, 1]) {
      stage.setState({ ...IDLE, progress });
      stage.update(0);
      const first = p.getX(0);
      const last = p.getX(p.count - 1);
      expect(bead(stage).position.x).toBeCloseTo(first + (last - first) * progress, 5);
      expect(bead(stage).position.y).toBeCloseTo(STRING_Y, 5);
    }
    stage.dispose();
  });

  it('never lets the bead touch a face, at any progress', () => {
    const stage = new StringStage(THREE);
    const mesh = bead(stage);
    const radius = (mesh.geometry as THREE.SphereGeometry).parameters.radius;
    const at = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
    const size = (o: THREE.Object3D) => o.getWorldScale(new THREE.Vector3()).x;
    for (let i = 0; i <= 200; i += 1) {
      const progress = i / 200;
      // Tugged on the way, so the string and the bead swing too.
      stage.setState({ progress, tugs: 1, msSinceTug: (i * FRAME) % 1500, reachedCount: 5 });
      stage.update(i * FRAME);
      stage.scene.updateMatrixWorld();
      if (mesh.visible) {
        for (const name of ['cast-tachyon', 'cast-tera']) {
          const face = named(stage, name);
          const gap = at(mesh).distanceTo(at(face)) - size(face) - radius * size(mesh);
          expect(gap, `${name} at ${progress}`).toBeGreaterThan(0.04);
        }
      }
      // Away from the two ends it is there, at full size.
      if (progress >= 0.05 && progress <= 0.95) {
        expect([mesh.visible, mesh.scale.x], `at ${progress}`).toEqual([true, 1]);
      }
    }
    stage.dispose();
  });
});

describe('StringStage shape', () => {
  it('is flat until a tug, then follows the core maths, writing into one attribute', () => {
    const stage = new StringStage(THREE);
    const geometry = line(stage).geometry;
    const attribute = geometry.getAttribute('position') as THREE.BufferAttribute;
    const array = attribute.array;
    run(stage, 0, 1600, () => IDLE);
    expect(reach(shape(stage))).toBe(0);
    const version = attribute.version;

    const state = (t: number): StringStageState => ({
      progress: 0.3,
      tugs: t >= 1808 ? 1 : 0,
      msSinceTug: t - 1808,
      reachedCount: 2,
    });
    run(stage, 1616, 2000, state);
    const env = tugEnvelope(2000 - 1808);
    shape(stage).forEach((v, i, all) => {
      const u = i / (all.length - 1);
      const expected = displacement(u, 2000, harmonicCount(2), env, false) * STRING_AMPLITUDE;
      expect(v).toBeCloseTo(expected, 5);
    });
    expect(shape(stage)[0]).toBe(0);
    expect(shape(stage).at(-1)).toBeCloseTo(0, 5);
    expect(bead(stage).position.y - STRING_Y).toBeCloseTo(
      displacement(0.3, 2000, 3, env, false) * STRING_AMPLITUDE,
      5,
    );
    expect(line(stage).geometry).toBe(geometry);
    expect(geometry.getAttribute('position')).toBe(attribute);
    expect(attribute.array).toBe(array);
    expect(attribute.version).toBeGreaterThan(version);
    stage.dispose();
  });

  it('is the same at a given time whatever the frame size', () => {
    const at = (step: number): number[] => {
      const stage = new StringStage(THREE);
      run(stage, 0, 2000, tugsAt([1600]), undefined, step);
      const out = shape(stage);
      stage.dispose();
      return out;
    };
    const fine = at(8);
    expect(reach(fine)).toBeGreaterThan(0.05);
    for (const step of [16, 40, 100]) expect(maxChange(at(step), fine)).toBeLessThan(1e-6);
  });

  it('advances at most one 100 ms step after a long pause', () => {
    const state = (): StringStageState => ({ ...IDLE, tugs: 1, msSinceTug: 150 });
    const after = (gap: number): number[] => {
      const stage = new StringStage(THREE);
      run(stage, 0, 1600, state, undefined, 100);
      stage.update(1600 + gap);
      const out = shape(stage);
      stage.dispose();
      return out;
    };
    expect(after(50_037)).toEqual(after(100));
  });

  /** Envelope read back from the middle of a one-harmonic string. */
  const envelopeAt = (stage: StringStage, t: number): number => {
    const mid = shape(stage)[(shape(stage).length - 1) / 2]!;
    return mid / (displacement(0.5, t, 1, 1, false) * STRING_AMPLITUDE);
  };

  it('does not snap flat in one step when a second tug arrives during the fade', () => {
    const stage = new StringStage(THREE);
    const envs: [number, number][] = [];
    run(stage, 0, 2416, tugsAt([1808, 2112]), (t) => {
      // Sampled where the harmonic is far from zero, so the division is safe.
      if (t >= 1808) envs.push([t, envelopeAt(stage, t)]);
    });
    for (let i = 1; i < envs.length; i++) {
      expect(Math.abs(envs[i]![1] - envs[i - 1]![1]), `at ${envs[i]![0]}`).toBeLessThan(0.2);
    }
    for (const [t, env] of envs) if (t >= 2112) expect(env, `at ${t}`).toBeGreaterThan(0.7);
    stage.dispose();
  });

  it('eases flat, not snaps, when the attempt is reset during a tug', () => {
    const stage = new StringStage(THREE);
    run(stage, 0, 1968, tugsAt([1808]));
    let previous = envelopeAt(stage, 1968);
    expect(previous).toBeGreaterThan(0.9);
    run(
      stage,
      1984,
      2384,
      () => IDLE,
      (t) => {
        const env = envelopeAt(stage, t);
        expect(previous - env).toBeLessThan(0.1);
        previous = env;
      },
    );
    expect(previous).toBeCloseTo(0, 5);
    stage.dispose();
  });

  it('keeps finite positions and colour when the state holds bad numbers', () => {
    const stage = new StringStage(THREE);
    const bad = { progress: NaN, tugs: NaN, msSinceTug: NaN, reachedCount: NaN };
    run(stage, 0, 200, () => bad);
    stage.update(Number.NaN);
    run(stage, 216, 400, tugsAt([216]));
    expect(shape(stage).every(Number.isFinite)).toBe(true);
    expect(Number.isFinite(bead(stage).position.x)).toBe(true);
    expect(Number.isFinite(brightness(stage))).toBe(true);
    stage.dispose();
  });
});

describe('StringStage brightness', () => {
  it('grows with progress and with a tug', () => {
    const settled = (state: StringStageState): number => {
      const stage = new StringStage(THREE, { reducedMotion: true });
      run(stage, 0, 1600, () => state, undefined, 100);
      const out = brightness(stage);
      stage.dispose();
      return out;
    };
    const rest = settled(IDLE);
    expect(settled({ ...IDLE, progress: 1 })).toBeGreaterThan(rest);
    expect(settled({ ...IDLE, tugs: 1, msSinceTug: 100 })).toBeGreaterThan(rest);
  });

  for (const reduced of [false, true]) {
    for (const every of [50, 400, 800, 1000, 2100]) {
      it(`stays within MAX_FADE_HZ with a tug every ${every} ms (${reduced ? 'reduced' : 'full'} motion)`, () => {
        const stage = new StringStage(THREE, { reducedMotion: reduced });
        const samples: [number, number][] = [];
        // Tug for 12 s, then stop, so the fade back is measured too.
        run(
          stage,
          0,
          20_000,
          (t) => ({
            ...IDLE,
            tugs: 1 + Math.floor(Math.min(t, 12_000) / every),
            msSinceTug: t < 12_000 ? t % every : t - 12_000,
          }),
          (t) => samples.push([t, brightness(stage)]),
          10,
        );
        stage.dispose();

        expect(Math.max(...samples.map((s) => s[1]))).toBeGreaterThan(samples[0]![1]);
        for (const gap of gaps(brightnessTurns(samples))) {
          expect(gap).toBeGreaterThanOrEqual(HALF_CYCLE_MS - 1e-6);
        }
        // Only fades: a 10 ms frame never moves brightness by more than a sliver.
        for (let k = 1; k < samples.length; k++) {
          expect(Math.abs(samples[k]![1] - samples[k - 1]![1])).toBeLessThan(0.02);
        }
      });
    }
  }
});

/** An orb's box in design px (1280x720), where the camera draws it. */
function faceBox(stage: StringStage, name: string) {
  stage.scene.updateMatrixWorld();
  stage.camera.updateMatrixWorld();
  const orb = named(stage, name);
  const centre = orb.getWorldPosition(new THREE.Vector3());
  const edge = centre.clone();
  edge.x += orb.getWorldScale(new THREE.Vector3()).x;
  centre.project(stage.camera);
  edge.project(stage.camera);
  const x = (centre.x + 1) * 640;
  const y = (1 - centre.y) * 360;
  const r = (edge.x + 1) * 640 - x;
  return { left: x - r, right: x + r, top: y - r, bottom: y + r };
}

describe('StringStage at the largest Text size', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const textSize = (size: string): void => {
    vi.stubGlobal('document', {
      documentElement: {
        getAttribute: (name: string) => (name === 'data-text-size' ? size : null),
      },
    });
  };

  for (const reduced of [false, true]) {
    it(`keeps both faces clear of the text and buttons (${reduced ? 'reduced' : 'full'} motion)`, () => {
      textSize('max');
      const stage = new StringStage(THREE, { reducedMotion: reduced });
      // A whole bob.
      run(
        stage,
        0,
        2600,
        () => IDLE,
        () => {
          const tachyon = faceBox(stage, 'cast-tachyon');
          const tera = faceBox(stage, 'cast-tera');
          for (const face of [tachyon, tera]) {
            // Under the progress bar, and over the mission line, which starts 96px down.
            expect(face.top).toBeGreaterThan(24);
            expect(face.bottom).toBeLessThan(96);
          }
          // At 640x360, Keep going and its focus ring reach 256px in; Menu starts at 1096px.
          expect(tachyon.left).toBeGreaterThan(256);
          expect(tera.right).toBeLessThan(1096);
        },
      );
      stage.dispose();
    });
  }

  it('keeps the string and bead between the two, at the same depth', () => {
    textSize('max');
    const stage = new StringStage(THREE);
    stage.setState({ ...IDLE, progress: 1 });
    stage.update(0);
    stage.scene.updateMatrixWorld();
    const p = line(stage).geometry.getAttribute('position');
    const at = (i: number) =>
      line(stage).localToWorld(new THREE.Vector3().fromBufferAttribute(p, i));
    const world = (name: string) => named(stage, name).getWorldPosition(new THREE.Vector3());
    expect(world('cast-tachyon').x).toBeLessThan(at(0).x);
    expect(world('cast-tera').x).toBeGreaterThan(at(p.count - 1).x);
    expect(world('string-bead').distanceTo(at(p.count - 1))).toBeCloseTo(0, 5);
    expect(at(0).z).toBeCloseTo(-8, 5);
    expect(world('cast-tachyon').z).toBeCloseTo(-8, 5);
    stage.dispose();
  });

  it('moves only at the largest size, and goes back when the setting changes', () => {
    const boxes = (stage: StringStage) =>
      ['cast-tachyon', 'cast-tera', 'string-bead'].map((name) => faceBox(stage, name));
    const usual = new StringStage(THREE);
    usual.update(0);
    const rest = boxes(usual);
    usual.dispose();

    for (const size of ['normal', 'large', 'huge']) {
      textSize(size);
      const stage = new StringStage(THREE);
      stage.update(0);
      expect(boxes(stage), size).toEqual(rest);
      textSize('max');
      stage.update(0);
      expect(boxes(stage), size).not.toEqual(rest);
      textSize(size);
      stage.update(0);
      expect(boxes(stage), size).toEqual(rest);
      stage.dispose();
    }
  });
});

describe('StringStage in a small window', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const textSize = (size: string): void => {
    vi.stubGlobal('document', {
      documentElement: {
        getAttribute: (name: string) => (name === 'data-text-size' ? size : null),
      },
    });
  };

  /**
   * The mission line with its backing, as measured in a 16:9 window (CSS px): its top and its
   * width. At 640 wide the huge line wraps to a narrower, taller box.
   */
  const LINES = {
    large: [
      { width: 640, lineTop: 45, lineWidth: 388 },
      { width: 720, lineTop: 45, lineWidth: 388 },
      { width: 744, lineTop: 45, lineWidth: 388 },
      { width: 760, lineTop: 45, lineWidth: 388 },
    ],
    huge: [
      { width: 640, lineTop: 54, lineWidth: 360 },
      { width: 720, lineTop: 54, lineWidth: 462 },
      { width: 800, lineTop: 54, lineWidth: 462 },
      { width: 879, lineTop: 54, lineWidth: 462 },
      { width: 885, lineTop: 54, lineWidth: 462 },
    ],
  };

  for (const [size, windows] of Object.entries(LINES)) {
    for (const { width, lineTop, lineWidth } of windows) {
      it(`keeps the mission line off both faces at ${size} text, ${width} px wide`, () => {
        textSize(size);
        const stage = new StringStage(THREE);
        stage.resize(width, (width * 9) / 16);
        const css = width / 1280;
        const lineLeft = (width - lineWidth) / 2;
        run(
          stage,
          0,
          2600,
          () => IDLE,
          () => {
            const tachyon = faceBox(stage, 'cast-tachyon');
            const tera = faceBox(stage, 'cast-tera');
            for (const face of [tachyon, tera]) {
              // Under the progress bar.
              expect(face.top).toBeGreaterThan(24);
            }
            // Over the line, or to the side of it.
            const over = Math.max(tachyon.bottom, tera.bottom) * css <= lineTop;
            const beside =
              tachyon.right * css <= lineLeft && tera.left * css >= lineLeft + lineWidth;
            expect(over || beside).toBe(true);
            // Hint and Keep going with its focus ring reach 113 CSS px in; Menu starts 73 in.
            expect(tachyon.left * css).toBeGreaterThan(113);
            expect(tera.right * css).toBeLessThan(width - 73);
          },
        );
        stage.dispose();
      });
    }
  }

  /** The height of every string point in design px, where the camera draws it. */
  const threadYs = (stage: StringStage): number[] => {
    stage.scene.updateMatrixWorld();
    stage.camera.updateMatrixWorld();
    const p = line(stage).geometry.getAttribute('position');
    const at = new THREE.Vector3();
    return Array.from({ length: p.count }, (_, i) => {
      line(stage).localToWorld(at.fromBufferAttribute(p, i)).project(stage.camera);
      return (1 - at.y) * 360;
    });
  };
  const threadBottom = (stage: StringStage): number => Math.max(...threadYs(stage));
  const threadTop = (stage: StringStage): number => Math.min(...threadYs(stage));

  /**
   * Normal text: the line is one row, 298 CSS px wide from 36 px down, in every window from 480
   * wide. At 480 it reaches both faces where they usually are (T-2093).
   */
  for (const reduced of [false, true]) {
    for (const width of [480, 540, 599, 600, 620, 640, 720, 800]) {
      const motion = reduced ? 'reduced' : 'full';
      it(`keeps the pair off the mission words at normal text, ${width} px wide (${motion} motion)`, () => {
        textSize('normal');
        const stage = new StringStage(THREE, { reducedMotion: reduced });
        stage.resize(width, (width * 9) / 16);
        const css = width / 1280;
        const lineTop = 36;
        const lineLeft = (width - 298) / 2;
        const check = () => {
          const tachyon = faceBox(stage, 'cast-tachyon');
          const tera = faceBox(stage, 'cast-tera');
          for (const face of [tachyon, tera]) expect(face.top).toBeGreaterThan(24);
          const over = Math.max(tachyon.bottom, tera.bottom) * css <= lineTop;
          const beside = tachyon.right * css <= lineLeft && tera.left * css >= width - lineLeft;
          expect(over || beside).toBe(true);
          // Big enough to be told apart: 20 CSS px or more.
          expect((tachyon.right - tachyon.left) * css).toBeGreaterThan(20);
          // Hint ends 73 CSS px in and Keep going 83; Menu starts 54 in.
          expect(tachyon.left * css).toBeGreaterThan(83);
          expect(tera.right * css).toBeLessThan(width - 54);
        };
        run(
          stage,
          0,
          2600,
          () => IDLE,
          () => {
            check();
            // At rest the thread passes over the words (moved) or under them (usual place).
            const y = threadBottom(stage) * css;
            expect(y <= lineTop || y >= 51).toBe(true);
          },
        );
        // A tug swings the thread. The line's box has 2px of air above its letters, and ends
        // 51px down. Tugs at many times, so that every phase of the swing is seen.
        const tugs = tugsAt(Array.from({ length: 12 }, (_, k) => 2616 + k * 912));
        let from = 2616;
        for (const reachedCount of [0, 3]) {
          let moved = 0;
          run(
            stage,
            from,
            from + 5456,
            (t) => ({ ...tugs(t), reachedCount }),
            () => {
              check();
              if (width < 600) expect(threadBottom(stage) * css).toBeLessThanOrEqual(lineTop + 2);
              else expect(threadTop(stage) * css).toBeGreaterThanOrEqual(51);
              moved = Math.max(moved, reach(shape(stage)));
            },
          );
          // It still swings, unless motion is reduced.
          if (reduced) expect(moved).toBe(0);
          else expect(moved).toBeGreaterThan(0.25);
          from += 5472;
        }
        stage.dispose();
      });
    }
  }

  const boxes = (stage: StringStage) =>
    ['cast-tachyon', 'cast-tera', 'string-bead'].map((name) => faceBox(stage, name));
  const boxesAt = (size: string, width?: number, height?: number) => {
    textSize(size);
    const stage = new StringStage(THREE);
    if (width !== undefined && height !== undefined) stage.resize(width, height);
    stage.update(0);
    const out = boxes(stage);
    stage.dispose();
    return out;
  };

  it('leaves wider windows as before, and at normal text every window from 600 px', () => {
    // A 900x506 window has a canvas a little under 900 wide.
    for (const [width, height] of [
      [(506 * 16) / 9, 506],
      [1280, 720],
    ] as const) {
      for (const size of ['large', 'huge']) {
        expect(boxesAt(size, width, height), `${size} ${width}`).toEqual(
          boxesAt('normal', width, height),
        );
      }
    }
    expect(boxesAt('normal', 640, 360)).toEqual(boxesAt('normal'));
    expect(boxesAt('normal', 600, 337.5)).toEqual(boxesAt('normal'));
  });

  it('draws the largest size the same at any window width', () => {
    const usual = boxesAt('max');
    for (const width of [640, 900, 1280]) {
      const at = boxesAt('max', width, (width * 9) / 16);
      at.forEach((box, i) => expect(box.top).toBeCloseTo(usual[i]!.top, 5));
      at.forEach((box, i) => expect(box.left).toBeCloseTo(usual[i]!.left, 5));
    }
  });

  /**
   * Keep going takes the top-left corner of a small window once the game is won, and its focus
   * ring reaches 40px times the text scale plus 48px in: 83 + 5 at normal text, 123 + 5 at the
   * largest (measured boxes [8, 8, 83, 52] and [16, 16, 123, 82]).
   */
  const CORNER = [
    { size: 'normal', width: 320, keep: { right: 88, bottom: 57 } },
    { size: 'max', width: 480, keep: { right: 128, bottom: 87 } },
    { size: 'max', width: 320, keep: { right: 128, bottom: 87 } },
    { size: 'huge', width: 320, keep: { right: 108, bottom: 75 } },
    { size: 'large', width: 320, keep: { right: 98, bottom: 67 } },
  ];
  for (const reduced of [false, true]) {
    for (const { size, width, keep } of CORNER) {
      const motion = reduced ? 'reduced' : 'full';
      it(`keeps both faces clear of Keep going at ${size} text, ${width} px wide (${motion} motion)`, () => {
        textSize(size);
        const stage = new StringStage(THREE, { reducedMotion: reduced });
        stage.resize(width, (width * 9) / 16);
        const css = width / 1280;
        run(
          stage,
          0,
          2600,
          () => IDLE,
          () => {
            const tachyon = faceBox(stage, 'cast-tachyon');
            const tera = faceBox(stage, 'cast-tera');
            const meets = tachyon.left * css < keep.right && tachyon.top * css < keep.bottom;
            expect(meets).toBe(false);
            // Still two faces, apart, left and right of the middle.
            expect(tachyon.right).toBeLessThan(tera.left);
            expect(tachyon.left + tera.right).toBeCloseTo(1280, 3);
          },
        );
        stage.dispose();
      });
    }
  }

  /** The ends of the string and the faces they meet, in world x. */
  const joins = (stage: StringStage) => {
    stage.scene.updateMatrixWorld();
    const p = line(stage).geometry.getAttribute('position');
    const end = (i: number) =>
      line(stage).localToWorld(new THREE.Vector3().fromBufferAttribute(p, i)).x;
    const face = (name: string) => {
      const orb = named(stage, name);
      const x = orb.getWorldPosition(new THREE.Vector3()).x;
      return { x, r: orb.getWorldScale(new THREE.Vector3()).x };
    };
    return { left: end(0), right: end(p.count - 1), a: face('cast-tachyon'), b: face('cast-tera') };
  };

  it('keeps the string and bead joined to the two when they move in from the corner', () => {
    textSize('max');
    const stage = new StringStage(THREE);
    stage.resize(480, 270);
    const rider = bead(stage);
    const radius = (rider.geometry as THREE.SphereGeometry).parameters.radius;
    for (let i = 0; i <= 100; i += 1) {
      const progress = i / 100;
      stage.setState({ progress, tugs: 1, msSinceTug: (i * FRAME) % 700, reachedCount: 3 });
      stage.update(i * FRAME);
      const { left, right, a, b } = joins(stage);
      // Each end lies just inside its face.
      expect(Math.abs(left - a.x)).toBeLessThan(a.r);
      expect(Math.abs(right - b.x)).toBeLessThan(b.r);
      expect(left).toBeGreaterThan(a.x);
      expect(right).toBeLessThan(b.x);
      const at = rider.getWorldPosition(new THREE.Vector3());
      if (rider.visible) {
        const size = radius * rider.getWorldScale(new THREE.Vector3()).x;
        expect(at.x - size).toBeGreaterThan(a.x + a.r);
        expect(at.x + size).toBeLessThan(b.x - b.r);
        expect(at.x).toBeCloseTo(left + (right - left) * progress, 5);
      }
    }
    stage.dispose();
  });

  it('pulls a tugged string down, ends held, with the bead on it, where the words are near', () => {
    textSize('normal');
    const stage = new StringStage(THREE);
    stage.resize(640, 360);
    let lowest = 0;
    run(
      stage,
      0,
      6000,
      (t) => ({ ...tugsAt([16, 900, 2100, 3300, 4400])(t), progress: 0.3, reachedCount: 3 }),
      () => {
        const ys = shape(stage);
        expect(Math.max(...ys)).toBeLessThanOrEqual(1e-6);
        expect(ys[0]).toBeCloseTo(0, 6);
        expect(ys.at(-1)).toBeCloseTo(0, 5);
        lowest = Math.min(lowest, ...ys);
        // The bead is at the string's height where it rides.
        const at = bead(stage).position.y - STRING_Y;
        const i = Math.round(0.3 * (ys.length - 1));
        expect(Math.abs(at - ys[i]!)).toBeLessThan(0.05);
      },
    );
    expect(lowest).toBeLessThan(-0.5);
    stage.dispose();
  });

  it('swings the string both ways as before from 960 px wide', () => {
    textSize('normal');
    const shapes = (width?: number): number[] => {
      const stage = new StringStage(THREE);
      if (width !== undefined) stage.resize(width, (width * 9) / 16);
      run(stage, 0, 1968, tugsAt([1808]));
      const out = shape(stage);
      stage.dispose();
      return out;
    };
    const usual = shapes();
    expect(shapes(960)).toEqual(usual);
    expect(shapes(1280)).toEqual(usual);
    expect(shapes(959)).not.toEqual(usual);
  });

  it('crosses from the small placing to the usual one and back at 600 px', () => {
    textSize('normal');
    const stage = new StringStage(THREE);
    const at = (width: number) => {
      stage.resize(width, (width * 9) / 16);
      stage.update(0);
      return boxes(stage);
    };
    const small = at(599);
    const usual = at(600);
    expect(usual).not.toEqual(small);
    expect(usual).toEqual(boxesAt('normal'));
    expect(at(599)).toEqual(small);
    stage.dispose();
  });

  it('moves and goes back when the window is resized', () => {
    textSize('large');
    const stage = new StringStage(THREE);
    stage.resize(1280, 720);
    stage.update(0);
    const rest = boxes(stage);
    stage.resize(640, 360);
    stage.update(0);
    expect(boxes(stage)).not.toEqual(rest);
    stage.resize(1280, 720);
    stage.update(0);
    expect(boxes(stage)).toEqual(rest);
    stage.dispose();
  });
});

describe('StringStage faces', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /**
   * A point of a face, given by the shader's x and y on a ball of radius 1, as the camera sees it:
   * from the middle of the ball in ball radii (right and up are positive), and how squarely that
   * patch meets the camera (1 head on, 0 edge on).
   */
  function seen(stage: StringStage, name: string, x: number, y: number) {
    const box = faceBox(stage, name);
    const orb = named(stage, name);
    const at = orb.localToWorld(new THREE.Vector3(x, y, Math.sqrt(1 - x * x - y * y)));
    const out = at.clone().sub(orb.getWorldPosition(new THREE.Vector3())).normalize();
    const facing = out.dot(stage.camera.position.clone().sub(at).normalize());
    at.project(stage.camera);
    const r = (box.right - box.left) / 2;
    return {
      x: ((at.x + 1) * 640 - (box.left + box.right) / 2) / r,
      y: ((box.top + box.bottom) / 2 - (1 - at.y) * 360) / r,
      facing,
    };
  }

  /** From the cast shader: the eyes, then the outer reach of eyes, blush and smile. */
  const FACES = [
    {
      name: 'cast-tachyon',
      towardOther: 1,
      eyes: [[0, 0.2]],
      edges: [
        [-0.37, 0.2],
        [0.37, 0.2],
        [0, 0.57],
        [-0.24, -0.27],
        [0.24, -0.27],
        [0, -0.35],
      ],
    },
    {
      name: 'cast-tera',
      towardOther: -1,
      eyes: [
        [-0.3, 0.2],
        [0.3, 0.2],
      ],
      edges: [
        [-0.5, 0.2],
        [0.5, 0.2],
        [-0.3, 0.45],
        [0.3, 0.45],
        [-0.62, -0.02],
        [0.62, -0.02],
        [-0.24, -0.27],
        [0.24, -0.27],
        [0, -0.35],
      ],
    },
  ] as const;

  // Where placePair() can put the two: the usual place, raised, and moved in from the corner.
  const PLACES = [
    ['normal', 1280],
    ['normal', 640],
    ['normal', 480],
    ['large', 640],
    ['huge', 640],
    ['max', 1280],
    ['max', 640],
    ['max', 480],
    ['max', 320],
  ] as const;

  for (const [size, width] of PLACES) {
    it(`turns each face towards the other, all of it in view, at ${size} text, ${width} px wide`, () => {
      vi.stubGlobal('document', {
        documentElement: {
          getAttribute: (name: string) => (name === 'data-text-size' ? size : null),
        },
      });
      const stage = new StringStage(THREE);
      stage.resize(width, (width * 9) / 16);
      // A whole bob.
      run(
        stage,
        0,
        2600,
        () => IDLE,
        () => {
          for (const { name, towardOther, eyes, edges } of FACES) {
            const at = eyes.map(([x, y]) => seen(stage, name, x, y));
            const eyeX = at.reduce((sum, p) => sum + p.x, 0) / at.length;
            const eyeY = at.reduce((sum, p) => sum + p.y, 0) / at.length;
            // Well to the other one's side of the middle, but not round in profile.
            expect(eyeX * towardOther, name).toBeGreaterThan(0.18);
            expect(eyeX * towardOther, name).toBeLessThan(0.4);
            expect(Math.abs(eyeY), name).toBeLessThan(0.3);
            for (const [x, y] of edges) {
              expect(seen(stage, name, x, y).facing, `${name} at ${x}, ${y}`).toBeGreaterThan(0.45);
            }
          }
        },
      );
      stage.dispose();
    });
  }
});

describe('StringStage reduced motion', () => {
  it('keeps a flat, still string and shows a tug as a steady brighter colour', () => {
    const stage = new StringStage(THREE, { reducedMotion: true });
    run(stage, 0, 500, () => IDLE);
    const rest = brightness(stage);
    const lit: number[] = [];
    run(
      stage,
      516,
      2000,
      (t) => ({ ...IDLE, tugs: 1, msSinceTug: t - 516 }),
      (t) => {
        expect(reach(shape(stage))).toBe(0);
        expect(bead(stage).position.y).toBeCloseTo(STRING_Y, 5);
        if (t >= 1000) lit.push(brightness(stage));
      },
    );
    expect(lit[0]!).toBeGreaterThan(rest * 1.1);
    expect(new Set(lit.map((v) => v.toFixed(9))).size).toBe(1);
    stage.dispose();
  });

  it('flattens and restores the string when toggled live', () => {
    const stage = new StringStage(THREE);
    const state = (): StringStageState => ({ ...IDLE, tugs: 1, msSinceTug: 150 });
    run(stage, 0, 2000, state);
    expect(reach(shape(stage))).toBeGreaterThan(0.1);
    stage.setReducedMotion(true);
    run(stage, 2016, 2016, state);
    expect(reach(shape(stage))).toBe(0);
    stage.setReducedMotion(false);
    run(stage, 2032, 2032, state);
    expect(reach(shape(stage))).toBeGreaterThan(0.1);
    stage.dispose();
  });
});

describe('StringStage disposal', () => {
  it('releases only its own two refs on the shared cast sphere', () => {
    const keep = new CastOrb(THREE, 'harry');
    let disposed = 0;
    const onDispose = () => disposed++;
    keep.mesh.geometry.addEventListener('dispose', onDispose);
    const stage = new StringStage(THREE);
    expect(named<THREE.Mesh>(stage, 'cast-tera').geometry).toBe(keep.mesh.geometry);
    expect(sharedCastGeometryRefs()).toBe(3);
    stage.dispose();
    expect(disposed).toBe(0);
    expect(sharedCastGeometryRefs()).toBe(1);
    keep.mesh.geometry.removeEventListener('dispose', onDispose);
    keep.dispose();
    expect(sharedCastGeometryRefs()).toBe(0);
  });

  it('ignores setState and update after dispose', () => {
    const stage = new StringStage(THREE);
    stage.dispose();
    expect(() => {
      stage.setState({ ...IDLE, tugs: 1 });
      stage.setReducedMotion(true);
      stage.update(100);
      stage.dispose();
    }).not.toThrow();
  });
});

describe('StringStage backdrop line', () => {
  it('shows only its own string, and still frees the hidden backdrop line', () => {
    const stage = new StringStage(THREE);
    const lines: THREE.Line[] = [];
    named(stage, 'backdrop-wormhole').traverse((node) => {
      if (node instanceof THREE.Line) lines.push(node);
    });
    expect(lines).toHaveLength(1);
    run(stage, 0, 200, () => IDLE);
    expect(lines[0]!.visible).toBe(false);
    expect(line(stage).visible).toBe(true);

    const renderer = new MemoryRenderer();
    const baseline = { ...renderer.info.memory };
    renderer.render(stage.scene);
    let freed = 0;
    const onDispose = () => freed++;
    lines[0]!.geometry.addEventListener('dispose', onDispose);
    (lines[0]!.material as THREE.Material).addEventListener('dispose', onDispose);
    stage.dispose();
    expect(freed).toBe(2);
    expect(renderer.info.memory).toEqual(baseline);
    expect(renderer.materials).toBe(0);
  });
});

describe('StringStage failed construction', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** Counts every geometry, material and texture freed from now on. */
  function countDisposals(): () => number[] {
    const spies = [
      vi.spyOn(THREE.BufferGeometry.prototype, 'dispose'),
      vi.spyOn(THREE.Material.prototype, 'dispose'),
      vi.spyOn(THREE.Texture.prototype, 'dispose'),
    ];
    return () => spies.map((spy) => spy.mock.calls.length);
  }

  const boom = (): never => {
    throw new Error('boom');
  };

  it('releases the shared cast sphere when a later step throws', () => {
    expect(sharedCastGeometryRefs()).toBe(0);
    vi.spyOn(THREE.BufferAttribute.prototype, 'setUsage').mockImplementation(boom);
    expect(() => new StringStage(THREE)).toThrow('boom');
    expect(sharedCastGeometryRefs()).toBe(0);
  });

  it('frees as much after a throw in its last step as a whole stage does', () => {
    const whole = countDisposals();
    new StringStage(THREE).dispose();
    const expected = whole();
    vi.restoreAllMocks();

    const failed = countDisposals();
    vi.spyOn(THREE.Color.prototype, 'multiplyScalar').mockImplementation(boom);
    expect(() => new StringStage(THREE)).toThrow('boom');
    expect(failed()).toEqual(expected);
    expect(sharedCastGeometryRefs()).toBe(0);
  });
});
