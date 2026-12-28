import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SOUND_CUE_EVENT } from '../../../core/audio/cueEvents';
import { progressNoteId } from '../../../core/audio/progressNotes';
import { PLAYER_RADIUS, RANGE_RADIUS, configFor, leaderPos } from '../../../core/dodge';
import type { MiniGameInit, MiniGameSpec } from '../../../story/types';
import type { FakeDocument, FakeNode } from '../testing/sceneHarness';

vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());
vi.mock('../winSparkle', () => ({ winSparkle: vi.fn() }));
vi.mock('../castGlyph', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../castGlyph')>()),
  drawCastGlyph: vi.fn(),
}));

const { createSceneHarness } = await import('../testing/sceneHarness');
const { BAR_Y, DodgeGame } = await import('./DodgeGame');
const { winSparkle } = await import('../winSparkle');
const { CAST_GLYPHS, drawCastGlyph } = await import('../castGlyph');
const { mountMiniGameSky } = await import('../miniGameSky');

const spec: MiniGameSpec = {
  id: 'ch01.game',
  family: 'tap-sync',
  mission: 'Mission text',
  howToPlay: 'How to play text',
  hint: 'Shared hint text',
};
const init = {
  chapterId: 'ch01-she-said-yes',
  spec,
  difficulty: 'normal',
  reducedMotion: false,
  seed: 1,
} as MiniGameInit;

type H = ReturnType<typeof createSceneHarness<InstanceType<typeof DodgeGame>>>;
function prepare(h: H): void {
  expect(h.scene).toBeDefined();
}
/** Standing still, the child falls out of range until the attempt ends tired. */
function forceMiss(h: H): void {
  for (let i = 0; i < 5000 && h.panelButton('Try again')?.hidden !== false; i += 1) h.update(50);
}

let h: ReturnType<typeof createSceneHarness<InstanceType<typeof DodgeGame>>>;
afterEach(() => h?.restore());

describe('DodgeGame attempt panel', () => {
  it('shows the shared panel on a miss, Skip from the 2nd miss, and tears down', () => {
    h = createSceneHarness(DodgeGame, { init });
    prepare(h);
    h.create();
    expect(h.panelButton('Try again')?.hidden ?? true).toBe(true);

    forceMiss(h);
    expect(h.panelButton('Try again')?.hidden).toBe(false);
    expect(h.panelButton('Skip for now')?.hidden).toBe(true);
    expect(h.panelButton('Retry')).toBeUndefined();
    expect(h.panelButton('Skip')).toBeUndefined();

    h.click(h.panelButton('Try again'));
    expect(h.panelButton('Try again')?.hidden).toBe(true);

    forceMiss(h);
    expect(h.panelButton('Skip for now')?.hidden).toBe(false);
    expect(h.cues).toEqual(['fail', 'fail']);
    h.click(h.panelButton('Skip for now'));
    expect(h.results).toEqual([
      {
        chapterId: 'ch01-she-said-yes',
        miniGameId: 'ch01.game',
        outcome: 'skipped',
        failedAttempts: 2,
      },
    ]);

    h.shutdown();
    expect(h.liveDomNodes()).toBe(0);
    expect(h.windowListeners()).toBe(0);
    expect(h.sceneListeners()).toBe(0);
    expect(h.timers.every((t) => t.removed)).toBe(true);
    expect(h.tweens.every((t) => t.removed)).toBe(true);
  });
});

describe('DodgeGame Try it easier', () => {
  it('retries with the gentle config', () => {
    h = createSceneHarness(DodgeGame, { init });
    h.create();
    const cfg = (): { winMs: number } => (h.scene as unknown as { cfg: { winMs: number } }).cfg;
    const before = cfg().winMs;
    forceMiss(h);
    h.click(h.panelButton('Try it easier'));
    expect(cfg().winMs).toBeLessThan(before);
  });
});

describe('DodgeGame live reduced motion', () => {
  it('trims and restores the star field through the registry event, then tears down', () => {
    h = createSceneHarness(DodgeGame, { init });
    const handlers = new Map<string, Set<(...a: unknown[]) => void>>();
    const bus = {
      on: (e: string, fn: (...a: unknown[]) => void) => {
        (handlers.get(e) ?? handlers.set(e, new Set()).get(e)!).add(fn);
      },
      off: (e: string, fn: (...a: unknown[]) => void) => handlers.get(e)?.delete(fn),
      emit: (e: string, ...a: unknown[]) => handlers.get(e)?.forEach((fn) => fn(...a)),
    };
    (h.scene as unknown as { registry: { events: typeof bus } }).registry.events = bus;
    h.create();
    const count = (): number => (h.scene as unknown as { stars: unknown[] }).stars.length;
    expect(count()).toBe(60);
    bus.emit('changedata-reducedMotion', null, true);
    expect(count()).toBe(15);
    bus.emit('changedata-reducedMotion', null, false);
    expect(count()).toBe(60);
    bus.emit('changedata-reducedMotion', null, true);
    expect(count()).toBe(15);
    h.shutdown();
    expect([...handlers.values()].every((s) => s.size === 0)).toBe(true);
  });
});

describe('DodgeGame restart', () => {
  it('works after a shutdown and create, with no extra timers, listeners or overlays', () => {
    h = createSceneHarness(DodgeGame, { init });
    type Priv = {
      keys: { right: boolean };
      player: { x: number };
      input: {
        listenerCount(): number;
        keyboard: { listenerCount(): number; emit(e: string): void };
      };
      init(d: unknown): void;
      create(): void;
    };
    const s = h.scene as unknown as Priv;
    const overlays = (): number => {
      const body = (
        globalThis as unknown as { document: { body: import('../testing/sceneHarness').FakeNode } }
      ).document.body;
      return body.querySelectorAll('[data-mission]').length;
    };
    h.create();
    const pointer = s.input.listenerCount();
    const kb = s.input.keyboard.listenerCount();
    expect(overlays()).toBe(1);
    h.update(50);
    h.shutdown();
    expect(s.input.listenerCount()).toBe(0);
    expect(s.input.keyboard.listenerCount()).toBe(0);
    expect(overlays()).toBe(0);
    expect(h.liveDomNodes()).toBe(0);

    s.init({ init, onFinish: () => undefined });
    s.create();
    expect(s.input.listenerCount()).toBe(pointer);
    expect(s.input.keyboard.listenerCount()).toBe(kb);
    expect(overlays()).toBe(1);
    const x = s.player.x;
    s.input.keyboard.emit('keydown-RIGHT');
    expect(s.keys.right).toBe(true);
    for (let i = 0; i < 5; i += 1) h.update(50);
    expect(s.player.x).toBeGreaterThan(x);
    s.input.keyboard.emit('keyup-RIGHT');
    expect(s.keys.right).toBe(false);
    expect(h.timers.filter((t) => !t.removed)).toHaveLength(0);
    h.shutdown();
    expect(s.input.listenerCount()).toBe(0);
    expect(h.liveDomNodes()).toBe(0);
    expect(h.timers.every((t) => t.removed)).toBe(true);
  });
});

describe('DodgeGame textures', () => {
  it.each(['ch01.game', 'ch11.game'])('%s leaves none over after two restarts', (id) => {
    h = createSceneHarness(DodgeGame, { init: { ...init, spec: { ...spec, id } } });
    const live = new Set<string>();
    const scene = h.scene as unknown as { textures: unknown; add: { graphics(): unknown } };
    scene.textures = {
      exists: (k: string) => live.has(k),
      remove: (k: string) => live.delete(k),
    };
    scene.add.graphics = () => {
      const g: unknown = new Proxy(() => g, {
        get: (_t, m) =>
          m === 'then'
            ? undefined
            : m === 'generateTexture'
              ? (k: string) => (live.add(k), g)
              : () => g,
      });
      return g;
    };
    const made: number[] = [];
    for (let run = 0; run < 3; run += 1) {
      h.create();
      made.push(live.size);
      h.update(16);
      h.shutdown();
      expect([...live]).toEqual([]);
    }
    expect(made[0]).toBeGreaterThan(0);
    expect(made).toEqual([made[0], made[0], made[0]]);
  });
});

