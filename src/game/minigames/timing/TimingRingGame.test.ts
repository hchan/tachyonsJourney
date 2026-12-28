import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../../story/types';
import type { FakeDocument, FakeNode } from '../testing/sceneHarness';

vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());
vi.mock('../winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('../testing/sceneHarness');
const { winSparkle } = await import('../winSparkle');
const { TimingRingGame, WIN_LINE } = await import('./TimingRingGame');
const { CAST_GLYPHS } = await import('../castGlyph');
const { FAR_PHASE, ORBIT_MS, TAPS_TO_ESCAPE, orbitPeriodMs, phaseAt } = await import('../../../core/timingRing');
const { ch06 } = await import('../../../story/chapters/ch06-circle-of-life');
const { SOUND_CUE_EVENT } = await import('../../../core/audio/cueEvents');
const { progressNoteId } = await import('../../../core/audio/progressNotes');

/** The lap under reduced motion on the game's oval, 280 by 192 (see 'draws the oval'). */
const CALM_LAP = orbitPeriodMs(true, 280, 192);
const lapMs = (calm: boolean): number => (calm ? CALM_LAP : ORBIT_MS);

const spec: MiniGameSpec = {
  id: 'ch09.game',
  family: 'tap-sync',
  mission: 'Mission text',
  howToPlay: 'How to play text',
  hint: 'Shared hint text',
};
const init = {
  chapterId: 'ch09-smartest-man',
  spec,
  difficulty: 'normal',
  reducedMotion: false,
  seed: 1,
} as MiniGameInit;

type H = ReturnType<typeof createSceneHarness<InstanceType<typeof TimingRingGame>>>;
/** Tapping at time 0 is far from the furthest point: a mistimed tap. */
function tapWrong(h: H): void {
  (h.scene as unknown as { onTap(): void }).onTap();
}
/** The first mistimed tap of an attempt is a free warm-up; this spends it, then misses for real. */
function forceMiss(h: H): void {
  const before = h.cues.length;
  tapWrong(h);
  if (h.cues.length === before) tapWrong(h);
}

let h: ReturnType<typeof createSceneHarness<InstanceType<typeof TimingRingGame>>>;
afterEach(() => h?.restore());

describe('TimingRingGame attempt panel', () => {
  it('shows the shared panel on a miss, Skip from the 2nd miss, and tears down', () => {
    h = createSceneHarness(TimingRingGame, { init });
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
        chapterId: 'ch09-smartest-man',
        miniGameId: 'ch09.game',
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

  it('ignores taps while the panel is open, and counts again after Retry', () => {
    h = createSceneHarness(TimingRingGame, { init });
    h.create();
    forceMiss(h);
    forceMiss(h);
    forceMiss(h);
    expect(h.cues).toEqual(['fail']);
    h.click(h.panelButton('Try again'));
    forceMiss(h);
    expect(h.cues).toEqual(['fail', 'fail']);
  });
});

describe('TimingRingGame free warm-up tap', () => {
  it('first wrong tap only hints, the second misses, and Retry restores the free try', () => {
    h = createSceneHarness(TimingRingGame, { init });
    h.create();
    const win = (): number =>
      (h.scene as unknown as { state: { windowMs: number } }).state.windowMs;
    const before = win();
    tapWrong(h);
    expect(h.cues).toEqual([]);
    expect(h.panelButton('Try again')?.hidden ?? true).toBe(true);
    expect(h.results).toEqual([]);
    expect(win()).toBeLessThanOrEqual(before);
    tapWrong(h);
    expect(h.cues).toEqual(['fail']);
    expect(h.panelButton('Try again')?.hidden).toBe(false);
    h.click(h.panelButton('Try again'));
    tapWrong(h);
    expect(h.cues).toEqual(['fail']);
    expect(h.panelButton('Try again')?.hidden ?? true).toBe(true);
    tapWrong(h);
    expect(h.cues).toEqual(['fail', 'fail']);
  });
});

describe('TimingRingGame Retry and held Space', () => {
  const state = (): { onTime: number; windowMs: number } =>
    (h.scene as unknown as { state: { onTime: number; windowMs: number } }).state;
  const far = ORBIT_MS * FAR_PHASE;

  it('keeps on-time taps and the widened window across Retry', () => {
    h = createSceneHarness(TimingRingGame, { init });
    h.create();
    h.scene.time.now = far;
    (h.scene as unknown as { startedAt: number }).startedAt = 0;
    (h.scene as unknown as { onTap(): void }).onTap();
    expect(state().onTime).toBe(1);
    const afterWin = state().windowMs;
    h.scene.time.now = 0;
    forceMiss(h);
    const widened = state().windowMs;
    expect(widened).toBeGreaterThan(afterWin);
    h.click(h.panelButton('Try again'));
    expect(state().onTime).toBe(1);
    expect(state().windowMs).toBe(widened);
    const start = h.scene.time.now;
    h.scene.time.now = start + far;
    (h.scene as unknown as { onTap(): void }).onTap();
    expect(state().onTime).toBe(2);
  });

  it('counts a held Space once', () => {
    h = createSceneHarness(TimingRingGame, { init });
    h.create();
    const kb = (h.scene as unknown as { input: { keyboard: unknown } }).input.keyboard as {
      emit?: (k: string, e: unknown) => void;
    };
    h.scene.time.now = 0;
    const before = state().windowMs;
    kb.emit?.('keydown-SPACE', { repeat: true });
    kb.emit?.('keydown-SPACE', { repeat: true });
    expect(h.cues).toEqual([]);
    expect(state().windowMs).toBe(before);
    kb.emit?.('keydown-SPACE', { repeat: false });
    kb.emit?.('keydown-SPACE', { repeat: false });
    expect(h.cues).toEqual(['fail']);
  });
});

describe('TimingRingGame progress line', () => {
  it('reads 0 of 3 right after build and counts up', () => {
    h = createSceneHarness(TimingRingGame, { init });
    h.create();
    expect(h.screenText()).toContain(`Good taps: 0 of ${TAPS_TO_ESCAPE}`);
    h.scene.time.now = ORBIT_MS * FAR_PHASE;
    (h.scene as unknown as { startedAt: number }).startedAt = 0;
    (h.scene as unknown as { onTap(): void }).onTap();
    expect(h.screenText()).toContain(`Good taps: 1 of ${TAPS_TO_ESCAPE}`);
  });
});

describe('ch06 horizon wording', () => {
  it('win line matches the far-point tap, and the how-to-play is unambiguous', () => {
    expect(WIN_LINE).toBe('Tachyon swung free, well away from the horizon! Phew ...');
    const g = ch06.miniGame;
    expect(g.howToPlay).toBe(
      'In this game, Tachyon circles on an oval path. When he is on the lit path at the far end, tap or press Space; three good taps set him free!',
    );
    expect(g.howToPlay).toContain('three good taps');
    expect(g.hint.split(/\s+/).length).toBeLessThanOrEqual(30);
    expect(g.mission).toContain('the edge of no return');
    const escape = ch06.beats.find((b) => b.id === 'ch06.escape');
    expect(escape?.lines[0]?.text).toBe(
      'Nothing leaves a real black hole, not even light. But our story is a what-if: Tachyon is faster than light, so he swung free.',
    );
    const fact = ch06.facts.find((f) => f.id === 'ch06.fact.black-hole');
    expect(fact?.body).toContain('event horizon');
    expect(fact?.tag).toBe('established');
  });
});

describe('TimingRingGame live reduced motion', () => {
  it('snaps the win fade when reduced motion turns on, and OFF restarts nothing', async () => {
    const { FakeEmitter } = await import('../testing/sceneHarness');
    h = createSceneHarness(TimingRingGame, { init });
    const bus = new FakeEmitter();
    (h.scene as unknown as { registry: Record<string, unknown> }).registry.events = bus;
    h.create();
    const ring = {
      alpha: 1,
      setAlpha(a: number) {
        this.alpha = a;
        return this;
      },
      setRadius() {
        return this;
      },
    };
    (h.scene as unknown as { ring: unknown }).ring = ring;
    h.scene.time.now = 0;
    (h.scene as unknown as { flash(): void }).flash();
    expect(h.tweens).toHaveLength(1);
    bus.emit('changedata-reducedMotion', undefined, true);
    expect(h.killedTweenTargets).toContain(ring);
    expect(ring.alpha).toBe(0.4);
    bus.emit('changedata-reducedMotion', undefined, false);
    expect(h.tweens).toHaveLength(1);
  });
});

describe('TimingRingGame reduced-motion listener across restart', () => {
  it('leaves exactly one registry listener after shutdown, init and create again', async () => {
    const { FakeEmitter } = await import('../testing/sceneHarness');
    h = createSceneHarness(TimingRingGame, { init });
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

function missionLines(): number {
  const doc = (globalThis as unknown as { document: InstanceType<typeof FakeDocument> }).document;
  return doc.body.all().filter((n) => n.attrs['data-mission'] !== undefined).length;
}

describe('TimingRingGame full teardown', () => {
  it('leaves no DOM (mission line included), listeners, timers or tweens after shutdown', async () => {
    const { FakeEmitter } = await import('../testing/sceneHarness');
    h = createSceneHarness(TimingRingGame, { init });
    const bus = new FakeEmitter();
    (h.scene as unknown as { registry: Record<string, unknown> }).registry.events = bus;
    h.create();
    forceMiss(h);
    expect(missionLines()).toBe(1);
    expect(h.liveDomNodes()).toBeGreaterThan(0);
    h.shutdown();
    expect(missionLines()).toBe(0);
    expect(h.liveDomNodes()).toBe(0);
    expect(h.windowListeners()).toBe(0);
    expect(h.sceneListeners()).toBe(0);
    expect(bus.listenerCount()).toBe(0);
    expect(h.timers.every((t) => t.removed)).toBe(true);
    expect(h.tweens.every((t) => t.removed)).toBe(true);
  });

  it('does not pile up DOM or listeners across restarts', async () => {
    const { FakeEmitter } = await import('../testing/sceneHarness');
    h = createSceneHarness(TimingRingGame, { init });
    const bus = new FakeEmitter();
    (h.scene as unknown as { registry: Record<string, unknown> }).registry.events = bus;
    h.create();
    const nodes = h.liveDomNodes();
    h.shutdown();
    h.create();
    const sceneListeners = h.sceneListeners();
    // The game's own three, and two for each of its four baked pictures (stillArt).
    expect(sceneListeners).toBeLessThanOrEqual(3 + 4 * 2);
    for (let i = 0; i < 3; i++) {
      h.shutdown();
      h.create();
    }
    expect(missionLines()).toBe(1);
    expect(h.liveDomNodes()).toBe(nodes);
    expect(h.sceneListeners()).toBe(sceneListeners);
    expect(h.windowListeners()).toBeLessThanOrEqual(1);
    expect(bus.listenerCount()).toBe(1);
    h.shutdown();
    expect(h.liveDomNodes()).toBe(0);
    expect(missionLines()).toBe(0);
  });
});

describe('TimingRingGame win sparkle', () => {
  it.each([false, true])('sparkles once on the winning tap (reducedMotion %s)', (reducedMotion) => {
    h = createSceneHarness(TimingRingGame, { init: { ...init, reducedMotion } as MiniGameInit });
    h.create();
    vi.mocked(winSparkle).mockClear();
    const sc = h.scene as unknown as { onTap(): void; startedAt: number };
    sc.startedAt = 0;
    for (let i = 0; i < 20 && h.results.length === 0; i++) {
      h.scene.time.now = lapMs(reducedMotion) * (FAR_PHASE + i);
      sc.onTap();
    }
    expect(winSparkle).toHaveBeenCalledTimes(1);
    expect(vi.mocked(winSparkle).mock.calls[0]?.[3]).toBe(reducedMotion);
  });
});

/** A tap on the game canvas, by the route Phaser uses for one: the scene's own input. */
function pointerdown(): void {
  (h.scene as unknown as { input: { emit(e: string): void } }).input.emit('pointerdown');
}

describe('TimingRingGame pointer win', () => {
  it('reports won exactly once after on-time pointer taps, and ignores later taps', () => {
    h = createSceneHarness(TimingRingGame, { init });
    h.create();
    (h.scene as unknown as { startedAt: number }).startedAt = 0;
    for (let i = 0; i < TAPS_TO_ESCAPE; i++) {
      expect(h.results).toEqual([]);
      h.scene.time.now = ORBIT_MS * FAR_PHASE + i * ORBIT_MS;
      pointerdown();
    }
    expect(h.results).toEqual([
      { chapterId: 'ch09-smartest-man', miniGameId: 'ch09.game', outcome: 'won', failedAttempts: 0 },
    ]);
    expect(h.cues).not.toContain('fail');
    h.scene.time.now += ORBIT_MS;
    pointerdown();
    pointerdown();
    expect(h.results).toHaveLength(1);
    expect(h.finishEvents).toHaveLength(1);
  });
});

type Call = { m: string; a: number[] };
type Painted = { name: string; calls: Call[] };
/** Shapes added with add.circle during the last paint(): a live one is drawn again each frame. */
let liveCircles = 0;
/**
 * Builds the game with a Graphics that records, split into the pictures baked from it: each ends
 * at its generateTexture call, keyed `still:<scene>:<name>`. `after` runs before shutdown.
 */
function paint(hc: boolean, after?: () => void): Painted[] {
  const pictures: Painted[] = [];
  let calls: Call[] = [];
  const proxy: unknown = new Proxy(() => proxy, {
    get: (_t, m) =>
      m === 'then'
        ? undefined
        : (...a: unknown[]) => {
            if (m === 'generateTexture') {
              pictures.push({ name: String(a[0]).split(':').at(-1)!, calls });
              calls = [];
            } else calls.push({ m: String(m), a: a as number[] });
            return proxy;
          },
  });
  h = createSceneHarness(TimingRingGame, { init });
  (document as unknown as { documentElement: unknown }).documentElement = {
    getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
  };
  const add = (h.scene as unknown as { add: Record<string, unknown> }).add;
  add.graphics = () => proxy;
  liveCircles = 0;
  add.circle = () => {
    liveCircles += 1;
    return proxy;
  };
  h.create();
  after?.();
  h.shutdown();
  return pictures;
}
const of = (pictures: Painted[], name: string): Call[] =>
  pictures.find((p) => p.name === name)?.calls ?? [];
const all = (calls: Call[], m: string): number[][] => calls.filter((c) => c.m === m).map((c) => c.a);

describe('TimingRingGame pictures', () => {
  it('bakes four pictures and no live shapes: orbit with black hole, lit stretch, ring, Tachyon', () => {
    const pictures = paint(false);
    expect(pictures.map((p) => p.name)).toEqual(['orbit', 'zone', 'ring', 'tachyon']);
    expect(liveCircles).toBe(0);
  });

  it('draws the oval with points close enough that no corner shows', () => {
    const ovals = all(of(paint(false), 'orbit'), 'strokeEllipse');
    expect(ovals.length).toBeGreaterThan(0);
    for (const [x, y, width, height, smoothness] of ovals) {
      expect([x, y, width, height]).toEqual([640, 330, 560, 384]);
      expect(smoothness).toBeGreaterThanOrEqual(128);
    }
  });

  it('draws Tachyon as the whole cast is drawn', () => {
    const calls = of(paint(false), 'tachyon');
    const body = calls.findIndex(
      (c) => c.m === 'fillStyle' && c.a[0] === CAST_GLYPHS.tachyon.body && c.a[1] === 1,
    );
    expect(calls[body + 1]).toEqual({ m: 'fillCircle', a: [0, 0, 22] });
  });

  it('puts a dark disc with a warm ring at the focus away from the target, never touched', () => {
    const calls = of(paint(false), 'orbit');
    // The focus of the 280 x 192 oval, on the side away from the timing ring.
    const focus = [640 - Math.sqrt(280 ** 2 - 192 ** 2), 330];
    let width = 0;
    let alpha = 1;
    let solid = 0;
    for (const { m, a } of calls) {
      if (m === 'lineStyle') width = a[0]!;
      if (m === 'fillStyle') alpha = a[1]!;
      if (m === 'fillCircle' || m === 'strokeCircle') {
        expect(a[0]).toBeCloseTo(focus[0]!, 9);
        expect(a[1]).toBe(focus[1]);
        // The ring and disc; the faint haze round them (thin see-through discs) may go further.
        if (m === 'strokeCircle') solid = Math.max(solid, a[2]! + width / 2);
        else if (alpha >= 0.5) solid = Math.max(solid, a[2]!);
      }
      if (m === 'arc') solid = Math.max(solid, a[2]! + width / 2);
    }
    // Nearest to the focus at the near end of the oval; Tachyon is 22 in radius.
    const nearest = 280 - (640 - focus[0]!);
    expect(solid).toBeGreaterThan(32);
    expect(solid).toBeLessThan(nearest - 22);
    expect(all(calls, 'fillStyle').map((a) => a[0])).toContain(0xffa63d);
    expect(all(calls, 'fillStyle').at(-1)).toEqual([0x000000, 1]);
  });

  it('gives the timing ring four pointers, and paints it again only when it shrinks', () => {
    const pictures = paint(false, () => {
      const s = h.scene as unknown as { startedAt: number; onTap(): void };
      s.startedAt = 0;
      h.scene.time.now = ORBIT_MS * FAR_PHASE;
      s.onTap();
    });
    const rings = pictures.filter((p) => p.name === 'ring');
    expect(rings).toHaveLength(2);
    for (const ring of rings) expect(all(ring.calls, 'fillTriangle')).toHaveLength(4);
    const radius = (p: Painted): number => all(p.calls, 'strokeCircle').at(-1)![2]!;
    expect(radius(rings[0]!)).toBe(420 / 8);
    expect(radius(rings[1]!)).toBe(336 / 8);
  });
});

describe('TimingRingGame high contrast', () => {
  it('draws the oval, black hole and ring as opaque white lines of at least 3 px, no glows', () => {
    const pictures = paint(true);
    for (const name of ['orbit', 'zone', 'ring']) {
      const calls = of(pictures, name);
      for (const [width, colour, alpha] of all(calls, 'lineStyle')) {
        expect(width).toBeGreaterThanOrEqual(3);
        expect([colour, alpha]).toEqual([0xffffff, 1]);
      }
      for (const [colour, alpha] of all(calls, 'fillStyle')) {
        expect([0x000000, 0xffffff]).toContain(colour);
        expect(alpha).toBe(1);
      }
    }
    expect(all(of(pictures, 'orbit'), 'strokeEllipse')).toHaveLength(1);
    expect(all(of(pictures, 'orbit'), 'strokeCircle')).toHaveLength(2);
    // Tachyon: no glow round him, and a white outline.
    const tachyon = of(pictures, 'tachyon');
    expect(all(tachyon, 'fillCircle')[0]).toEqual([0, 0, 22]);
    expect(all(tachyon, 'lineStyle')).toEqual([[3, 0xffffff, 1]]);
    expect(all(tachyon, 'strokeCircle')).toEqual([[0, 0, 22]]);
  });
});

describe('TimingRingGame reduced motion', () => {
  const placeAfter = (reducedMotion: boolean, ms: number): number[] => {
    h = createSceneHarness(TimingRingGame, { init: { ...init, reducedMotion } as MiniGameInit });
    h.create();
    (h.scene as unknown as { startedAt: number }).startedAt = 0;
    h.scene.time.now = ms;
    const t = { x: 0, y: 0, setPosition(x: number, y: number) { t.x = x; t.y = y; } };
    (h.scene as unknown as { tachyon: unknown }).tachyon = t;
    // The scene's own update: the harness's would put its own clock in time.now.
    (h.scene as unknown as { update(): void }).update();
    h.restore();
    return [t.x, t.y];
  };

  it('orbits slower: he reaches the same place later, by the longer lap', () => {
    const normal = placeAfter(false, 600);
    const calm = placeAfter(true, (600 * CALM_LAP) / ORBIT_MS);
    expect(calm[0]).toBeCloseTo(normal[0]!, 9);
    expect(calm[1]).toBeCloseTo(normal[1]!, 9);
    // At the same time he has not got as far along the way to the target (the right-hand end).
    expect(placeAfter(true, 600)[0]).toBeLessThan(normal[0]!);
  });

  it('widens the window to match: a tap 1.4x the base window off the far point hits', () => {
    h = createSceneHarness(TimingRingGame, { init: { ...init, reducedMotion: true } as MiniGameInit });
    h.create();
    const s = h.scene as unknown as { startedAt: number; onTap(): void; state: { onTime: number; windowMs: number } };
    s.startedAt = 0;
    h.scene.time.now = CALM_LAP * FAR_PHASE + s.state.windowMs * 1.4;
    s.onTap();
    expect(s.state.onTime).toBe(1);
    h.restore();
  });

  describe('live toggle through the registry', () => {
    type S = { startedAt: number; elapsed(): number; period(): number };
    async function setup(reducedMotion: boolean) {
      const { FakeEmitter } = await import('../testing/sceneHarness');
      h = createSceneHarness(TimingRingGame, { init: { ...init, reducedMotion } as MiniGameInit });
      const bus = new FakeEmitter();
      (h.scene as unknown as { registry: Record<string, unknown> }).registry.events = bus;
      h.create();
      const s = h.scene as unknown as S;
      s.startedAt = 0;
      const phase = (): number => phaseAt(s.elapsed(), s.period());
      const flip = (on: boolean): void => {
        bus.emit('changedata-reducedMotion', undefined, on);
      };
      return { s, phase, flip };
    }

    it('keeps the phase through an on, off, on double toggle', async () => {
      const { phase, flip } = await setup(false);
      h.scene.time.now = 1000;
      const p0 = phase();
      flip(true);
      expect(phase()).toBeCloseTo(p0, 10);
      h.scene.time.now = 1700;
      const p1 = phase();
      flip(false);
      expect(phase()).toBeCloseTo(p1, 10);
      h.scene.time.now = 2300;
      const p2 = phase();
      flip(true);
      expect(phase()).toBeCloseTo(p2, 10);
      h.restore();
    });

    it('does not jump on a repeated same-value write', async () => {
      const { s, phase, flip } = await setup(false);
      h.scene.time.now = 1000;
      flip(true);
      const anchor = s.startedAt;
      h.scene.time.now = 1900;
      const p = phase();
      flip(true);
      expect(s.startedAt).toBe(anchor);
      expect(phase()).toBeCloseTo(p, 10);
      flip(false);
      flip(false);
      expect(phase()).toBeCloseTo(p, 10);
      h.restore();
    });

    it('does not jump on a toggle when init reducedMotion is already true', async () => {
      const { s, phase, flip } = await setup(true);
      h.scene.time.now = 1300;
      const p = phase();
      const anchor = s.startedAt;
      flip(false);
      flip(true);
      expect(s.startedAt).toBe(anchor);
      expect(phase()).toBeCloseTo(p, 10);
      h.restore();
    });
  });
});

describe('TimingRingGame Space on a focused button', () => {
  const sc = (): { startedAt: number; state: { onTime: number; windowMs: number } } =>
    h.scene as unknown as { startedAt: number; state: { onTime: number; windowMs: number } };
  /** A built scene with Tachyon at his far point, so any tap that gets through counts. */
  function atFarPoint(): void {
    h = createSceneHarness(TimingRingGame, { init });
    h.create();
    sc().startedAt = 0;
    h.scene.time.now = ORBIT_MS * FAR_PHASE;
  }

  it('does not tap with the Hint or Close button focused, and still works the button', () => {
    atFarPoint();
    h.panelButton('Hint')?.focus();
    h.press(' ', 3);
    expect(sc().state.onTime).toBe(0);
    const close = h.panelButton('Close');
    expect(close?.hidden).toBe(false);

    close?.focus();
    h.press(' ');
    expect(sc().state.onTime).toBe(0);
    expect(h.screenText()).toContain(`Good taps: 0 of ${TAPS_TO_ESCAPE}`);
    expect(h.cues).toEqual([]);
  });

  it('taps once per press with the body or the game area focused', () => {
    atFarPoint();
    h.blur();
    h.press(' ', 3);
    expect(sc().state.onTime).toBe(1);

    h.scene.time.now += ORBIT_MS;
    const area = (document as unknown as InstanceType<typeof FakeDocument>).body
      .all()
      .find((n) => n.attrs['data-timing-ui'] !== undefined);
    area?.focus();
    h.press(' ', 3);
    expect(sc().state.onTime).toBe(2);
  });

  it('does not tap on Try again or Skip for now on the miss panel', () => {
    h = createSceneHarness(TimingRingGame, { init });
    h.create();
    forceMiss(h);
    const widened = sc().state.windowMs;
    h.panelButton('Try again')?.focus();
    h.press(' ', 3);
    expect(h.panelButton('Try again')?.hidden).toBe(true);
    expect(sc().state).toMatchObject({ onTime: 0, windowMs: widened });
    expect(h.cues).toEqual(['fail']);

    forceMiss(h);
    const state = { ...sc().state };
    h.panelButton('Skip for now')?.focus();
    h.press(' ', 3);
    expect(sc().state).toMatchObject(state);
    expect(h.results.map((r) => r.outcome)).toEqual(['skipped']);
    expect(h.cues).toEqual(['fail', 'fail', 'skip']);
  });
});

describe('TimingRingGame progress notes', () => {
  /** A built scene plus everything sent on SOUND_CUE_EVENT, and a tap `ms` off the far point of lap `lap`. */
  function setup(): { sent: unknown[]; tapAt(lap: number, ms?: number): void } {
    h = createSceneHarness(TimingRingGame, { init });
    const sent: unknown[] = [];
    const sc = h.scene as unknown as {
      startedAt: number;
      onTap(): void;
      game: { events: { on(name: string, fn: (id: unknown) => void): void } };
    };
    sc.game.events.on(SOUND_CUE_EVENT, (id) => sent.push(id));
    h.create();
    sc.startedAt = 0;
    const tapAt = (lap: number, ms = 0): void => {
      h.scene.time.now = ORBIT_MS * (FAR_PHASE + lap) + ms;
      sc.onTap();
    };
    return { sent, tapAt };
  }

  it('plays one note for one on-time tap', () => {
    const { sent, tapAt } = setup();
    tapAt(0);
    h.update(16);
    expect(sent).toEqual([progressNoteId(0)]);
  });

  it('plays none for a late tap, neither the free one nor the miss', () => {
    const { sent, tapAt } = setup();
    tapAt(0, ORBIT_MS / 4);
    expect(sent).toEqual([]);
    tapAt(1, ORBIT_MS / 4);
    expect(sent).toEqual(['fail']);
    tapAt(2);
    expect(sent).toEqual(['fail']);
  });

  it('numbers notes by on-time taps, across Retry, and leaves the winning tap to the win cue', () => {
    const { sent, tapAt } = setup();
    tapAt(0);
    tapAt(1, ORBIT_MS / 4);
    tapAt(2, ORBIT_MS / 4);
    h.click(h.panelButton('Try again'));
    (h.scene as unknown as { startedAt: number }).startedAt = 0;
    tapAt(3);
    expect(sent).toEqual([progressNoteId(0), 'fail', progressNoteId(1)]);
    tapAt(4);
    tapAt(5);
    expect(sent).toEqual([progressNoteId(0), 'fail', progressNoteId(1), 'success']);
  });
});

describe('TimingRingGame closing the hint', () => {
  it.each(['Close', 'Escape'])('after %s, Space taps and the hint stays closed', (how) => {
    h = createSceneHarness(TimingRingGame, { init });
    h.create();
    h.click(h.panelButton('Hint'));
    if (how === 'Close') h.click(h.panelButton('Close'));
    else h.press('Escape');
    h.scene.time.now = ORBIT_MS * FAR_PHASE;
    (h.scene as unknown as { startedAt: number }).startedAt = 0;
    h.press(' ');
    expect(h.screenText()).toContain(`Good taps: 1 of ${TAPS_TO_ESCAPE}`);
    expect(h.panelButton('Hint')?.attrs['aria-expanded']).toBe('false');
  });
});

describe('TimingRingGame tap listener', () => {
  const taps = (): number =>
    (h.scene as unknown as { input: { listenerCount(e: string): number } }).input.listenerCount(
      'pointerdown',
    );

  it('listens on the scene input, not on a zone, and takes the listener off on shutdown', () => {
    h = createSceneHarness(TimingRingGame, { init });
    h.create();
    // A zone also fires for a click on a DOM button above the canvas; the scene input does not.
    expect(h.zones).toEqual([]);
    expect(taps()).toBe(1);
    h.shutdown();
    expect(taps()).toBe(0);
    h.create();
    expect(taps()).toBe(1);
    h.shutdown();
    expect(taps()).toBe(0);
  });
});

describe('TimingRingGame while the hint is open', () => {
  const sc = (): { startedAt: number; state: { onTime: number; windowMs: number } } =>
    h.scene as unknown as { startedAt: number; state: { onTime: number; windowMs: number } };

  it.each(['Close', 'Escape', 'Hint'])('ignores taps until %s ends the hint', (how) => {
    h = createSceneHarness(TimingRingGame, { init });
    h.create();
    sc().startedAt = 0;
    h.scene.time.now = ORBIT_MS * FAR_PHASE;
    h.click(h.panelButton('Hint'));
    const before = { ...sc().state };
    // On time and mistimed, by pointer and by Space: nothing counts, not even the free warm-up.
    for (const at of [ORBIT_MS * FAR_PHASE, 0]) {
      h.scene.time.now = at;
      pointerdown();
      h.blur();
      h.press(' ');
    }
    expect(sc().state).toEqual(before);
    expect(h.cues).toEqual([]);
    expect(h.screenText()).toContain(`Good taps: 0 of ${TAPS_TO_ESCAPE}`);

    if (how === 'Escape') h.press('Escape');
    else h.click(h.panelButton(how));
    h.scene.time.now = ORBIT_MS * (FAR_PHASE + 1);
    pointerdown();
    expect(sc().state.onTime).toBe(1);
  });

  it('lets the orbit keep turning', () => {
    h = createSceneHarness(TimingRingGame, { init });
    h.create();
    const at = { x: 0, y: 0 };
    (h.scene as unknown as { tachyon: unknown }).tachyon = {
      setPosition: (x: number, y: number) => Object.assign(at, { x, y }),
    };
    h.click(h.panelButton('Hint'));
    h.update(400);
    const first = { ...at };
    h.update(400);
    expect(at).not.toEqual(first);
  });
});

describe('TimingRingGame words clear of the mission line and Privacy', () => {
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

  beforeEach(() => {
    FakeObserver.all = [];
    frames.clear();
    vi.stubGlobal('ResizeObserver', FakeObserver);
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
      frames.set(++frameId, fn);
      return frameId;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => void frames.delete(id));
  });
  afterEach(() => void vi.unstubAllGlobals());

  const scale = (): { emit(e: string): void; listenerCount(e: string): number } =>
    (
      h.scene as unknown as {
        game: { scale: { emit(e: string): void; listenerCount(e: string): number } };
      }
    ).game.scale;

  /**
   * A 640x360 frame: the mission line ends at 192, Privacy starts at 549, 308, and the block's own
   * top is `natural` while it stands on the bottom edge. `at` moves the frame's width or the link.
   */
  function start(natural: number): { root: Box; progress: Box; msg: Box } {
    h = createSceneHarness(TimingRingGame, { init });
    h.create();
    return measure(natural);
  }

  function measure(
    natural: number,
    at: { width?: number; linkLeft?: number; linkTop?: number } = {},
  ): { root: Box; progress: Box; msg: Box } {
    const { width = 640, linkLeft = 549, linkTop = 308 } = at;
    const all = (document.body as unknown as FakeDocument['body']).all();
    const root = all.find((n) => n.attrs['data-timing-ui'] !== undefined) as Box;
    const progress = all.find((n) => n.attrs['data-timing-progress'] !== undefined) as Box;
    const msg = all.find((n) => n.attrs['aria-live'] === 'polite' && n.parent === root) as Box;
    const mission = all.find((n) => n.attrs['data-mission'] !== undefined) as Box;
    Object.assign(mission, { offsetTop: 72, offsetHeight: 120 });
    Object.assign(root, { clientWidth: 625, scrollTop: 0 });
    Object.defineProperty(root, 'offsetTop', {
      configurable: true,
      get: () => (root.style.top ? Number.parseFloat(root.style.top) : natural),
    });
    root.parent!.getBoundingClientRect = () => ({ left: 0, top: 0, width, height: 360 });
    Object.assign(document, {
      getElementById: (id: string) =>
        id === 'privacy-link'
          ? {
              getBoundingClientRect: () => ({ left: linkLeft, top: linkTop, width: 83, height: 44 }),
            }
          : null,
    });
    return { root, progress, msg };
  }

  /** The first size report a browser sends once the nodes are observed. */
  function report(): void {
    FakeObserver.all.at(-1)!.fire();
    flush();
  }

  const press = (root: Box, target: unknown, offsetX: number): void => {
    for (const fn of root.listeners.pointerdown ?? []) fn({ target, offsetX });
  };

  const space = (target: unknown, repeat: boolean): boolean => {
    let prevented = false;
    const kb = (h.scene as unknown as { input: { keyboard: unknown } }).input.keyboard as {
      emit(e: string, ev: unknown): void;
    };
    kb.emit('keydown-SPACE', { target, repeat, preventDefault: () => (prevented = true) });
    return prevented;
  };

  it('scrolls between the mission line and Privacy, newest line first, when it would not fit', () => {
    const { root, progress, msg } = start(134);
    report();
    expect(root.style).toMatchObject({
      top: '192px',
      bottom: '52px',
      overflowY: 'auto',
      pointerEvents: 'auto',
      display: 'flex',
      flexDirection: 'column',
    });
    expect([msg.style.order, progress.style.order]).toEqual(['-2', '-1']);
  });

  it('fades the black hole back only while words reach over it, from above or below', () => {
    const { root } = start(250);
    const alphas: number[] = [];
    const scene = h.scene as unknown as {
      backdrop: unknown;
      game: { canvas: { getBoundingClientRect(): unknown } };
    };
    scene.backdrop = { setAlpha: (a: number) => void alphas.push(a) };
    scene.game.canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 360 });
    const mission = (document.body as unknown as FakeDocument['body'])
      .all()
      .find((n) => n.attrs['data-mission'] !== undefined)!;
    // The hole's glow runs from about 121 to 209 px down a 360 px stage.
    let wordsTop = 250;
    root.getBoundingClientRect = () => ({ left: 0, top: wordsTop, width: 625, height: 90 });
    mission.getBoundingClientRect = () => ({ left: 0, top: 72, width: 640, height: 120 });
    report();
    expect(alphas.at(-1)).toBe(0.4);
    mission.getBoundingClientRect = () => ({ left: 0, top: 72, width: 640, height: 40 });
    report();
    expect(alphas.at(-1)).toBe(1);
    wordsTop = 200;
    report();
    expect(alphas.at(-1)).toBe(0.4);
  });

  it('gives the words a dark edge only while they reach over the art', () => {
    const { root } = start(250);
    const scene = h.scene as unknown as {
      game: { canvas: { getBoundingClientRect(): unknown } };
    };
    scene.game.canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 360 });
    const mission = (document.body as unknown as FakeDocument['body'])
      .all()
      .find((n) => n.attrs['data-mission'] !== undefined)!;
    mission.getBoundingClientRect = () => ({ left: 0, top: 72, width: 640, height: 40 });
    const edges = (wordsTop: number): string[] => {
      root.getBoundingClientRect = () => ({ left: 0, top: wordsTop, width: 625, height: 90 });
      report();
      return [root.style.textShadow ?? '', mission.style.textShadow ?? ''];
    };
    for (const edge of edges(200)) expect(edge).toContain('#0b0e2a');
    expect(edges(250)).toEqual(['', '']);
  });

  it('keeps the lit stretch at full strength while the rest of the black hole fades back', () => {
    h = createSceneHarness(TimingRingGame, { init });
    const add = (h.scene as unknown as { add: Record<string, unknown> }).add;
    // Which pictures have the lit stretch in them (the only run of lines right of the middle),
    // and how strong each image is.
    const lit = new Set<string>();
    const alphas = new Map<string, number>();
    let drew = false;
    const g: unknown = new Proxy(() => g, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: unknown[]) => {
              if (m === 'moveTo' && (a[0] as number) > 640) drew = true;
              if (m === 'generateTexture') {
                if (drew) lit.add(String(a[0]));
                drew = false;
              }
              return g;
            },
    });
    add.graphics = () => g;
    add.image = (_x: number, _y: number, key: string) => {
      alphas.set(key, 1);
      const node: unknown = new Proxy(() => node, {
        get: (_t, m) =>
          m === 'then'
            ? undefined
            : (...a: unknown[]) => {
                if (m === 'setAlpha') alphas.set(key, a[0] as number);
                return node;
              },
      });
      return node;
    };
    h.create();
    const { root } = measure(200);
    const scene = h.scene as unknown as {
      game: { canvas: { getBoundingClientRect(): unknown } };
    };
    scene.game.canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 360 });
    root.getBoundingClientRect = () => ({ left: 0, top: 200, width: 625, height: 90 });
    report();
    expect([...alphas.values()]).toContain(0.4);
    expect(lit.size).toBe(1);
    for (const key of lit) expect(alphas.get(key)).toBe(1);
  });

  it('is left as it was when it fits under the mission line', () => {
    const { root, msg } = start(280);
    const before = { ...root.style };
    report();
    expect(root.style.overflowY || '').toBe('');
    expect(root.style.top || '').toBe('');
    expect(root.style.pointerEvents || 'none').toBe('none');
    expect(root.style.cssText).toBe(before.cssText);
    expect(msg.style.order || '').toBe('');
    expect(space(root, false)).toBe(false);
  });

  /** Where the right edge of the centred message column falls in a frame `width` wide. */
  const columnRight = (msg: Box, width = 640): number =>
    (width + Number.parseFloat(msg.style.maxWidth ?? '')) / 2;

  it.each([
    ['normal', 579],
    ['large', 571],
  ])(
    'ends the message short of Privacy at 640x360 %s text, at the start and after a miss',
    (_text, linkLeft) => {
      start(280);
      const { root, msg } = measure(280, { linkLeft });
      report();
      const clear = (): void => {
        expect(columnRight(msg)).toBeLessThanOrEqual(linkLeft);
        // No narrower than it has to be.
        expect(columnRight(msg)).toBeGreaterThan(linkLeft - 10);
      };
      clear();
      tapWrong(h);
      clear();
      forceMiss(h);
      clear();
      // Still the usual block on the bottom edge.
      expect(root.style.overflowY || '').toBe('');
      expect(root.style.bottom).toBe('12px');
    },
  );

  it('judges the fit with the narrowed message', () => {
    const { root, msg } = start(280);
    Object.defineProperty(root, 'offsetTop', {
      configurable: true,
      get: () => (Number.parseFloat(msg.style.maxWidth ?? '') < 640 ? 134 : 280),
    });
    report();
    expect(root.style.top).toBe('192px');
  });

  it('gives the scrolling box, which ends above Privacy, the full width', () => {
    const { msg } = start(134);
    report();
    expect(msg.style.maxWidth).toBe('640px');
    tapWrong(h);
    expect(msg.style.maxWidth).toBe('640px');
  });

  it.each([
    ['a wide window, Privacy out of reach', { width: 1280, linkLeft: 1209 }],
    ['a tall window, Privacy below the game', { linkTop: 700 }],
  ])('keeps the full width in %s', (_name, at) => {
    start(280);
    const { msg } = measure(280, at);
    report();
    expect(msg.style.maxWidth).toBe('640px');
  });

  it('widens the message again when the window grows', () => {
    const { msg } = start(280);
    report();
    expect(columnRight(msg)).toBeLessThanOrEqual(549);
    measure(280, { width: 1280, linkLeft: 1209 });
    scale().emit('resize');
    flush();
    expect(msg.style.maxWidth).toBe('640px');
  });

  it('judges a short line as if it had three, so it cannot settle under Privacy', () => {
    const { root, msg } = start(204);
    Object.defineProperty(root, 'offsetTop', {
      configurable: true,
      get: () => (msg.style.minHeight === '3lh' ? 134 : 204),
    });
    report();
    expect(root.style.top).toBe('192px');
    expect(msg.style.minHeight).toBe('');
  });

  it('goes back to the top of the box for each new line, and stays a box for a short one', () => {
    const { root } = start(134);
    report();
    root.scrollTop = 40;
    tapWrong(h);
    expect(root.scrollTop).toBe(0);
    expect(root.style.top).toBe('192px');
  });

  it('counts a press on the scrolling words as a tap, but not one on the scroll bar', () => {
    const { root, msg } = start(134);
    report();
    const shown = msg.textContent;
    press(root, root, 630);
    expect(msg.textContent).toBe(shown);
    press(root, msg, 630);
    expect(msg.textContent).not.toBe(shown);
  });

  it('keeps Space on the scrolling box as a tap without scrolling it', () => {
    const { root, msg } = start(134);
    report();
    const shown = msg.textContent;
    expect(space(root, true)).toBe(true);
    expect(msg.textContent).toBe(shown);
    expect(space(root, false)).toBe(true);
    expect(msg.textContent).not.toBe(shown);
    expect(space({ tagName: 'BUTTON' }, false)).toBe(false);
  });

  it('gives the usual layout back when the window grows, after one frame', () => {
    const { root, progress, msg } = start(134);
    report();
    measure(280);
    scale().emit('resize');
    expect(root.style.top).toBe('192px');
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

  /**
   * A 480x270 frame with the largest text: the mission line, a narrow column beside the corner
   * buttons, ends at 252, below the top of Privacy (389, 218). Below the buttons, which end at 82,
   * it has the whole width and is half as tall.
   */
  function startTiny(): { root: Box; msg: Box; progress: Box; mission: Box } {
    h = createSceneHarness(TimingRingGame, { init });
    h.create();
    const boxes = measure(200, { width: 480, linkLeft: 389, linkTop: 218 });
    const frame = boxes.root.parent!;
    frame.getBoundingClientRect = () => ({ left: 0, top: 0, width: 480, height: 270 });
    const mission = frame.all().find((n) => n.attrs['data-mission'] !== undefined) as Box;
    Object.defineProperties(mission, {
      offsetTop: { configurable: true, get: () => Number.parseFloat(mission.style.top ?? '') || 72 },
      offsetHeight: {
        configurable: true,
        get: () => (mission.style.padding === '0 8px' ? 90 : 180),
      },
    });
    const corner = { left: 16, top: 16, width: 87, height: 66 };
    frame.querySelectorAll('[data-hint-button]')[0]!.getBoundingClientRect = () => corner;
    Object.assign(document, {
      querySelector: (selector: string) =>
        selector === '.ui-root > [aria-haspopup="dialog"]'
          ? { getBoundingClientRect: () => ({ ...corner, left: 388 }) }
          : null,
    });
    return { ...boxes, mission };
  }

  it('drops the mission line under the corner buttons when no words would show below it', () => {
    const { root, msg, mission } = startTiny();
    report();
    expect(mission.style).toMatchObject({ top: '82px', padding: '0 8px' });
    // Under the mission line, down to the bottom edge and short of Privacy.
    expect(root.style).toMatchObject({
      top: '172px',
      bottom: '12px',
      left: '8px',
      right: '95px',
      overflowY: 'auto',
    });
    expect(msg.style.order).toBe('-2');
    const shown = 270 - Number.parseFloat(root.style.top!) - Number.parseFloat(root.style.bottom!);
    expect(shown).toBeGreaterThan(2 * 1.2 * 16);
    // A new message and a second size report leave it all in place.
    tapWrong(h);
    report();
    expect(mission.style.top).toBe('82px');
    expect(root.style.top).toBe('172px');
  });

  it('puts the mission line back when the window grows', () => {
    const { root, mission } = startTiny();
    const home = { top: mission.style.top, padding: mission.style.padding };
    report();
    root.parent!.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1280, height: 720 });
    Object.defineProperty(root, 'offsetTop', { configurable: true, get: () => 600 });
    scale().emit('resize');
    flush();
    expect({ top: mission.style.top, padding: mission.style.padding }).toEqual(home);
    expect(root.style).toMatchObject({
      top: '',
      bottom: '12px',
      left: '0',
      right: '0',
      overflowY: '',
    });
  });

  it('gives the words a dark edge over the ends of the lit stretch, past the glow', () => {
    const { root } = start(250);
    const alphas: number[] = [];
    const scene = h.scene as unknown as {
      backdrop: unknown;
      game: { canvas: { getBoundingClientRect(): unknown } };
      startedAt: number;
      onTap(): void;
    };
    scene.backdrop = { setAlpha: (a: number) => void alphas.push(a) };
    scene.game.canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 360 });
    const mission = (document.body as unknown as FakeDocument['body'])
      .all()
      .find((n) => n.attrs['data-mission'] !== undefined)!;
    // On a 360 px stage the glow runs from 121 to 209, the lit stretch from about 113 to 217.
    const edges = (missionBottom: number, wordsTop: number): string[] => {
      mission.getBoundingClientRect = () => ({
        left: 0,
        top: 72,
        width: 640,
        height: missionBottom - 72,
      });
      root.getBoundingClientRect = () => ({ left: 0, top: wordsTop, width: 625, height: 90 });
      report();
      return [root.style.textShadow ?? '', mission.style.textShadow ?? ''];
    };
    for (const edge of edges(117, 250)) expect(edge).toContain('#0b0e2a');
    for (const edge of edges(100, 213)) expect(edge).toContain('#0b0e2a');
    // The hole itself is clear of both, so it stays at full strength.
    expect(alphas.at(-1)).toBe(1);
    expect(edges(100, 250)).toEqual(['', '']);
    // Once he is free there is no lit stretch to cross.
    scene.startedAt = 0;
    h.scene.time.now = ORBIT_MS * FAR_PHASE;
    for (let i = 0; i < TAPS_TO_ESCAPE; i += 1) scene.onTap();
    expect(edges(117, 213)).toEqual(['', '']);
  });

  it('drops its observer, resize listener and pending frame on each of two restarts', () => {
    h = createSceneHarness(TimingRingGame, { init });
    for (let run = 0; run < 3; run++) {
      h.create();
      const seen = FakeObserver.all.at(-1)!;
      expect(seen.seen).toHaveLength(2);
      expect(scale().listenerCount('resize')).toBe(2);
      seen.fire();
      expect(frames.size).toBe(1);
      h.shutdown();
      expect(seen.live).toBe(false);
      expect(frames.size).toBe(0);
      expect(scale().listenerCount('resize')).toBe(0);
    }
    expect(h.liveDomNodes()).toBe(0);
  });
});

