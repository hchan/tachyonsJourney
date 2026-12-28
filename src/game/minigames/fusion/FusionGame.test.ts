import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit } from '../../../story/types';

vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());
vi.mock('../castGlyph', async (importOriginal) => {
  const real = await importOriginal<typeof import('../castGlyph')>();
  return { ...real, drawCastGlyph: vi.fn(real.drawCastGlyph) };
});

interface Actor {
  start: { x: number; y: number };
  tap: () => void;
  destroyed: boolean;
}
const actorsMade: Actor[] = [];
vi.mock('../../actors/Hydrogen', () => ({
  Hydrogen: class {
    destroyed = false;
    constructor(
      _s: unknown,
      start: { x: number; y: number },
      _b: unknown,
      _t: unknown,
      _m: unknown,
      _r: unknown,
      onTap: () => void,
    ) {
      actorsMade.push(Object.assign(this, { start, tap: onTap }));
    }
    position = { x: 100, y: 200 };
    launch(): void {}
    reset(): void {}
    setHidden(): void {}
    syncOrbit(): void {}
    destroy(): void {
      this.destroyed = true;
    }
  },
}));

const { MiniGameScene } = await import('../MiniGameScene');
const { createSceneHarness } = await import('../testing/sceneHarness');
const { CAST_GLYPHS, drawCastGlyph } = await import('../castGlyph');
const { FusionGame, FUSION_SCENE_KEY } = await import('./FusionGame');

const init: MiniGameInit = {
  chapterId: 'ch02-lost-and-alone',
  spec: {
    id: 'fusion',
    family: 'tap-sync',
    mission: 'm',
    howToPlay: 'Tap both',
    hint: 'Harry first',
  },
  difficulty: 'normal',
  reducedMotion: false,
  seed: 1,
};

let h: ReturnType<typeof createSceneHarness<InstanceType<typeof FusionGame>>>;
/** Sets the fake scene clock (the harness's plain `time.now`). */
function setNow(t: number): void {
  h.scene.time.now = t;
}

function start(): void {
  actorsMade.length = 0;
  h = createSceneHarness(FusionGame, { init });
  setNow(0);
  h.create();
}

/** Taps both, then fires the reveal timer. Harry-first by `gap` ms; gap 500 fuses, 0 misses. */
function attempt(gap: number): void {
  const [harry, helen] = actorsMade as [Actor, Actor];
  const before = h.timers.length;
  setNow(0);
  harry.tap();
  setNow(gap);
  helen.tap();
  const reveal = h.timers[before]?.config as [number, () => void];
  reveal?.[1]();
}

/** A miss that reaches the panel: the first miss in an attempt is free, the second counts. */
function miss(): void {
  attempt(0);
  attempt(0);
}

function message(): string | undefined {
  return (h.scene as unknown as { msg: { textContent: string } | null }).msg?.textContent;
}

afterEach(() => h.restore());

describe('FusionGame on MiniGameScene', () => {
  it('is a MiniGameScene and keeps its scene key', () => {
    start();
    expect(h.scene).toBeInstanceOf(MiniGameScene);
    expect(FUSION_SCENE_KEY).toBe('minigame-fusion');
  });

  it('a miss shows the hint and Retry, and Skip only after two misses', () => {
    start();
    miss();
    expect(message()).toBe('Harry got there last. Tap him a little earlier!');
    expect(h.panelButton('Try again')).toBeDefined();
    expect(h.panelButton('Skip for now')?.hidden).toBe(true);
    h.click(h.panelButton('Try again'));
    miss();
    expect(h.panelButton('Skip for now')?.hidden).toBe(false);
    h.click(h.panelButton('Skip for now'));
    expect(h.results).toEqual([
      { chapterId: init.chapterId, miniGameId: 'fusion', outcome: 'skipped', failedAttempts: 2 },
    ]);
  });

  it('the first miss re-aims with the hint and no panel; the second calls missed(); retry resets it', () => {
    start();
    attempt(0);
    expect(message()).toBe('Harry got there last. Tap him a little earlier!');
    expect(h.panelButton('Try again')).toBeUndefined();
    expect(h.results).toHaveLength(0);
    const st = (): { status: string } =>
      (h.scene as unknown as { state: { status: string } }).state;
    expect(st().status).toBe('aiming');
    attempt(0);
    expect(st().status).toBe('missed');
    expect(h.panelButton('Try again')).toBeDefined();
    h.click(h.panelButton('Try again'));
    attempt(0);
    expect(st().status).toBe('aiming');
  });

  it('a win reports once, with a success cue', () => {
    start();
    attempt(500);
    attempt(500);
    (h.timers[0]?.config as [number, () => void])[1](); // a stray extra reveal
    h.click(h.panelButton('Try again'));
    expect(h.results).toHaveLength(1);
    expect(h.results[0]?.outcome).toBe('won');
    expect(h.finishEvents).toHaveLength(1);
    expect(h.cues).toEqual(['success']);
  });

  it('the first join shows the between-rounds line and plays on; the second wins', () => {
    start();
    attempt(500);
    expect(message()).toContain('A few more joins after this one make helium.');
    expect(h.results).toHaveLength(0);
    expect(h.cues).toEqual([]);
    attempt(500);
    expect(h.results).toHaveLength(1);
    expect(h.results[0]?.outcome).toBe('won');
  });

  it('a miss in round 2 keeps one join and offers retry', () => {
    start();
    attempt(500);
    miss();
    const st = (h.scene as unknown as { state: { joins: number; status: string } }).state;
    expect(st.status).toBe('missed');
    expect(st.joins).toBe(1);
    expect(h.panelButton('Try again')).toBeDefined();
  });

  it('a skip after two misses, with a reveal still pending, reports once and does not throw', () => {
    start();
    miss();
    h.click(h.panelButton('Try again'));
    miss();
    h.click(h.panelButton('Try again'));
    const before = h.timers.length;
    setNow(0);
    actorsMade[0]?.tap();
    setNow(500);
    actorsMade[1]?.tap();
    const reveal = h.timers[before]?.config as [number, () => void];
    h.click(h.panelButton('Skip for now'));
    expect(() => reveal[1]()).not.toThrow();
    expect(h.results).toHaveLength(1);
    expect(h.results[0]?.outcome).toBe('skipped');
  });

  it('shutdown between the second tap and the reveal reports nothing and does not throw', () => {
    start();
    const before = h.timers.length;
    setNow(0);
    actorsMade[0]?.tap();
    setNow(500);
    actorsMade[1]?.tap();
    const reveal = h.timers[before]?.config as [number, () => void];
    h.shutdown();
    expect(() => reveal[1]()).not.toThrow();
    expect(h.results).toHaveLength(0);
  });

  it('shutdown leaves no DOM, listeners, timers or tweens, and is safe to repeat', () => {
    for (let i = 0; i < 3; i++) {
      start();
      attempt(500);
      h.shutdown();
      expect(h.liveDomNodes()).toBe(0);
      expect(h.windowListeners()).toBe(0);
      expect(h.sceneListeners()).toBe(0);
      expect(h.timers.every((t) => t.removed)).toBe(true);
      expect(h.tweens.length).toBeGreaterThan(0);
      expect(h.tweens.every((t) => t.removed)).toBe(true);
      expect(actorsMade.every((a) => a.destroyed)).toBe(true);
      h.restore();
    }
  });
});