describe('DodgeGame colour-only cues (docs/ACCESSIBILITY.md Gap 4)', () => {
  type P = { gfx: unknown; msg: { textContent: string } };
  function recorder(): { gfx: unknown; calls: { m: string; a: unknown[] }[] } {
    const calls: { m: string; a: unknown[] }[] = [];
    const proxy: unknown = new Proxy(() => proxy, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: unknown[]) => {
              calls.push({ m: String(m), a });
              return proxy;
            },
    });
    return { gfx: proxy, calls };
  }

  it('shows progress as a bar that grows, not only as teal', () => {
    h = createSceneHarness(DodgeGame, { init });
    h.create();
    const rec = recorder();
    (h.scene as unknown as P).gfx = rec.gfx;
    const barWidth = (): number =>
      (rec.calls.filter((c) => c.m === 'fillRect' && c.a[0] === 240 && c.a[1] === BAR_Y).at(-1)
        ?.a[2] as number) ?? 0;
    h.update(16);
    const first = barWidth();
    for (let i = 0; i < 60; i += 1) h.update(50);
    expect(barWidth()).toBeGreaterThan(first);
    h.shutdown();
  });

  it('says the end of an attempt in the polite live region', () => {
    h = createSceneHarness(DodgeGame, { init });
    h.create();
    const s = h.scene as unknown as P;
    const start = s.msg.textContent;
    forceMiss(h);
    expect(s.msg.textContent).not.toBe('');
    expect(s.msg.textContent).not.toBe(start);
    h.shutdown();
  });

  type Call = { m: string; a: unknown[] };
  type D = {
    gfx: unknown;
    player: { x: number; y: number };
    state: { slowLeftMs: number };
    elapsed: number;
  };
  /** Draw one frame, return the calls. */
  function frame(configure: (s: D) => void): Call[] {
    h = createSceneHarness(DodgeGame, { init });
    h.create();
    const rec = recorder();
    const s = h.scene as unknown as D;
    s.gfx = rec.gfx;
    configure(s);
    h.update(1);
    h.shutdown();
    return rec.calls;
  }
  /** Line width in force for the stroke of the range ring (radius RANGE_RADIUS). */
  function ringWidth(calls: Call[]): number {
    const idx = calls.findIndex((c) => c.m === 'strokeCircle' && c.a[2] === RANGE_RADIUS);
    const style = calls
      .slice(0, idx)
      .filter((c) => c.m === 'lineStyle')
      .at(-1);
    return style?.a[0] as number;
  }

  it('draws the range ring thicker when in range, not only green', () => {
    // Leader sits near the player at the start of an attempt; move the player on top of it.
    const near = frame((s) => {
      s.player = leaderPos(0, false);
    });
    const far = frame((s) => {
      s.player = { x: 1200, y: 700 };
    });
    expect(ringWidth(near)).toBeGreaterThan(ringWidth(far));
  });

  it('draws a halo around the player while a hit slows it, not only a fade', () => {
    const halo = (calls: Call[]): Call[] =>
      calls.filter(
        (c) =>
          c.m === 'strokeCircle' && (c.a[2] as number) > PLAYER_RADIUS && c.a[2] !== RANGE_RADIUS,
      );
    const slowed = frame((s) => {
      s.state = { ...s.state, slowLeftMs: 1000 };
    });
    const normal = frame(() => undefined);
    expect(halo(slowed).length).toBe(1);
    expect(halo(normal).length).toBe(0);
  });
});

describe('DodgeGame win sparkle', () => {
  it.each([false, true])('sparkles at the player on a win, reducedMotion %s', (reducedMotion) => {
    vi.mocked(winSparkle).mockClear();
    h = createSceneHarness(DodgeGame, { init: { ...init, reducedMotion } as MiniGameInit });
    h.create();
    type W = { state: object; player: { x: number; y: number }; cfg: { winMs: number } };
    const s = h.scene as unknown as W;
    s.state = { ...s.state, progressMs: s.cfg.winMs };
    h.update(16);
    expect(winSparkle).toHaveBeenCalledTimes(1);
    expect(winSparkle).toHaveBeenCalledWith(h.scene, s.player.x, s.player.y, reducedMotion);
    h.update(16);
    expect(winSparkle).toHaveBeenCalledTimes(1);
    h.shutdown();
  });
});

describe('DodgeGame high contrast', () => {
  type Call = { m: string; a: unknown[] };
  type D = { gfx: unknown; hazards: { x: number; y: number; r: number }[] };
  function frame(hc: boolean): Call[] {
    const calls: Call[] = [];
    const proxy: unknown = new Proxy(() => proxy, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: unknown[]) => {
              calls.push({ m: String(m), a });
              return proxy;
            },
    });
    h = createSceneHarness(DodgeGame, { init });
    // The harness's fake document has no <html>; give it one carrying the flag.
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    h.create();
    const s = h.scene as unknown as D;
    s.gfx = proxy;
    s.hazards = [{ x: 600, y: 300, r: 41 }];
    h.update(1);
    h.shutdown();
    return calls;
  }
  /** The lineStyle [width, colour, alpha] in force for the hazard's stroke, if any. */
  function hazardOutline(calls: Call[]): unknown[] | undefined {
    const idx = calls.findIndex((c) => c.m === 'strokeCircle' && c.a[2] === 41);
    if (idx < 0) return undefined;
    return calls
      .slice(0, idx)
      .filter((c) => c.m === 'lineStyle')
      .at(-1)?.a;
  }

  it('outlines hazards in opaque white, at least 3 px wide', () => {
    const [w, colour, alpha] = hazardOutline(frame(true)) as number[];
    expect(w).toBeGreaterThanOrEqual(3);
    expect(colour).toBe(0xffffff);
    expect(alpha).toBe(1);
  });

  it('leaves the look unchanged without the attribute', () => {
    expect(hazardOutline(frame(false))).toBeUndefined();
  });
});