describe('TimingRingGame high contrast switched mid-game', () => {
  type Art = Record<string, unknown>;
  type Scene = {
    onTap(): void;
    startedAt: number;
    state: { onTime: number; windowMs: number; status: string };
    onHighContrastChange(on: boolean): void;
  };

  /** Builds the game in a mode, keeping what each texture was last painted with and every image. */
  function open(hc: boolean, reducedMotion = false) {
    h = createSceneHarness(TimingRingGame, { init: { ...init, reducedMotion } as MiniGameInit });
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    const textures = new Map<string, unknown[]>();
    const images: Art[] = [];
    let graphics = 0;
    const scene = h.scene as unknown as Record<string, unknown> & { add: Art };
    scene.textures = {
      exists: (key: string) => textures.has(key),
      remove: (key: string) => void textures.delete(key),
    };
    scene.add.graphics = () => {
      graphics += 1;
      const calls: unknown[] = [];
      const g: unknown = new Proxy(() => g, {
        get: (_t, m) =>
          m === 'then'
            ? undefined
            : (...a: unknown[]) => {
                if (m === 'generateTexture') textures.set(String(a[0]), [...calls, a.slice(1)]);
                else if (m === 'destroy') graphics -= 1;
                else calls.push([m, ...a]);
                return g;
              },
      });
      return g;
    };
    scene.add.image = (_x: number, _y: number, key: string) => {
      const one: Art = { key, x: 0, y: 0, alpha: 1, origin: [] };
      images.push(one);
      const set = (change: Art) => {
        Object.assign(one, change);
        return node;
      };
      const node = {
        setPosition: (x: number, y: number) => set({ x, y }),
        setAlpha: (alpha: number) => set({ alpha }),
        setTexture: (next: string) => set({ key: next }),
        setDisplayOrigin: (x: number, y: number) => set({ origin: [x, y] }),
        destroy: () => void images.splice(images.indexOf(one), 1),
      };
      return node;
    };
    h.create();
    const game = h.scene as unknown as Scene;
    const snapshot = () =>
      structuredClone({
        textures: Object.fromEntries([...textures].sort(([a], [b]) => a.localeCompare(b))),
        images,
        graphics,
      });
    return { game, textures, images, snapshot };
  }

  function goodTap(game: Scene, lap: number, reducedMotion = false): void {
    game.startedAt = 0;
    h.scene.time.now = lapMs(reducedMotion) * (FAR_PHASE + lap);
    game.onTap();
  }
  const untouched = (game: Scene) =>
    structuredClone({
      state: game.state,
      startedAt: game.startedAt,
      dom: h.domSnapshot(),
      listeners: h.sceneListeners(),
      nodes: h.liveDomNodes(),
      tweens: h.tweens.length,
      cues: h.cues,
    });
  type Play = (game: Scene, reducedMotion: boolean) => void;
  const stages: [string, Play][] = [
    ['before the first tap', () => {}],
    ['after a good tap, with the smaller ring', (g, calm) => goodTap(g, 0, calm)],
    [
      'with the Try again panel open',
      (g, calm) => {
        goodTap(g, 0, calm);
        forceMiss(h);
      },
    ],
    [
      'after the win',
      (g, calm) => {
        for (let lap = 0; lap < TAPS_TO_ESCAPE; lap++) goodTap(g, lap, calm);
        expect(g.state.status).toBe('escaped');
      },
    ],
  ];

  describe.each([false, true])('reducedMotion %s', (calm) => {
    it.each(stages)('paints as a fresh build of either mode, %s', (_name, play) => {
      const fresh = [false, true].map((hc) => {
        const one = open(hc, calm);
        play(one.game, calm);
        const got = one.snapshot();
        h.shutdown();
        h.restore();
        return got;
      });
      expect(fresh[1]!.textures).not.toEqual(fresh[0]!.textures);

      const live = open(false, calm);
      play(live.game, calm);
      const before = untouched(live.game);
      for (const on of [true, false, true, false]) {
        live.game.onHighContrastChange(on);
        expect(live.snapshot()).toEqual(fresh[on ? 1 : 0]);
        expect(untouched(live.game)).toEqual(before);
      }
    });
  });

  it('keeps the new mode for a ring painted later', () => {
    const fresh = open(true);
    goodTap(fresh.game, 0);
    const want = fresh.snapshot().textures;
    h.shutdown();
    h.restore();
    const live = open(false);
    live.game.onHighContrastChange(true);
    goodTap(live.game, 0);
    expect(live.snapshot().textures).toEqual(want);
  });

  it('leaves no picture or texture after switching on a won game and shutting down', () => {
    const live = open(false);
    for (let lap = 0; lap < TAPS_TO_ESCAPE; lap++) goodTap(live.game, lap);
    for (const on of [true, false, true]) live.game.onHighContrastChange(on);
    expect(live.images).toHaveLength(4);
    expect(live.textures.size).toBe(4);
    h.shutdown();
    expect(live.images).toHaveLength(0);
    expect(live.textures.size).toBe(0);
    expect(h.sceneListeners()).toBe(0);
    expect(h.liveDomNodes()).toBe(0);
    // The handles are dropped, so a late switch paints nothing.
    live.game.onHighContrastChange(false);
    expect(live.textures.size).toBe(0);
  });
});