describe('FusionGame round 2 look', () => {
  it('round 2 names heavy hydrogen and a new hydrogen, and a retry keeps the names', () => {
    start();
    expect(h.panelButton('Launch Harry')).toBeDefined();
    attempt(500);
    expect(h.panelButton('Launch heavy hydrogen')).toBeDefined();
    expect(h.panelButton('Launch new hydrogen')).toBeDefined();
    miss(); // a round 2 miss
    h.click(h.panelButton('Try again'));
    expect(h.panelButton('Launch heavy hydrogen')).toBeDefined();
  });
});

describe('FusionGame Try it easier', () => {
  it('widens the fuse window after the child chooses it', () => {
    start();
    miss();
    const st = (): { difficulty: string } =>
      (h.scene as unknown as { state: { difficulty: string } }).state;
    expect(st().difficulty).toBe('normal');
    h.click(h.panelButton('Try it easier'));
    expect(st().difficulty).toBe('gentle');
  });
});

describe('FusionGame live reduced motion', () => {
  it('snaps running sparks when reduced motion turns on, and OFF restarts nothing', async () => {
    const { FakeEmitter } = await import('../testing/sceneHarness');
    start();
    const bus = new FakeEmitter();
    (h.scene as unknown as { registry: Record<string, unknown> }).registry.events = bus;
    h.shutdown();
    h.create();
    const priv = h.scene as unknown as { burst(): void; sparks: unknown[] };
    priv.burst();
    const made = priv.sparks.length;
    expect(made).toBe(14);
    expect(h.tweens).toHaveLength(made);
    bus.emit('changedata-reducedMotion', undefined, true);
    expect(priv.sparks).toHaveLength(0);
    expect(h.killedTweenTargets).toHaveLength(made);
    bus.emit('changedata-reducedMotion', undefined, false);
    expect(h.tweens).toHaveLength(made);
    h.restore();
  });
});

describe('FusionGame reduced-motion listener across restart', () => {
  it('leaves exactly one registry listener after shutdown, init and create again', async () => {
    const { FakeEmitter } = await import('../testing/sceneHarness');
    h = createSceneHarness(FusionGame, { init });
    const bus = new FakeEmitter();
    (h.scene as unknown as { registry: Record<string, unknown> }).registry.events = bus;
    h.create();
    expect(bus.listenerCount()).toBe(1);
    h.shutdown();
    expect(bus.listenerCount()).toBe(0);
    h.create();
    expect(bus.listenerCount()).toBe(1);
  });
});

describe('FusionGame on-screen launch buttons', () => {
  const status = (): string => (h.scene as unknown as { state: { status: string } }).state.status;

  it('has Launch Harry and Launch Helen buttons that launch both atoms', () => {
    start();
    const harry = h.panelButton('Launch Harry');
    const helen = h.panelButton('Launch Helen');
    expect(harry).toBeDefined();
    expect(helen).toBeDefined();
    expect(status()).toBe('aiming');
    setNow(0);
    h.click(harry);
    setNow(500);
    h.click(helen);
    expect((h.scene as unknown as { state: { joins: number } }).state.joins).toBe(1);
  });

  it('starts focus on Launch Harry and sizes the buttons with HIT_CSS', async () => {
    const { HIT_CSS, uiFont } = await import('../../../core/uiScale');
    start();
    const harry = h.panelButton('Launch Harry');
    const doc = (globalThis as unknown as { document: { activeElement?: unknown } }).document;
    expect(doc.activeElement).toBe(harry);
    for (const b of [harry, h.panelButton('Launch Helen')]) {
      expect(b?.style.minHeight).toBe(HIT_CSS);
      expect(b?.style.minWidth).toBe(HIT_CSS);
      expect(b?.style.cssText).toContain('pointer-events:auto');
      expect(b?.style.cssText).toContain(`font:${uiFont(1.1)} sans-serif`);
    }
  });

  it('keeps one aria-live region and removes the buttons on shutdown', () => {
    start();
    const live = h.scene as unknown as { msg: { attrs: Record<string, string> } };
    expect(live.msg.attrs['aria-live']).toBe('polite');
    // The buttons sit in a row of their own inside the game's group.
    const root = h.panelButton('Launch Harry')?.parent?.parent;
    expect(root?.all().filter((n) => n.attrs['aria-live'] !== undefined)).toHaveLength(1);
    h.shutdown();
    expect(h.panelButton('Launch Harry')).toBeUndefined();
    expect(h.panelButton('Launch Helen')).toBeUndefined();
  });
});