describe('DodgeGame high contrast switched mid-game', () => {
  type Call = { m: string; a: unknown[] };
  type S = {
    gfx: unknown;
    cfg: { winMs: number };
    state: { progressMs: number; slowLeftMs: number };
    player: object;
    hazards: { x: number; y: number; vx: number; vy: number; r: number }[];
    stars: object[];
    elapsed: number;
    spawnIn: number;
    ended: boolean;
    onHighContrastChange(on: boolean): void;
  };
  const init11 = { ...init, spec: { ...spec, id: 'ch11.game', family: 'dodge' } } as MiniGameInit;

  afterEach(() => {
    vi.mocked(drawCastGlyph).mockReset();
  });

  /** A built game whose graphics (the glyphs included) are recorded. */
  function start(hc: boolean, which: MiniGameInit) {
    const calls: Call[] = [];
    const proxy: unknown = new Proxy(() => proxy, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: unknown[]) => {
              calls.push({ m: String(m), a });
              return proxy;
            },
    });
    vi.mocked(drawCastGlyph).mockImplementation((g, ...a) => {
      (g as unknown as { glyph(...args: unknown[]): void }).glyph(...a);
    });
    h = createSceneHarness(DodgeGame, { init: which });
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    h.create();
    const s = h.scene as unknown as S;
    s.gfx = proxy;
    /** What is on screen: everything painted since the last clear. */
    const drawing = (): Call[] => calls.slice(calls.map((c) => c.m).lastIndexOf('clear'));
    return { s, drawing };
  }

  /** Some frames of play with an obstacle on screen, ending slowed by a hit. */
  function play(s: S): void {
    s.hazards = [{ x: 900, y: 300, vx: -0.1, vy: 0, r: 41 }];
    for (let i = 0; i < 20; i += 1) h.update(16);
    s.state = { ...s.state, slowLeftMs: 1000 };
    h.update(16);
  }
  const PHASES = {
    'mid-play': () => undefined,
    'after a win': (s: S) => {
      s.state = { ...s.state, progressMs: s.cfg.winMs };
      h.update(16);
    },
    'with the Try again panel open': () => forceMiss(h),
  } as const;
  const progress = (s: S): string =>
    JSON.stringify([s.state, s.player, s.hazards, s.stars, s.elapsed, s.spawnIn, s.ended]);

  function fresh(hc: boolean, which: MiniGameInit, phase: (s: S) => void): Call[] {
    const game = start(hc, which);
    play(game.s);
    phase(game.s);
    const out = game.drawing();
    h.shutdown();
    h.restore();
    return out;
  }

  const cases = [init, init11].flatMap((which) =>
    Object.entries(PHASES).map(([name, phase]) => [which.spec.id, name, which, phase] as const),
  );

  it.each(cases)('%s %s: repaints at once, both ways', (_id, _name, which, phase) => {
    const plain = fresh(false, which, phase);
    const strong = fresh(true, which, phase);
    expect(strong).not.toEqual(plain);

    for (const startedHigh of [false, true]) {
      const { s, drawing } = start(startedHigh, which);
      play(s);
      phase(s);
      const before = progress(s);
      s.onHighContrastChange(!startedHigh);
      expect(drawing()).toEqual(startedHigh ? plain : strong);
      s.onHighContrastChange(startedHigh);
      expect(drawing()).toEqual(startedHigh ? strong : plain);
      expect(progress(s)).toBe(before);
      h.shutdown();
      h.restore();
    }
  });

  it('paints the first frame when switched before any update', () => {
    const first = start(true, init);
    h.update(0);
    const strong = first.drawing();
    h.shutdown();
    h.restore();

    const { s, drawing } = start(false, init);
    s.onHighContrastChange(true);
    expect(drawing()).toEqual(strong);
    h.shutdown();
  });

  it('paints the new attempt, not the old one, after Try again', () => {
    const { s, drawing } = start(false, init);
    forceMiss(h);
    h.click(h.panelButton('Try again'));
    s.onHighContrastChange(true);
    const leader = leaderPos(0, false);
    const tera = drawing().find((c) => c.m === 'glyph' && c.a[3] === CAST_GLYPHS.tera);
    expect(tera?.a.slice(0, 2)).toEqual([leader.x, leader.y]);
    h.shutdown();
  });

  it('adds nothing however often it switches, and shutdown removes everything', () => {
    const { s } = start(false, init);
    play(s);
    PHASES['after a win'](s);
    let added = 0;
    const scene = h.scene as unknown as { add: object };
    scene.add = new Proxy(scene.add, {
      get: (t, k) => {
        added += 1;
        return Reflect.get(t, k) as unknown;
      },
    });
    const counts = (): number[] => [
      h.liveDomNodes(),
      h.windowListeners(),
      h.sceneListeners(),
      h.timers.length,
      h.tweens.length,
    ];
    const before = counts();
    for (let i = 0; i < 8; i += 1) s.onHighContrastChange(i % 2 === 0);
    expect(counts()).toEqual(before);
    expect(added).toBe(0);
    h.shutdown();
    expect(h.liveDomNodes()).toBe(0);
    expect(h.windowListeners()).toBe(0);
    expect(h.sceneListeners()).toBe(0);
    expect(h.timers.every((t) => t.removed)).toBe(true);
    expect(h.tweens.every((t) => t.removed)).toBe(true);
    // The graphics are gone: a late change paints nothing and does not throw.
    s.onHighContrastChange(true);
  });
});

describe('DodgeGame chapter 11 (the receding star)', () => {
  const spec11: MiniGameSpec = {
    id: 'ch11.game',
    family: 'dodge',
    mission: 'Mission 11',
    howToPlay: 'How to play 11',
    hint: 'Hint for chapter eleven',
  };
  const init11 = {
    chapterId: 'ch11-war-within-the-universe',
    spec: spec11,
    difficulty: 'normal',
    reducedMotion: false,
    seed: 1,
  } as MiniGameInit;
  type S = {
    cfg: { variant: string; winMs: number; maxHits: number; slowFactor: number };
    state: { progressMs: number; hits: number };
    player: { x: number; y: number };
    hazards: { x: number; y: number; r: number; speed: number }[];
    msg: { textContent: string };
    gfx: unknown;
  };
  /** Park a hazard on the player with one hit to go, so the next step ends the attempt tired. */
  function bumpOut(s: S): void {
    s.state = { ...s.state, hits: s.cfg.maxHits - 1 };
    s.hazards = [{ x: s.player.x, y: s.player.y, r: 30, speed: 0 }];
  }
  const hasText = (text: string): boolean =>
    (
      globalThis as unknown as {
        document: { body: { all(): { textContent: string }[] } };
      }
    ).document.body
      .all()
      .some((n) => n.textContent === text);

  it('uses the star variant, not the range ring', () => {
    h = createSceneHarness(DodgeGame, { init: init11 });
    h.create();
    expect((h.scene as unknown as S).cfg.variant).toBe('star');
    h.shutdown();
  });

  it('shows the hint panel on a miss, with the bumps advice in the live region', () => {
    h = createSceneHarness(DodgeGame, { init: init11 });
    h.create();
    const s = h.scene as unknown as S;
    expect(h.panelButton('Try again')?.hidden ?? true).toBe(true);
    bumpOut(s);
    h.update(16);
    expect(h.panelButton('Try again')?.hidden).toBe(false);
    expect(hasText('Hint for chapter eleven')).toBe(true);
    expect(s.msg.textContent).toContain('lot of bumps');
    expect(h.cues).toEqual(['fail']);
    h.shutdown();
  });

  it('never ends tired for being out of range (the star has no range)', () => {
    h = createSceneHarness(DodgeGame, { init: init11 });
    h.create();
    const s = h.scene as unknown as S;
    s.player = { x: 1250, y: 700 };
    for (let i = 0; i < 200; i += 1) h.update(50); // 10 s, far past the ch01 7 s grace
    expect(h.panelButton('Try again')?.hidden ?? true).toBe(true);
    h.shutdown();
  });

  it('Try it easier retries with the gentle star settings', () => {
    h = createSceneHarness(DodgeGame, { init: init11 });
    h.create();
    const s = h.scene as unknown as S;
    const normal = { ...s.cfg };
    bumpOut(s);
    h.update(16);
    h.click(h.panelButton('Try it easier'));
    expect(s.cfg).toEqual(configFor('star', 'gentle'));
    expect(s.cfg.winMs).toBeLessThan(normal.winMs);
    expect(s.cfg.maxHits).toBeGreaterThan(normal.maxHits);
    expect(s.cfg.slowFactor).toBeGreaterThan(normal.slowFactor);
    expect(s.state.hits).toBe(0);
    expect(h.panelButton('Try again')?.hidden).toBe(true);
    h.shutdown();
  });

  it('draws no range ring, while ch01 does', () => {
    const rings = (i: MiniGameInit): number => {
      const calls: { m: string; a: unknown[] }[] = [];
      const proxy: unknown = new Proxy(() => proxy, {
        get: (_t, m) =>
          m === 'then'
            ? undefined
            : (...a: unknown[]) => {
                calls.push({ m: String(m), a });
                return proxy;
              },
      });
      h = createSceneHarness(DodgeGame, { init: i });
      h.create();
      (h.scene as unknown as S).gfx = proxy;
      h.update(16);
      h.shutdown();
      return calls.filter((c) => c.m === 'strokeCircle' && c.a[2] === RANGE_RADIUS).length;
    };
    expect(rings(init)).toBe(1);
    expect(rings(init11)).toBe(0);
  });

  it('reports a won result for ch11 with a sparkle and the star message', () => {
    vi.mocked(winSparkle).mockClear();
    h = createSceneHarness(DodgeGame, { init: init11 });
    h.create();
    const s = h.scene as unknown as S;
    s.state = { ...s.state, progressMs: s.cfg.winMs };
    h.update(16);
    expect(h.results).toEqual([
      {
        chapterId: 'ch11-war-within-the-universe',
        miniGameId: 'ch11.game',
        outcome: 'won',
        failedAttempts: 0,
      },
    ]);
    expect(s.msg.textContent).toBe('You made it to the furthest star!');
    expect(winSparkle).toHaveBeenCalledTimes(1);
    h.shutdown();
  });
});

