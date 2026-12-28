import { describe, expect, it, vi } from 'vitest';
import { SOUND_CUE_EVENT, SOUND_CUE_STOP_EVENT } from '../../../core/audio/cueEvents';
import { WORMHOLE_CUES, wormholeLayers } from '../../../core/audio/wormholeCue';
import { CAPTION_CLEAR } from '../../ui/SoundCaption';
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

/** One shape of a painted picture: its colour, how solid it is, and which spots it covers. */
interface Fill {
  colour: number;
  alpha: number;
  covers: (x: number, y: number) => boolean;
}

/** What a Graphics painted. `left` and `top` are where its (0, 0) sits in the baked texture. */
interface Painting {
  width: number;
  height: number;
  left: number;
  top: number;
  fills: Fill[];
}

/** A picture on screen: the last value given to each setter, and how many transforms it got. */
interface Pic {
  key: string;
  x: number;
  y: number;
  scale: number;
  scaleY: number;
  rotation: number;
  alpha: number;
  visible: boolean;
  moves: number;
  destroyed: boolean;
  depth: number;
  tint: number;
  blend: string;
  originX: number;
  originY: number;
  colours: number[];
  alphas: number[];
}

function fakePic(key: string): Pic & Record<string, unknown> {
  const pic: Pic & Record<string, unknown> = {
    key,
    x: 0,
    y: 0,
    scale: 1,
    scaleY: 1,
    rotation: 0,
    alpha: 1,
    visible: true,
    moves: 0,
    destroyed: false,
    depth: 0,
    tint: 0xffffff,
    blend: 'NORMAL',
    originX: 0,
    originY: 0,
    colours: [],
    alphas: [],
  };
  pic['once'] = () => pic;
  pic['setDepth'] = (d: number) => ((pic.depth = d), pic);
  pic['setTint'] = (c: number) => ((pic.tint = c), pic);
  pic['setBlendMode'] = (b: string) => ((pic.blend = b), pic);
  pic['setDisplayOrigin'] = (x: number, y: number) => ((pic.originX = x), (pic.originY = y), pic);
  pic['setVisible'] = (v: boolean) => ((pic.visible = v), pic);
  pic['setColors'] = (c: number[]) => ((pic.colours = c), pic);
  pic['setAlphas'] = (a: number[]) => ((pic.alphas = a), pic);
  pic['setPosition'] = (x: number, y: number) => ((pic.x = x), (pic.y = y), pic.moves++, pic);
  pic['setScale'] = (x: number, y = x) => ((pic.scale = x), (pic.scaleY = y), pic.moves++, pic);
  pic['setRotation'] = (r: number) => ((pic.rotation = r), pic.moves++, pic);
  pic['setAlpha'] = (a: number) => ((pic.alpha = a), pic.moves++, pic);
  pic['destroy'] = () => void (pic.destroyed = true);
  return pic;
}

function inPolygon(pts: { x: number; y: number }[], x: number, y: number): boolean {
  let inside = false;
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length]!;
    if (a.y <= y !== b.y <= y && x < a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x))
      inside = !inside;
  });
  return inside;
}

/**
 * A Graphics that keeps the shapes it was asked to fill; also a picture, as one that is not baked
 * stays on screen. A fill method missing here fails the scene, rather than going unmeasured.
 */