describe('FusionGame launch buttons across restart and retry', () => {
  it('names each button key in aria-keyshortcuts, and keeps them after a restart', () => {
    start();
    for (let i = 0; i < 2; i++) {
      expect(h.panelButton('Launch Harry')?.attrs['aria-keyshortcuts']).toBe('H');
      expect(h.panelButton('Launch Helen')?.attrs['aria-keyshortcuts']).toBe('L');
      h.shutdown();
      h.create();
    }
  });

  it('has exactly one of each button and one aria-live region after shutdown and create twice', () => {
    start();
    for (let i = 0; i < 2; i++) {
      h.shutdown();
      h.create();
    }
    const all = (): { tag: string; textContent: string; attrs: Record<string, string> }[] =>
      (globalThis as unknown as { document: { body: { all(): never[] } } }).document.body.all();
    expect(all().filter((n) => n.textContent === 'Launch Harry')).toHaveLength(1);
    expect(all().filter((n) => n.textContent === 'Launch Helen')).toHaveLength(1);
    expect(all().filter((n) => n.attrs['aria-live'] !== undefined)).toHaveLength(1);
  });

  it('returns focus to Launch Harry when the attempt is reset', () => {
    start();
    miss();
    const doc = (globalThis as unknown as { document: { activeElement?: unknown } }).document;
    doc.activeElement = h.panelButton('Try again'); // focus moved to the attempt panel
    h.click(h.panelButton('Try again'));
    expect(doc.activeElement).toBe(h.panelButton('Launch Harry'));
  });
});

describe('FusionGame held keys and win line', () => {
  it('a held H or L (repeat) does not launch; a fresh press does', () => {
    start();
    const launches = (): Record<string, number | undefined> =>
      (h.scene as unknown as { state: { launches: Record<string, number | undefined> } }).state
        .launches;
    const kb = (
      h.scene as unknown as { input: { keyboard: { emit: (n: string, e: unknown) => void } } }
    ).input.keyboard;
    kb.emit('keydown-H', { repeat: true });
    kb.emit('keydown-L', { repeat: true });
    expect(launches().harry).toBeUndefined();
    expect(launches().helen).toBeUndefined();
    kb.emit('keydown-H', { repeat: false });
    expect(launches().harry).toBeDefined();
  });

  it('the win text lives in FUSION_LINES, not the scene file', async () => {
    const { FUSION_LINES } = await import('../../../story/miniGameLines');
    const { readFileSync } = await import('node:fs');
    start();
    attempt(500);
    attempt(500);
    expect(message()).toBe(FUSION_LINES.won);
    const src = readFileSync(new URL('./FusionGame.ts', import.meta.url), 'utf8');
    expect(src).not.toContain('Fusion again!');
  });
});

describe('FusionGame launch buttons and the Privacy link', () => {
  type Node = NonNullable<ReturnType<typeof h.panelButton>>;
  type Rect = ReturnType<Node['getBoundingClientRect']>;
  const rect = (left: number, top: number, right: number, bottom: number) => (): Rect =>
    ({ left, top, right, bottom }) as unknown as Rect;
  let watched: unknown[] = [];
  let disconnects = 0;
  let resized: () => void = () => {};
  let frames = new Map<number, () => void>();
  let lastFrame = 0;

  beforeEach(() => {
    watched = [];
    disconnects = 0;
    frames = new Map();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: () => void) {
          resized = cb;
        }
        observe(node: unknown): void {
          watched.push(node);
        }
        disconnect(): void {
          disconnects++;
        }
      },
    );
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
      frames.set(++lastFrame, fn);
      return lastFrame;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
  });
  afterEach(() => vi.unstubAllGlobals());

  const runFrames = (): void => {
    const due = [...frames.values()];
    frames.clear();
    for (const fn of due) fn();
  };
  const scale = (): { emit: (name: string) => void; listenerCount: () => number } =>
    (
      h.scene as unknown as {
        game: { scale: { emit: (name: string) => void; listenerCount: () => number } };
      }
    ).game.scale;
  /** The link as at 640x360 and the largest text. */
  function addLink(): { getBoundingClientRect: () => Rect } {
    const link = { getBoundingClientRect: rect(549, 308, 632, 352) };
    Object.assign(document, {
      getElementById: (id: string) => (id === 'privacy-link' ? link : null),
    });
    return link;
  }
  /** Buttons as measured there: the second one reaches under the link only with its long name. */
  function layOut(): Node {
    const harry = h.panelButton('Launch Harry')!;
    const helen = h.panelButton('Launch Helen')!;
    const row = helen.parent!;
    row.getBoundingClientRect = rect(0, 282, 640, 348);
    harry.getBoundingClientRect = rect(117, 282, 311, 348);
    helen.getBoundingClientRect = () =>
      (helen.textContent === 'Launch new hydrogen'
        ? rect(337, 282, 633, 348)
        : rect(324, 282, 523, 348))();
    return row;
  }

  it('makes room for the link when the round 2 names reach it, during play and after the win', () => {
    start();
    addLink();
    const row = layOut();
    scale().emit('resize');
    runFrames();
    expect(row.style['paddingRight'] ?? '').toBe('');
    expect(row.style['display'] ?? '').toBe('');
    attempt(500); // round 2: the longer names
    expect(row.style['paddingRight']).toBe('91px');
    expect(row.style['display']).toBe('flex');
    attempt(500);
    expect(message()).toContain('Fusion again!');
    expect(row.style['paddingRight']).toBe('91px');
  });

  it('refits a frame after a size change or a scale resize, and stops on shutdown, twice over', () => {
    start();
    const link = addLink();
    h.shutdown();
    for (let i = 0; i < 3; i++) {
      watched = [];
      h.create();
      const harry = h.panelButton('Launch Harry')!;
      const helen = h.panelButton('Launch Helen')!;
      const row = helen.parent!;
      row.getBoundingClientRect = rect(0, 282, 640, 348);
      expect(watched).toEqual([row.parent, link, harry, helen]);
      expect(scale().listenerCount()).toBeGreaterThan(0);
      for (const later of [resized, () => scale().emit('resize')]) {
        helen.getBoundingClientRect = rect(337, 282, 633, 348);
        later();
        later();
        expect(row.style['paddingRight'] ?? '').toBe('');
        expect(frames.size).toBe(1);
        runFrames();
        expect(row.style['paddingRight']).toBe('91px');
        // Clear of it again (smaller text, a taller window): the room is given back.
        helen.getBoundingClientRect = rect(324, 282, link.getBoundingClientRect().left - 9, 348);
        later();
        runFrames();
        expect(row.style['paddingRight']).toBe('');
      }
      resized();
      h.shutdown();
      expect(frames.size).toBe(0);
      expect(disconnects).toBe(i + 2);
      expect(scale().listenerCount()).toBe(0);
    }
  });
});