describe('DodgeGame star drift is time based', () => {
  it('moves stars the same over the same time at 60 Hz and 30 Hz', () => {
    const run = (frames: number, ms: number): { x: number }[] => {
      h = createSceneHarness(DodgeGame, { init });
      h.create();
      const stars = (h.scene as unknown as { stars: { x: number }[] }).stars;
      for (let i = 0; i < frames; i += 1) h.update(ms);
      const out = stars.map((s) => ({ x: s.x }));
      h.restore();
      return out;
    };
    const a = run(60, 16);
    const b = run(30, 32);
    expect(a.length).toBe(b.length);
    a.forEach((s, i) => expect(Math.abs(s.x - b[i]!.x)).toBeLessThan(1));
  });
});

describe('DodgeGame DOM progress line', () => {
  it('exists at start, updates only on a 10% step, and is removed on shutdown', () => {
    h = createSceneHarness(DodgeGame, { init });
    h.create();
    const body = (
      globalThis as unknown as { document: { body: import('../testing/sceneHarness').FakeNode } }
    ).document.body;
    const line = (): import('../testing/sceneHarness').FakeNode | undefined =>
      body.querySelectorAll('[data-dodge-progress]')[0];
    expect(line()?.textContent).toBe('0% of the way there');
    const el = line();
    let writes = 0;
    let last = el?.textContent;
    let seen = false;
    for (let i = 0; i < 400; i += 1) {
      h.update(50);
      const now = el?.textContent;
      if (now !== last) {
        writes += 1;
        last = now;
      }
      if (now === '10% of the way there') seen = true;
    }
    expect(seen).toBe(true);
    expect(writes).toBeGreaterThan(0);
    expect(writes).toBeLessThanOrEqual(10);
    h.shutdown();
    expect(line()).toBeUndefined();
    expect(h.liveDomNodes()).toBe(0);
  });
});

describe('DodgeGame blur releases a pointer drag', () => {
  it('keeps the ship target null when a pointermove follows a blur', () => {
    h = createSceneHarness(DodgeGame, { init });
    h.create();
    const s = h.scene as unknown as {
      target: unknown;
      input: { emit(e: string, ...a: unknown[]): void };
      game: { events: { emit(e: string): void } };
    };
    s.input.emit('pointerdown', { worldX: 300, worldY: 200 });
    expect(s.target).not.toBeNull();
    s.game.events.emit('blur');
    s.input.emit('pointermove', { worldX: 500, worldY: 300 });
    expect(s.target).toBeNull();
  });
});

/** Presses that open the context menu, or are not the main button: [name, button, ctrlKey]. */
const MENU_PRESSES: [string, number, boolean][] = [
  ['right press', 2, false],
  ['middle press', 1, false],
  ['ctrl press', 0, true],
];

describe.each(['ch01.game', 'ch11.game'])('DodgeGame %s steering on the canvas', (id) => {
  type S = {
    target: unknown;
    dragging: boolean;
    input: { emit(e: string, ...a: unknown[]): void };
  };
  const game = { ...init, spec: { ...spec, id } } as MiniGameInit;
  /** As Phaser hands it on: the button on the pointer, the ctrl key on the DOM event. */
  const press = (button: number, ctrlKey: boolean): void => {
    (h.scene as unknown as S).input.emit('pointerdown', {
      worldX: 300,
      worldY: 200,
      button,
      event: { ctrlKey },
    });
  };
  const steering = (): unknown[] => {
    const { dragging, target } = h.scene as unknown as S;
    return [dragging, target];
  };

  it.each(MENU_PRESSES)('does not steer from a %s', (_name, button, ctrlKey) => {
    h = createSceneHarness(DodgeGame, { init: game });
    h.create();
    press(button, ctrlKey);
    (h.scene as unknown as S).input.emit('pointermove', { worldX: 500, worldY: 300 });
    expect(steering()).toEqual([false, null]);
    h.shutdown();
  });

  it('still steers from the main button, a touch or a pen', () => {
    h = createSceneHarness(DodgeGame, { init: game });
    h.create();
    press(0, false);
    expect(steering()).toEqual([true, { x: 300, y: 200 }]);
    h.shutdown();
  });
});

describe('DodgeGame cast glyphs', () => {
  const init11 = {
    ...init,
    chapterId: 'ch11-war-within-the-universe',
    spec: { ...spec, id: 'ch11.game', family: 'dodge' },
  } as MiniGameInit;
  type G = { r: number; look: unknown; alpha: unknown };
  const glyphs = (i: MiniGameInit, slowLeftMs = 0): G[] => {
    h = createSceneHarness(DodgeGame, { init: i });
    h.create();
    const s = h.scene as unknown as { state: object };
    s.state = { ...s.state, slowLeftMs };
    vi.mocked(drawCastGlyph).mockClear();
    h.update(16);
    h.shutdown();
    return vi
      .mocked(drawCastGlyph)
      .mock.calls.map((c) => ({ r: c[3], look: c[4], alpha: c[5] ?? 1 }));
  };

  it('ch01 draws Tachyon as the player and Tera as the friend', () => {
    const calls = glyphs(init);
    expect(calls).toHaveLength(2);
    expect(calls.find((c) => c.r === PLAYER_RADIUS)?.look).toBe(CAST_GLYPHS.tachyon);
    expect(calls.find((c) => c.r !== PLAYER_RADIUS)?.look).toBe(CAST_GLYPHS.tera);
  });

  it('ch11 draws Tachyon as the player, not a blue dot', () => {
    expect(glyphs(init11)).toEqual([{ r: PLAYER_RADIUS, look: CAST_GLYPHS.tachyon, alpha: 1 }]);
  });

  it('ch11 still fades the player while a hit slows it', () => {
    expect(glyphs(init11, 1000)[0]?.alpha).toBe(0.5);
  });
});

