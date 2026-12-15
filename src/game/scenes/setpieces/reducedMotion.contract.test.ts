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
 *     every particle emitter is stopped or destroyed.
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
const ALLOWED_KEYS = new Set([
  'targets',
  'alpha',
  'duration',
  'delay',
  'ease',
  'onUpdate',
  'onComplete',
]);
const CAMERA_MOTION = [
  'shake',
  'zoom',
  'zoomTo',
  'pan',
  'rotateTo',
  'flash',
  'setZoom',
  'setScroll',
];

function motionKeys(config: unknown): string[] {
  return Object.keys((config ?? {}) as object).filter((k) => !ALLOWED_KEYS.has(k));
}

interface Probe {
  /** Tweens carrying motion keys while reduced is on. */
  motionTweens: string[][];
  /** Camera motion calls and particle emitters made while reduced is on. */
  otherMotion: string[];
  /** Things running in the motion-on run before the switch (tweens, emitters). */
  started: number;
  /** Tweens and emitters still running after the switch. */
  stillRunning: string[];
}

interface Emitter {
  live: boolean;
}

function fakeSystems(emitters: Emitter[], cameraCalls: string[]): Record<string, unknown> {
  const chain = (): unknown => {
    const p: unknown = new Proxy(() => p, {
      get: (_t, k) => (k === 'then' ? undefined : () => p),
    });
    return p;
  };
  const cam = new Proxy(new FakeEmitter() as unknown as Record<string, unknown>, {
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
      circle: chain,
      zone: chain,
      rectangle: chain,
      particles: () => {
        const e: Emitter & Record<string, unknown> = {
          live: true,
          explode: () => undefined,
          stop: () => {
            e.live = false;
          },
          destroy: () => {
            e.live = false;
          },
        };
        emitters.push(e);
        return e;
      },
    },
  };
}

function build(Scene: SceneClass, reduced: boolean, values: Record<string, unknown>) {
  const emitters: Emitter[] = [];
  const cameraCalls: string[] = [];
  const h = createSceneHarness(Scene, {
    init: {} as never,
    registry: { ...values, reducedMotion: reduced },
  });
  const events = new FakeEmitter();
  Object.assign(h.scene as object, fakeSystems(emitters, cameraCalls), {
    registry: {
      get: (k: string) => (k === 'reducedMotion' ? reduced : undefined),
      events,
    },
  });
  return { h, events, emitters, cameraCalls };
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
    probe.motionTweens = a.h.tweens.map((t) => motionKeys(t.config)).filter((k) => k.length > 0);
    probe.otherMotion = [...a.cameraCalls, ...a.emitters.map(() => 'particles')];
  } finally {
    a.h.restore();
  }

  const b = build(Scene, false, {});
  try {
    uiRoot.el = fakeRoot();
    b.h.create();
    step(b.h, 5);
    probe.started = b.h.tweens.length + b.emitters.length;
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
      ...b.emitters.filter((e) => e.live).map(() => 'particles'),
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

  for (const name of SETPIECES) {
    it(`${name}: no movement tween, camera motion or particles when reduced`, async () => {
      const p = runCase(await loadSetpiece(name));
      expect(p.motionTweens).toEqual([]);
      expect(p.otherMotion).toEqual([]);
    });
    it(`${name}: stops tweens and particles when reduced motion switches on`, async () => {
      expect(runCase(await loadSetpiece(name)).stillRunning).toEqual([]);
    });
  }
});