describe('FusionGame high contrast', () => {
  type Call = { m: string; a: unknown[] };
  function frame(hc: boolean): Call[] {
    const calls: Call[] = [];
    actorsMade.length = 0;
    h = createSceneHarness(FusionGame, { init });
    // The harness's fake document has no <html>; give it one carrying the flag.
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    h.create();
    const proxy: unknown = new Proxy(() => proxy, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: unknown[]) => {
              calls.push({ m: String(m), a });
              return proxy;
            },
    });
    (h.scene as unknown as { outlines: unknown }).outlines = hc ? proxy : null;
    h.update(1);
    return calls;
  }

  it('outlines both atoms in opaque 4 px strokes, Harry square and Helen round', () => {
    const calls = frame(true);
    const styles = calls.filter((c) => c.m === 'lineStyle').map((c) => c.a);
    expect(styles).toEqual([
      [4, 0xffff00, 1],
      [4, 0xffffff, 1],
    ]);
    expect(calls.some((c) => c.m === 'strokeRect')).toBe(true);
    expect(calls.some((c) => c.m === 'strokeCircle')).toBe(true);
  });

  it('creates no outlines without the attribute', () => {
    frame(false);
    expect((h.scene as unknown as { outlines: unknown }).outlines).toBeNull();
  });
});