describe('TimingRingGame and the Menu', () => {
  type Place = { x: number; y: number };
  const far = ORBIT_MS * FAR_PHASE;

  /**
   * A built scene with a Menu that pauses it as Phaser does: the clock stands still to the scene,
   * then its first frame after resuming jumps over all the time the Menu was open.
   */
  async function open(reducedMotion = false) {
    const { FakeEmitter } = await import('../testing/sceneHarness');
    h = createSceneHarness(TimingRingGame, { init: { ...init, reducedMotion } as MiniGameInit });
    const bus = new FakeEmitter();
    (h.scene as unknown as { registry: Record<string, unknown> }).registry.events = bus;
    h.create();
    let paused = false;
    Object.assign(h.scene, { sys: { isPaused: () => paused, settings: { key: '' } } });
    const at = { x: 0, y: 0 };
    const game = h.scene as unknown as {
      startedAt: number;
      tachyon: unknown;
      onTap(): void;
      state: { onTime: number };
    };
    game.startedAt = 0;
    game.tachyon = { setPosition: (x: number, y: number) => Object.assign(at, { x, y }) };
    return {
      game,
      frame(ms: number): Place {
        h.scene.time.now = ms;
        (h.scene as unknown as { update(): void }).update();
        return { ...at };
      },
      menu(): void {
        paused = true;
        h.scene.events.emit('pause');
      },
      resume(): void {
        paused = false;
      },
      calm: (on: boolean): void => void bus.emit('changedata-reducedMotion', undefined, on),
    };
  }
  const same = (a: Place, b: Place): void => {
    expect(a.x).toBeCloseTo(b.x, 6);
    expect(a.y).toBeCloseTo(b.y, 6);
  };

  it('leaves Tachyon where he was, and goes on from there', async () => {
    const game = await open();
    const later = game.frame(800);
    const before = game.frame(700);
    game.menu();
    game.resume();
    same(game.frame(10_700), before);
    same(game.frame(10_800), later);
  });

  it('does so every time the Menu is opened', async () => {
    const game = await open();
    const later = game.frame(900);
    game.frame(700);
    game.menu();
    game.resume();
    game.frame(10_700);
    game.menu();
    game.resume();
    game.frame(30_000);
    same(game.frame(30_200), later);
  });

  it.each([0, 1])('judges a tap where he is drawn, %i frames after resuming', async (frames) => {
    const game = await open();
    game.frame(far);
    game.menu();
    game.resume();
    // The first frame comes half a lap and more later: he must still count as far out.
    for (let i = 0; i < frames; i += 1) game.frame(far + 4500);
    game.game.onTap();
    expect(game.game.state.onTime).toBe(1);
  });

  it('keeps him in place when reduced motion is switched in the Menu', async () => {
    const game = await open();
    const before = game.frame(700);
    game.menu();
    game.calm(true);
    game.resume();
    same(game.frame(10_700), before);
  });

  it('starts his lap afresh after a shutdown from the Menu', async () => {
    const game = await open();
    const lapStart = game.frame(0);
    game.frame(700);
    game.menu();
    h.shutdown();
    game.resume();
    h.scene.time.now = 10_000;
    h.create();
    // The new build made a new Tachyon: watch that one.
    const at = { x: 0, y: 0 };
    (h.scene as unknown as { tachyon: unknown }).tachyon = {
      setPosition: (x: number, y: number) => Object.assign(at, { x, y }),
    };
    (h.scene as unknown as { update(): void }).update();
    same(at, lapStart);
  });

  it('keeps him moving when only the window loses focus', async () => {
    const game = await open();
    const before = game.frame(700);
    (h.scene as unknown as { game: { events: { emit(e: string): void } } }).game.events.emit('blur');
    expect(game.frame(1700).x).not.toBeCloseTo(before.x, 0);
  });
});