describe('DodgeGame scenery shapes', () => {
  type Call = { m: string; a: unknown[]; fill: number; alpha: number };
  type Point = { x: number; y: number };
  type D = {
    gfx: unknown;
    elapsed: number;
    hazards: { x: number; y: number; r: number; speed: number }[];
  };
  const rock = { x: 600, y: 300, r: 41, speed: 0 };

  /** Starts `id`, then returns a function that draws one frame and gives its calls. */
  function start(id: string, hc = false, hazard = rock): () => Call[] {
    h = createSceneHarness(DodgeGame, { init: { ...init, spec: { ...spec, id } } });
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    h.create();
    let calls: Call[] = [];
    let fill = -1;
    let alpha = 1;
    const proxy: unknown = new Proxy(() => proxy, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: unknown[]) => {
              if (m === 'fillStyle') [fill, alpha] = [a[0] as number, (a[1] as number) ?? 1];
              calls.push({ m: String(m), a, fill, alpha });
              return proxy;
            },
    });
    const s = h.scene as unknown as D;
    s.gfx = proxy;
    s.hazards = [{ ...hazard }];
    return () => {
      calls = [];
      h.update(16);
      return calls;
    };
  }
  /** The filled circles and polygons that lie around a centre, within `reach` of it. */
  function around(calls: Call[], at: Point, reach: number): Call[] {
    const near = (p: Point): boolean => Math.hypot(p.x - at.x, p.y - at.y) <= reach;
    return calls.filter((c) => {
      if (c.m === 'fillPoints') return (c.a[0] as Point[]).every(near);
      if (c.m !== 'fillCircle') return false;
      return near({ x: c.a[0] as number, y: c.a[1] as number }) && (c.a[2] as number) <= reach;
    });
  }
  const outline = (calls: Call[], at: Point): Point[] => {
    const body = around(calls, at, rock.r * 1.2).find((c) => c.m === 'fillPoints');
    return (body?.a[0] as Point[] | undefined)?.map((p) => ({ x: p.x - at.x, y: p.y - at.y })) ?? [];
  };

  it('ch11 draws an asteroid as a lumpy rock that keeps close to its hit circle', () => {
    const calls = start('ch11.game')();
    const radii = outline(calls, rock).map((p) => Math.hypot(p.x, p.y));
    expect(radii.length).toBeGreaterThanOrEqual(8);
    expect(Math.min(...radii)).toBeGreaterThanOrEqual(rock.r * 0.85);
    expect(Math.max(...radii)).toBeLessThanOrEqual(rock.r * 1.1);
    expect(Math.max(...radii) - Math.min(...radii)).toBeGreaterThan(rock.r * 0.08);
    // Shaded and cratered, not one flat colour.
    expect(new Set(around(calls, rock, rock.r * 1.2).map((c) => c.fill)).size).toBeGreaterThan(2);
    h.shutdown();
  });

  it('a rock keeps its shape as it moves', () => {
    const draw = start('ch11.game', false, { ...rock, speed: 250 });
    const s = h.scene as unknown as D;
    const at = (): Point => ({ x: s.hazards[0]!.x, y: s.hazards[0]!.y });
    const first = outline(draw(), at());
    const xBefore = at().x;
    const second = outline(draw(), at());
    expect(at().x).toBeLessThan(xBefore);
    expect(second).toHaveLength(first.length);
    second.forEach((p, i) => expect(Math.hypot(p.x - first[i]!.x, p.y - first[i]!.y)).toBeLessThan(1e-6));
    h.shutdown();
  });

  it('ch01 draws the hot clumps with a warm glow around them', () => {
    const calls = start('ch01.game')();
    const glow = around(calls, rock, rock.r * 1.8).filter((c) => c.alpha < 1);
    expect(glow.some((c) => c.m === 'fillCircle' && (c.a[2] as number) > rock.r)).toBe(true);
    for (const c of glow) expect((c.fill >> 16) & 0xff).toBeGreaterThan(c.fill & 0xff);
    h.shutdown();
  });

  it.each(['ch01.game', 'ch11.game'])('%s draws nothing translucent in high contrast', (id) => {
    const calls = start(id, true)();
    const leader = leaderPos(16, false);
    const shapes = [...around(calls, rock, 100), ...around(calls, leader, 100)];
    expect(shapes.length).toBeGreaterThan(0);
    for (const c of shapes) expect(c.alpha).toBe(1);
    h.shutdown();
  });

  it('ch11 draws the distant star with a soft glow and twinkle points', () => {
    const calls = start('ch11.game')();
    const leader = leaderPos(16, false);
    const parts = around(calls, leader, 80);
    expect(parts.some((c) => c.alpha < 1 && (c.a[2] as number) > 30)).toBe(true);
    expect(parts.some((c) => c.m === 'fillPoints')).toBe(true);
    h.shutdown();
  });
});

describe('DodgeGame progress notes', () => {
  type N = {
    state: { progressMs: number; hits: number };
    cfg: { winMs: number; maxHits: number };
    player: { x: number; y: number };
    hazards: { x: number; y: number; r: number; speed: number }[];
    game: { events: { on(e: string, fn: (id: string) => void): void } };
  };
  const three = [0, 1, 2].map((i) => progressNoteId(i));
  /** A fresh attempt, with every id sent on SOUND_CUE_EVENT collected. */
  function start(): { s: N; heard: string[] } {
    h = createSceneHarness(DodgeGame, { init });
    h.create();
    const s = h.scene as unknown as N;
    const heard: string[] = [];
    s.game.events.on(SOUND_CUE_EVENT, (id) => heard.push(id));
    return { s, heard };
  }
  /** Jump to just short of a fraction of the way, then run one frame that passes it. */
  function pass(s: N, fraction: number): void {
    // Keep the ship by the friend, so the attempt never ends for being out of range.
    s.player = leaderPos(0, false);
    s.state = { ...s.state, progressMs: s.cfg.winMs * fraction - 1 };
    h.update(16);
  }
  /** Park a hazard on the ship with one hit to go, so the next frame ends the attempt. */
  function bumpOut(s: N): void {
    s.state = { ...s.state, hits: s.cfg.maxHits - 1 };
    s.hazards = [{ x: s.player.x, y: s.player.y, r: 30, speed: 0 }];
  }

  it('plays one note on passing 25%, and none on the frames after', () => {
    const { s, heard } = start();
    pass(s, 0.2);
    expect(heard).toEqual([]);
    pass(s, 0.25);
    expect(heard).toEqual([progressNoteId(0)]);
    for (let i = 0; i < 5; i += 1) h.update(16);
    expect(heard).toEqual([progressNoteId(0)]);
    h.shutdown();
  });

  it('plays three rising notes at 25%, 50% and 75%, and no more', () => {
    const { s, heard } = start();
    for (const f of [0.25, 0.5, 0.75, 0.9]) pass(s, f);
    expect(heard).toEqual(three);
    h.shutdown();
  });

  it('a retry starts again from the first note', () => {
    const { s, heard } = start();
    pass(s, 0.25);
    pass(s, 0.5);
    bumpOut(s);
    h.update(16);
    h.click(h.panelButton('Try again'));
    heard.length = 0;
    pass(s, 0.25);
    expect(heard).toEqual([progressNoteId(0)]);
    h.shutdown();
  });

  it('plays no note on the winning step or after the game has finished', () => {
    const { s, heard } = start();
    pass(s, 1);
    expect(heard).toEqual(['success']);
    for (let i = 0; i < 5; i += 1) h.update(16);
    expect(heard).toEqual(['success']);
    h.shutdown();
  });

  it('plays no note on the step that misses', () => {
    const { s, heard } = start();
    s.player = leaderPos(0, false);
    s.state = { ...s.state, progressMs: s.cfg.winMs * 0.25 - 1 };
    bumpOut(s);
    h.update(16);
    expect(heard).toEqual(['fail']);
    for (let i = 0; i < 5; i += 1) h.update(16);
    expect(heard).toEqual(['fail']);
    h.shutdown();
  });
});

describe('DodgeGame while the hint is open', () => {
  interface Inner {
    state: object;
    player: object;
    hazards: object[];
    elapsed: number;
    spawnIn: number;
    keys: Record<string, boolean>;
  }
  const inner = (): Inner => h.scene as unknown as Inner;
  const frozen = (): string => {
    const { state, player, hazards, elapsed, spawnIn } = inner();
    return JSON.stringify([state, player, hazards, elapsed, spawnIn]);
  };

  it.each(['Close', 'Escape', 'Hint'])('holds the flight until %s ends the hint', (how) => {
    h = createSceneHarness(DodgeGame, { init });
    h.create();
    for (let i = 0; i < 100; i += 1) h.update(16);
    inner().keys.up = true;
    h.click(h.panelButton('Hint'));
    expect(inner().keys.up).toBe(false);
    const before = frozen();
    const text = h.screenText();
    // Long enough to tire a standing ship out many times over.
    for (let i = 0; i < 5000; i += 1) h.update(50);
    expect(frozen()).toBe(before);
    expect(h.screenText()).toBe(text);
    expect(h.cues).toEqual([]);

    const elapsed = inner().elapsed;
    if (how === 'Escape') h.press('Escape');
    else h.click(h.panelButton(how));
    h.update(16);
    expect(inner().elapsed).toBe(elapsed + 16);
  });
});

