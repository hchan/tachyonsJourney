import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Scene: class {},
    Scenes: { Events: { SHUTDOWN: 'shutdown' } },
    Cameras: { Scene2D: { Events: { FADE_OUT_COMPLETE: 'camerafadeoutcomplete' } } },
  },
}));
const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
vi.mock('../../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));

const { END_FADE_MS, END_FADE_REDUCED_MS, endFadeMs, BigBangScene } =
  await import('./BigBangScene');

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
      add: { rectangle: () => chain, image: () => chain },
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
      add: { rectangle: () => chain, image: () => chain },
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
    const flash = { alpha: -1 };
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
      add: {
        rectangle: () => ({
          setDepth() {
            return this;
          },
          setAlpha(a: number) {
            flash.alpha = a;
            return this;
          },
        }),
        image,
        particles,
      },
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
      flash,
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

  it('reduced motion turning on mid-scene clears the flash and keeps it clear', () => {
    const { scene, reg, flash, particles } = build();
    scene.update(0, 0);
    scene.update(0, 100);
    expect(flash.alpha).toBeGreaterThan(0);
    reg.events.emit('changedata-reducedMotion', undefined, true);
    expect(flash.alpha).toBe(0);
    scene.update(0, 100);
    expect(flash.alpha).toBe(0);
    scene.update(0, 20000);
    expect(flash.alpha).toBe(0);
    expect(particles).toHaveBeenCalled();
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