function fakeGraphics(bake: (key: string, painting: Painting) => void) {
  const g = fakePic('graphics');
  const fills: Fill[] = [];
  let style = { colour: 0, alpha: 1 };
  let path: { x: number; y: number }[] = [];
  let left = 0;
  let top = 0;
  const does = (name: string, f: (...a: number[]) => void): void => {
    g[name] = (...a: number[]) => (f(...a), g);
  };
  does('translateCanvas', (x, y) => ((left = x!), (top = y!)));
  does('fillStyle', (colour, alpha = 1) => (style = { colour: colour!, alpha }));
  does('fillRect', (x, y, w, h) =>
    fills.push({
      ...style,
      covers: (px, py) => px >= x! && px < x! + w! && py >= y! && py < y! + h!,
    }),
  );
  does('fillCircle', (x, y, r) =>
    fills.push({ ...style, covers: (px, py) => Math.hypot(px - x!, py - y!) <= r! }),
  );
  does('beginPath', () => (path = []));
  does('moveTo', (x, y) => path.push({ x: x!, y: y! }));
  does('lineTo', (x, y) => path.push({ x: x!, y: y! }));
  does('fillPath', () => {
    const pts = [...path];
    fills.push({ ...style, covers: (px, py) => inPolygon(pts, px, py) });
  });
  // Outlines and arcs are thin lines here: they cannot brighten a whole picture.
  for (const name of ['lineStyle', 'arc', 'closePath', 'strokePath', 'clear'])
    does(name, () => undefined);
  g['generateTexture'] = (key: string, width: number, height: number) => (
    bake(key, { width, height, left, top, fills }),
    g
  );
  g['destroy'] = vi.fn(() => void (g.destroyed = true));
  return Object.assign(g, { fills });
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
  const textures = new Set<string>();
  const paintings = new Map<string, Painting>();
  const baked: string[] = [];
  const pics: (Pic & Record<string, unknown>)[] = [];
  const pic = (key: string): Pic & Record<string, unknown> => {
    const p = fakePic(key);
    pics.push(p);
    return p;
  };
  const ropes: { pic: Pic; points: { x: number; y: number }[] }[] = [];
  const rects: number[][] = [];
  const rectPics: { pic: Pic; colour: number; fillAlpha: number; w: number; h: number }[] = [];
  const bake = (key: string, painting: Painting): void => {
    textures.add(key);
    baked.push(key);
    paintings.set(key, painting);
  };
  // stillArt destroys one Graphics for each picture; `g` is the first.
  const g = fakeGraphics(bake);
  const graphics = [g];
  let asked = 0;
  const addGraphics = () => {
    if (asked++ === 0) return g;
    const next = fakeGraphics(bake);
    graphics.push(next);
    return next;
  };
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
      rectangle: (x: number, y: number, w: number, h: number, colour = 0, fillAlpha = 1) => {
        const p = fakePic('rectangle');
        Object.assign(p, { x, y });
        rects.push([x, y, w, h]);
        rectPics.push({ pic: p, colour, fillAlpha, w, h });
        return p;
      },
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
    sounds,
    handlers,
    change,
    shutdown: () => [...onShutdown].forEach(([f, c]) => f.call(c)),
    textures,
    baked,
    pics,
    ropes,
    rects,
    rectPics,
    graphics,
    paintings,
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
    expect(t.rects).toEqual([]);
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

type Built = ReturnType<typeof build>;

const channels = (c: number): number[] => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
/** Relative luminance of a colour given as 0 to 255 for each channel. */
const luminance = (rgb: number[]): number =>
  rgb
    .map((v) => v / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i]!, 0);

/** The colour and solidness a painted picture has at one spot of its own. */
function texel(fills: Fill[], x: number, y: number): { rgb: number[]; alpha: number } {
  let rgb = [0, 0, 0];
  let alpha = 0;
  for (const f of fills) {
    if (!f.covers(x, y)) continue;
    rgb = channels(f.colour).map((v, i) => v * f.alpha + rgb[i]! * (1 - f.alpha));
    alpha = f.alpha + alpha * (1 - f.alpha);
  }
  return { rgb: rgb.map((v) => (alpha ? v / alpha : 0)), alpha };
}

/** Lays one spot of one picture, rectangle or Graphics over the colour already there. */
type Layer = { depth: number; over: (under: number[], x: number, y: number) => number[] };

function lay(p: Pic, under: number[], rgb: number[], alpha: number): number[] {
  const tint = channels(p.tint);
  const solid = alpha * p.alpha;
  return under.map((v, i) => {
    const top = (rgb[i]! * tint[i]!) / 255;
    return p.blend === 'ADD' ? Math.min(255, v + top * solid) : top * solid + v * (1 - solid);
  });
}

/** A spot of the screen in a picture's own units, from the point it was placed at. */
function local(p: Pic, x: number, y: number): [number, number] {
  const cos = Math.cos(p.rotation);
  const sin = Math.sin(p.rotation);
  return [
    ((x - p.x) * cos + (y - p.y) * sin) / p.scale,
    ((y - p.y) * cos - (x - p.x) * sin) / p.scaleY,
  ];
}