describe.each(['ch01.game', 'ch11.game'])(
  'DodgeGame %s words clear of the mission line and Privacy',
  (id) => {
    type Box = InstanceType<typeof FakeNode> & { offsetTop: number; scrollTop: number };
    class FakeObserver {
      static all: FakeObserver[] = [];
      live = true;
      readonly seen: unknown[] = [];
      constructor(readonly fire: () => void) {
        FakeObserver.all.push(this);
      }
      observe(node: unknown): void {
        this.seen.push(node);
      }
      disconnect(): void {
        this.live = false;
      }
    }
    const frames = new Map<number, () => void>();
    let frameId = 0;
    const flush = (): void => {
      const due = [...frames.values()];
      frames.clear();
      for (const fn of due) fn();
    };
    const game = { ...init, spec: { ...spec, id } } as MiniGameInit;

    beforeEach(() => {
      FakeObserver.all = [];
      frames.clear();
      vi.stubGlobal('ResizeObserver', FakeObserver);
      vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
        frames.set(++frameId, fn);
        return frameId;
      });
      vi.stubGlobal('cancelAnimationFrame', (i: number) => void frames.delete(i));
    });
    afterEach(() => void vi.unstubAllGlobals());

    type Play = {
      player: { x: number; y: number };
      target: { x: number; y: number } | null;
      dragging: boolean;
      keys: { up: boolean };
      ended: boolean;
      input: { keyboard: { emit(e: string, ev: unknown): void } };
      game: {
        canvas: { getBoundingClientRect(): object };
        scale: { emit(e: string): void; listenerCount(e: string): number };
      };
    };
    const play = (): Play => h.scene as unknown as Play;

    /**
     * A 640x360 frame: the mission line ends at 162, Privacy starts at 549, 308, and the block's
     * own top is `natural` while it stands on the bottom edge. `at` moves the frame or the link.
     */
    function measure(
      natural: number,
      at: { width?: number; linkLeft?: number; linkTop?: number } = {},
    ): { root: Box; progress: Box; msg: Box } {
      const { width = 640, linkLeft = 549, linkTop = 308 } = at;
      const all = (document.body as unknown as FakeDocument['body']).all();
      const root = all.find((n) => n.attrs['data-dodge-ui'] !== undefined) as Box;
      const progress = all.find((n) => n.attrs['data-dodge-progress'] !== undefined) as Box;
      const msg = all.find((n) => n.attrs['aria-live'] === 'polite' && n.parent === root) as Box;
      const mission = all.find((n) => n.attrs['data-mission'] !== undefined) as Box;
      Object.assign(mission, { offsetTop: 36, offsetHeight: 126 });
      Object.assign(root, { clientWidth: 625, scrollTop: 0 });
      Object.defineProperty(root, 'offsetTop', {
        configurable: true,
        get: () => (root.style.top ? Number.parseFloat(root.style.top) : natural),
      });
      root.parent!.getBoundingClientRect = () => ({ left: 0, top: 0, width, height: 360 });
      play().game.canvas.getBoundingClientRect = () => ({
        left: 0,
        top: 0,
        width: 640,
        height: 360,
      });
      Object.assign(document, {
        getElementById: (i: string) =>
          i === 'privacy-link'
            ? {
                getBoundingClientRect: () => ({
                  left: linkLeft,
                  top: linkTop,
                  width: 83,
                  height: 44,
                }),
              }
            : null,
      });
      return { root, progress, msg };
    }

    /** The first size report a browser sends once the nodes are observed. */
    function report(): void {
      FakeObserver.all.at(-1)?.fire();
      flush();
    }

    function start(natural: number): { root: Box; progress: Box; msg: Box } {
      h = createSceneHarness(DodgeGame, { init: game });
      h.create();
      return measure(natural);
    }

    const pointer = (
      node: Box,
      type: string,
      x: number,
      y: number,
      offsetX = 10,
      press: { button?: number; ctrlKey?: boolean } = {},
    ): void => {
      for (const fn of node.listeners[type] ?? [])
        fn({ target: node, offsetX, clientX: x, clientY: y, pointerId: 1, ...press });
    };

    /** An arrow keydown as Phaser passes it on; true when the game stopped the browser's scroll. */
    const arrow = (target: unknown): boolean => {
      let prevented = false;
      play().input.keyboard.emit('keydown-UP', {
        target,
        preventDefault: () => (prevented = true),
      });
      return prevented;
    };

    it('scrolls between the mission line and Privacy when it would not fit', () => {
      const { root, progress, msg } = start(134);
      report();
      expect(root.style).toMatchObject({
        top: '162px',
        bottom: '52px',
        overflowY: 'auto',
        pointerEvents: 'auto',
        display: 'flex',
        flexDirection: 'column',
      });
      expect([msg.style.order, progress.style.order]).toEqual(['-2', '-1']);
      expect(msg.style.maxWidth).toBe('640px');
    });

    it('gives up the panel room before it makes the words scroll (T-2048)', () => {
      const { root } = start(280);
      // Padding and lift push the block 14px up, into the mission line.
      Object.defineProperty(root, 'offsetTop', {
        configurable: true,
        get: () => (root.style.padding === '0' ? 168 : 154),
      });
      report();
      expect(root.style).toMatchObject({ padding: '0', maxWidth: '100%', marginBottom: '0' });
      // With no padding, smaller corners, which do not cut into the words.
      expect((root.style as unknown as Record<string, string>).borderRadius).toBe('4px');
      expect(root.style.top || '').toBe('');
      expect(root.style.overflowY || '').toBe('');
    });

    it('takes the panel room back when the words fit again (T-2048)', () => {
      const { root } = start(134);
      report();
      expect(root.style).toMatchObject({ padding: '0', marginBottom: '0' });
      measure(280);
      play().game.scale.emit('resize');
      flush();
      expect(root.style).toMatchObject({ padding: '6px 10px 0', marginBottom: '8px' });
      expect((root.style as unknown as Record<string, string>).borderRadius).toBe('16px');
    });

    it('goes back to the top of the box for each new line', () => {
      const { root } = start(134);
      report();
      root.scrollTop = 40;
      forceMiss(h);
      expect(root.scrollTop).toBe(0);
      expect(root.style.top).toBe('162px');
    });

    it('is left as it was when it fits under the mission line', () => {
      const { root } = start(280);
      report();
      expect(root.style.overflowY || '').toBe('');
      expect(root.style.top || '').toBe('');
      expect(root.style.bottom).toBe('12px');
      expect(root.style.pointerEvents || 'none').toBe('none');
      expect(arrow(root)).toBe(false);
    });

    it('ends the message short of Privacy, and widens it again in a wide window', () => {
      const { msg } = start(280);
      report();
      const width = Number.parseFloat(msg.style.maxWidth ?? '');
      expect((640 + width) / 2).toBeLessThanOrEqual(549);
      measure(280, { width: 1280, linkLeft: 1209 });
      play().game.scale.emit('resize');
      flush();
      expect(msg.style.maxWidth).toBe('640px');
    });

    it('keeps the full width while no line of the words reaches Privacy', () => {
      const { msg } = start(280);
      // The lines a browser would report for the message.
      let right = 540;
      Object.assign(document, {
        createRange: () => ({
          selectNodeContents: () => {},
          getClientRects: () => [{ left: 100, right, top: 310, bottom: 340 }],
        }),
      });
      report();
      expect(msg.style.maxWidth).toBe('640px');
      right = 600;
      play().game.scale.emit('resize');
      flush();
      expect(Number.parseFloat(msg.style.maxWidth ?? '')).toBeLessThan(640);
    });

    it('gives the usual layout back when the window grows, after one frame', () => {
      const { root, progress, msg } = start(134);
      report();
      measure(280);
      play().game.scale.emit('resize');
      expect(root.style.top).toBe('162px');
      flush();
      expect(root.style).toMatchObject({
        top: '',
        bottom: '12px',
        overflowY: '',
        pointerEvents: 'none',
        display: '',
        flexDirection: '',
      });
      expect([msg.style.order, progress.style.order]).toEqual(['', '']);
    });

    it('steers by a press and drag on the scrolling words, as on the canvas', () => {
      const { root } = start(134);
      report();
      pointer(root, 'pointerdown', 320, 250);
      expect(play().target).toEqual({ x: 640, y: 500 });
      pointer(root, 'pointermove', 400, 200);
      expect(play().target).toEqual({ x: 800, y: 400 });
      const x = play().player.x;
      h.update(50);
      expect(play().player.x).toBeGreaterThan(x);
      pointer(root, 'pointerup', 400, 200);
      expect([play().dragging, play().target]).toEqual([false, null]);
      pointer(root, 'pointermove', 100, 200);
      expect(play().target).toBeNull();
    });

    it.each(MENU_PRESSES)('does not steer from a %s on the words', (_name, button, ctrlKey) => {
      const { root } = start(134);
      report();
      const capture = vi.fn();
      Object.assign(root, { setPointerCapture: capture });
      pointer(root, 'pointerdown', 320, 250, 10, { button, ctrlKey });
      pointer(root, 'pointermove', 400, 200);
      expect([play().dragging, play().target]).toEqual([false, null]);
      expect(capture).not.toHaveBeenCalled();
      pointer(root, 'pointerdown', 320, 250, 10, { button: 0, ctrlKey: false });
      expect(play().target).toEqual({ x: 640, y: 500 });
      expect(capture).toHaveBeenCalledWith(1);
    });

    it('ends a drag on the words when the box loses the pointer, and does so twice safely', () => {
      const { root } = start(134);
      report();
      pointer(root, 'pointerdown', 320, 250);
      pointer(root, 'lostpointercapture', 320, 250);
      expect([play().dragging, play().target]).toEqual([false, null]);
      pointer(root, 'pointermove', 400, 200);
      expect(play().target).toBeNull();
      // As a browser sends it after a normal lift.
      pointer(root, 'pointerdown', 320, 250);
      pointer(root, 'pointerup', 320, 250);
      pointer(root, 'lostpointercapture', 320, 250);
      expect([play().dragging, play().target]).toEqual([false, null]);
    });

    it('follows a drag that began on the canvas across the words', () => {
      const { root } = start(134);
      report();
      play().dragging = true;
      pointer(root, 'pointermove', 100, 180);
      expect(play().target).toEqual({ x: 200, y: 360 });
    });

    it('does not steer from a press on the scroll bar', () => {
      const { root } = start(134);
      report();
      pointer(root, 'pointerdown', 630, 250, 630);
      expect([play().dragging, play().target]).toEqual([false, null]);
    });

    it('steers with an arrow on the box without scrolling it, until the attempt ends', () => {
      const { root } = start(134);
      report();
      expect(arrow(root)).toBe(true);
      expect(play().keys.up).toBe(true);
      expect(arrow({ tagName: 'BUTTON' })).toBe(false);
      h.click(h.panelButton('Hint'));
      expect(arrow(root)).toBe(false);
      h.click(h.panelButton('Hint'));
      play().ended = true;
      expect(arrow(root)).toBe(false);
    });

    it('drops its observer, resize listener and pending frame on each of two restarts', () => {
      h = createSceneHarness(DodgeGame, { init: game });
      for (let run = 0; run < 3; run++) {
        h.create();
        const seen = FakeObserver.all.at(-1)!;
        expect(seen.seen).toHaveLength(2);
        expect(play().game.scale.listenerCount('resize')).toBe(2);
        seen.fire();
        expect(frames.size).toBe(1);
        h.shutdown();
        expect(seen.live).toBe(false);
        expect(frames.size).toBe(0);
        expect(play().game.scale.listenerCount('resize')).toBe(0);
      }
      expect(h.liveDomNodes()).toBe(0);
    });
  },
);

