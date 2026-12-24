import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../../story/types';
import type { FakeDocument } from '../testing/sceneHarness';

vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());
vi.mock('../winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('../testing/sceneHarness');
const { winSparkle } = await import('../winSparkle');
const { TimingRingGame, WIN_LINE } = await import('./TimingRingGame');
const { FAR_PHASE, ORBIT_MS, TAPS_TO_ESCAPE, orbitPeriodMs, phaseAt } = await import('../../../core/timingRing');
const { ch06 } = await import('../../../story/chapters/ch06-circle-of-life');
const { SOUND_CUE_EVENT } = await import('../../../core/audio/cueEvents');
const { progressNoteId } = await import('../../../core/audio/progressNotes');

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
      'In this game, Tachyon circles on an oval path. Each time he is as far out as he goes, tap or press Space; three good taps set him free!',
    );
    expect(g.howToPlay).toContain('three good taps');
    expect(g.hint.split(/\s+/).length).toBeLessThanOrEqual(30);
    expect(g.mission).toContain('the edge of no return');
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
    expect(sceneListeners).toBeLessThanOrEqual(3);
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
      h.scene.time.now = orbitPeriodMs(reducedMotion) * (FAR_PHASE + i);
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

describe('TimingRingGame high contrast', () => {
  type Call = { m: string; a: unknown[] };
  function build(hc: boolean): Call[] {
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
    h = createSceneHarness(TimingRingGame, { init });
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    const add = (h.scene as unknown as { add: Record<string, unknown> }).add;
    add.graphics = () => proxy;
    add.circle = () => proxy;
    h.create();
    h.shutdown();
    return calls;
  }

  it('draws the oval and centre opaque, white and at least 3 px when on', () => {
    const calls = build(true);
    const [w, colour, alpha] = calls.find((c) => c.m === 'lineStyle')?.a as number[];
    expect(w).toBeGreaterThanOrEqual(3);
    expect(colour).toBe(0xffffff);
    expect(alpha).toBe(1);
    const centre = calls.find((c) => c.m === 'setStrokeStyle')?.a as number[];
    expect(centre[0]).toBeGreaterThanOrEqual(3);
    expect(centre[1]).toBe(0xffffff);
  });

  it('keeps today values when off', () => {
    const calls = build(false);
    expect(calls.find((c) => c.m === 'lineStyle')?.a).toEqual([2, 0x8888aa, 0.6]);
    expect(calls.find((c) => c.m === 'setStrokeStyle')?.a).toEqual([3, 0x6644aa, 1]);
  });
});

describe('TimingRingGame reduced motion', () => {
  const angleAfter = (reducedMotion: boolean, ms: number): number => {
    h = createSceneHarness(TimingRingGame, { init: { ...init, reducedMotion } as MiniGameInit });
    h.create();
    (h.scene as unknown as { startedAt: number }).startedAt = 0;
    h.scene.time.now = ms;
    const t = { x: 0, y: 0, setPosition(x: number, y: number) { t.x = x; t.y = y; } };
    (h.scene as unknown as { tachyon: unknown }).tachyon = t;
    h.update(16);
    // Orbit angle swept since the start (the far point is half a lap in).
    const a = Math.atan2((t.y - 360) / 150, (t.x - 640) / 300) + Math.PI;
    h.restore();
    return a;
  };

  it('orbits 1.5x slower: the angle after a fixed time is smaller', () => {
    const normal = angleAfter(false, 600);
    const calm = angleAfter(true, 600);
    expect(calm).toBeLessThan(normal);
    expect(calm).toBeCloseTo(normal / 1.5, 5);
  });

  it('widens the window to match: a tap 1.4x the base window off the far point hits', () => {
    h = createSceneHarness(TimingRingGame, { init: { ...init, reducedMotion: true } as MiniGameInit });
    h.create();
    const s = h.scene as unknown as { startedAt: number; onTap(): void; state: { onTime: number; windowMs: number } };
    s.startedAt = 0;
    h.scene.time.now = orbitPeriodMs(true) * FAR_PHASE + s.state.windowMs * 1.4;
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