/** Everything on screen, back to front. */
function layers(t: Built): Layer[] {
  const shown = (p: Pic): boolean => p.visible && !p.destroyed && p.alpha > 0 && p.scale > 0;
  const out: Layer[] = [];
  for (const p of t.pics) {
    const art = t.paintings.get(p.key)!;
    const rope = t.ropes.find((r) => r.pic === p);
    if (!shown(p)) continue;
    out.push({
      depth: p.depth,
      over: (under, x, y) => {
        if (!rope) {
          const [lx, ly] = local(p, x, y);
          const u = lx + p.originX;
          const v = ly + p.originY;
          if (u < 0 || v < 0 || u >= art.width || v >= art.height) return under;
          const c = texel(art.fills, u - art.left, v - art.top);
          return c.alpha ? lay(p, under, c.rgb, c.alpha) : under;
        }
        // A band is a ring: the picture's height lies across it, one colour and alpha a point.
        const radius = Math.hypot(rope.points[0]!.x, rope.points[0]!.y);
        const v = (Math.hypot(x - p.x, y - p.y) / p.scale) - radius + art.height / 2;
        if (v < 0 || v >= art.height) return under;
        const c = texel(art.fills, art.width / 2 - art.left, v - art.top);
        if (!c.alpha) return under;
        const [lx, ly] = local(p, x, y);
        const angle = Math.atan2(ly, lx);
        const gap = (q: { x: number; y: number }): number =>
          1 - Math.cos(angle - Math.atan2(q.y, q.x));
        const near = rope.points.reduce(
          (best, q, i) => (gap(q) < gap(rope.points[best]!) ? i : best),
          0,
        );
        const colour = channels(p.colours[near] ?? 0xffffff);
        const rgb = c.rgb.map((n, i) => (n * colour[i]!) / 255);
        return lay(p, under, rgb, c.alpha * (p.alphas[near] ?? 1));
      },
    });
  }
  for (const r of t.rectPics) {
    if (!shown(r.pic)) continue;
    out.push({
      depth: r.pic.depth,
      over: (under, x, y) => {
        const [lx, ly] = local(r.pic, x, y);
        return Math.abs(lx) <= r.w / 2 && Math.abs(ly) <= r.h / 2
          ? lay(r.pic, under, channels(r.colour), r.fillAlpha)
          : under;
      },
    });
  }
  // A Graphics that was never baked and destroyed draws itself.
  for (const g of t.graphics) {
    if (!shown(g)) continue;
    out.push({
      depth: g.depth,
      over: (under, x, y) => {
        const c = texel(g.fills, ...local(g, x, y));
        return c.alpha ? lay(g, under, c.rgb, c.alpha) : under;
      },
    });
  }
  return out.sort((a, b) => a.depth - b.depth);
}

/** A grid over the whole 1280x720 picture, out to its corners. */
const SPOTS = Array.from({ length: 17 * 9 }, (_v, i) => ({
  x: 1 + (i % 17) * (1278 / 16),
  y: 1 + Math.floor(i / 17) * (718 / 8),
}));

/** How bright the drawn picture is at each spot, darkest first. */
function brightness(t: Built): number[] {
  const sky = channels(t.cam.setBackgroundColor.mock.calls.at(-1)?.[0] as number);
  const stack = layers(t);
  return SPOTS.map(({ x, y }) =>
    luminance(stack.reduce((under, layer) => layer.over(under, x, y), sky)),
  ).sort((a, b) => a - b);
}

describe('WormholeScene never covers the picture (T-2091)', () => {
  // Luminance, 0 to 1. The bare sky is 0.0026; today the darkest spot peaks at 0.0028 and the
  // middle one at 0.0066. A warm white cover at 2% over everything is past the first limit.
  const DARKEST_MAX = 0.004;
  const MEDIAN_MAX = 0.02;
  const STEP_MS = 50;

  it.each([
    ['full motion', false, undefined, m.WORMHOLE_END_MS],
    ['reduced motion', true, undefined, m.WORMHOLE_REDUCED_HOLD_MS],
    ['reduced motion switched on in the tunnel', false, 1000, m.WORMHOLE_REDUCED_HOLD_MS + 1000],
    ['reduced motion switched on after the heart forms', false, 6100, 6500],
  ])('%s: most of the picture stays dark, start to end', (_name, reduced, switchAt, endMs) => {
    const t = build(reduced);
    t.scene.init({});
    t.scene.create();
    let brightest = 0;
    for (let ms = 0; ms <= endMs + 500; ms += STEP_MS) {
      if (ms > 0) t.scene.update(0, STEP_MS);
      if (ms === switchAt) t.change(true);
      const spots = brightness(t);
      brightest = Math.max(brightest, spots.at(-1)!);
      // A cover over everything lifts even the darkest spot; a near-full one lifts the middle one.
      expect(spots[0], `darkest spot at ${ms} ms`).toBeLessThan(DARKEST_MAX);
      expect(spots[spots.length >> 1], `middle spot at ${ms} ms`).toBeLessThan(MEDIAN_MAX);
    }
    // The measure does see the pictures: somewhere in the run a spot is bright.
    expect(brightest).toBeGreaterThan(0.1);
    // No bright full-screen rectangle waiting to be shown, even while it is see-through.
    for (const r of t.rectPics) {
      if (r.w < 1280 || r.h < 720) continue;
      expect(luminance(channels(r.colour)), 'full-screen rectangle').toBeLessThan(DARKEST_MAX);
    }
    // The end fades to black, never to a bright colour.
    expect(t.cam.fadeOut).toHaveBeenCalledOnce();
    expect(t.cam.fadeOut.mock.calls[0]?.slice(1)).toEqual([0, 0, 0]);
    // The page gets the caption and Skip only, neither with a backing that could fill the screen.
    expect(t.els).toHaveLength(2);
    for (const el of t.els)
      expect(Object.keys(el['style'] as object).join()).not.toMatch(
        /background|filter|boxShadow|mixBlend|cssText/i,
      );
  });
});