describe('DodgeGame art (T-2048)', () => {
  type Call = { m: string; a: unknown[] };
  type D = { gfx: unknown; onHighContrastChange(on: boolean): void; root: FakeNode };
  type Art = { visible: boolean; at: number[] };

  /** Starts `id` with every baked picture and every call on the live graphics recorded. */
  function start(id: string, hc = false) {
    h = createSceneHarness(DodgeGame, { init: { ...init, spec: { ...spec, id } } });
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    const images: Art[] = [];
    (h.scene as unknown as { add: { image(): unknown } }).add.image = () => {
      const art: Art = { visible: true, at: [] };
      images.push(art);
      const image = {
        setDisplayOrigin: () => image,
        setAlpha: () => image,
        setPosition: (x: number, y: number) => ((art.at = [x, y]), image),
        setVisible: (on: boolean) => ((art.visible = on), image),
        destroy: () => undefined,
      };
      return image;
    };
    h.create();
    const calls: Call[] = [];
    const proxy: unknown = new Proxy(() => proxy, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: unknown[]) => {
              calls.push({ m: String(m), a });
              return proxy;
            },
    });
    const s = h.scene as unknown as D & { player: { x: number; y: number } };
    s.gfx = proxy;
    vi.mocked(drawCastGlyph).mockClear();
    return { s, calls, images };
  }

  // Behind the Menu the scene is paused before any update: what build() left is what shows.
  it.each(['ch01.game', 'ch11.game'])('%s places both halos before the first update', (id) => {
    const { s, images } = start(id);
    const leader = leaderPos(0, false);
    // The halos are baked last: the leader's, then the player's.
    expect(images.slice(-2).map((art) => art.at)).toEqual([
      [leader.x, leader.y],
      [s.player.x, s.player.y],
    ]);
    h.shutdown();
  });

  it.each(['ch01.game', 'ch11.game'])(
    '%s draws the progress bar low down, away from the sound caption',
    (id) => {
      const { calls } = start(id);
      h.update(16);
      const bars = calls.filter((c) => c.m === 'fillRect' && c.a[2] === 800);
      expect(bars.length).toBeGreaterThan(0);
      for (const bar of bars) expect(bar.a[1] as number).toBeGreaterThan(700);
      h.shutdown();
    },
  );

  it('puts the words on a see-through panel only as wide as they are', () => {
    const { s } = start('ch01.game');
    const style = s.root.style as unknown as Record<string, string>;
    expect(style.cssText).toContain('width:fit-content');
    const see = /^rgba\(\d+,\d+,\d+,0\.[1-7]\d*\)$/;
    expect(style.background).toMatch(see);
    s.onHighContrastChange(true);
    expect(style.background).toMatch(see);
    expect(style.background).toContain('rgba(0,0,0,');
    h.shutdown();
  });

  it('draws Tachyon a little larger than the hit circle, and at true size in high contrast', () => {
    const scales = (hc: boolean): number[] => {
      const { calls } = start('ch11.game', hc);
      h.update(16);
      expect(vi.mocked(drawCastGlyph).mock.calls[0]?.[3]).toBe(PLAYER_RADIUS);
      h.shutdown();
      h.restore();
      return calls.filter((c) => c.m === 'scaleCanvas').map((c) => c.a[0] as number);
    };
    const usual = scales(false);
    expect(usual).toHaveLength(1);
    expect(usual[0]).toBeGreaterThan(1);
    expect(usual[0]).toBeLessThanOrEqual(1.2);
    expect(scales(true)).toHaveLength(0);
  });

  it.each(['ch01.game', 'ch11.game'])(
    '%s bakes its still scenery once, moves the halo with Tachyon and hides it in high contrast',
    (id) => {
      const { s, images } = start(id);
      const count = images.length;
      expect(count).toBeGreaterThan(1);
      h.update(16);
      h.update(16);
      expect(images).toHaveLength(count);
      expect(images.some((i) => i.at[0] === s.player.x && i.at[1] === s.player.y)).toBe(true);
      expect(images.every((i) => i.visible)).toBe(true);
      s.onHighContrastChange(true);
      expect(images.some((i) => i.visible)).toBe(false);
      s.onHighContrastChange(false);
      expect(images.every((i) => i.visible)).toBe(true);
      h.shutdown();
    },
  );
});