describe('FusionGame art', () => {
  /** A picture: every call made on the Graphics that painted it, or on the Image showing it. */
  interface Drawing {
    readonly calls: { m: string; a: unknown[] }[];
    readonly g: unknown;
  }
  /** The painters (one per texture, then thrown away) and the images left on screen. */
  let painters: Drawing[] = [];
  let images: Drawing[] = [];

  function recorder(into: Drawing[]): unknown {
    const calls: Drawing['calls'] = [];
    const g: unknown = new Proxy(() => g, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: unknown[]) => {
              calls.push({ m: String(m), a });
              return g;
            },
    });
    into.push({ calls, g });
    return g;
  }

  function startDrawing(opts: { reducedMotion?: boolean; highContrast?: boolean } = {}): void {
    painters = [];
    images = [];
    actorsMade.length = 0;
    vi.mocked(drawCastGlyph).mockClear();
    h = createSceneHarness(FusionGame, {
      init: { ...init, reducedMotion: opts.reducedMotion === true },
    });
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) =>
        k === 'data-high-contrast' && opts.highContrast ? 'true' : null,
    };
    const add = (h.scene as unknown as { add: Record<string, () => unknown> }).add;
    add.graphics = () => recorder(painters);
    add.image = () => recorder(images);
    setNow(0);
    h.create();
  }

  const last = (d: Drawing, m: string): unknown => d.calls.filter((c) => c.m === m).at(-1)?.a[0];
  const has = (d: Drawing, m: string): boolean => d.calls.some((c) => c.m === m);
  /** The texture name a painter baked, and the image made straight after it. */
  const textureOf = (d: Drawing): string => String(last(d, 'generateTexture'));
  function picture(name: string): Drawing {
    const baked = painters.filter((d) => has(d, 'generateTexture'));
    const i = baked.findIndex((d) => textureOf(d).endsWith(`fusion-${name}`));
    expect(i).toBeGreaterThanOrEqual(0);
    return images[i] as Drawing;
  }
  const shown = (): unknown[] =>
    ['harry', 'helen', 'hydrogen', 'neutron', 'helium'].map((n) => last(picture(n), 'setVisible'));

  interface Fade {
    targets: unknown;
    alpha?: number;
    scale?: number;
    duration: number;
    onComplete: () => void;
  }
  const fades = (): Fade[] => {
    const glow = picture('bloom').g;
    return h.tweens.map((t) => t.config as Fade).filter((c) => c.targets === glow);
  };

  it('draws Harry with a bow tie and Helen with a veil; the new hydrogen wears neither', () => {
    startDrawing();
    expect(CAST_GLYPHS.harry.accessory).toBe('bowtie');
    expect(CAST_GLYPHS.helen.accessory).toBe('veil');
    const looks = vi.mocked(drawCastGlyph).mock.calls.map((c) => c[4]);
    expect(looks).toContain(CAST_GLYPHS.harry);
    expect(looks).toContain(CAST_GLYPHS.helen);
    const others = looks.filter((l) => l !== CAST_GLYPHS.harry && l !== CAST_GLYPHS.helen);
    expect(others.length).toBeGreaterThan(0);
    expect(
      others.every((l) => l.accessory === undefined && l.body === CAST_GLYPHS.helen.body),
    ).toBe(true);
  });

  it('shows who is in play: the pair, then heavy hydrogen and a new one, then light helium', () => {
    startDrawing();
    expect(shown()).toEqual([true, true, false, false, false]);
    attempt(500);
    expect(shown()).toEqual([true, false, true, true, false]);
    miss(); // a round 2 miss, then a retry, keeps the round 2 look
    h.click(h.panelButton('Try again'));
    expect(shown()).toEqual([true, false, true, true, false]);
    attempt(500);
    expect(shown()).toEqual([false, false, false, false, true]);
  });

  it('paints the pictures once: play and retries make nothing new, and shutdown removes all', () => {
    startDrawing();
    const made = [painters.length, images.length];
    const glyphs = vi.mocked(drawCastGlyph).mock.calls.length;
    for (let i = 0; i < 20; i += 1) h.update(16);
    miss();
    h.click(h.panelButton('Try again'));
    miss();
    expect([painters.length, images.length]).toEqual(made);
    expect(vi.mocked(drawCastGlyph).mock.calls).toHaveLength(glyphs);
    h.shutdown();
    expect(images.every((d) => has(d, 'destroy'))).toBe(true);
  });

  it("draws each atom's picture on the atom, so the tap area stays on the character", () => {
    startDrawing();
    h.update(16);
    const placed = (name: string): unknown =>
      picture(name)
        .calls.filter((c) => c.m === 'setPosition')
        .at(-1)?.a;
    for (const name of ['harry', 'helen']) expect(placed(name)).toEqual([100, 200]);
    expect(placed('neutron')).toEqual([132, 200]);
    Object.assign(actorsMade[0]!, { position: { x: 300, y: 260 } }); // Harry moves
    h.update(16);
    expect(placed('harry')).toEqual([300, 260]);
    expect(placed('neutron')).toEqual([332, 260]);
  });

  it('keeps every dot of both lanes inside the star picture', () => {
    startDrawing();
    const star = painters.find(
      (d) => has(d, 'generateTexture') && textureOf(d).endsWith('fusion-star'),
    ) as Drawing;
    const args = (m: string): number[] => star.calls.find((c) => c.m === m)?.a as number[];
    const left = -(args('translateCanvas')[0] as number);
    const width = star.calls.find((c) => c.m === 'generateTexture')?.a[1] as number;
    const dots = star.calls.filter((c) => c.m === 'fillCircle' && c.a[2] === 3);
    expect(dots.length).toBeGreaterThan(0);
    for (const { a } of dots) {
      const x = a[0] as number;
      expect(x - 3).toBeGreaterThanOrEqual(left);
      expect(x + 3).toBeLessThanOrEqual(left + width);
    }
  });

  it('a fusion blooms: a soft glow fades in, then out, then is hidden', () => {
    startDrawing();
    const glow = picture('bloom');
    expect(last(glow, 'setVisible')).toBe(false);
    attempt(500);
    const [fadeIn] = fades() as [Fade];
    expect(last(glow, 'setVisible')).toBe(true);
    expect(last(glow, 'setAlpha')).toBe(0);
    expect(fadeIn.alpha).toBeGreaterThan(0);
    expect(fadeIn.alpha).toBeLessThan(1);
    expect(fadeIn.duration).toBeGreaterThanOrEqual(400);
    expect(fadeIn.scale).toBeGreaterThan(1);
    fadeIn.onComplete();
    const fadeOut = fades()[1] as Fade;
    expect(fadeOut.alpha).toBe(0);
    expect(fadeOut.duration).toBeGreaterThanOrEqual(800);
    expect(last(glow, 'setVisible')).toBe(true);
    fadeOut.onComplete();
    expect(last(glow, 'setVisible')).toBe(false);
  });

  it('a second fusion reuses the glow and stops the first fade: nothing stacks', () => {
    startDrawing();
    attempt(500);
    const made = images.length;
    attempt(500);
    // The win adds its spark images and no second glow.
    expect(images.slice(made).every((d) => !has(d, 'setVisible'))).toBe(true);
    expect(h.killedTweenTargets).toContain(picture('bloom').g);
    expect(h.tweens.filter((t) => (t.config as Fade).targets === picture('bloom').g)).toEqual([
      expect.objectContaining({ removed: true }),
      expect.objectContaining({ removed: false }),
    ]);
  });

  it('with reduced motion the glow only fades: it never grows', () => {
    startDrawing({ reducedMotion: true });
    attempt(500);
    const [fadeIn] = fades() as [Fade];
    expect(Object.keys(fadeIn).sort()).toEqual([
      'alpha',
      'duration',
      'ease',
      'onComplete',
      'targets',
    ]);
    expect(last(picture('bloom'), 'setScale')).toBe(1);
  });

  it('turning reduced motion on mid-bloom hides the glow', async () => {
    const { FakeEmitter } = await import('../testing/sceneHarness');
    startDrawing();
    const bus = new FakeEmitter();
    (h.scene as unknown as { registry: Record<string, unknown> }).registry.events = bus;
    h.shutdown();
    painters = [];
    images = [];
    h.create();
    attempt(500);
    bus.emit('changedata-reducedMotion', undefined, true);
    expect(last(picture('bloom'), 'setVisible')).toBe(false);
  });

  it('high contrast has no star and no glow, only the pictures', () => {
    startDrawing({ highContrast: true });
    const names = painters.filter((d) => has(d, 'generateTexture')).map(textureOf);
    expect(names.some((n) => /star|bloom/.test(n))).toBe(false);
    expect(names).toHaveLength(5);
    attempt(500);
    expect(h.tweens.every((t) => (t.config as Fade).scale === undefined)).toBe(true);
    h.shutdown();
    h.restore();
    startDrawing();
    expect(painters.filter((d) => has(d, 'generateTexture'))).toHaveLength(7);
  });
});

