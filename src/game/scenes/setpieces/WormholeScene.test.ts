import { describe, expect, it, vi } from 'vitest';
import { SOUND_CUE_EVENT, SOUND_CUE_STOP_EVENT } from '../../../core/audio/cueEvents';
import { WORMHOLE_CUES, wormholeLayers } from '../../../core/audio/wormholeCue';
import { END_FADE_MS, END_FADE_REDUCED_MS } from './BigBangScene';
import type { SceneKey as SceneKeyT } from '../keys';

vi.mock('phaser', () => ({
  default: {
    Scene: class {},
    Scenes: { Events: { SHUTDOWN: 'shutdown', RESUME: 'resume' } },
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
}));
const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
vi.mock('../../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));

const m = await import('./WormholeScene');

describe('wormhole maths', () => {
  it('forms the heart over time, never by frame count', () => {
    expect(m.heartProgress(0)).toBe(0);
    expect(m.heartProgress(m.HEART_START_MS + m.HEART_FORM_MS)).toBe(1);
    expect(m.heartProgress(m.HEART_START_MS + m.HEART_FORM_MS / 2)).toBeCloseTo(0.5);
  });
  it('flows the rings and wraps', () => {
    const a = m.ringFractions(0);
    const b = m.ringFractions(1000);
    expect(b).not.toEqual(a);
    for (const f of b) expect(f >= 0 && f < 1).toBe(true);
  });
  it('uses no saturated red', () => {
    expect(m.WORMHOLE_COLOURS_SAFE).toBe(true);
  });
});

/** Stand-in for document.activeElement. */
const docState: { active: unknown; modal: boolean } = { active: null, modal: false };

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

/** A picture on screen: the last value given to each setter, and how many transforms it got. */
interface Pic {
  key: string;
  x: number;
  y: number;
  scale: number;
  alpha: number;
  visible: boolean;
  moves: number;
  destroyed: boolean;
}

function fakePic(key: string): Pic & Record<string, unknown> {
  const pic: Pic & Record<string, unknown> = {
    key,
    x: 0,
    y: 0,
    scale: 1,
    alpha: 1,
    visible: true,
    moves: 0,
    destroyed: false,
  };
  for (const k of ['setDepth', 'setTint', 'setBlendMode', 'setDisplayOrigin', 'once'])
    pic[k] = () => pic;
  pic['setVisible'] = (v: boolean) => ((pic.visible = v), pic);
  pic['setColors'] = pic['setAlphas'] = () => pic;
  pic['setPosition'] = (x: number, y: number) => ((pic.x = x), (pic.y = y), pic.moves++, pic);
  pic['setScale'] = (s: number) => ((pic.scale = s), pic.moves++, pic);
  pic['setRotation'] = () => (pic.moves++, pic);
  pic['setAlpha'] = (a: number) => ((pic.alpha = a), pic.moves++, pic);
  pic['destroy'] = () => void (pic.destroyed = true);
  return pic;
}

/** How many times any picture has been placed, turned, sized or faded. */
const moves = (pics: Pic[]): number => pics.reduce((n, p) => n + p.moves, 0);

/** `captionBox`: where the page lays the caption out, in CSS pixels of a `rootHeight` tall stage. */
function build(
  reduced: boolean,
  captionBox?: { rootHeight: number; offsetTop: number; offsetHeight: number },
  buffer = { width: 1280, height: 720 },
) {
  uiRoot.el = { append: vi.fn(), clientHeight: captionBox?.rootHeight };
  const els: Record<string, unknown>[] = [];
  docState.modal = false;
  vi.stubGlobal('document', {
    querySelector: () => (docState.modal ? {} : null),
    get activeElement() {
      return docState.active;
    },
    createElement: () => {
      const e = fakeEl();
      Object.assign(e, captionBox);
      els.push(e);
      return e;
    },
  });
  const g: Record<string, unknown> = {};
  const textures = new Set<string>();
  const baked: string[] = [];
  const pics: (Pic & Record<string, unknown>)[] = [];
  const pic = (key: string): Pic & Record<string, unknown> => {
    const p = fakePic(key);
    pics.push(p);
    return p;
  };
  const ropes: { pic: Pic; points: { x: number; y: number }[] }[] = [];
  const rects: number[][] = [];
  for (const k of [
    'translateCanvas',
    'fillCircle',
    'fillRect',
    'setDepth',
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
  ])
    g[k] = () => g;
  g['destroy'] = vi.fn();
  g['generateTexture'] = (key: string) => (textures.add(key), baked.push(key), g);
  // stillArt destroys one Graphics for each picture; `g` is the first, the others are copies.
  let graphics = 0;
  const addGraphics = () => (graphics++ === 0 ? g : { ...g, destroy: vi.fn() });
  const rect: Record<string, unknown> = {};
  const alphas: number[] = [];
  rect['setDepth'] = () => rect;
  rect['setAlpha'] = (a: number) => (alphas.push(a), rect);
  const cam = {
    setBackgroundColor: vi.fn(),
    off: vi.fn(),
    once: vi.fn(),
    resetFX: vi.fn(),
    fadeOut: vi.fn(),
  };
  const tweens = { killAll: vi.fn() };
  const sounds = vi.fn();
  const time = { removeAllEvents: vi.fn() };
  const scene = new m.WormholeScene() as unknown as Record<string, unknown> & {
    init(d: unknown): void;
    create(): void;
    update(t: number, d: number): void;
  };
  // One entry for each function, as a restart registers the same teardown again.
  const onShutdown = new Map<() => void, unknown>();
  const handlers: { fn: (p: unknown, v: unknown) => void; ctx: unknown }[] = [];
  const regEvents = {
    on: (_e: string, fn: (p: unknown, v: unknown) => void, ctx: unknown) =>
      void handlers.push({ fn, ctx }),
    off: (_e: string, fn: (p: unknown, v: unknown) => void) => {
      const i = handlers.findIndex((h) => h.fn === fn);
      if (i >= 0) handlers.splice(i, 1);
    },
  };
  const resumers = new Set<() => void>();
  Object.assign(scene, {
    scale: buffer,
    cameras: { main: cam },
    add: {
      graphics: addGraphics,
      rectangle: (x: number, y: number, w: number, h: number) => (rects.push([x, y, w, h]), rect),
      image: (_x: number, _y: number, key: string) => pic(key),
      rope: (
        _x: number,
        _y: number,
        key: string,
        _frame: unknown,
        points: { x: number; y: number }[],
      ) => {
        const p = pic(key);
        ropes.push({ pic: p, points });
        return p;
      },
    },
    textures: {
      exists: (k: string) => textures.has(k),
      remove: (k: string) => void textures.delete(k),
    },
    game: { events: { emit: sounds } },
    tweens,
    time,
    registry: { get: () => reduced, events: regEvents },
    events: {
      once: (e: string, f: () => void, c: unknown) =>
        void (e === 'shutdown' && onShutdown.set(f, c)),
      emit: vi.fn(),
      on: (e: string, f: () => void) => void (e === 'resume' && resumers.add(f)),
      off: (e: string, f: () => void) => {
        if (e === 'resume') resumers.delete(f);
        if (e === 'shutdown') onShutdown.delete(f);
      },
    },
  });
  const change = (v: boolean): void => handlers.forEach((h) => h.fn.call(h.ctx, {}, v));
  return {
    scene,
    els,
    g,
    cam,
    tweens,
    time,
    alphas,
    sounds,
    handlers,
    change,
    shutdown: () => [...onShutdown].forEach(([f, c]) => f.call(c)),
    textures,
    baked,
    pics,
    ropes,
    rects,
    resumers,
    resume: (): void => resumers.forEach((f) => f()),
  };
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

describe('WormholeScene', () => {
  it('shutdown removes DOM nodes, tweens, timers and listeners, and survives twice', () => {
    const t = build(false);
    t.scene.init({});
    t.scene.create();
    expect(t.els.length).toBe(2);
    t.shutdown();
    for (const e of t.els) expect(e['removed']).toBe(1);
    expect(t.g['destroy']).toHaveBeenCalledTimes(1);
    expect(t.tweens.killAll).toHaveBeenCalled();
    expect(t.time.removeAllEvents).toHaveBeenCalled();
    expect(t.cam.off).toHaveBeenCalled();
    expect(() => t.shutdown()).not.toThrow();
  });

  it('focuses Skip on create and releases focus on shutdown, across restarts', () => {
    const t = build(false);
    for (let round = 0; round < 2; round++) {
      docState.active = null;
      t.scene.init({});
      t.scene.create();
      expect(docState.active).toBe(t.els.at(-1));
      const skip = t.els.at(-1) as { addEventListener: { mock: { calls: unknown[][] } } };
      const key = skip.addEventListener.mock.calls.find((c) => c[0] === 'keydown')?.[1] as (
        e: unknown,
      ) => void;
      const prevent = vi.fn();
      key({ repeat: true, preventDefault: prevent });
      key({ repeat: false, preventDefault: prevent });
      expect(prevent).toHaveBeenCalledOnce();
      t.shutdown();
      expect(docState.active).toBeNull();
    }
  });

  it('restart twice: every Skip listener added is removed, the same function', () => {
    const t = build(false);
    for (let round = 0; round < 2; round++) {
      t.scene.init({});
      t.scene.create();
      t.shutdown();
    }
    const skips = t.els.filter((_, i) => i % 2 === 1) as {
      addEventListener: { mock: { calls: unknown[][] } };
      removeEventListener: { mock: { calls: unknown[][] } };
    }[];
    expect(skips).toHaveLength(2);
    for (const sk of skips)
      for (const type of ['click', 'keydown', 'keypress', 'keyup']) {
        const a = sk.addEventListener.mock.calls.filter((c) => c[0] === type);
        const r = sk.removeEventListener.mock.calls.filter((c) => c[0] === type);
        expect(a).toHaveLength(1);
        expect(r.map((c) => c[1])).toEqual(a.map((c) => c[1]));
      }
  });

  /** A created scene, its `finish` spy and the listeners its Skip button holds. */
  function skipRig() {
    const t = build(false);
    t.scene.init({});
    t.scene.create();
    const sk = t.els[1] as { addEventListener: { mock: { calls: unknown[][] } } };
    const fire = (type: string, ev: object): void => {
      for (const c of sk.addEventListener.mock.calls.filter((x) => x[0] === type))
        (c[1] as (e: unknown) => void)(ev);
    };
    const done = vi.spyOn(t.scene as unknown as { finish(): void }, 'finish');
    return { ...t, fire, done };
  }

  it('a lone click with no key press, as assistive technology sends, skips', () => {
    const { fire, done } = skipRig();
    fire('click', { detail: 0 });
    expect(done).toHaveBeenCalledOnce();
  });

  it('a mouse click always skips', () => {
    const { fire, done } = skipRig();
    fire('click', { detail: 1 });
    expect(done).toHaveBeenCalledOnce();
  });

  it.each(['heldEnter', 'heldSpaceRelease', 'enterThatOpenedTheScene'] as const)(
    'the key that opened the scene does not skip it: %s',
    (press) => {
      const { fire, done } = skipRig();
      browserKeys(fire)[press]();
      expect(done).not.toHaveBeenCalled();
    },
  );

  it.each(['freshEnter', 'freshSpace'] as const)('%s on Skip skips', (press) => {
    const { fire, done } = skipRig();
    browserKeys(fire)[press]();
    expect(done).toHaveBeenCalledOnce();
  });

  it('reduced motion still focuses Skip and releases it on shutdown', () => {
    docState.active = null;
    const t = build(true);
    t.scene.init({});
    t.scene.create();
    expect(docState.active).toBe(t.els.at(-1));
    t.shutdown();
    expect(docState.active).toBeNull();
  });

  it('leaves the focus in an open Menu and takes it when the scene resumes (T-2037)', () => {
    const t = build(false);
    const menu = {};
    docState.modal = true;
    docState.active = menu;
    t.scene.init({});
    t.scene.create();
    expect(docState.active).toBe(menu);
    // Still under a dialog: nothing moves.
    t.resume();
    expect(docState.active).toBe(menu);
    docState.modal = false;
    t.resume();
    expect(docState.active).toBe(t.els.at(-1));
    // Taken once: a later pause and resume leaves the focus where the Menu put it back.
    docState.active = menu;
    t.resume();
    expect(docState.active).toBe(menu);
  });

  it('removes the resume listener on teardown, across two restarts (T-2037)', () => {
    const t = build(false);
    docState.modal = true;
    for (let round = 0; round < 2; round++) {
      t.scene.init({});
      t.scene.create();
      expect(t.resumers.size).toBe(1);
      t.shutdown();
      expect(t.resumers.size).toBe(0);
    }
    // A scene ended from the Menu takes no focus.
    docState.modal = false;
    docState.active = null;
    t.resume();
    expect(docState.active).toBeNull();
  });

  it('full motion fades the camera at the end and then reports done', () => {
    const t = build(false);
    const onDone = vi.fn();
    t.scene.init({ onDone });
    t.scene.create();
    t.scene.update(0, m.WORMHOLE_END_MS + 1);
    expect(t.cam.fadeOut).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
    (t.cam.once.mock.calls[0]?.[1] as () => void).call(t.scene);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('reduced motion holds one calm frame, keeps the caption, then fades briefly', () => {
    const t = build(true);
    t.scene.init({});
    t.scene.create();
    expect(t.els[0]?.['textContent']).toBe(m.WORMHOLE_CAPTION);
    const before = moves(t.pics);
    t.scene.update(0, 1000);
    expect(moves(t.pics)).toBe(before);
    t.scene.update(0, m.WORMHOLE_REDUCED_HOLD_MS);
    expect(t.cam.fadeOut).toHaveBeenCalledTimes(1);
    expect(t.cam.fadeOut.mock.calls[0]?.[0]).toBe(300);
  });

  it('switches to reduced mode when the registry changes mid-scene', () => {
    const t = build(false);
    t.scene.init({});
    t.scene.create();
    t.scene.update(0, 1000);
    t.change(true);
    const before = moves(t.pics);
    t.scene.update(0, 100);
    expect(moves(t.pics)).toBe(before);
    t.scene.update(0, m.WORMHOLE_REDUCED_HOLD_MS);
    expect(t.cam.fadeOut).toHaveBeenCalledTimes(1);
    expect(t.cam.fadeOut.mock.calls[0]?.[0]).toBe(300);
  });

  it('removes its registry listener on shutdown', () => {
    const t = build(false);
    t.scene.init({});
    t.scene.create();
    expect(t.handlers).toHaveLength(1);
    t.shutdown();
    expect(t.handlers).toHaveLength(0);
  });

  it('removes the exact Skip click listener it added on shutdown', () => {
    const t = build(false);
    t.scene.init({});
    t.scene.create();
    const skip = t.els[1] as {
      addEventListener: { mock: { calls: unknown[][] } };
      removeEventListener: { mock: { calls: unknown[][] } };
    };
    const added = skip.addEventListener.mock.calls[0];
    t.shutdown();
    expect(skip.removeEventListener.mock.calls[0]).toEqual(added);
  });

  it('flashes once after the heart forms: alpha peaks, then fades back to 0', () => {
    const t = build(false);
    t.scene.init({});
    t.scene.create();
    t.scene.update(0, m.HEART_START_MS + m.HEART_FORM_MS);
    const peak = Math.max(...t.alphas);
    expect(peak).toBeGreaterThan(0);
    expect(peak).toBeLessThan(0.6);
    t.scene.update(0, 450);
    t.scene.update(0, 1000);
    expect(t.alphas.at(-1)).toBe(0);
    expect(t.alphas.filter((a) => a === peak)).toHaveLength(1);
  });

  it('stopping mid-fade removes the fade listener and never reports done', () => {
    const t = build(false);
    const onDone = vi.fn();
    t.scene.init({ onDone });
    t.scene.create();
    t.scene.update(0, m.WORMHOLE_END_MS + 1);
    const handler = t.cam.once.mock.calls[0]?.[1];
    t.shutdown();
    expect(t.cam.off.mock.calls[0]?.[1]).toBe(handler);
    expect(onDone).not.toHaveBeenCalled();
  });
});

describe('WormholeScene pictures (T-2042)', () => {
  /** The key of a scene's picture ends in its name. */
  const named = (pics: Pic[], name: string): Pic => pics.find((p) => p.key.endsWith(name))!;
  const start = (...args: Parameters<typeof build>) => {
    const t = build(...args);
    t.scene.init({});
    t.scene.create();
    return t;
  };

  it('paints each picture once and then only moves it', () => {
    const t = start(false);
    const painted = [...t.baked];
    expect(painted.length).toBeGreaterThan(0);
    expect(new Set(painted).size).toBe(painted.length);
    const before = moves(t.pics);
    for (let i = 0; i < 40; i++) t.scene.update(0, 100);
    expect(moves(t.pics)).toBeGreaterThan(before);
    expect(t.baked).toEqual(painted);
  });

  it('leaving twice in a row leaves no texture and no picture behind', () => {
    const t = build(false);
    for (let round = 0; round < 2; round++) {
      const earlier = t.pics.length;
      t.scene.init({});
      t.scene.create();
      expect(t.textures.size).toBeGreaterThan(0);
      expect(t.pics.length).toBeGreaterThan(earlier);
      t.shutdown();
      expect(t.textures.size).toBe(0);
      expect(t.pics.filter((p) => !p.destroyed)).toEqual([]);
    }
  });

  it.each([
    ['from the start', true],
    ['switched on mid-scene', false],
  ])('reduced motion %s is one still picture with the whole heart', (_name, fromStart) => {
    const t = start(fromStart);
    if (!fromStart) {
      t.scene.update(0, 1000);
      t.change(true);
    }
    const heart = named(t.pics, 'wh-heart');
    expect(heart.scale).toBe(1);
    const before = moves(t.pics);
    for (let i = 0; i < 20; i++) t.scene.update(0, 100);
    expect(moves(t.pics)).toBe(before);
  });

  it.each([true, false])(
    'keeps the heart above a tall caption, on a soft dark patch (reduced %s)',
    (reduced) => {
      // Largest text in a 480x270 window: the caption starts 78 of 270 CSS pixels down.
      const t = start(reduced, { rootHeight: 270, offsetTop: 78, offsetHeight: 160 });
      t.scene.update(0, m.HEART_START_MS + m.HEART_FORM_MS);
      const captionTop = (78 / 270) * 720;
      const heart = named(t.pics, 'wh-heart');
      // At scale 1 the heart reaches 144 pixels (a fifth of the height) below its middle.
      const size = 144 * heart.scale;
      expect(size).toBeGreaterThan(40);
      expect(heart.y + size).toBeLessThanOrEqual(captionTop);
      expect(heart.y - size * 0.75).toBeGreaterThanOrEqual(0);
      expect(named(t.pics, 'wh-shade').y).toBeCloseTo(((78 + 80) / 270) * 720);
      expect((t.els[0]!['style'] as { textShadow?: string }).textShadow).toBeTruthy();
    },
  );

  it('the calm frame follows the caption when zoom or text size moves it', () => {
    const t = start(true, { rootHeight: 720, offsetTop: 590, offsetHeight: 45 });
    const heart = named(t.pics, 'wh-heart');
    const middle = heart.y;
    Object.assign(t.els[0]!, { offsetTop: 200, offsetHeight: 300 });
    t.scene.update(0, 16);
    expect(heart.y).toBeLessThan(middle);
  });

  // A sharper screen has a bigger buffer; the camera zooms it onto the same 1280x720 world.
  it('stays centred in the 1280x720 world when the buffer is 2560x1440', () => {
    const t = start(
      false,
      { rootHeight: 720, offsetTop: 590, offsetHeight: 45 },
      { width: 2560, height: 1440 },
    );
    t.scene.update(0, m.HEART_START_MS + m.HEART_FORM_MS);
    for (const name of ['wh-far', 'wh-glow', 'wh-heart'])
      expect(named(t.pics, name), name).toMatchObject({ x: 640, y: 360 });
    for (const { pic } of t.ropes) expect(pic).toMatchObject({ x: 640, y: 360 });
    expect(named(t.pics, 'wh-shade')).toMatchObject({ x: 640, y: 612.5 });
    expect(named(t.pics, 'wh-heart').scale).toBeCloseTo(1, 1);
    expect(t.rects).toEqual([[640, 360, 1280, 720]]);
  });

  it('lets the bands pass any spot at most 3 times in any second', () => {
    const t = start(false);
    const stepMs = 10;
    const radius = (): number[] => t.ropes.map((r) => r.pic.scale * 256);
    const probes = Array.from({ length: 70 }, (_v, i) => 10 + i * 10);
    const passes: number[][] = probes.map(() => []);
    let last = radius();
    for (let ms = stepMs; ms < m.WORMHOLE_END_MS; ms += stepMs) {
      t.scene.update(0, stepMs);
      const now = radius();
      probes.forEach((at, k) =>
        now.forEach((r, i) => void (last[i]! < at && r >= at && passes[k]!.push(ms))),
      );
      last = now;
    }
    expect(passes.every((times) => times.length > 0)).toBe(true);
    for (const times of passes)
      for (const from of times)
        expect(times.filter((ms) => ms >= from && ms < from + 1000).length).toBeLessThanOrEqual(3);
  });

  it('never folds a band strip over itself, which draws a hair-thin scratch', () => {
    const { ropes } = start(false);
    for (const { points } of ropes) {
      // The strip's two edges, worked out as Phaser's Rope does: half the picture height to each
      // side, square to the line from the point before to the point after.
      for (const side of [24, -24]) {
        const edge = points.map((q, i) => {
          const a = points[Math.max(0, i - 1)]!;
          const b = points[Math.min(points.length - 1, i + 1)]!;
          const length = Math.hypot(b.x - a.x, b.y - a.y);
          return [q.x + ((b.y - a.y) / length) * side, q.y - ((b.x - a.x) / length) * side];
        });
        // The two ends meet exactly, or a gap shows as a fine dashed line.
        expect(edge.at(-1)![0]).toBeCloseTo(edge[0]![0]!, 6);
        expect(edge.at(-1)![1]).toBeCloseTo(edge[0]![1]!, 6);
        const turned = edge.map(([x, y]) => Math.atan2(y!, x!));
        for (let i = 1; i < turned.length; i++) {
          const step = turned[i]! - turned[i - 1]!;
          expect(Math.atan2(Math.sin(step), Math.cos(step))).toBeGreaterThan(0);
        }
      }
    }
  });

  it('hides the bands that cannot be seen, and only those', () => {
    const t = start(false);
    const hidden = new Set<number>();
    for (let ms = 100; ms < m.WORMHOLE_END_MS; ms += 100) {
      t.scene.update(0, 100);
      const formed = ms >= m.HEART_START_MS + m.HEART_FORM_MS;
      t.ropes.forEach(({ pic }, i) => {
        if (pic.visible) return;
        hidden.add(i);
        const r = pic.scale * 256;
        const faint = pic.alpha < 0.05;
        // Past the furthest corner, or wholly behind the middle of the formed heart.
        const offScreen = r * (1 - 24 / 256) > Math.hypot(640, 360);
        const behindHeart = formed && r * (1 + 24 / 256) < 40;
        expect(faint || offScreen || behindHeart, `band ${i} at ${ms} ms`).toBe(true);
      });
    }
    expect(hidden.size).toBeGreaterThan(0);
  });

  it('fades the little lights out over the dimmed patch behind the caption', () => {
    const t = start(false, { rootHeight: 720, offsetTop: 590, offsetHeight: 45 });
    t.scene.update(0, m.HEART_START_MS + m.HEART_FORM_MS * 0.7 + 1500);
    const sparkles = t.pics.filter((p) => p.key.endsWith('wh-star')).slice(-12);
    // The patch: 0.62 of the width to each side, and 45 * 1.5 + 720 * 0.11 above and below.
    const inPatch = sparkles.filter(
      (s) => Math.hypot((s.x - 640) / 793.6, (s.y - 612.5) / 146.7) < 0.55,
    );
    expect(inPatch.length).toBeGreaterThan(0);
    for (const s of inPatch) expect(s.alpha).toBe(0);
    expect(Math.max(...sparkles.map((s) => s.alpha))).toBeGreaterThan(0.5);
  });
});

describe('WormholeScene sound', () => {
  const swell = [SOUND_CUE_EVENT, 'wormhole-swell'];
  const heart = [SOUND_CUE_EVENT, 'wormhole-heart'];
  const stop = [SOUND_CUE_STOP_EVENT];
  const start = (reduced: boolean) => {
    const t = build(reduced);
    t.scene.init({});
    t.scene.create();
    return t;
  };
  const skipClick = (t: ReturnType<typeof build>): void => {
    const sk = t.els[1] as { addEventListener: { mock: { calls: unknown[][] } } };
    const click = sk.addEventListener.mock.calls.find((c) => c[0] === 'click')?.[1] as (e: unknown) => void;
    click({ detail: 1 });
  };

  it('emits the swell at the start and the heart cue at HEART_START_MS, each once', () => {
    const t = start(false);
    expect(t.sounds.mock.calls).toEqual([swell]);
    t.scene.update(0, m.HEART_START_MS - 1);
    expect(t.sounds.mock.calls).toEqual([swell]);
    t.scene.update(0, 1);
    expect(t.sounds.mock.calls).toEqual([swell, heart]);
    t.scene.update(0, 100);
    t.scene.update(0, 100);
    expect(t.sounds.mock.calls).toEqual([swell, heart]);
  });

  it('the natural end does not stop the sound', () => {
    const t = start(false);
    t.scene.update(0, m.HEART_START_MS);
    t.scene.update(0, m.WORMHOLE_END_MS);
    expect(t.cam.fadeOut).toHaveBeenCalledTimes(1);
    expect(t.sounds.mock.calls).toEqual([swell, heart]);
  });

  it('skip emits the stop event and no cue afterwards', () => {
    const t = start(false);
    skipClick(t);
    expect(t.sounds.mock.calls).toEqual([swell, stop]);
    t.scene.update(0, m.WORMHOLE_END_MS);
    skipClick(t);
    t.change(true);
    expect(t.sounds.mock.calls).toEqual([swell, stop]);
  });

  it('shutdown emits the stop event once and nothing is emitted later', () => {
    const t = start(false);
    t.shutdown();
    t.shutdown();
    t.scene.update(0, m.WORMHOLE_END_MS);
    t.change(true);
    expect(t.sounds.mock.calls).toEqual([swell, stop]);
  });

  it('a restart plays both cues again, once each', () => {
    const t = start(false);
    t.scene.update(0, m.HEART_START_MS);
    t.shutdown();
    t.sounds.mockClear();
    t.scene.init({});
    t.scene.create();
    t.scene.update(0, m.HEART_START_MS);
    expect(t.sounds.mock.calls).toEqual([swell, heart]);
  });

  it('reduced motion plays both cues once, at the start of the hold', () => {
    const t = start(true);
    expect(t.sounds.mock.calls).toEqual([swell, heart]);
    t.scene.update(0, m.HEART_START_MS);
    t.scene.update(0, m.WORMHOLE_REDUCED_HOLD_MS);
    expect(t.sounds.mock.calls).toEqual([swell, heart]);
  });

  it('switching to reduced motion brings the heart cue forward, without repeating it', () => {
    const t = start(false);
    t.scene.update(0, 1000);
    t.change(true);
    expect(t.sounds.mock.calls).toEqual([swell, heart]);
    t.change(false);
    t.scene.update(0, m.HEART_START_MS);
    t.change(true);
    expect(t.sounds.mock.calls).toEqual([swell, heart]);
  });

  it('every cue finishes inside the scene, so the natural end never chops the chord', () => {
    for (const { id } of WORMHOLE_CUES) {
      const atMs = id === 'wormhole-heart' ? m.HEART_START_MS : 0;
      for (const l of wormholeLayers(id, false)) {
        const endMs = atMs + (l.start + l.env.attack + l.env.hold + l.env.release) * 1000;
        expect(endMs, id).toBeLessThanOrEqual(m.WORMHOLE_END_MS + END_FADE_MS);
      }
      for (const l of wormholeLayers(id, true)) {
        const endMs = (l.start + l.env.attack + l.env.hold + l.env.release) * 1000;
        expect(endMs, id).toBeLessThanOrEqual(m.WORMHOLE_REDUCED_HOLD_MS + END_FADE_REDUCED_MS);
      }
    }
  });

  it('says the wormhole glows, since the two have already stepped in', () => {
    expect(m.WORMHOLE_CAPTION).toBe('The wormhole glows, and a heart takes shape.');
  });
});

describe('lazy set-piece failure', () => {
  it('a failed Wormhole chunk calls onDone and never starts the fallback scene', async () => {
    const { lazySceneRunner } = await import('../lazyScenes');
    const started: string[] = [];
    const lazy = lazySceneRunner({
      loaders: { 'setpiece-wormhole': () => Promise.reject(new Error('offline')) },
      add: () => undefined,
      runner: { start: (k) => void started.push(k), stop: () => undefined },
      onError: () => undefined,
      fallbackKey: 'minigame-placeholder' as SceneKeyT,
    });
    const onDone = vi.fn();
    lazy.start('setpiece-wormhole' as SceneKeyT, { onDone });
    await lazy.ensure('setpiece-wormhole' as SceneKeyT);
    await new Promise((r) => setTimeout(r, 0));
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(started).toEqual([]);
  });
});