describe('DodgeGame contrast under the words panel (T-2048)', () => {
  type Rgb = number[];
  type Vec = { x: number; y: number };
  type Shape = { colour: number; alpha: number; reach(at: Vec): number; near(at: Vec): number };
  type C = {
    gfx: unknown;
    root: FakeNode;
    player: Vec;
    leader: Vec;
    hazards: { x: number; y: number; r: number; speed: number }[];
  };

  const rgb = (n: number): Rgb => [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const over = (top: Rgb, a: number, under: Rgb): Rgb =>
    top.map((v, i) => v * a + (under[i] ?? 0) * (1 - a));
  const luminance = (c: Rgb): number => {
    const [r = 0, g = 0, b = 0] = c.map((v) =>
      v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
    );
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: Rgb, b: Rgb): number => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
    return (hi + 0.05) / (lo + 0.05);
  };

  /** The shared sky's own colours: each gradient stop, bare and under each glow at its peak. */
  function skyColours(): Rgb[] {
    let css = '';
    const node = () => ({
      style: {
        set cssText(v: string) {
          css = v;
        },
      },
      setAttribute: () => undefined,
    });
    const doc = {
      body: { prepend: () => undefined },
      head: { append: () => undefined },
      createElement: node,
    };
    mountMiniGameSky(doc as unknown as Document, 'dodge');
    const stops = [...css.matchAll(/#([0-9a-f]{6})/gi)].map((m) => rgb(parseInt(m[1]!, 16)));
    const glows = [...css.matchAll(/rgba\((\d+),(\d+),(\d+),(0\.\d+)\)/g)];
    expect(stops.length).toBeGreaterThan(1);
    expect(glows.length).toBeGreaterThan(0);
    return stops.flatMap((stop) => [
      stop,
      ...glows.map((m) => over([Number(m[1]), Number(m[2]), Number(m[3])], Number(m[4]), stop)),
    ]);
  }

  /** One frame with two hazards, the smallest and the largest, and every filled shape. */
  function frame(id: string, shownW = 1280) {
    h = createSceneHarness(DodgeGame, { init: { ...init, spec: { ...spec, id } } });
    h.create();
    Object.assign((h.scene as unknown as { game: { scale: object } }).game.scale, {
      displaySize: { width: shownW },
    });
    const s = h.scene as unknown as C;
    const shapes: Shape[] = [];
    let colour = 0;
    let alpha = 1;
    const far = (at: Vec, p: Vec): number => Math.hypot(p.x - at.x, p.y - at.y);
    const points = (list: Vec[]): void => {
      shapes.push({
        colour,
        alpha,
        reach: (at) => Math.max(...list.map((p) => far(at, p))),
        near: (at) => Math.min(...list.map((p) => far(at, p))),
      });
    };
    const record: Record<string, (...a: never[]) => void> = {
      fillStyle: (c: number, a = 1) => {
        colour = c;
        alpha = a;
      },
      fillPoints: (list: Vec[]) => points(list),
      fillCircle: (x: number, y: number, r: number) => {
        shapes.push({
          colour,
          alpha,
          reach: (at) => far(at, { x, y }) + r,
          near: (at) => far(at, { x, y }),
        });
      },
    };
    const proxy: unknown = new Proxy({}, { get: (_t, m) => record[String(m)] ?? (() => proxy) });
    s.gfx = proxy;
    s.hazards = [
      { x: 500, y: 200, r: 20, speed: 0 },
      { x: 700, y: 500, r: 42, speed: 0 },
    ];
    h.update(16);
    const style = s.root.style as unknown as Record<string, string>;
    const panel = /^rgba\((\d+),(\d+),(\d+),(0?\.\d+)\)$/.exec(style.background ?? '')!;
    const tint = [Number(panel[1]), Number(panel[2]), Number(panel[3])];
    /** The colour a child sees for `c` behind the panel. */
    const under = (c: Rgb): Rgb => over(tint, Number(panel[4]), c);
    return { s, shapes, under, css: style.cssText ?? '' };
  }

  /** Everything that flies, with how far its picture may reach from its centre. */
  const flying = (s: C, id: string) => [
    ...s.hazards.map((o) => ({ name: 'hazard ' + o.r, at: o, limit: o.r * 1.1 })),
    { name: 'Tachyon', at: s.player, limit: PLAYER_RADIUS * 1.2 },
    ...(id === 'ch01.game' ? [{ name: 'Tera', at: s.leader, limit: 16 * 1.6 + 0.01 }] : []),
  ];

  it.each(['ch01.game', 'ch11.game'])(
    '%s shows the edge of all that flies at 3 to 1 or more, without growing it',
    (id) => {
      const { s, shapes, under } = frame(id);
      for (const { name, at, limit } of flying(s, id)) {
        const own = shapes.filter((p) => p.near(at) <= limit && p.reach(at) <= limit * 1.7);
        const solid = own.filter((p) => p.alpha === 1);
        expect(solid.length, name).toBeGreaterThan(0);
        const edge = solid.reduce((a, b) => (b.reach(at) > a.reach(at) ? b : a));
        expect(edge.reach(at), name).toBeLessThanOrEqual(limit);
        for (const sky of skyColours()) {
          // Its own glow, if it has one, lies between it and the sky.
          const behind = own
            .filter((p) => p.alpha < 1 && p.reach(at) >= edge.reach(at))
            .reduce((c, p) => over(rgb(p.colour), p.alpha, c), sky);
          expect(contrast(under(rgb(edge.colour)), under(behind)), name).toBeGreaterThanOrEqual(3);
        }
      }
      h.shutdown();
    },
  );

  it.each(['ch01.game', 'ch11.game'])(
    '%s keeps the words at 4.5 to 1 or more over the brightest thing behind them',
    (id) => {
      const { shapes, under, css } = frame(id);
      expect(css).toContain('color:#fff;');
      const brightest = shapes
        .map((p) => rgb(p.colour))
        .reduce((a, b) => (luminance(b) > luminance(a) ? b : a));
      expect(luminance(brightest)).toBeGreaterThan(0.9);
      expect(contrast([255, 255, 255], under(brightest))).toBeGreaterThanOrEqual(4.5);
      h.shutdown();
    },
  );

  it.each(['ch01.game', 'ch11.game'])(
    '%s keeps the pale rim about 2 to 3 CSS px wide in small windows too',
    (id) => {
      for (const shownW of [1280, 640, 480]) {
        const { s, shapes } = frame(id, shownW);
        for (const o of s.hazards) {
          const [edge = 0, next = 0] = shapes
            .filter((p) => p.alpha === 1 && p.near(o) <= o.r)
            .map((p) => p.reach(o))
            .sort((a, b) => b - a);
          const css = ((edge - next) * shownW) / 1280;
          expect(css, `${shownW}`).toBeGreaterThan(1.7);
          expect(css, `${shownW}`).toBeLessThan(3.3);
        }
        h.shutdown();
        h.restore();
      }
    },
  );

  it.each(['ch01.game', 'ch11.game'])(
    '%s gives the mission line a dark halo, as pale rims fly behind it',
    (id) => {
      const { s } = frame(id);
      const scene = s as unknown as { onHighContrastChange(on: boolean): void };
      const mission = s.root.parentElement!.querySelectorAll('[data-mission]')[0]!;
      const halo = (): string => (mission.style as unknown as Record<string, string>).textShadow!;
      expect(halo()).toContain('#0b0e2a');
      // High contrast has no pale rim and stays as it was, also when it changes mid-game.
      scene.onHighContrastChange(true);
      expect(halo()).toBe('');
      scene.onHighContrastChange(false);
      expect(halo()).toContain('#0b0e2a');
      h.shutdown();
    },
  );

  it('ch11 makes one crater of a rock much smaller than another, so it is no face', () => {
    const { s, shapes } = frame('ch11.game');
    for (const rock of s.hazards) {
      const hollows = shapes
        .filter((p) => p.colour === 0x4a445c && p.near(rock) < rock.r)
        .map((p) => p.reach(rock) - p.near(rock));
      expect(hollows).toHaveLength(3);
      expect(Math.max(...hollows)).toBeGreaterThanOrEqual(2 * Math.min(...hollows));
    }
    h.shutdown();
  });
});