describe('FusionGame start places', () => {
  type Box = [left: number, top: number, right: number, bottom: number];
  /** The orb and its dark edge, in design units. */
  const ORB = 32;
  /** The neutron of heavy hydrogen: this far to the right of the first atom, this big. */
  const NEUTRON = { dx: 32, r: 19 };
  /** Text and buttons at the start at the largest text, measured in screen pixels. */
  const COVERS: { size: string; scale: number; boxes: Box[] }[] = [
    {
      size: '1280x720',
      scale: 1,
      boxes: [
        [216, 97, 1064, 136], // mission line
        [328, 382, 953, 610], // instructions
        [1168, 16, 1264, 104], // Menu
        [1164, 104, 1264, 192], // Hint
      ],
    },
    {
      size: '640x360',
      scale: 0.5,
      boxes: [
        [140, 75, 500, 131], // mission line, two lines
        [0, 134, 640, 283], // instructions
        [16, 16, 103, 80], // Hint
        [548, 16, 624, 80], // Menu
      ],
    },
  ];
  const touches = (x: number, y: number, r: number, [l, t, right, b]: Box): boolean =>
    Math.hypot(x - Math.max(l, Math.min(x, right)), y - Math.max(t, Math.min(y, b))) < r;

  it.each(COVERS)('no text or button is over Harry or Helen at $size', ({ scale, boxes }) => {
    start();
    const [harry, helen] = actorsMade as [Actor, Actor];
    const circles = [
      { ...harry.start, r: ORB },
      { x: harry.start.x + NEUTRON.dx, y: harry.start.y, r: NEUTRON.r },
      { ...helen.start, r: ORB },
    ];
    for (const c of circles)
      for (const box of boxes)
        expect(touches(c.x * scale, c.y * scale, c.r * scale, box), `${c.x},${c.y} ${box}`).toBe(
          false,
        );
  });

  it('puts Harry on the left and Helen on the right, as their buttons are', () => {
    start();
    const [harry, helen] = actorsMade as [Actor, Actor];
    expect(harry.start.x).toBeLessThan(640);
    expect(helen.start).toEqual({ x: 1280 - harry.start.x, y: harry.start.y });
  });
});