describe('TimingRingGame real orbit', () => {
  type Place = { x: number; y: number };
  /** A built scene whose Tachyon can be put at any time of its life. */
  function open(reducedMotion = false): (ms: number) => Place {
    h = createSceneHarness(TimingRingGame, { init: { ...init, reducedMotion } as MiniGameInit });
    h.create();
    const at = { x: 0, y: 0 };
    const sc = h.scene as unknown as { startedAt: number; tachyon: unknown };
    sc.startedAt = 0;
    sc.tachyon = { setPosition: (x: number, y: number) => Object.assign(at, { x, y }) };
    return (ms) => {
      h.scene.time.now = ms;
      (h.scene as unknown as { update(): void }).update();
      return { ...at };
    };
  }
  const gap = (a: Place, b: Place): number => Math.hypot(a.x - b.x, a.y - b.y);

  it('is slowest at the target end, fastest at the other, and between at the sides', () => {
    const where = open();
    const speed = (phase: number): number =>
      gap(where(phase * ORBIT_MS - 5), where(phase * ORBIT_MS + 5));
    const far = speed(FAR_PHASE);
    const near = speed(0);
    for (const side of [0.25, 0.75]) {
      expect(speed(side)).toBeGreaterThan(far);
      expect(speed(side)).toBeLessThan(near);
    }
    expect(near / far).toBeGreaterThan(5);
  });

  it('never brings Tachyon onto the black hole ring', () => {
    const calls = of(paint(false), 'orbit');
    const [hx, hy] = all(calls, 'fillCircle').at(-1)!;
    let width = 0;
    let ring = 0;
    for (const { m, a } of calls) {
      if (m === 'lineStyle') width = a[0]!;
      if (m === 'strokeCircle' || m === 'arc') ring = Math.max(ring, a[2]! + width / 2);
    }
    const where = open();
    let closest = Infinity;
    for (let ms = 0; ms < ORBIT_MS; ms += 5) {
      closest = Math.min(closest, gap(where(ms), { x: hx!, y: hy! }));
    }
    expect(closest - 22).toBeGreaterThan(ring + 5);
  });

  /** The two ends of the lit stretch of the path, as last painted: its one long run of lines. */
  function zoneEnds(calls: Call[]): [Place, Place] {
    const from = calls.findIndex((c) => c.m === 'moveTo');
    const to = calls.findIndex((c, i) => i > from && c.m === 'strokePath');
    const run = calls.slice(from, to).map((c) => ({ x: c.a[0]!, y: c.a[1]! }));
    expect(run.length).toBeGreaterThan(16);
    return [run[0]!, run.at(-1)!];
  }

  it.each([false, true])(
    'lights the stretch of path he is on during the window, and no more (reducedMotion %s)',
    (calm) => {
      const period = lapMs(calm);
      const pictures = paint(false, () => {
        const s = h.scene as unknown as { startedAt: number; onTap(): void };
        s.startedAt = 0;
        h.scene.time.now = ORBIT_MS * FAR_PHASE;
        s.onTap();
      });
      const lit = pictures.filter((p) => p.name === 'zone');
      // Painted again, shorter, once the window has shrunk.
      expect(lit).toHaveLength(2);
      const where = open(calm);
      const state = (h.scene as unknown as { state: { windowMs: number } }).state;
      for (const [i, windowMs] of [state.windowMs, Math.round(state.windowMs * 0.8)].entries()) {
        const half = (windowMs * period) / ORBIT_MS;
        const [first, last] = zoneEnds(lit[i]!.calls);
        expect(gap(first, where(period * FAR_PHASE - half))).toBeLessThan(0.01);
        expect(gap(last, where(period * FAR_PHASE + half))).toBeLessThan(0.01);
      }
    },
  );

  it('takes the lit stretch away once he is free: nothing is left to aim for', () => {
    const pictures = paint(false, () => {
      const s = h.scene as unknown as { startedAt: number; onTap(): void };
      s.startedAt = 0;
      h.scene.time.now = ORBIT_MS * FAR_PHASE;
      for (let i = 0; i < TAPS_TO_ESCAPE; i += 1) s.onTap();
    });
    const lit = pictures.filter((p) => p.name === 'zone');
    expect(lit).toHaveLength(TAPS_TO_ESCAPE + 1);
    expect(lit.at(-1)!.calls.filter((c) => c.m === 'moveTo')).toEqual([]);
    // The path itself stays.
    const paths = pictures.filter((p) => p.name === 'orbit');
    expect(paths.at(-1)!.calls.some((c) => c.m === 'strokeEllipse')).toBe(true);
  });

  it('under reduced motion never goes faster than 640 px a second', () => {
    const where = open(true);
    let top = 0;
    // Ten seconds: more than one whole lap.
    for (let ms = 5; ms < 10_000; ms += 5) {
      top = Math.max(top, gap(where(ms - 5), where(ms + 5)) * 100);
    }
    expect(top).toBeGreaterThan(500);
    expect(top).toBeLessThanOrEqual(640);
  });
});