/** A stage as Chrome lays it out, in CSS pixels. */
interface Page {
  width: number;
  height: number;
  /** The story caption's top and height. */
  story: [top: number, height: number];
  /** Where a centred one-line sound caption ends. */
  line: number;
  /** The Privacy link, fixed at the bottom right of the window. */
  link?: { left: number; top: number; bottom: number };
}

const linkAt = (width: number, height: number) => ({
  left: width - 91,
  top: height - 52,
  bottom: height - 8,
});
/** The long swell caption on one line at 16px. */
const LONGEST_WIDTH = 261;
const SMALL_MAX: Page = {
  width: 480,
  height: 270,
  story: [73, 165],
  line: 69,
  link: linkAt(480, 270),
};
const BIG_NORMAL: Page = {
  width: 1280,
  height: 720,
  story: [598, 36],
  line: 39,
  link: linkAt(1280, 720),
};

describe('WormholeScene sound caption place (T-2055)', () => {
  type El = Record<string, unknown> & { tag: string; className: string; textContent?: string };

  /** A built scene whose page measures as `page` says; `show` changes it, as a resize does. */
  function onPage(first: Page, reduced = false) {
    let page = first;
    const t = build(reduced);
    const root = uiRoot.el as Record<string, unknown>;
    Object.defineProperties(root, {
      clientWidth: { get: () => page.width, configurable: true },
      clientHeight: { get: () => page.height, configurable: true },
    });
    root['getBoundingClientRect'] = () => ({
      left: 0,
      top: 0,
      right: page.width,
      bottom: page.height,
      width: page.width,
      height: page.height,
    });
    const doc = document as unknown as Record<string, unknown>;
    doc['getElementById'] = (id: string) =>
      id === 'privacy-link' && page.link ? { getBoundingClientRect: () => page.link } : null;
    const make = doc['createElement'] as () => El;
    doc['createElement'] = (tag: string) => {
      const el = make();
      el.tag = tag;
      const probe = (): boolean => el.className === 'wormhole-caption-probe';
      Object.defineProperties(el, {
        offsetTop: { get: () => (probe() ? 0 : page.story[0]) },
        offsetHeight: { get: () => (probe() ? page.line : page.story[1]) },
        offsetWidth: { get: () => (probe() ? LONGEST_WIDTH : page.width) },
      });
      return el;
    };
    const all = t.els as El[];
    const live = (): El[] => all.filter((e) => !e['removed']);
    return {
      ...t,
      show: (next: Page): void => void (page = next),
      rules: (): string[] =>
        live()
          .filter((e) => e.tag === 'style')
          .map((e) => e.textContent ?? ''),
      probes: (): El[] => live().filter((e) => e.className === 'wormhole-caption-probe'),
      all,
      start(): void {
        t.scene.init({});
        t.scene.create();
      },
    };
  }

  it.each([
    ['full motion', false],
    ['reduced motion', true],
  ])('%s: at 480x270 with the largest text it goes to the bottom', (_name, reduced) => {
    const t = onPage(SMALL_MAX, reduced);
    t.start();
    expect(t.rules()).toHaveLength(1);
    const rule = t.rules()[0]!;
    expect(rule.startsWith('.ui-root > .sound-caption{')).toBe(true);
    for (const part of [
      'top:auto !important',
      'bottom:4px !important',
      'left:calc(50% - 0px) !important',
      'transform:translateX(-50%) !important',
      'font-size:16px !important',
      'white-space:nowrap !important',
    ])
      expect(rule).toContain(part);
    // Under the story caption: 4px up, and the line is 16px * 1.2 with 2px above and below.
    expect(270 - 4 - (16 * 1.2 + 4)).toBeGreaterThanOrEqual(73 + 165);
  });

  it.each([
    ['1280x720 with normal text', BIG_NORMAL],
    // The heart starts some 74px down here: the centred line ends above it.
    [
      '640x360 with the largest text',
      { width: 640, height: 360, story: [207, 110], line: 69, link: linkAt(640, 360) },
    ],
    // 12px under the story words, or 11px letters beside the link: too little even for a small line.
    ['no room under the story caption', { ...SMALL_MAX, story: [73, 185] }],
    ['no room beside the Privacy link', { ...SMALL_MAX, width: 280, link: linkAt(280, 270) }],
  ] as [string, Page][])('it stays centred: %s', (_name, page) => {
    const t = onPage(page);
    t.start();
    t.scene.update(0, m.HEART_START_MS + m.HEART_FORM_MS);
    expect(t.rules()).toEqual([]);
  });

  // Very small stages with the largest text, as Chrome measured them (T-2094). The story words
  // start above the stage, or near its top, and end 12% above its bottom.
  it.each([
    [
      '320x180: smaller letters beside the link',
      // The centred line ends above the heart here, but lies across the story words.
      { width: 320, height: 180, story: [-62, 220], line: 61, link: linkAt(320, 180) },
      { font: 14, bottom: 2, shift: 47 },
    ],
    [
      '384x216',
      { width: 384, height: 216, story: [25, 165], line: 69, link: linkAt(384, 216) },
      { font: 16, bottom: 3, shift: 30 },
    ],
    [
      '400x225',
      { width: 400, height: 225, story: [33, 165], line: 69, link: linkAt(400, 225) },
      { font: 16, bottom: 4, shift: 22 },
    ],
    [
      'a 340x270 window',
      // Its stage is 191 tall, 39 down the window.
      { width: 340, height: 191, story: [-52, 220], line: 61, link: linkAt(340, 231) },
      { font: 15, bottom: 2, shift: 44 },
    ],
  ] as [string, Page, { font: number; bottom: number; shift: number }][])(
    'goes under the story words in a very small stage: %s',
    (_name, page, want) => {
      const t = onPage(page);
      t.start();
      t.scene.update(0, m.HEART_START_MS + m.HEART_FORM_MS);
      expect(t.rules()).toHaveLength(1);
      const rule = t.rules()[0]!;
      for (const part of [
        `font-size:${want.font}px !important`,
        `bottom:${want.bottom}px !important`,
        `left:calc(50% - ${want.shift}px) !important`,
        'padding:1px 4px !important',
        'white-space:nowrap !important',
      ])
        expect(rule).toContain(part);
      // The line is under the story words, inside the stage and left of the Privacy link.
      const tall = want.font * 1.2 + 2;
      const wide = ((LONGEST_WIDTH - 16) * want.font) / 16 + 8;
      const left = page.width / 2 - want.shift - wide / 2;
      expect(page.height - want.bottom - tall).toBeGreaterThanOrEqual(page.story[0] + page.story[1]);
      expect(left).toBeGreaterThanOrEqual(0);
      expect(left + wide).toBeLessThanOrEqual(page.link!.left);
      t.shutdown();
      expect(t.rules()).toEqual([]);
      expect(t.probes()).toEqual([]);
    },
  );

  it('moves left of the Privacy link where a line in the middle would meet it', () => {
    const t = onPage({ ...SMALL_MAX, width: 420, link: linkAt(420, 270) });
    t.start();
    // The link takes 91px and a 4px gap: 261 / 2 + 95 - 420 / 2, rounded up.
    expect(t.rules()[0]).toContain('left:calc(50% - 16px) !important');
  });

  it('stays in the middle when the Privacy link is below the stage', () => {
    const t = onPage({ ...SMALL_MAX, width: 420, link: { left: 300, top: 320, bottom: 364 } });
    t.start();
    expect(t.rules()[0]).toContain('left:calc(50% - 0px) !important');
  });

  it.each([
    ['full motion', false],
    ['reduced motion', true],
  ])('%s: follows a resize or a new text size while the scene runs', (_name, reduced) => {
    const t = onPage(BIG_NORMAL, reduced);
    t.start();
    expect(t.rules()).toEqual([]);
    for (let round = 0; round < 2; round++) {
      t.show(SMALL_MAX);
      t.scene.update(0, 16);
      expect(t.rules()).toHaveLength(1);
      t.show(BIG_NORMAL);
      t.scene.update(0, 16);
      expect(t.rules()).toEqual([]);
    }
  });

  it('takes its rule and measuring box back on shutdown, across two restarts', () => {
    const t = onPage(SMALL_MAX);
    for (let round = 0; round < 2; round++) {
      t.start();
      t.scene.update(0, 100);
      expect(t.rules()).toHaveLength(1);
      expect(t.probes()).toHaveLength(1);
      t.shutdown();
      expect(t.rules()).toEqual([]);
      expect(t.probes()).toEqual([]);
    }
    for (const el of t.all) expect(el['removed'], el.tag).toBe(1);
  });

  it('measures with a hidden box that holds the longest caption of the scene', () => {
    const t = onPage(SMALL_MAX);
    t.start();
    const probe = t.probes()[0]!;
    const longest = [...WORMHOLE_CUES].sort((a, b) => b.caption.length - a.caption.length)[0]!;
    expect(probe.textContent).toBe(longest.caption);
    expect(probe['setAttribute']).toHaveBeenCalledWith('aria-hidden', 'true');
    expect(probe['style']).toMatchObject({
      visibility: 'hidden',
      pointerEvents: 'none',
      // Where SoundCaption's own centred line ends.
      minHeight: `calc(${CAPTION_CLEAR} - 0.25rem)`,
      fontSize: '16px',
      whiteSpace: 'nowrap',
    });
  });
});