describe('FusionGame high contrast switched mid-game', () => {
  type Call = { m: string; a: unknown[] };
  interface Thing {
    readonly kind: 'graphics' | 'image';
    /** An image's texture key. */
    readonly key?: string;
    readonly calls: Call[];
    readonly self: unknown;
  }
  let things: Thing[] = [];
  let textures = new Set<string>();
  /** What was painted into each texture. */
  let painted = new Map<string, Call[]>();

  function record(kind: Thing['kind'], key?: string): unknown {
    const calls: Call[] = [];
    const self: unknown = new Proxy(() => self, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: unknown[]) => {
              calls.push({ m: String(m), a });
              if (m === 'generateTexture') {
                textures.add(String(a[0]));
                painted.set(String(a[0]), [...calls]);
              }
              return self;
            },
    });
    things.push({ kind, ...(key === undefined ? {} : { key }), calls, self });
    return self;
  }

  function startIn(highContrast: boolean): void {
    things = [];
    textures = new Set();
    painted = new Map();
    actorsMade.length = 0;
    h = createSceneHarness(FusionGame, { init });
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && highContrast ? 'true' : null),
    };
    const scene = h.scene as unknown as { add: Record<string, unknown>; textures: unknown };
    scene.add.graphics = () => record('graphics');
    scene.add.image = (_x: number, _y: number, key: string) => record('image', key);
    scene.textures = {
      exists: (k: string) => textures.has(k),
      remove: (k: string) => textures.delete(k),
    };
    setNow(0);
    h.create();
  }

  const change = (on: boolean): void =>
    (
      h.scene as unknown as { onHighContrastChange(v: boolean): void }
    ).onHighContrastChange.call(h.scene, on);

  const alive = (): Thing[] =>
    // Painters are thrown away at once; sparks are the same in both looks.
    things.filter(
      (t) => !t.calls.some((c) => c.m === 'destroy') && (t.kind !== 'image' || /^still:/.test(t.key!)),
    );
  const lastOf = (t: Thing, m: string): unknown[] | undefined =>
    t.calls.filter((c) => c.m === m).at(-1)?.a;

  /** What is on screen, back to front. */
  function drawing(): string[] {
    return alive()
      .map((t) => {
        const depth = (lastOf(t, 'setDepth')?.[0] as number | undefined) ?? 0;
        const hidden = lastOf(t, 'setVisible')?.[0] === false;
        const what =
          t.kind === 'graphics'
            ? {
                lines: t.calls
                  .slice(t.calls.map((c) => c.m).lastIndexOf('clear') + 1)
                  .filter((c) => c.m !== 'setDepth'),
              }
            : {
                key: t.key,
                paint: painted.get(t.key!),
                at: hidden ? null : lastOf(t, 'setPosition'),
              };
        return { depth, hidden, ...what };
      })
      .sort((a, b) => a.depth - b.depth)
      .map((o) => JSON.stringify(o));
  }

  const scene = (): { state: unknown; endBloom(): void } =>
    h.scene as unknown as { state: unknown; endBloom(): void };

  /** Puts the two atoms apart, as in flight. */
  function place(): void {
    Object.assign(actorsMade[0]!, { position: { x: 300, y: 260 } });
    Object.assign(actorsMade[1]!, { position: { x: 900, y: 280 } });
  }

  const STEPS: Record<string, () => void> = {
    'before the first input': () => {},
    'with Harry in flight': () => actorsMade[0]!.tap(),
    'mid-bloom after the first join': () => attempt(500),
    'with the Try again panel open in round 2': () => {
      attempt(500);
      miss();
    },
    'with the hint open': () => h.click(h.panelButton('Hint')),
    'after the win': () => {
      attempt(500);
      attempt(500);
    },
  };

  /** A game started in that look, taken to the same progress, any bloom over. */
  function fresh(highContrast: boolean, steps: () => void): string[] {
    startIn(highContrast);
    steps();
    place();
    h.update(16);
    scene().endBloom();
    const out = drawing();
    h.shutdown();
    h.restore();
    return out;
  }

  const active = (): unknown =>
    (document as unknown as { activeElement?: unknown }).activeElement;

  describe.each(Object.entries(STEPS))('%s', (_name, steps) => {
    it.each([false, true])(
      'starting with high contrast %s: each switch looks like a fresh game and keeps progress',
      (first) => {
        const normal = fresh(false, steps);
        const contrast = fresh(true, steps);
        const want = (on: boolean): string[] => (on ? contrast : normal);
        expect(contrast).not.toEqual(normal);

        startIn(first);
        steps();
        place();
        h.update(16);
        const state = structuredClone(scene().state);
        const dom = h.domSnapshot();
        const focus = active();
        const timers = h.timers.length;
        for (const on of [!first, first]) {
          change(on); // the Menu has paused the scene: no update() follows
          expect(drawing()).toEqual(want(on));
          expect(scene().state).toEqual(state);
          expect(h.domSnapshot()).toBe(dom);
          expect(active()).toBe(focus);
          expect(h.timers).toHaveLength(timers);
        }
      },
    );
  });

  it.each([
    ['a game started in high contrast', true],
    ['high contrast switched on mid-flight', false],
  ])('%s keeps both outlines through the last flight, until the atoms meet', (_name, first) => {
    startIn(first);
    attempt(500);
    const outlines = (): Call[] =>
      alive()
        .filter((t) => t.kind === 'graphics')
        .flatMap((t) => t.calls.slice(t.calls.map((c) => c.m).lastIndexOf('clear') + 1))
        .filter((c) => c.m.startsWith('stroke'));
    const both = [
      { m: 'strokeRect', a: [266, 226, 68, 68] },
      { m: 'strokeCircle', a: [900, 280, 34] },
    ];
    const before = h.timers.length;
    setNow(0);
    actorsMade[0]!.tap();
    setNow(500);
    actorsMade[1]!.tap();
    expect((scene().state as { status: string }).status).toBe('won');
    place();
    if (!first) {
      change(true); // the Menu has paused the scene: no update() follows
      expect(outlines()).toEqual(both);
    }
    h.update(16);
    expect(outlines()).toEqual(both);

    (h.timers[before]?.config as [number, () => void])[1](); // the atoms meet
    h.update(16);
    expect(outlines()).toEqual([]);
    change(false);
    change(true);
    expect(outlines()).toEqual([]);
  });

  it('a switch ends a running bloom, and the next fusion blooms on the new picture', () => {
    startIn(false);
    const bloomImage = (): unknown => alive().find((t) => t.key?.endsWith('fusion-bloom'))?.self;
    attempt(500);
    const old = bloomImage();
    change(true);
    expect(h.killedTweenTargets).toContain(old);
    expect(h.tweens.filter((t) => (t.config as { targets: unknown }).targets === old)).toEqual([
      expect.objectContaining({ removed: true }),
    ]);
    change(false);
    const next = bloomImage();
    expect(next).not.toBe(old);
    attempt(500);
    expect(h.tweens.filter((t) => (t.config as { targets: unknown }).targets === next)).toEqual([
      expect.objectContaining({ removed: false }),
    ]);
  });

  it.each([false, true])(
    'repeated switching from high contrast %s leaves nothing extra, and shutdown removes all',
    (first) => {
      startIn(first);
      attempt(500);
      attempt(500);
      scene().endBloom();
      const count = (): unknown[] => [
        alive().length,
        [...textures].sort(),
        h.liveDomNodes(),
        h.sceneListeners(),
        h.windowListeners(),
      ];
      const before = count();
      for (let i = 0; i < 4; i += 1) {
        change(!first);
        change(first);
      }
      expect(count()).toEqual(before);
      change(!first);
      change(!first);
      expect(alive().filter((t) => t.kind === 'graphics')).toHaveLength(first ? 0 : 1);
      h.shutdown();
      expect(alive()).toEqual([]);
      expect([...textures]).toEqual([]);
      expect(h.sceneListeners()).toBe(0);
      expect(h.liveDomNodes()).toBe(0);
    },
  );
});

