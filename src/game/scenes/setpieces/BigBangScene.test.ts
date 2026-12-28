import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    CANVAS: 1,
    WEBGL: 2,
    Scene: class {},
    Scenes: { Events: { SHUTDOWN: 'shutdown' } },
    Cameras: { Scene2D: { Events: { FADE_OUT_COMPLETE: 'camerafadeoutcomplete' } } },
  },
}));
const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
vi.mock('../../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));

const {
  END_FADE_MS,
  END_FADE_REDUCED_MS,
  endFadeMs,
  BigBangScene,
  CAPTION_SHADE,
  SHADE_FADE_MS,
  SPARK_FADE_MS,
} = await import('./BigBangScene');
const { FLASH_COLOUR, FLASH_PEAK_ALPHA, SCREAM_AT_MS, isSaturatedRed } =
  await import('../../../core/bigbangBeats');
const { SPRITESHEETS } = await import('../../assets');
const { computeUiScale } = await import('../../../core/uiScale');

describe('BigBangScene end fade', () => {
  it('fades for at least 300 ms, longer when motion is allowed', () => {
    expect(endFadeMs(true)).toBe(END_FADE_REDUCED_MS);
    expect(END_FADE_REDUCED_MS).toBeGreaterThanOrEqual(300);
    expect(END_FADE_MS).toBeGreaterThanOrEqual(600);
    expect(END_FADE_MS).toBeLessThanOrEqual(900);
    expect(endFadeMs(false)).toBe(END_FADE_MS);
  });

  it('mounts caption and skip in the UI root, not the canvas parent or body', () => {
    const src = readFileSync(new URL('./BigBangScene.ts', import.meta.url), 'utf8');
    expect(src).toMatch(/uiRootFor\(this\.game\)/);
    expect(src).not.toMatch(/parentElement|document\.body/);
    expect(src).not.toMatch(/position: 'fixed'/);
    expect(src).toMatch(/pointerEvents: 'auto'/);
  });

  it('finish fades the camera, reports done after it, and cleans up', () => {
    const src = readFileSync(new URL('./BigBangScene.ts', import.meta.url), 'utf8');
    expect(src).toMatch(/cam\.fadeOut\(endFadeMs\(this\.reduced\)/);
    expect(src).toMatch(/FADE_OUT_COMPLETE, this\.complete/);
    expect(src).toMatch(/off\(Phaser\.Cameras\.Scene2D\.Events\.FADE_OUT_COMPLETE/);
    expect(src).not.toMatch(/setZoom/);
  });
});

/** Stand-in for document.activeElement. */
const docState: { active: unknown } = { active: null };

function fakeEl(): Record<string, unknown> {
  const el: Record<string, unknown> = {
    style: {},
    removed: 0,
    setAttribute: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    focus: () => {
      docState.active = el;
    },
    blur: () => {
      if (docState.active === el) docState.active = null;
    },
  };
  el['remove'] = () => {
    (el['removed'] as number) += 1;
  };
  return el;
}

describe('BigBangScene teardown (T-0275)', () => {
  it('does not throw when the scene systems are already gone, and still reports done', () => {
    const root = { append: vi.fn() };
    uiRoot.el = root;
    vi.stubGlobal('document', {
      get activeElement() {
        return docState.active;
      },
      createElement: () => fakeEl(),
    });
    const chain: Record<string, unknown> = {};
    chain['setDepth'] = () => chain;
    chain['setVisible'] = () => chain;
    chain['setAlpha'] = () => chain;
    chain['setDisplaySize'] = () => chain;
    chain['setAngle'] = () => chain;
    chain['destroy'] = () => chain;
    const cam = {
      setBackgroundColor: vi.fn(),
      off: vi.fn(),
      once: vi.fn(),
      resetFX: vi.fn(),
      fadeOut: vi.fn(),
    };
    const gameEvents = { emit: vi.fn() };
    const tweens = { killAll: vi.fn() };
    const time = { removeAllEvents: vi.fn() };
    const scene = new BigBangScene() as unknown as Record<string, unknown> & {
      init(d: unknown): void;
      create(): void;
    };
    let shutdown: (() => void) | undefined;
    const emit = vi.fn();
    Object.assign(scene, {
      scale: { width: 1280, height: 720 },
      cameras: { main: cam },
      add: { image: () => chain },
      textures: { exists: () => true },
      game: { events: gameEvents },
      tweens,
      time,
      registry: { get: () => true, events: { on: vi.fn(), off: vi.fn() } },
      events: { once: (_e: string, f: () => void, c: unknown) => (shutdown = f.bind(c)), emit },
    });
    const onDone = vi.fn();
    scene.init({ onDone });
    scene.create();
    expect(root.append).toHaveBeenCalled();

    // Phaser has nulled the systems by the time SHUTDOWN reaches us.
    for (const k of ['cameras', 'game', 'tweens', 'time']) scene[k] = undefined;
    expect(() => shutdown?.()).not.toThrow();
    expect(() => shutdown?.()).not.toThrow();
    expect(cam.off).toHaveBeenCalledOnce();
    expect(tweens.killAll).toHaveBeenCalledOnce();

    // The next step still happens.
    (scene as unknown as { complete(): void }).complete();
    expect(onDone).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });

  it('caption element holds normal-case text and shows capitals by CSS (T-1676)', () => {
    const root = { append: vi.fn() };
    uiRoot.el = root;
    vi.stubGlobal('document', {
      get activeElement() {
        return docState.active;
      },
      createElement: () => fakeEl(),
    });
    const chain: Record<string, unknown> = {};
    chain['setDepth'] = () => chain;
    chain['setVisible'] = () => chain;
    chain['setAlpha'] = () => chain;
    chain['setDisplaySize'] = () => chain;
    chain['setAngle'] = () => chain;
    chain['destroy'] = () => chain;
    const scene = new BigBangScene() as unknown as Record<string, unknown> & {
      init(d: unknown): void;
      create(): void;
    };
    Object.assign(scene, {
      scale: { width: 1280, height: 720 },
      cameras: {
        main: {
          setBackgroundColor: vi.fn(),
          off: vi.fn(),
          once: vi.fn(),
          resetFX: vi.fn(),
          fadeOut: vi.fn(),
        },
      },
      add: { image: () => chain },
      textures: { exists: () => true },
      game: { events: { emit: vi.fn() } },
      tweens: { killAll: vi.fn() },
      time: { removeAllEvents: vi.fn() },
      registry: { get: () => true, events: { on: vi.fn(), off: vi.fn() } },
      events: { once: vi.fn(), emit: vi.fn() },
    });
    scene.init({ onDone: vi.fn() });
    scene.create();
    const [caption] = root.append.mock.calls[0] as [Record<string, unknown>];
    expect(caption['textContent']).toBe('The Big Bang');
    expect((caption['style'] as Record<string, unknown>)['textTransform']).toBe('uppercase');
    vi.unstubAllGlobals();
  });
});

/** A tiny EventEmitter stand-in for the registry so listener counts can be asserted. */
function makeRegistry() {
  type Fn = (...a: unknown[]) => void;
  const l: Record<string, Array<{ f: Fn; c: unknown }>> = {};
  const events = {
    on: (e: string, f: Fn, c?: unknown) => void (l[e] ??= []).push({ f, c }),
    off: (e: string, f: Fn, c?: unknown) => {
      l[e] = (l[e] ?? []).filter((x) => !(x.f === f && x.c === c));
    },
    emit: (e: string, ...a: unknown[]) => (l[e] ?? []).slice().forEach((x) => x.f.call(x.c, ...a)),
  };
  const count = () => Object.values(l).reduce((n, a) => n + a.length, 0);
  return { registry: { get: () => false, events }, events, count };
}

/**
 * What headless Chrome does with a key on a focused button (measured for T-1859): Enter clicks on
 * keypress and Space clicks on keyup, both with detail 0, unless a handler cancelled that event or
 * the repeat keydown before it.
 */
function browserKeys(fire: (type: string, ev: object) => void) {
  const send = (type: string, repeat = false): boolean => {
    let cancelled = false;
    fire(type, { repeat, preventDefault: () => (cancelled = true) });
    return cancelled;
  };
  const click = (): void => fire('click', { detail: 0 });
  return {
    heldEnter(): void {
      for (let i = 0; i < 3; i++) if (!send('keydown', true) && !send('keypress', true)) click();
      send('keyup');
    },
    /** Worst case: the button counts as pressed even though its own keydown never came. */
    heldSpaceRelease(): void {
      for (let i = 0; i < 3; i++) send('keydown', true);
      if (!send('keyup')) click();
    },
    /** An Enter keydown that moved focus to Skip: only the keypress and later events reach it. */
    enterThatOpenedTheScene(): void {
      if (!send('keypress')) click();
    },
    freshEnter(): void {
      if (!send('keydown') && !send('keypress')) click();
      send('keyup');
    },
    freshSpace(): void {
      if (!send('keydown') && !send('keyup')) click();
    },
  };
}

describe('BigBangScene sound cues (T-0154)', () => {
  function build(present = true, reduced = false) {
    uiRoot.el = { append: vi.fn() };
    vi.stubGlobal('document', {
      get activeElement() {
        return docState.active;
      },
      createElement: () => fakeEl(),
    });
    const chain: Record<string, unknown> = {};
    const skip = fakeEl();
    vi.stubGlobal('document', {
      get activeElement() {
        return docState.active;
      },
      createElement: (t: string) => (t === 'button' ? skip : fakeEl()),
    });
    for (const k of [
      'setDepth',
      'setVisible',
      'setAlpha',
      'setDisplaySize',
      'setAngle',
      'setFrame',
      'destroy',
    ])
      chain[k] = () => chain;
    const cam = {
      setBackgroundColor: vi.fn(),
      off: vi.fn(),
      once: vi.fn(),
      resetFX: vi.fn(),
      fadeOut: vi.fn(),
    };
    const emit = vi.fn();
    const regEvents = makeRegistry();
    const particles = vi.fn(() => ({ explode: vi.fn(), stop: vi.fn(), destroy: vi.fn() }));
    const image = vi.fn(() => chain);
    const scene = new BigBangScene() as unknown as {
      init(d: unknown): void;
      create(): void;
      update(t: number, d: number): void;
      finish(): void;
    };
    let shutdown: () => void = () => {};
    Object.assign(scene, {
      scale: { width: 1280, height: 720 },
      cameras: { main: cam },
      add: { image, particles },
      textures: { exists: () => present },
      make: {
        graphics: () => ({
          fillStyle: vi.fn(),
          fillCircle: vi.fn(),
          generateTexture: vi.fn(),
          destroy: vi.fn(),
        }),
      },
      game: { events: { emit } },
      tweens: { killAll: vi.fn() },
      time: { removeAllEvents: vi.fn() },
      registry: reduced ? { ...regEvents.registry, get: () => true } : regEvents.registry,
      events: {
        once: (_e: string, f: () => void, c: unknown) => (shutdown = f.bind(c)),
        emit: vi.fn(),
      },
    });
    scene.init({});
    scene.create();
    return {
      scene,
      emit,
      particles,
      image,
      reg: regEvents,
      skip,
      shutdown: () => shutdown(),
    };
  }

  it('emits the bang, swell and whoosh cues as the beats arrive', () => {
    const { scene, emit } = build();
    scene.update(0, 0);
    scene.update(0, 5000);
    scene.update(0, 5000);
    expect(emit.mock.calls).toEqual([
      ['sound-cue', 'bang'],
      ['sound-cue', 'bigbang-swell'],
      ['sound-cue', 'bigbang-whoosh'],
    ]);
    vi.unstubAllGlobals();
  });

  it('requests no cue after shutdown', () => {
    const { scene, emit, shutdown } = build();
    scene.update(0, 0);
    shutdown();
    scene.update(0, 20000);
    expect(emit.mock.calls).toEqual([['sound-cue', 'bang'], ['sound-cue-stop']]);
    vi.unstubAllGlobals();
  });

  it('skip and shutdown each ask the synth to stop the Big Bang voices', () => {
    const a = build();
    a.scene.update(0, 0);
    a.scene.update(0, 5000);
    a.scene.finish();
    expect(a.emit.mock.calls.at(-1)).toEqual(['sound-cue-stop']);
    const b = build();
    b.scene.update(0, 5000);
    b.shutdown();
    expect(b.emit.mock.calls.at(-1)).toEqual(['sound-cue-stop']);
    vi.unstubAllGlobals();
  });

  it('a skipped scene requests no later cues', () => {
    const { scene, emit } = build();
    scene.update(0, 0);
    scene.finish();
    scene.update(0, 20000);
    expect(emit.mock.calls).toEqual([['sound-cue', 'bang'], ['sound-cue-stop']]);
    vi.unstubAllGlobals();
  });

  it('skips the scream texture when absent, draws the spark itself, and still finishes', () => {
    const { scene, particles, image, emit } = build(false);
    const s = scene as unknown as { finish(): void };
    expect(() => {
      scene.update(0, 0);
      scene.update(0, 5000);
      scene.update(0, 20000);
    }).not.toThrow();
    expect(particles).toHaveBeenCalled();
    expect(image).not.toHaveBeenCalled();
    expect(emit.mock.calls.at(-1)).toEqual(['sound-cue-stop']);
    expect(() => s.finish()).not.toThrow();
    vi.unstubAllGlobals();
  });

  it('reduced motion turning on mid-scene freezes the sparks, then removes them after a fade', () => {
    const { scene, reg, particles } = build();
    scene.update(0, 0);
    scene.update(0, 1000);
    const sparks = particles.mock.results[0]!.value as {
      alpha: number;
      stop: ReturnType<typeof vi.fn>;
      timeScale?: number;
      destroy: ReturnType<typeof vi.fn>;
    };
    expect(sparks.alpha).toBe(1);
    reg.events.emit('changedata-reducedMotion', undefined, true);
    expect(sparks.stop).toHaveBeenCalledOnce();
    expect(sparks.timeScale).toBe(0);
    expect(sparks.destroy).not.toHaveBeenCalled();
    scene.update(0, SPARK_FADE_MS / 2);
    expect(sparks.alpha).toBeCloseTo(0.5, 6);
    scene.update(0, SPARK_FADE_MS / 2);
    expect(sparks.destroy).toHaveBeenCalledOnce();
    scene.update(0, 20000);
    expect(sparks.destroy).toHaveBeenCalledOnce();
    expect(particles).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });

  it('a second create without shutdown leaves one listener; shutdown removes it', () => {
    const { scene, reg, shutdown } = build();
    expect(reg.count()).toBe(1);
    scene.create();
    expect(reg.count()).toBe(1);
    shutdown();
    expect(reg.count()).toBe(0);
    vi.unstubAllGlobals();
  });

  it('removes the skip button click listener on teardown', () => {
    const { skip, shutdown } = build();
    const add = skip['addEventListener'] as ReturnType<typeof vi.fn>;
    shutdown();
    expect(skip['removeEventListener']).toHaveBeenCalledWith('click', add.mock.calls[0]?.[1]);
    vi.unstubAllGlobals();
  });

  it('focuses Skip on create, ignores held-key repeats, and releases focus on teardown, twice', () => {
    const { scene, skip, shutdown } = build();
    for (let round = 0; round < 2; round++) {
      docState.active = null;
      scene.create();
      expect(docState.active).toBe(skip);
      const key = (skip['addEventListener'] as ReturnType<typeof vi.fn>).mock.calls.find(
        (c) => c[0] === 'keydown',
      )?.[1] as (e: unknown) => void;
      const prevent = vi.fn();
      key({ repeat: true, preventDefault: prevent });
      key({ repeat: false, preventDefault: prevent });
      expect(prevent).toHaveBeenCalledOnce();
      shutdown();
      expect(docState.active).toBeNull();
    }
    vi.unstubAllGlobals();
  });

  it('restart twice: every Skip listener added is removed, the same function', () => {
    const { scene, skip, shutdown } = build();
    shutdown(); // build() already created once
    scene.create();
    shutdown();
    const add = (skip['addEventListener'] as ReturnType<typeof vi.fn>).mock.calls;
    const rem = (skip['removeEventListener'] as ReturnType<typeof vi.fn>).mock.calls;
    for (const type of ['click', 'keydown', 'keypress', 'keyup']) {
      const a = add.filter((c) => c[0] === type);
      const r = rem.filter((c) => c[0] === type);
      expect(a.length).toBeGreaterThan(0);
      expect(r.length).toBe(a.length);
      expect(r.map((c) => c[1])).toEqual(a.map((c) => c[1]));
    }
    vi.unstubAllGlobals();
  });

  /** A created scene, its `finish` spy and the listeners its Skip button holds. */
  function skipRig() {
    const t = build();
    const add = (t.skip['addEventListener'] as ReturnType<typeof vi.fn>).mock.calls;
    const fire = (type: string, ev: object): void => {
      for (const c of add.filter((x) => x[0] === type)) (c[1] as (e: unknown) => void)(ev);
    };
    const done = vi.spyOn(t.scene as unknown as { finish(): void }, 'finish');
    return { ...t, fire, done };
  }

  it('a lone click with no key press, as assistive technology sends, skips', () => {
    const { fire, done, shutdown } = skipRig();
    fire('click', { detail: 0 });
    expect(done).toHaveBeenCalledOnce();
    shutdown();
    vi.unstubAllGlobals();
  });

  it.each(['heldEnter', 'heldSpaceRelease', 'enterThatOpenedTheScene'] as const)(
    'the key that opened the scene does not skip it: %s',
    (press) => {
      const { fire, done, shutdown } = skipRig();
      browserKeys(fire)[press]();
      expect(done).not.toHaveBeenCalled();
      shutdown();
      vi.unstubAllGlobals();
    },
  );

  it.each(['freshEnter', 'freshSpace'] as const)('%s on Skip skips', (press) => {
    const { fire, done, shutdown } = skipRig();
    browserKeys(fire)[press]();
    expect(done).toHaveBeenCalledOnce();
    shutdown();
    vi.unstubAllGlobals();
  });

  it('a mouse click always skips', () => {
    const { skip, scene, shutdown } = build();
    const add = (skip['addEventListener'] as ReturnType<typeof vi.fn>).mock.calls;
    const done = vi.spyOn(scene as unknown as { finish(): void }, 'finish');
    (add.find((c) => c[0] === 'click')?.[1] as (e: unknown) => void)({ detail: 1 });
    expect(done).toHaveBeenCalledOnce();
    shutdown();
    vi.unstubAllGlobals();
  });

  it('reduced motion still focuses Skip and releases it on teardown', () => {
    docState.active = null;
    const { skip, shutdown } = build(true, true);
    expect(docState.active).toBe(skip);
    shutdown();
    expect(docState.active).toBeNull();
    vi.unstubAllGlobals();
  });
});

describe('BigBangScene young universe (T-2043)', () => {
  interface FakeImage {
    key: string;
    x: number;
    y: number;
    w: number;
    h: number;
    tint: number;
    alpha: number;
    frame: number;
    visible: boolean;
    live: boolean;
    [method: string]: unknown;
  }

  function fakeImage(x: number, y: number, key: string): FakeImage {
    const img: FakeImage = {
      key,
      x,
      y,
      w: 0,
      h: 0,
      tint: 0xffffff,
      alpha: 1,
      frame: 0,
      visible: false,
      live: true,
    };
    const set = (f: (...a: number[]) => void) => (...a: number[]) => {
      f(...a);
      return img;
    };
    img['setDepth'] = set(() => {});
    img['setVisible'] = (v: boolean) => {
      img.visible = v;
      return img;
    };
    img['setAngle'] = set(() => {});
    img['setFrame'] = set((f) => (img.frame = f!));
    img['setAlpha'] = set((a) => (img.alpha = a!));
    img['setDisplaySize'] = set((w, h) => {
      img.w = w!;
      img.h = h!;
    });
    img['destroy'] = () => (img.live = false);
    return img;
  }

  interface SparkConfig {
    emitZone: { source: { getRandomPoint(p: { x?: number; y?: number }): void } };
    speedX: { onEmit(p: { x: number }): number };
    speedY: { onEmit(p: { y: number }): number };
  }

  const CANVAS = 1;
  const WEBGL = 2;

  function build(reduced = false, scale = { width: 1280, height: 720 }, renderer = WEBGL) {
    const root = { append: vi.fn() };
    uiRoot.el = root;
    vi.stubGlobal('document', { activeElement: null, createElement: () => fakeEl() });
    const textures = new Set<string>();
    const images: FakeImage[] = [];
    const emitters: Array<{ live: boolean; x: number; y: number; config: SparkConfig }> = [];
    const rectangle = vi.fn();
    const background = { colour: 0 };
    const reg = makeRegistry();
    const removed: string[] = [];
    let shutdown: () => void = () => {};
    const scene = new BigBangScene() as unknown as {
      init(d: unknown): void;
      create(): void;
      update(t: number, d: number): void;
    };
    Object.assign(scene, {
      scale,
      cameras: {
        main: {
          setBackgroundColor: (c: number) => (background.colour = c),
          off: vi.fn(),
          once: vi.fn(),
          resetFX: vi.fn(),
          fadeOut: vi.fn(),
        },
      },
      add: {
        rectangle,
        image: (x: number, y: number, key: string) => {
          const img = fakeImage(x, y, key);
          images.push(img);
          return img;
        },
        particles: (x: number, y: number, _key: string, config: SparkConfig) => {
          const e = { live: true, x, y, config, explode: vi.fn(), stop: vi.fn(), destroy: () => {} };
          e.destroy = () => void (e.live = false);
          emitters.push(e);
          return e;
        },
      },
      textures: {
        exists: (k: string) => k === 'tachyonScreaming' || textures.has(k),
        createCanvas: (k: string) => {
          textures.add(k);
          return {
            context: {
              createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
              putImageData: vi.fn(),
            },
            refresh: vi.fn(),
          };
        },
        remove: (k: string) => {
          removed.push(k);
          textures.delete(k);
        },
      },
      make: {
        graphics: () => ({
          fillStyle: vi.fn(),
          fillCircle: vi.fn(),
          generateTexture: vi.fn(),
          destroy: vi.fn(),
        }),
      },
      game: { events: { emit: vi.fn() }, renderer: { type: renderer } },
      tweens: { killAll: vi.fn() },
      time: { removeAllEvents: vi.fn() },
      registry: { get: () => reduced, events: reg.events },
      events: {
        once: (_e: string, f: () => void, c: unknown) => (shutdown = f.bind(c)),
        emit: vi.fn(),
      },
    });
    scene.init({});
    scene.create();

    let now = 0;
    /** Step the scene to `ms` in frames of 50 ms, calling `each` after every frame. */
    const runTo = (ms: number, each?: (at: number) => void): void => {
      while (now < ms) {
        const step = Math.min(50, ms - now);
        scene.update(now, step);
        now += step;
        each?.(now);
      }
    };
    const of = (key: string) => images.filter((i) => i.key === key);
    const caption = () => root.append.mock.calls.at(-1)?.[0] as { style: Record<string, string> };
    return {
      scene,
      runTo,
      of,
      caption,
      textures,
      images,
      emitters,
      rectangle,
      background,
      reg,
      removed,
      shutdown: () => shutdown(),
    };
  }

  const channels = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
  const luminance = (c: number[]) =>
    c
      .map((v) => v / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i]!, 0);
  /** Where the clumps are and how big: everything that would count as movement. */
  const shape = (t: ReturnType<typeof build>) =>
    [...t.of('bigbang-mottle'), ...t.of('bigbang-puff')].map((i) => [i.x, i.y, i.w, i.h]);

  it('keeps a lit glow over the whole view from the bang to the end, and only fades it', () => {
    const t = build();
    const flash = luminance(channels(FLASH_COLOUR).map((v) => v * FLASH_PEAK_ALPHA));
    let last = 0;
    t.runTo(12600, (at) => {
      const [sky] = t.of('bigbang-mottle');
      expect(sky).toBeDefined();
      expect(sky!.w).toBeGreaterThanOrEqual(1280);
      expect(sky!.h).toBeGreaterThanOrEqual(720);
      const light = channels(sky!.tint);
      const deep = channels(t.background.colour);
      const middle = luminance(light.map((v, i) => (v + deep[i]!) / 2));
      expect(middle).toBeLessThanOrEqual(flash);
      if (at <= 450) expect(middle).toBeGreaterThan(last);
      else {
        expect(middle).toBeGreaterThan(0.008);
        expect(middle).toBeLessThanOrEqual(last);
      }
      last = middle;
    });
    expect(luminance(channels(t.background.colour))).toBeGreaterThan(0.003);
    t.shutdown();
    vi.unstubAllGlobals();
  });

  it('keeps the shade behind the caption until it fades, and drops it before Tachyon appears', () => {
    for (const reduced of [false, true]) {
      const t = build(reduced);
      let last = Infinity;
      t.runTo(12600, (at) => {
        const shade = t.caption().style.backgroundImage!;
        const [scream] = t.of('tachyonScreaming');
        if (at <= SCREAM_AT_MS - SHADE_FADE_MS) expect(shade).toBe(CAPTION_SHADE);
        if (at >= SCREAM_AT_MS) {
          expect(shade).toBe('none');
          expect(scream!.visible).toBe(true);
          return;
        }
        expect(scream!.visible).toBe(false);
        // It only fades: never darker again.
        const alpha = Number(/rgba\(8,6,20,([\d.]+)\) 65%/.exec(shade)![1]);
        expect(alpha).toBeLessThanOrEqual(last);
        last = alpha;
      });
      expect(last).toBeLessThan(0.1);
      t.shutdown();
      vi.unstubAllGlobals();
    }
  });

  it('shows each face in its own shape, changing at most 3 times a second', () => {
    const { frameWidth, frameHeight, frames } = SPRITESHEETS.tachyonScreaming;
    const t = build();
    const changes: number[] = [];
    const seen = new Set<number>();
    let last = 0;
    t.runTo(12600, (at) => {
      const [scream] = t.of('tachyonScreaming');
      if (!scream!.visible) return;
      expect(scream!.w / scream!.h).toBeCloseTo(frameWidth / frameHeight, 6);
      expect(scream!.h).toBeLessThanOrEqual(0.9 * 720 + 1e-6);
      if (scream!.frame !== last) changes.push(at);
      last = scream!.frame;
      seen.add(scream!.frame);
    });
    expect(seen.size).toBe(frames);
    for (const at of changes)
      expect(changes.filter((c) => c >= at && c < at + 1000).length).toBeLessThanOrEqual(3);
    t.shutdown();
    vi.unstubAllGlobals();
  });

  it('reduced motion: one face, in its own shape', () => {
    const { frameWidth, frameHeight } = SPRITESHEETS.tachyonScreaming;
    const t = build(true);
    t.runTo(11150, () => expect(t.of('tachyonScreaming')[0]!.frame).toBe(0));
    const [scream] = t.of('tachyonScreaming');
    expect(scream!.h).toBeCloseTo(0.9 * 720, 6);
    expect(scream!.w).toBeCloseTo((0.9 * 720 * frameWidth) / frameHeight, 6);
    t.shutdown();
    vi.unstubAllGlobals();
  });

  it('never shows a saturated red', () => {
    const t = build();
    t.runTo(12600, () => {
      const colours = [t.background.colour, ...t.images.map((i) => i.tint)];
      for (const colour of colours.filter((c) => c !== 0xffffff)) {
        const [r, g, b] = channels(colour) as [number, number, number];
        const max = Math.max(r, g, b);
        const saturation = max === 0 ? 0 : (max - Math.min(r, g, b)) / max;
        const reddish = max === r && (g - b) / (max - Math.min(r, g, b) || 1) < 1 / 3;
        expect(isSaturatedRed(colour)).toBe(false);
        if (reddish && saturation > 0.7) expect(max).toBeLessThan(40);
      }
    });
    t.shutdown();
    vi.unstubAllGlobals();
  });

  it('moves every clump away from every other, and sparks away all over the view', () => {
    const t = build();
    const spots = () => t.of('bigbang-puff').map((i) => [i.x, i.y] as const);
    const gaps = (p: ReturnType<typeof spots>) =>
      p.flatMap((a, i) => p.slice(i + 1).map((b) => Math.hypot(a[0] - b[0], a[1] - b[1])));
    t.runTo(1000);
    const early = gaps(spots());
    t.runTo(9000);
    const late = gaps(spots());
    expect(early.length).toBeGreaterThan(100);
    late.forEach((d, i) => expect(d).toBeGreaterThan(early[i]!));

    const { config } = t.emitters[0]!;
    const starts = Array.from({ length: 200 }, () => {
      const p: { x?: number; y?: number } = {};
      config.emitZone.source.getRandomPoint(p);
      return p as { x: number; y: number };
    });
    expect(Math.max(...starts.map((p) => p.x)) - Math.min(...starts.map((p) => p.x))).toBeGreaterThan(
      1000,
    );
    for (const p of starts) {
      expect(config.speedX.onEmit(p) * p.x).toBeGreaterThanOrEqual(0);
      expect(config.speedY.onEmit(p) * p.y).toBeGreaterThanOrEqual(0);
    }
    t.shutdown();
    vi.unstubAllGlobals();
  });

  it('reduced motion: a still glow whose colour fades, and no sparks', () => {
    const t = build(true);
    t.runTo(2000);
    const still = shape(t);
    const early = t.of('bigbang-mottle')[0]!.tint;
    expect(still.length).toBeGreaterThan(1);
    t.runTo(9000);
    expect(shape(t)).toEqual(still);
    expect(t.of('bigbang-mottle')[0]!.tint).not.toBe(early);
    expect(t.emitters).toEqual([]);
    t.shutdown();
    vi.unstubAllGlobals();
  });

  it('reduced motion turned on mid-scene stops the stretching and fades the sparks out', () => {
    const t = build();
    t.runTo(3000);
    t.reg.events.emit('changedata-reducedMotion', undefined, true);
    const still = shape(t);
    t.runTo(3050);
    expect(t.emitters.map((e) => e.live)).toEqual([true]);
    t.runTo(9000);
    expect(shape(t)).toEqual(still);
    expect(t.emitters.map((e) => e.live)).toEqual([false]);
    t.shutdown();
    vi.unstubAllGlobals();
  });

  it('gives every letter a solid dark edge with 4.5:1 or better, whatever is behind it', () => {
    for (const reduced of [false, true]) {
      const t = build(reduced);
      t.runTo(12600, () => {
        const style = t.caption().style;
        // Unblurred copies of the letters, shifted all round: together they outline each one.
        const ring = [
          ...style['textShadow']!.matchAll(/(-?[\d.]+)em (-?[\d.]+)em 0 (#[0-9a-f]{6})/g),
        ].map((m) => ({ x: Number(m[1]), y: Number(m[2]), colour: Number.parseInt(m[3]!.slice(1), 16) }));
        expect(ring.length).toBeGreaterThanOrEqual(16);
        const angles = ring.map((r) => Math.atan2(r.y, r.x)).sort((a, b) => a - b);
        angles.push(angles[0]! + 2 * Math.PI);
        for (let i = 1; i < angles.length; i++)
          expect(angles[i]! - angles[i - 1]!).toBeLessThan(Math.PI / 8 + 0.05);
        const text = luminance(channels(Number.parseInt(style['color']!.slice(1), 16)));
        for (const r of ring) {
          expect(Math.hypot(r.x, r.y)).toBeGreaterThanOrEqual(0.06);
          expect((text + 0.05) / (luminance(channels(r.colour)) + 0.05)).toBeGreaterThanOrEqual(4.5);
        }
      });
      t.shutdown();
      vi.unstubAllGlobals();
    }
  });

  it('keeps the caption at 4.5:1 or better over anything that can pass behind it', () => {
    const t = build();
    let worst = Infinity;
    // Up to where the shade starts to go; after that the dark edge round the letters carries it.
    t.runTo(SCREAM_AT_MS - SHADE_FADE_MS, () => {
      const style = t.caption().style;
      const m =
        /radial-gradient\(([\d.]+)em ([\d.]+)% at 50% 50%, rgba\((\d+),(\d+),(\d+),([\d.]+)\) ([\d.]+)%/.exec(
          style['backgroundImage']!,
        )!;
      const [rx, tall, r, g, b, alpha, core] = m.slice(1).map(Number) as number[];
      // The box is at least one line of 1em and 0.7em of padding above and below.
      const ry = (tall! / 100) * 2.4;
      // The letters reach about 4.5em to each side and 0.4em above and below the middle.
      const edge = Math.hypot(4.5 / rx!, 0.4 / ry!);
      const shade = alpha! * Math.min(1, (1 - edge) / (1 - core! / 100));
      const text = luminance(channels(Number.parseInt(style['color']!.slice(1), 16)));
      const sky = [...t.of('bigbang-mottle'), ...t.of('bigbang-puff')].map((i) => i.tint);
      // White too: the sparks pass behind the letters.
      for (const colour of [0xffffff, t.background.colour, ...sky]) {
        const behind = channels(colour).map((v, i) => v * (1 - shade) + [r!, g!, b!][i]! * shade);
        worst = Math.min(worst, (text + 0.05) / (luminance(behind) + 0.05));
      }
    });
    expect(worst).toBeGreaterThanOrEqual(4.5);
    t.shutdown();
    vi.unstubAllGlobals();
  });

  it('draws no see-through overlay: the glow is the only brightening (T-2060)', () => {
    const t = build();
    t.runTo(2000);
    expect(t.rectangle).not.toHaveBeenCalled();
    t.shutdown();
    vi.unstubAllGlobals();
  });

  it('lets the caption wrap, with a shade as tall as its box', () => {
    const t = build();
    t.runTo(2000);
    expect(t.caption().style.whiteSpace).not.toBe('nowrap');
    // Tight lines keep the top of a wrapped caption under Skip and Menu.
    expect(t.caption().style.lineHeight).toBe('1');
    expect(t.caption().style.backgroundImage).toMatch(/^radial-gradient\(10em [\d.]+% at 50% 50%/);
    t.shutdown();
    vi.unstubAllGlobals();
  });

  /** The value in px of a CSS length or min/max/calc expression, as the browser works it out. */
  function cssPx(css: string, units: Record<string, number>): number {
    const tokens = css
      .replace(/var\(--ui-scale,\s*1\)/g, 'scale')
      .replace(/var\(--stage-h,\s*100vh\)/g, 'stageH')
      .replace(/var\(--stage-w,\s*100vw\)/g, 'stageW')
      .match(/min|max|calc|scale|stageH|stageW|[\d.]+(?:px|rem|em|%)?|[-+*/(),]/g)!;
    let at = 0;
    const factor = (): number => {
      const token = tokens[at++]!;
      if (token === 'scale' || token === 'stageH' || token === 'stageW') return units[token]!;
      if (token === 'min' || token === 'max' || token === 'calc' || token === '(') {
        if (token !== '(') at++; // the opening bracket
        const args = [sum()];
        while (tokens[at++] === ',') args.push(sum());
        return token === 'min' || token === 'max' ? Math[token](...args) : args[0]!;
      }
      const unit = /px|rem|em|%/.exec(token)?.[0] ?? 'px';
      return Number.parseFloat(token) * (units[unit] ?? 1);
    };
    const product = (): number => {
      let value = factor();
      while (tokens[at] === '*' || tokens[at] === '/')
        value = tokens[at++] === '*' ? value * factor() : value / factor();
      return value;
    };
    const sum = (): number => {
      let value = product();
      while (tokens[at] === '+' || tokens[at] === '-')
        value = tokens[at++] === '+' ? value + product() : value - product();
      return value;
    };
    return sum();
  }

  it('keeps the whole caption clear of Privacy, Skip and Menu in small windows (T-2058)', () => {
    const t = build();
    const style = t.caption().style;
    t.shutdown();
    vi.unstubAllGlobals();

    // Widths in em of the caption's font, and the buttons in px, as measured in headless Chrome.
    const WHOLE = 7.15;
    const FIRST = 4.1; // "THE BIG"
    const SECOND = 2.82; // "BANG"
    const PLAIN = 7.48; // the whole caption in the plain font
    const layout = (w: number, h: number, rem: number) => {
      const scale = computeUiScale(w);
      const font = cssPx(style.fontSize!, { scale, stageW: w, stageH: h, rem });
      const side = /^0\.7em (.+)$/.exec(style.padding!)![1]!;
      const room = w - 2 * cssPx(side, { scale, rem, em: font, '%': w / 100 });
      // "THE BIG" must fit on one line, or the caption would take three.
      expect(room).toBeGreaterThanOrEqual(FIRST * font);
      const widths = room >= WHOLE * font ? [WHOLE] : [FIRST, SECOND];
      const lines = widths.map((em, i) => {
        const bottom = 0.88 * h - (widths.length - 1 - i) * font;
        // The letters' box is a little taller than the line: 0.07em above and below.
        const half = (em * font) / 2;
        const box = { left: w / 2 - half, right: w / 2 + half };
        return { ...box, top: bottom - 1.07 * font, bottom: bottom + 0.07 * font };
      });
      return { font, room, lines };
    };
    const clear = (w: number, h: number, rem: number): void => {
      const big = rem > 16;
      const privacy = { left: w - (big ? 91 : 61), top: h - 52 };
      const topButtons = big ? { skip: 86, menu: w - 92, bottom: 82 } : { skip: 57, menu: w - 54, bottom: 56 };
      for (const line of layout(w, h, rem).lines) {
        expect(line.right <= privacy.left || line.bottom <= privacy.top).toBe(true);
        const between = line.left >= topButtons.skip && line.right <= topButtons.menu;
        expect(between || line.top >= topButtons.bottom).toBe(true);
      }
    };

    // Largest text.
    for (const [w, h] of [[320, 180], [480, 270], [560, 315], [600, 338], [640, 360], [1280, 720]] as const)
      clear(w, h, 32);
    // Where a full-size line would run under Privacy it shrinks and stays on one line, so it
    // reaches no further up over Tachyon. Both fonts fit.
    for (const [w, h] of [[480, 270], [560, 315], [600, 338], [640, 360]] as const) {
      const { font, room, lines } = layout(w, h, 32);
      expect(lines).toHaveLength(1);
      expect(room).toBeGreaterThanOrEqual(PLAIN * font);
      expect(font).toBeGreaterThanOrEqual(36);
    }
    // A width that already held one full-size line must not start to wrap.
    expect(layout(440, 248, 32).lines).toHaveLength(1);
    // Still readable where it had to wrap and shrink.
    expect(layout(320, 180, 32).font).toBeCloseTo(36);
    expect(layout(320, 180, 32).lines).toHaveLength(2);
    // As large as before. 400x225 is the picture in a 400x720 window.
    expect(layout(400, 225, 32).font).toBe(60);
    expect(layout(427, 240, 32).font).toBe(60);
    expect(layout(1280, 720, 32)).toMatchObject({ font: 80, lines: { length: 1 } });
    // Normal text: the same size, on one line.
    for (const [w, h, font] of [[400, 225, 30], [427, 240, 30], [1280, 720, 40]] as const)
      expect(layout(w, h, 16)).toMatchObject({ font, lines: { length: 1 } });
    clear(427, 240, 16);
    clear(320, 180, 16);
  });

  it('writes the caption shade only when it changes, also after a restart', () => {
    const t = build();
    for (let round = 0; round < 2; round++) {
      if (round > 0) t.scene.create();
      const writes: string[] = [];
      const style = t.caption().style;
      let shade = style.backgroundImage!;
      Object.defineProperty(style, 'backgroundImage', {
        get: () => shade,
        set: (v: string) => {
          writes.push(v);
          shade = v;
        },
      });
      const step = (ms: number, frames: number): void => {
        for (let i = 0; i < frames; i++) t.scene.update(0, ms);
      };
      step(50, 180); // to 9000 ms, where the fade begins
      expect(writes).toEqual([]);
      step(50, 20); // to 10000 ms, where it ends
      expect(writes).toHaveLength(20);
      expect(new Set(writes).size).toBe(20);
      expect(writes.at(-1)).toBe('none');
      step(50, 40);
      expect(writes).toHaveLength(20);
      t.shutdown();
    }
    vi.unstubAllGlobals();
  });

  it('leaving twice leaves no textures, images, emitters or listeners', () => {
    const t = build();
    for (let round = 0; round < 2; round++) {
      if (round > 0) t.scene.create();
      expect([...t.textures].sort()).toEqual(['bigbang-mottle', 'bigbang-puff']);
      expect(t.images.filter((i) => i.live).length).toBeGreaterThan(20);
      t.scene.update(0, 0);
      t.scene.update(0, 2000);
      t.shutdown();
      expect([...t.textures]).toEqual([]);
      expect(t.images.filter((i) => i.live)).toEqual([]);
      expect(t.emitters.filter((e) => e.live)).toEqual([]);
      expect(t.reg.count()).toBe(0);
    }
    vi.unstubAllGlobals();
  });

  it('places everything in the 1280x720 world on a 2560x1440 screen', () => {
    const plain = build();
    plain.runTo(2000);
    const expected = shape(plain);
    plain.shutdown();

    const t = build(false, { width: 2560, height: 1440 });
    const [scream] = t.of('tachyonScreaming');
    expect([scream!.x, scream!.y]).toEqual([640, 360]);
    const [sky] = t.of('bigbang-mottle');
    expect([sky!.x, sky!.y, sky!.w, sky!.h]).toEqual([640, 360, 1280, 720]);
    t.runTo(2000);
    expect([t.emitters[0]!.x, t.emitters[0]!.y]).toEqual([640, 360]);
    for (let i = 0; i < 200; i++) {
      const p: { x?: number; y?: number } = {};
      t.emitters[0]!.config.emitZone.source.getRandomPoint(p);
      expect(Math.abs(p.x!)).toBeLessThanOrEqual(640);
      expect(Math.abs(p.y!)).toBeLessThanOrEqual(360);
    }
    expect(shape(t)).toEqual(expected);
    t.shutdown();
    vi.unstubAllGlobals();
  });

  it('WebGL: one tinted sky and 24 tinted clumps', () => {
    const t = build();
    t.runTo(2000);
    expect(t.of('bigbang-mottle')).toHaveLength(1);
    expect(t.of('bigbang-puff')).toHaveLength(24);
    for (const i of [...t.of('bigbang-mottle'), ...t.of('bigbang-puff')])
      expect(i.tint).not.toBe(0xffffff);
    t.shutdown();
    vi.unstubAllGlobals();
  });

  it('Canvas renderer, which draws no tint: no tinted layer is made', () => {
    for (const reduced of [false, true]) {
      const t = build(reduced, undefined, CANVAS);
      t.runTo(12600);
      expect(t.of('bigbang-mottle')).toEqual([]);
      expect(t.of('bigbang-puff')).toEqual([]);
      expect([...t.textures]).toEqual([]);
      // The sparks are white dots already, so they stay (and are still left out in reduced motion).
      expect(t.emitters).toHaveLength(reduced ? 0 : 1);
      t.shutdown();
      vi.unstubAllGlobals();
    }
  });

  it('Canvas renderer: the plain sky still rises once and then only cools', () => {
    const t = build(false, undefined, CANVAS);
    const colours: number[] = [];
    let lowest = Infinity;
    let rising = 0;
    t.runTo(12600, (at) => {
      const now = luminance(channels(t.background.colour));
      if (at <= 450) {
        expect(now).toBeGreaterThan(rising);
        rising = now;
        return;
      }
      colours.push(t.background.colour);
      expect(now).toBeLessThanOrEqual(rising);
      expect(now).toBeGreaterThan(0.003);
      // 0.0005 is one 8-bit rounding step of green here; against the lowest so far, so it cannot add up.
      expect(now).toBeLessThanOrEqual(lowest + 0.0005);
      lowest = Math.min(lowest, now);
    });
    expect(new Set(colours).size).toBeGreaterThan(20);
    t.shutdown();
    vi.unstubAllGlobals();
  });

  it('Canvas renderer: leaving and restarting is clean, with no missing texture removed', () => {
    const t = build(false, undefined, CANVAS);
    for (let round = 0; round < 2; round++) {
      if (round > 0) t.scene.create();
      t.scene.update(0, 0);
      t.scene.update(0, 2000);
      t.shutdown();
      expect(t.removed).toEqual([]);
      expect(t.images.filter((i) => i.live)).toEqual([]);
      expect(t.emitters.filter((e) => e.live)).toEqual([]);
      expect(t.reg.count()).toBe(0);
    }
    vi.unstubAllGlobals();
  });
});