describe('WormholeScene very small stages (T-2097)', () => {
  type El = Record<string, unknown> & { tag: string; className: string; style: Style };
  type Style = Record<string, string | undefined>;

  /** A stage whose story words wrap as their letters and side room say, in CSS pixels. */
  interface Stage {
    width: number;
    height: number;
    /** The letters uiFont(2) gives the story words. */
    letters: number;
    /** The side of the square Skip button, 12px in from the top left. */
    skip: number;
    /** How far in from the right edge the Privacy link starts. */
    link: number;
    /** Where a centred sound caption ends, and how wide it is. */
    line: number;
    centred: number;
    /** How far the window's right edge is past the stage's. */
    beyond?: number;
  }

  const stage = (width: number, height: number, largest = true): Stage =>
    largest
      ? { width, height, letters: 48, skip: 66, link: 91, line: 69, centred: width }
      : {
          width,
          height,
          letters: 24,
          skip: 44,
          link: 61,
          line: width < 480 ? 34 : 39,
          centred: 210,
        };

  /** The words on one line at 24px, as Chrome measured them. */
  const WORDS_AT_24 = 487;
  /** The long swell caption on one line at 16px, with 8px each side. */
  const PROBE = 261;

  function onStage(first: Stage) {
    let page = first;
    const t = build(false);
    const root = uiRoot.el as Record<string, unknown>;
    Object.defineProperties(root, {
      clientWidth: { get: () => page.width },
      clientHeight: { get: () => page.height },
    });
    root['getBoundingClientRect'] = () => ({
      left: 0,
      top: 0,
      right: page.width,
      bottom: page.height,
    });
    const link = () => ({
      ...linkAt(page.width, page.height),
      left: page.width + (page.beyond ?? 0) - page.link,
      right: page.width + (page.beyond ?? 0) - 8,
    });
    const doc = document as unknown as Record<string, unknown>;
    doc['getElementById'] = () => ({ getBoundingClientRect: link });
    let story: El | undefined;
    /** The story words as laid out: letters, line boxes and top, from their inline style. */
    const words = () => {
      const style = story!.style;
      const set = style['fontSize'] ?? '';
      // A fitted size is min(the player's size, so many px).
      const capped = /(\d+)px\)$/.exec(set);
      const font = capped ? Math.min(Number(capped[1]), page.letters) : page.letters;
      const room = page.width - parseFloat(style['right'] || '0');
      const count = Math.ceil((WORDS_AT_24 * font) / 24 / room);
      const tall = count * font * 1.15;
      const top =
        style['bottom'] === 'auto' ? parseFloat(style['top']!) : page.height * 0.88 - tall;
      // Two lines break as Chrome broke them: the second is the shorter one.
      const first = ((room >= (289 * font) / 24 ? 289 : 271) * font) / 24;
      const lines = Array.from({ length: count }, (_v, i) => {
        const even = Math.min(room, (WORDS_AT_24 * font) / 24 / count);
        const wide = count !== 2 ? even : i === 0 ? first : (480 * font) / 24 - first;
        return {
          left: (room - wide) / 2,
          right: (room + wide) / 2,
          top: top + (i * tall) / count,
          bottom: top + ((i + 1) * tall) / count,
          height: tall / count,
        };
      });
      return { font, top, tall, right: room, lines };
    };
    doc['createRange'] = () => ({
      selectNodeContents: vi.fn(),
      getClientRects: () => words().lines,
    });
    const make = doc['createElement'] as () => El;
    doc['createElement'] = (tag: string) => {
      const el = make();
      el.tag = tag;
      const is = (name: string): boolean => el.className === name;
      const read = (): { top: number; height: number; width: number } => {
        if (is('wormhole-caption-probe')) return { top: 0, height: page.line, width: PROBE };
        if (is('wormhole-centred-probe')) return { top: 0, height: 0, width: page.centred };
        if (el.tag === 'button') return { top: 12, height: page.skip, width: page.skip };
        const w = words();
        return { top: Math.round(w.top), height: Math.round(w.tall), width: page.width };
      };
      Object.defineProperties(el, {
        offsetLeft: { get: () => 12 },
        offsetTop: { get: () => read().top },
        offsetHeight: { get: () => read().height },
        offsetWidth: { get: () => read().width },
      });
      if (tag === 'div' && !story) story = el;
      return el;
    };
    const all = t.els as El[];
    return {
      ...t,
      link,
      words,
      style: (): Style => story!.style,
      story: (): El => story!,
      live: (name: string): El[] => all.filter((e) => e.className === name && !e['removed']),
      show: (next: Stage): void => void (page = next),
      rule: (): string | undefined =>
        all.find((e) => e.tag === 'style' && !e['removed'])?.['textContent'] as string | undefined,
      start(): void {
        // The first box a new scene makes is its story words.
        story = undefined;
        t.scene.init({});
        t.scene.create();
        t.scene.update(0, m.HEART_START_MS + m.HEART_FORM_MS);
      },
    };
  }

  const px = (rule: string, name: string): number =>
    Number(new RegExp(`[{;]${name}:(?:calc\\(50% - )?([\\d.]+)px`).exec(rule)![1]);

  /** The words are under Skip and Menu, clear of the link, with the sound caption below them. */
  function expectAllReadable(t: ReturnType<typeof onStage>, page: Stage): void {
    const w = t.words();
    expect(w.font).toBeGreaterThanOrEqual(12);
    // Menu's box ends 4px under Skip's with the largest text.
    expect(w.top).toBeGreaterThanOrEqual(12 + page.skip + 4);
    for (const line of w.lines) {
      const link = t.link();
      expect(line.right > link.left && line.bottom > link.top).toBe(false);
    }
    const rule = t.rule()!;
    const rows = rule.includes('white-space:normal') ? 2 : 1;
    const tall = rows * px(rule, 'font-size') * 1.2 + 2;
    expect(page.height - px(rule, 'bottom') - tall).toBeGreaterThanOrEqual(w.top + w.tall);
  }

  it.each([
    [320, 180],
    [400, 225],
    [280, 158],
    [300, 169],
  ])('%ix%i with the largest text: every story word can be read', (width, height) => {
    const page = stage(width, height);
    const t = onStage(page);
    t.start();
    expectAllReadable(t, page);
  });

  it('300x169 with the largest text: the sound caption has its smallest letters, 12px', () => {
    const t = onStage(stage(300, 169));
    t.start();
    const rule = t.rule()!;
    expect(rule).toContain('font-size:12px !important');
    expect(rule).toContain('white-space:nowrap !important');
    // The line, 12px letters with 4px sides, ends left of the Privacy link.
    const wide = ((PROBE - 16) * 12) / 16 + 8;
    expect(300 / 2 - px(rule, 'left') + wide / 2).toBeLessThanOrEqual(t.link().left);
  });

  it('280x158 with the largest text: the sound caption takes two 12px lines left of the link', () => {
    const t = onStage(stage(280, 158));
    t.start();
    const rule = t.rule()!;
    expect(rule).toContain('font-size:12px !important');
    expect(rule).toContain('white-space:normal !important');
    const wide = px(rule, 'max-width');
    // Two lines hold it, and it stays inside the stage and left of the link.
    expect(wide).toBeGreaterThanOrEqual(((PROBE - 16) * 12) / 16 / 2 + 8);
    expect(280 / 2 - px(rule, 'left') + wide / 2).toBeLessThanOrEqual(t.link().left);
    expect(280 / 2 - px(rule, 'left') - wide / 2).toBeGreaterThanOrEqual(0);
  });

  it('320x180 with normal text: the sound caption leaves Skip alone, the words stay put', () => {
    const t = onStage(stage(320, 180, false));
    t.start();
    expect(t.rule()).toContain('bottom:');
    expect(t.style()['bottom']).toBe('12%');
    expect(t.style()['fontSize']).toContain('--ui-scale');
  });

  it('280x158 with normal text: the words move out from under the Privacy link', () => {
    const page = stage(280, 158, false);
    const t = onStage(page);
    t.start();
    for (const line of t.words().lines) {
      expect(line.right > t.link().left && line.bottom > t.link().top + line.height / 4).toBe(
        false,
      );
    }
  });

  it.each([
    [480, 270, true],
    [640, 360, true],
    [400, 225, false],
    [1280, 720, false],
  ])('%ix%i (largest text %s): the words are as they were', (width, height, largest) => {
    const t = onStage(stage(width, height, largest));
    t.start();
    expect(t.style()).toMatchObject({ bottom: '12%', left: '0', right: '0' });
    expect(t.style()['fontSize']).toContain('--ui-scale');
  });

  it('refits after a resize, then leaves the words alone', () => {
    const big = stage(1280, 720);
    const t = onStage(big);
    t.start();
    const usual = { ...t.style() };
    for (let round = 0; round < 2; round++) {
      t.show(stage(320, 180));
      t.scene.update(0, 16);
      expectAllReadable(t, stage(320, 180));
      let writes = 0;
      const set = t.style();
      const font = set['fontSize'];
      Object.defineProperty(set, 'fontSize', {
        configurable: true,
        enumerable: true,
        get: () => font,
        set: () => void writes++,
      });
      for (let frame = 0; frame < 3; frame++) t.scene.update(0, 16);
      expect(writes).toBe(0);
      Object.defineProperty(set, 'fontSize', {
        configurable: true,
        enumerable: true,
        writable: true,
        value: font,
      });
      t.show(big);
      t.scene.update(0, 16);
      expect(t.style()).toMatchObject(usual);
    }
    t.shutdown();
    expect(t.rule()).toBeUndefined();
  });

  it('refits after a new text size alone, and back', () => {
    const normal = stage(320, 180, false);
    const largest = stage(320, 180);
    const t = onStage(normal);
    t.start();
    const usual = { ...t.style() };
    t.show(largest);
    t.scene.update(0, 16);
    expectAllReadable(t, largest);
    t.show(normal);
    t.scene.update(0, 16);
    expect(t.style()).toMatchObject(usual);
  });

  it('refits when the window width alone moves the Privacy link, and back', () => {
    // A window wider than the stage: the link starts past the stage's right edge.
    const wide = { ...stage(320, 180), beyond: 100 };
    const narrow = stage(320, 180);
    const t = onStage(wide);
    t.start();
    const usual = { ...t.style() };
    t.show(narrow);
    t.scene.update(0, 16);
    expectAllReadable(t, narrow);
    t.show(wide);
    t.scene.update(0, 16);
    expect(t.style()).toMatchObject(usual);
  });

  it('leaves no probe, rule or words behind on shutdown, across two restarts', () => {
    const t = onStage(stage(320, 180, false));
    for (let round = 0; round < 2; round++) {
      t.start();
      expect(t.live('wormhole-caption-probe')).toHaveLength(1);
      expect(t.live('wormhole-centred-probe')).toHaveLength(1);
      expect(t.rule()).toBeDefined();
      const words = t.story();
      t.shutdown();
      expect(t.live('wormhole-caption-probe')).toEqual([]);
      expect(t.live('wormhole-centred-probe')).toEqual([]);
      expect(t.rule()).toBeUndefined();
      expect(words['removed']).toBe(1);
    }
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