describe('FusionGame words under the mission line', () => {
  type Node = NonNullable<ReturnType<typeof h.panelButton>>;
  interface Box {
    offsetTop: number;
    offsetHeight: number;
    scrollHeight: number;
    clientHeight: number;
    scrollTop: number;
  }
  const box = (node: Node): Node & Box => node as Node & Box;
  const fake = (node: Node, props: Record<string, () => number>): void => {
    for (const [name, get] of Object.entries(props))
      Object.defineProperty(node, name, { get, configurable: true });
  };

  /**
   * The boxes as measured at 480x270 with the largest text (or with a taller stage). The words are
   * six lines. In round 2 the two long names stack, and sharing a row take three lines, or two with
   * slimmer sides.
   */
  function layOut(bottom = 258) {
    const harry = h.panelButton('Launch Harry')!;
    const row = harry.parent!;
    const root = row.parent!;
    const words = root.children[0]!;
    const mission = root.parent!.querySelector('[data-mission]')!;
    const rowHeight = (): number => {
      if (harry.textContent === 'Launch Harry') return 66;
      if (row.style['display'] !== 'flex') return 132;
      return harry.style['padding'] === '0 8px' ? 66 : 97;
    };
    const height = (): number =>
      Math.min(183, Number.parseFloat(words.style['maxHeight'] || '183'));
    fake(mission as Node, { offsetTop: () => 82, offsetHeight: () => 60 });
    fake(root, {
      offsetTop: () => bottom - height() - rowHeight(),
      offsetHeight: () => height() + rowHeight(),
    });
    fake(row, { offsetHeight: rowHeight });
    fake(words, { scrollHeight: () => 183, clientHeight: height });
    (h.scene as unknown as { game: { scale: { emit(n: string): void } } }).game.scale.emit(
      'resize',
    );
    return {
      row,
      root,
      words: box(words),
      wordsTop: (): number => bottom - rowHeight() - height(),
      rowTop: (): number => bottom - rowHeight(),
    };
  }

  function key(root: Node, name: string, mods: Record<string, boolean> = {}): boolean {
    let prevented = false;
    for (const fn of root.listeners['keydown'] ?? [])
      fn({ key: name, ...mods, preventDefault: () => (prevented = true) });
    return prevented;
  }

  it('starts the how-to under the mission line, in a box that scrolls', () => {
    start();
    const { words, wordsTop } = layOut();
    expect(wordsTop()).toBeGreaterThanOrEqual(142);
    expect(words.style['overflowY']).toBe('auto');
    expect(words.style['pointerEvents']).toBe('auto');
    expect(words.all().filter((n) => n.attrs['aria-live'] !== undefined)).toHaveLength(1);
    // Outside the Tab order: the focus order is as before.
    expect(words.attrs['tabindex']).toBe('-1');
  });

  it('after a launch and a win, both buttons share a row under the mission line', () => {
    start();
    Object.assign(document, {
      getElementById: (id: string) =>
        id === 'privacy-link'
          ? { getBoundingClientRect: () => ({ left: 389, top: 218, right: 472, bottom: 262 }) }
          : null,
    });
    const { row, wordsTop, rowTop, words } = layOut();
    const at = (node: Node, left: number, right: number): void => {
      node.getBoundingClientRect = () =>
        ({ left, top: 192, right, bottom: 258 }) as unknown as ReturnType<
          Node['getBoundingClientRect']
        >;
    };
    at(row, 0, 480);
    at(h.panelButton('Launch Harry')!, 81, 236);
    at(h.panelButton('Launch Helen')!, 244, 399);
    for (const round of [1, 2]) {
      attempt(500);
      expect(row.style['display'], `${round}`).toBe('flex');
      expect(row.style['paddingRight']).toBe('91px');
      expect(rowTop()).toBeGreaterThanOrEqual(142);
      expect(wordsTop()).toBeGreaterThanOrEqual(142);
      expect(words.style['overflowY']).toBe('auto');
    }
    expect(message()).toContain('Fusion again!');
    // The win focuses Keep going: the arrows scroll from there too.
    words.scrollTop = 0;
    const keep = row.parent!.parent!.querySelector('[data-keep-going]') as Node;
    expect(key(keep, 'ArrowDown')).toBe(true);
    expect(words.scrollTop).toBeGreaterThan(0);
  });

  it('scrolls the words with the arrow keys from the buttons, and a new message starts at its top', () => {
    start();
    const { root, words } = layOut();
    words.scrollTop = 0;
    expect(key(root, 'ArrowDown')).toBe(true);
    const step = words.scrollTop;
    expect(step).toBeGreaterThan(0);
    // Under the visible height less a line (29px), so no line is skipped.
    expect(step).toBeLessThanOrEqual(words.clientHeight - 29);
    key(root, 'ArrowDown');
    key(root, 'ArrowUp');
    expect(words.scrollTop).toBe(step);
    expect(key(root, 'ArrowDown', { ctrlKey: true })).toBe(false);
    expect(key(root, 'h')).toBe(false);
    expect(words.scrollTop).toBe(step);
    attempt(0); // a miss: the hint
    expect(words.scrollTop).toBe(0);
  });

  it('changes nothing where the words and buttons fit', () => {
    start();
    const { row, root, words } = layOut(600);
    expect(words.style['maxHeight']).toBe('');
    expect(words.style['overflowY']).toBe('');
    expect(words.style['pointerEvents']).toBe('');
    expect(key(root, 'ArrowDown')).toBe(false);
    attempt(500);
    expect(row.style['display']).toBe('');
    expect(words.style['maxHeight']).toBe('');
  });
});
