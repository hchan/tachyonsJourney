import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Scene: class {},
    Scenes: { Events: { SHUTDOWN: 'shutdown' } },
    Cameras: { Scene2D: { Events: { FADE_OUT_COMPLETE: 'camerafadeoutcomplete' } } },
    Math: { Vector2: class {} },
  },
}));
const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
vi.mock('../../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));

const { BigBangScene } = await import('./BigBangScene');
const { WormholeScene } = await import('./WormholeScene');

type Fn = (...a: unknown[]) => void;

/** Counting emitter: every on/once adds, every off removes the matching pair. */
function emitter() {
  const l: Array<{ e: string; f: Fn; c: unknown }> = [];
  return {
    on: (e: string, f: Fn, c?: unknown) => void l.push({ e, f, c }),
    once: (e: string, f: Fn, c?: unknown) => void l.push({ e, f, c }),
    off: (e: string, f: Fn, c?: unknown) => {
      for (let i = l.length - 1; i >= 0; i--) {
        const x = l[i];
        if (x && x.e === e && x.f === f && x.c === c) l.splice(i, 1);
      }
    },
    emit: vi.fn(),
    count: () => l.length,
    fire: (e: string) => l.filter((x) => x.e === e).forEach((x) => x.f.call(x.c)),
  };
}

function fakeEl() {
  let listeners = 0;
  const el: Record<string, unknown> = {
    style: {},
    setAttribute: vi.fn(),
    addEventListener: () => void listeners++,
    removeEventListener: () => void listeners--,
    focus: vi.fn(),
    blur: vi.fn(),
    remove: vi.fn(),
    listeners: () => listeners,
  };
  return el as Record<string, unknown> & { listeners(): number };
}

function rig(make: () => unknown) {
  const chain: Record<string, unknown> = {};
  for (const k of [
    'setDepth',
    'setVisible',
    'setAlpha',
    'setDisplaySize',
    'setAngle',
    'setFrame',
    'clear',
    'lineStyle',
    'beginPath',
    'arc',
    'strokePath',
    'fillStyle',
    'moveTo',
    'lineTo',
    'closePath',
    'fillPath',
    'fillCircle',
    'fillRect',
    'translateCanvas',
    'generateTexture',
    'setPosition',
    'setScale',
    'setRotation',
    'setTint',
    'setBlendMode',
    'setDisplayOrigin',
    'setColors',
    'setAlphas',
    'once',
  ])
    chain[k] = () => chain;
  chain['destroy'] = vi.fn();

  const els: ReturnType<typeof fakeEl>[] = [];
  vi.stubGlobal('document', {
    activeElement: null,
    createElement: () => {
      const e = fakeEl();
      els.push(e);
      return e;
    },
  });
  uiRoot.el = { append: vi.fn() };

  const tweenList: unknown[] = [];
  const timerList: Fn[] = [];
  const tweens = { killAll: () => void (tweenList.length = 0) };
  const time = { removeAllEvents: () => void (timerList.length = 0) };
  const cam = emitter();
  const reg = emitter();
  const sceneEvents = emitter();
  const gameEvents = emitter();
  const camFx = {
    ...cam,
    setBackgroundColor: vi.fn(),
    resetFX: vi.fn(),
    fadeOut: vi.fn(),
  };

  const scene = make() as Record<string, unknown> & {
    init(d: unknown): void;
    create(): void;
    update(t: number, d: number): void;
  };
  Object.assign(scene, {
    scale: { width: 1280, height: 720 },
    cameras: { main: camFx },
    add: {
      rectangle: () => chain,
      image: () => chain,
      rope: () => chain,
      graphics: () => chain,
      particles: () => ({ explode: vi.fn(), stop: vi.fn(), destroy: vi.fn() }),
    },
    textures: { exists: () => true, remove: vi.fn() },
    make: { graphics: () => chain },
    game: { events: gameEvents },
    tweens,
    time,
    registry: { get: () => false, events: reg },
    events: sceneEvents,
  });

  const domListeners = () => els.reduce((n, e) => n + e.listeners(), 0);
  const counts = () => ({
    tweens: tweenList.length,
    timers: timerList.length,
    cam: cam.count(),
    registry: reg.count(),
    dom: domListeners(),
  });
  /** Schedule work the way a scene would; a stale callback is kept to fire late. */
  const schedule = (fn: Fn) => {
    tweenList.push({});
    timerList.push(fn);
    return fn;
  };
  return { scene, counts, schedule, sceneEvents };
}

describe.each([
  ['BigBangScene', () => new BigBangScene()],
  ['WormholeScene', () => new WormholeScene()],
])('%s shutdown and restart twice (T-1259)', (_name, make) => {
  it('returns tween, timer and listener counts to baseline on both cycles', () => {
    const { scene, counts, schedule, sceneEvents } = rig(make);
    scene.init({});
    const baseline = counts();
    for (let cycle = 0; cycle < 2; cycle++) {
      scene.create();
      expect(counts().registry).toBe(1);
      expect(counts().dom).toBeGreaterThan(0);
      schedule(() => scene.update(0, 100));
      sceneEvents.fire('shutdown');
      expect(counts()).toEqual(baseline);
      // the once-listener consumed itself in Phaser; re-arm like a fresh run would
    }
    vi.unstubAllGlobals();
  });

  it('a late timer callback after shutdown does nothing and does not throw', () => {
    const { scene, counts, schedule, sceneEvents } = rig(make);
    scene.init({});
    scene.create();
    const late = schedule(() => scene.update(0, 100_000));
    sceneEvents.fire('shutdown');
    const after = counts();
    expect(() => late()).not.toThrow();
    expect(() => scene.update(0, 100_000)).not.toThrow();
    expect(counts()).toEqual(after);
    vi.unstubAllGlobals();
  });
});
