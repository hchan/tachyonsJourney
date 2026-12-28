import { readdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

// The setpieces need Cameras events as well as the Scenes ones the mini-game mock gives.
vi.mock('phaser', async () => {
  const base = (await import('../../minigames/testing/sceneHarness')).phaserMock() as {
    default: Record<string, unknown>;
  };
  return {
    default: {
      ...base.default,
      Cameras: { Scene2D: { Events: { FADE_OUT_COMPLETE: 'camerafadeoutcomplete' } } },
      Math: {
        Vector2: class {
          constructor(
            public x: number,
            public y: number,
          ) {}
        },
      },
    },
  };
});
// The harness has no textures, and uiRootFor needs a real stage frame: hand the scene a fake node.
const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
vi.mock('../../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));
vi.mock('../../ui/particleTexture', () => ({ ensureParticleTexture: () => 'particle' }));

const { createSceneHarness, FakeEmitter } = await import('../../minigames/testing/sceneHarness');
const { SceneKey } = await import('../keys');

/**
 * Reduced-motion contract for every setpiece scene (cases built from the files in this folder).
 *
 *  1. Built with reduced motion on, then stepped, no tween carries movement, scale or progress
 *     (a plain alpha fade is fine), no camera shake/zoom/pan/rotate/flash runs and no particle
 *     emitter is made.
 *  2. Built with motion on and stepped, then the registry `reducedMotion` key flips on through
 *     `changedata-reducedMotion`: every running tween is removed or its targets killed, and
 *     every particle emitter is destroyed, killed, paused or held at timeScale 0. A stop() alone
 *     is not enough: particles already out keep moving.
 *
 * Reuses the mini-game harness (FakeEmitter, fake document, scene.time/tweens/input); the
 * setpiece-only systems (cameras, scale, add.rectangle/particles, game.events) are added here.
 */

type SceneClass = new () => object;

const HERE = dirname(fileURLToPath(import.meta.url));

/** Setpiece scene modules found in this folder: `XxxScene.ts`, not tests. Exported class is `XxxScene`. */
function discoverSetpieces(dir: string): string[] {
  return readdirSync(dir)
    .filter((f) => /^[A-Z]\w*Scene\.ts$/.test(f))
    .map((f) => f.replace(/\.ts$/, ''))
    .sort();
}

async function loadSetpiece(name: string): Promise<SceneClass> {
  const mod = (await import(/* @vite-ignore */ `./${name}.ts`)) as Record<string, unknown>;
  const cls = mod[name];
  if (typeof cls !== 'function') throw new Error(`${name}.ts exports no class ${name}`);
  return cls as SceneClass;
}

/** Config keys a tween may carry under reduced motion: a plain alpha fade, no travel or scale. */
const ALLOWED_KEYS = new Set(['targets', 'alpha', 'duration', 'delay', 'ease', 'onComplete']);
const CAMERA_MOTION = [
  'shake',
  'zoom',
  'zoomTo',
  'pan',
  'rotateTo',
  'flash',
  'setZoom',
  'setScroll',
  'startFollow',
];
/** Camera properties whose write is motion. */
const CAMERA_PROPS = ['zoom', 'scrollX', 'scrollY', 'rotation'];
/** Object methods that place, scale or turn it; calling one with changing values is motion. */
const OBJECT_MOTION = ['setPosition', 'setScale', 'setAngle', 'setDisplaySize', 'setRotation'];
/** Graphics draw calls, recorded per frame (between clear() calls); frames that differ are motion. */
const GRAPHICS_DRAW = [
  'moveTo',
  'lineTo',
  'lineStyle',
  'arc',
  'fillStyle',
  'fillCircle',
  'fillRect',
  'strokeCircle',
  'strokeRect',
  'strokeLineShape',
  'beginPath',
  'closePath',
  'strokePath',
  'fillPath',
  'fillPoint',
  'fillEllipse',
  'strokeEllipse',
  'fillTriangle',
  'lineBetween',
  'slice',
];
const OBJECT_PROPS = ['x', 'y', 'scale', 'scaleX', 'scaleY', 'angle', 'rotation'];

function motionKeys(config: unknown): string[] {
  return Object.keys((config ?? {}) as object).filter((k) => !ALLOWED_KEYS.has(k));
}

interface Probe {
  /** Tweens carrying motion keys while reduced is on. */
  motionTweens: string[][];
  /** Camera motion calls and particle emitters made while reduced is on. */
  otherMotion: string[];
  /** Things running in the motion-on run before the switch (tweens, emitters, objects moved in update). */
  started: number;
  /** Tweens and emitters still running after the switch. */
  stillRunning: string[];
}

/**
 * The parts of a Phaser ParticleEmitter the check reads. In Phaser 4, stop() only ends emission
 * (ParticleEmitter.stop clears `emitting`); preUpdate scales delta by `timeScale`, and pause()
 * clears `active`, so particles already out keep moving unless one of those holds them.
 */
interface Emitter {
  timeScale: number;
  active: boolean;
  /** Set by killAll() or stop(true): the particles already out are removed. */
  killed: boolean;
  destroyed: boolean;
  stop(kill?: boolean): Emitter;
  killAll(): Emitter;
  pause(): Emitter;
  destroy(): void;
  explode(): void;
}

function makeEmitter(): Emitter {
  const e: Emitter = {
    timeScale: 1,
    active: true,
    killed: false,
    destroyed: false,
    explode: () => undefined,
    stop(kill = false) {
      if (kill) e.killed = true;
      return e;
    },
    killAll() {
      e.killed = true;
      return e;
    },
    pause() {
      e.active = false;
      return e;
    },
    destroy() {
      e.destroyed = true;
    },
  };
  return e;
}

/** Still moving particles: not destroyed or killed, and neither paused nor held at timeScale 0. */
function isRunning(e: Emitter): boolean {
  return !e.destroyed && !e.killed && e.active && e.timeScale !== 0;
}

/** Distinct argument sets seen per `<object id>.<method or prop>`; more than one means it moved. */
type ObjectLog = Map<string, Set<string>>;

function fakeSystems(
  emitters: Emitter[],
  cameraCalls: string[],
  objectLog: ObjectLog,
  flushers: (() => void)[],
): Record<string, unknown> {
  let nextId = 0;
  const note = (id: number, what: string, value: unknown): void => {
    const key = `${id}.${what}`;
    const seen = objectLog.get(key) ?? new Set<string>();
    seen.add(JSON.stringify(value) ?? 'undefined');
    objectLog.set(key, seen);
  };
  const chain = (): unknown => {
    const id = nextId++;
    const props = new Map<string, unknown>();
    // One redraw = the draw calls between two clear() calls; frames that differ are motion.
    let frame: unknown[] = [];
    const endFrame = (): void => {
      if (frame.length > 0) note(id, 'frame', frame);
      frame = [];
    };
    flushers.push(endFrame);
    const p: unknown = new Proxy(() => p, {
      get: (_t, k) => {
        if (k === 'then') return undefined;
        if (typeof k === 'string' && props.has(k)) return props.get(k);
        if (typeof k === 'string' && OBJECT_MOTION.includes(k)) {
          return (...a: unknown[]) => {
            note(id, k, a);
            return p;
          };
        }
        if (k === 'clear') {
          return () => {
            endFrame();
            return p;
          };
        }
        if (typeof k === 'string' && GRAPHICS_DRAW.includes(k)) {
          return (...a: unknown[]) => {
            frame.push([k, a]);
            return p;
          };
        }
        if (typeof k === 'string' && OBJECT_PROPS.includes(k)) return 0;
        return () => p;
      },
      set: (_t, k, v) => {
        if (typeof k === 'string') {
          props.set(k, v);
          if (OBJECT_PROPS.includes(k)) note(id, k, v);
        }
        return true;
      },
    });
    return p;
  };
  const cam = new Proxy(new FakeEmitter() as unknown as Record<string, unknown>, {
    set(_t, k: string, v) {
      if (CAMERA_PROPS.includes(k)) cameraCalls.push(`set:${k}`);
      void v;
      return true;
    },
    get(t, k: string) {
      if (k in t) {
        const v = t[k];
        return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(t) : v;
      }
      if (CAMERA_MOTION.includes(k)) return () => void cameraCalls.push(k);
      return () => undefined;
    },
  });
  const events = new FakeEmitter();
  return {
    scale: { width: 1280, height: 720 },
    cameras: { main: cam },
    textures: { exists: () => false },
    game: { events },
    add: {
      graphics: chain,
      image: chain,
      rope: chain,
      circle: chain,
      zone: chain,
      rectangle: chain,
      particles: () => {
        const e = makeEmitter();
        emitters.push(e);
        return e;
      },
    },
  };
}

function build(Scene: SceneClass, reduced: boolean, values: Record<string, unknown>) {
  const emitters: Emitter[] = [];
  const cameraCalls: string[] = [];
  const objectLog: ObjectLog = new Map();
  const flushers: (() => void)[] = [];
  const h = createSceneHarness(Scene, {
    init: {} as never,
    registry: { ...values, reducedMotion: reduced },
  });
  const events = new FakeEmitter();
  Object.assign(h.scene as object, fakeSystems(emitters, cameraCalls, objectLog, flushers), {
    registry: {
      get: (k: string) => (k === 'reducedMotion' ? reduced : undefined),
      events,
    },
  });
  return { h, events, emitters, cameraCalls, objectLog, flushers };
}

type Built = ReturnType<typeof build>;

/** Runs every recorded tween onComplete and delayedCall/addEvent callback once (a few rounds deep). */
function fireCallbacks(b: Built, step: (n: number) => void): void {
  const done = new Set<unknown>();
  for (let round = 0; round < 4; round++) {
    const fns: (() => void)[] = [];
    for (const t of b.h.tweens) {
      if (done.has(t)) continue;
      done.add(t);
      const c = t.config as { onComplete?: (...a: unknown[]) => void; callbackScope?: unknown };
      if (typeof c?.onComplete === 'function') fns.push(() => c.onComplete?.call(c.callbackScope));
    }
    for (const t of b.h.timers) {
      if (done.has(t)) continue;
      done.add(t);
      const c = t.config;
      if (Array.isArray(c)) {
        const [, cb, args, scope] = c as [number, (...a: unknown[]) => void, unknown[]?, unknown?];
        if (typeof cb === 'function') fns.push(() => cb.apply(scope, args ?? []));
      } else {
        const o = c as { callback?: (...a: unknown[]) => void; callbackScope?: unknown } | null;
        if (typeof o?.callback === 'function') fns.push(() => o.callback?.call(o.callbackScope));
      }
    }
    if (fns.length === 0) return;
    for (const fn of fns) fn();
    step(5);
  }
}

function runCase(Scene: SceneClass): Probe {
  const probe: Probe = { motionTweens: [], otherMotion: [], started: 0, stillRunning: [] };
  const step = (h: { update(ms: number): void }, n: number): void => {
    for (let i = 0; i < n; i++) h.update(16);
  };

  const a = build(Scene, true, {});
  try {
    uiRoot.el = fakeRoot();
    a.h.create();
    step(a.h, 700);
    fireCallbacks(a, (n) => step(a.h, n));
    probe.motionTweens = a.h.tweens.map((t) => motionKeys(t.config)).filter((k) => k.length > 0);
    a.flushers.forEach((f) => f());
    const moved = [...a.objectLog].filter(([, v]) => v.size > 1).map(([k]) => `object:${k}`);
    probe.otherMotion = [...a.cameraCalls, ...moved, ...a.emitters.map(() => 'particles')];
  } finally {
    a.h.restore();
  }

  const b = build(Scene, false, {});
  try {
    uiRoot.el = fakeRoot();
    b.h.create();
    step(b.h, 5);
    b.flushers.forEach((f) => f());
    const movers = [...b.objectLog].filter(([, v]) => v.size > 1).length;
    probe.started = b.h.tweens.length + b.emitters.length + movers;
    b.events.emit('changedata-reducedMotion', {}, true);
    const killed = new Set(b.h.killedTweenTargets);
    const targetsOf = (c: unknown): unknown[] => {
      const t = (c as { targets?: unknown }).targets;
      return Array.isArray(t) ? t : [t];
    };
    probe.stillRunning = [
      ...b.h.tweens
        .filter((t) => !t.removed && !targetsOf(t.config).some((x) => killed.has(x)))
        .map(() => 'tween'),
      ...b.emitters.filter((e) => isRunning(e)).map(() => 'particles'),
    ];
  } finally {
    b.h.restore();
  }
  return probe;
}

function fakeRoot(): unknown {
  // Any DOM parent: setpieces only append a caption and a Skip button.
  return { append: () => undefined };
}

/** Deliberately broken: tweens x straight away, shakes the camera, never looks at reduced motion. */
class BrokenStub {
  create(this: {
    tweens: { add(c: unknown): void };
    cameras: { main: { shake(): void } };
    events: { once(...a: unknown[]): void };
    registry: { events: { on(...a: unknown[]): void; off(...a: unknown[]): void } };
  }): void {
    this.tweens.add({ targets: { x: 0 }, x: 200, duration: 500 });
    this.cameras.main.shake();
  }
  init(): void {}
}

type Sys = {
  add: { image(): Record<string, unknown> & { setPosition(x: number, y: number): unknown } };
  tweens: { add(c: unknown): void };
  cameras: { main: Record<string, unknown> & { startFollow(): void } };
};

/** Deliberately broken: under reduced motion it only calls stop(), so particles already out drift on. */
class StopOnlyStub {
  private burst?: { stop(): unknown };
  init(): void {}
  create(
    this: StopOnlyStub & {
      add: { particles(): { stop(): unknown } };
      registry: { events: { on(...a: unknown[]): void } };
    },
  ): void {
    this.burst = this.add.particles();
    this.registry.events.on('changedata-reducedMotion', (_p: unknown, v: unknown) => {
      if (v === true) this.burst?.stop();
    });
  }
}

/** Like StopOnlyStub, but also holds the particles already out at timeScale 0, as BigBangScene does. */
class StopAndFreezeStub {
  private burst?: { stop(): unknown; timeScale: number };
  init(): void {}
  create(
    this: StopAndFreezeStub & {
      add: { particles(): { stop(): unknown; timeScale: number } };
      registry: { events: { on(...a: unknown[]): void } };
    },
  ): void {
    this.burst = this.add.particles();
    this.registry.events.on('changedata-reducedMotion', (_p: unknown, v: unknown) => {
      if (v !== true || !this.burst) return;
      this.burst.stop();
      this.burst.timeScale = 0;
    });
  }
}

/** Deliberately broken: no tween, but moves an object from update() every frame. */
class UpdateMoverStub {
  private o?: { setPosition(x: number, y: number): unknown };
  private n = 0;
  init(): void {}
  create(this: UpdateMoverStub & Sys): void {
    this.o = this.add.image();
  }
  update(): void {
    this.o?.setPosition(this.n++, 0);
  }
}

/** Deliberately broken: writes x straight onto an object every frame. */
class XWriterStub {
  private o?: { x: number };
  init(): void {}
  create(this: XWriterStub & Sys): void {
    this.o = this.add.image() as unknown as { x: number };
  }
  update(): void {
    if (this.o) this.o.x += 3;
  }
}

/** Deliberately broken: an alpha-only tween whose onUpdate moves things. */
class OnUpdateStub {
  init(): void {}
  create(this: Sys): void {
    this.tweens.add({ targets: { a: 0 }, alpha: 1, duration: 200, onUpdate: () => undefined });
  }
}

/** Deliberately broken: a plain fade whose onComplete starts a movement tween. */
class OnCompleteStub {
  init(): void {}
  create(this: Sys): void {
    this.tweens.add({
      targets: { a: 0 },
      alpha: 1,
      duration: 200,
      onComplete: () => this.tweens.add({ targets: { x: 0 }, x: 50, duration: 200 }),
    });
  }
}

/** Deliberately broken: a delayed call starts the movement tween. */
class DelayedCallStub {
  init(): void {}
  create(this: Sys & { time: { delayedCall(ms: number, fn: () => void): void } }): void {
    this.time.delayedCall(100, () => this.tweens.add({ targets: { x: 0 }, x: 50, duration: 200 }));
  }
}

/** Deliberately broken: sets camera zoom and follows a target. */
class CameraStub {
  init(): void {}
  create(this: Sys): void {
    this.cameras.main.zoom = 2;
    this.cameras.main.startFollow();
  }
}

/** Deliberately broken: no tween, but redraws one Graphics with a changing line every frame. */
class GraphicsRedrawStub {
  private g?: {
    clear(): unknown;
    moveTo(x: number, y: number): unknown;
    lineTo(x: number, y: number): unknown;
  };
  private n = 0;
  init(): void {}
  create(this: GraphicsRedrawStub & { add: { graphics(): unknown } }): void {
    this.g = this.add.graphics() as GraphicsRedrawStub['g'];
  }
  update(): void {
    this.g?.clear();
    this.g?.moveTo(this.n, 0);
    this.g?.lineTo(this.n++, 50);
  }
}

const SETPIECES = discoverSetpieces(HERE);

describe('every setpiece scene honours reduced motion', () => {
  it('finds the setpiece scenes in this folder', () => {
    expect(SETPIECES).toEqual(expect.arrayContaining(['BigBangScene', 'WormholeScene']));
    expect(SceneKey.BigBang).toBeDefined();
  });

  it('a made-up setpiece in the list fails to load', async () => {
    const list = [...SETPIECES, 'GhostScene'];
    const failures: string[] = [];
    for (const name of list) {
      try {
        await loadSetpiece(name);
      } catch {
        failures.push(name);
      }
    }
    expect(failures).toEqual(['GhostScene']);
  });

  it('the checker catches a stub that tweens x and shakes the camera under reduced motion', () => {
    const p = runCase(BrokenStub as unknown as SceneClass);
    expect(p.motionTweens).toEqual([['x']]);
    expect(p.otherMotion).toEqual(['shake']);
    expect(p.stillRunning).toEqual(['tween']);
  });

  it('the checker catches a stub that only calls stop() on reduced motion', () => {
    const p = runCase(StopOnlyStub as unknown as SceneClass);
    expect(p.stillRunning).toEqual(['particles']);
  });

  it('the checker accepts particles that stop() and then hold at timeScale 0', () => {
    const p = runCase(StopAndFreezeStub as unknown as SceneClass);
    expect(p.started).toBeGreaterThan(0);
    expect(p.stillRunning).toEqual([]);
  });

  const flagged = (p: Probe): boolean => p.motionTweens.length > 0 || p.otherMotion.length > 0;
  const stubs: [string, SceneClass][] = [
    ['moves an object in update()', UpdateMoverStub],
    ['writes x in update()', XWriterStub],
    ['uses onUpdate on a tween', OnUpdateStub],
    ['starts a tween in onComplete', OnCompleteStub],
    ['starts a tween in a delayedCall', DelayedCallStub],
    ['sets camera zoom and follows', CameraStub],
    ['redraws a Graphics with changing lines in update()', GraphicsRedrawStub],
  ];
  for (const [what, Stub] of stubs) {
    it(`the checker flags a stub that ${what}`, () => {
      expect(flagged(runCase(Stub))).toBe(true);
    });
  }

  it('the checker counts a redrawn Graphics as running when motion is on', () => {
    expect(runCase(GraphicsRedrawStub as unknown as SceneClass).started).toBeGreaterThan(0);
  });

  for (const name of SETPIECES) {
    it(`${name}: no movement tween, camera motion or particles when reduced`, async () => {
      const p = runCase(await loadSetpiece(name));
      expect(p.motionTweens).toEqual([]);
      expect(p.otherMotion).toEqual([]);
    });
    it(`${name}: stops tweens and particles when reduced motion switches on`, async () => {
      const p = runCase(await loadSetpiece(name));
      // Not vacuous: something was running before the switch.
      expect(p.started).toBeGreaterThan(0);
      expect(p.stillRunning).toEqual([]);
    });
  }
});
