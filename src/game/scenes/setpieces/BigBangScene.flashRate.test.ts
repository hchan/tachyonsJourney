import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Scene: class {},
    Scenes: { Events: { SHUTDOWN: 'shutdown' } },
    Cameras: { Scene2D: { Events: { FADE_OUT_COMPLETE: 'camerafadeoutcomplete' } } },
  },
}));
const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
// The scene reads BIGBANG_BEATS in place at init, so tests mutate this array to change the beats.
vi.mock('../../../core/bigbangBeats', async (orig) => {
  const real = await orig<typeof import('../../../core/bigbangBeats')>();
  return { ...real, BIGBANG_BEATS: [...real.BIGBANG_BEATS] };
});
vi.mock('../../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));

const { BigBangScene, REDUCED_MOTION_REGISTRY_KEY } = await import('./BigBangScene');
const { FLASH_PEAK_ALPHA, BIGBANG_BEATS } = await import('../../../core/bigbangBeats');
const REAL_BEATS = [...BIGBANG_BEATS];
type MutableBeats = Array<{ atMs: number; id: string }>;

const MAX_PER_SECOND = 3;
const STEP_MS = 16;
const RUN_MS = 30000;

function fakeEl(): Record<string, unknown> {
  return {
    style: {},
    setAttribute: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    focus: vi.fn(),
    blur: vi.fn(),
    remove: vi.fn(),
  };
}

/** Same stand-in scene as BigBangScene.test.ts, recording every overlay alpha and cue. */
function build(reduced: boolean) {
  uiRoot.el = { append: vi.fn() };
  vi.stubGlobal('document', { activeElement: null, createElement: () => fakeEl() });
  const chain: Record<string, unknown> = {};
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
  const alphas: number[] = [];
  const cues: Array<{ cue: string; at: number }> = [];
  const clock = { now: 0 };
  type Fn = (...a: unknown[]) => void;
  const listeners: Record<string, Array<{ f: Fn; c: unknown }>> = {};
  const regEvents = {
    on: (e: string, f: Fn, c?: unknown) => void (listeners[e] ??= []).push({ f, c }),
    off: (e: string, f: Fn, c?: unknown) => {
      listeners[e] = (listeners[e] ?? []).filter((x) => !(x.f === f && x.c === c));
    },
    emit: (e: string, ...a: unknown[]) =>
      (listeners[e] ?? []).slice().forEach((x) => x.f.call(x.c, ...a)),
  };
  const scene = new BigBangScene() as unknown as {
    init(d: unknown): void;
    create(): void;
    update(t: number, d: number): void;
    flashStarts: number[];
    elapsedMs: number;
    bang(): void;
  };
  const eventsOnce = vi.fn();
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
    add: {
      rectangle: () => ({
        setDepth() {
          return this;
        },
        setAlpha(a: number) {
          alphas.push(a);
          return this;
        },
      }),
      image: () => chain,
      particles: () => ({ explode: vi.fn(), stop: vi.fn(), destroy: vi.fn() }),
    },
    textures: { exists: () => true },
    make: {
      graphics: () => ({
        fillStyle: vi.fn(),
        fillCircle: vi.fn(),
        generateTexture: vi.fn(),
        destroy: vi.fn(),
      }),
    },
    game: {
      events: {
        emit: (_e: string, cue?: string) => {
          if (cue) cues.push({ cue, at: clock.now });
        },
      },
    },
    tweens: { killAll: vi.fn() },
    time: { removeAllEvents: vi.fn() },
    registry: { get: () => reduced, events: regEvents },
    events: { once: eventsOnce, emit: vi.fn() },
  });
  scene.init({});
  scene.create();
  /** Call the SHUTDOWN handler the scene registered, as Phaser would. */
  const shutdown = () => {
    const call = eventsOnce.mock.calls.find((c) => c[0] === 'shutdown');
    expect(call).toBeDefined();
    (call![1] as Fn).call(call![2]);
  };
  return { scene, alphas, cues, clock, regEvents, shutdown };
}

/** Drive the clock in fixed steps from `from`; returns every flash start the scene recorded. */
function run(h: ReturnType<typeof build>, onStep?: (now: number) => void, from = 0) {
  const seen = new Set<number>(h.scene.flashStarts);
  if (from === 0) h.scene.update(0, 0);
  for (let t = from; t <= RUN_MS; t += STEP_MS) {
    h.clock.now = t;
    onStep?.(t);
    h.scene.update(t, t === 0 ? 0 : STEP_MS);
    for (const f of h.scene.flashStarts) seen.add(f);
  }
  return [...seen].sort((x, y) => x - y);
}

function maxInAnyWindow(times: number[], windowMs: number): number {
  let best = 0;
  for (const t of times)
    best = Math.max(best, times.filter((x) => x >= t && x < t + windowMs).length);
  return best;
}

afterEach(() => {
  vi.unstubAllGlobals();
  (BIGBANG_BEATS as unknown as MutableBeats).splice(0, Infinity, ...REAL_BEATS);
});

describe('BigBangScene flash rate (T-1143)', () => {
  it('starts at most 3 flashes in any 1000 ms window, full motion', () => {
    const h = build(false);
    const starts = run(h);
    expect(starts.length).toBeGreaterThan(0);
    expect(maxInAnyWindow(starts, 1000)).toBeLessThanOrEqual(MAX_PER_SECOND);
    h.shutdown();
  });

  it('caps four direct bang() calls within one second at 3 or fewer', () => {
    const h = build(false);
    for (const t of [0, 100, 200, 300, 400, 500, 600, 700, 800, 900]) {
      h.scene.elapsedMs = t;
      h.scene.bang();
    }
    expect(h.scene.flashStarts.length).toBeGreaterThan(1);
    expect(h.scene.flashStarts.length).toBeLessThanOrEqual(MAX_PER_SECOND);
    h.shutdown();
  });

  it('throttles a beat list with bangs under 334 ms apart', () => {
    const beats = BIGBANG_BEATS as unknown as MutableBeats;
    beats.splice(
      0,
      Infinity,
      ...[0, 100, 200, 300, 400, 500, 600, 700, 800, 900].map((atMs) => ({ atMs, id: 'bang' })),
      ...REAL_BEATS.filter((b) => b.id !== 'bang'),
    );
    const h = build(false);
    const starts = run(h);
    const bangs = h.cues.filter((c) => c.cue === 'bang').map((c) => c.at);
    expect(bangs.length).toBeGreaterThan(MAX_PER_SECOND);
    expect(starts.length).toBeGreaterThan(1);
    expect(maxInAnyWindow(starts, 1000)).toBeLessThanOrEqual(MAX_PER_SECOND);
    h.shutdown();
  });

  it('asks for at most 3 bang cues in any 1000 ms window (the beat list itself)', () => {
    const h = build(false);
    run(h);
    const bangs = h.cues.filter((c) => c.cue === 'bang').map((c) => c.at);
    expect(bangs.length).toBeGreaterThan(0);
    expect(maxInAnyWindow(bangs, 1000)).toBeLessThanOrEqual(MAX_PER_SECOND);
    h.shutdown();
  });

  it('keeps the overlay at 0 for the whole run when reduced motion turns on mid-scene', () => {
    const h = build(false);
    h.scene.update(0, 0); // the bang flash has fired
    for (let t = STEP_MS; t <= 304; t += STEP_MS) h.scene.update(t, STEP_MS);
    expect(Math.max(...h.alphas)).toBeGreaterThan(0);
    h.regEvents.emit(`changedata-${REDUCED_MOTION_REGISTRY_KEY}`, undefined, true);
    const from = h.alphas.length;
    run(h, undefined, 320);
    expect(h.alphas.length).toBeGreaterThan(from);
    expect(h.alphas.slice(from).every((a) => a === 0)).toBe(true);
    h.shutdown();
  });

  it('with reduced motion on from the start, only a gentle fade and no pop', () => {
    const h = build(true);
    run(h); // reduced motion still records a start, but it is a soft fade, not a pop
    expect(Math.max(...h.alphas)).toBeLessThan(FLASH_PEAK_ALPHA / 2);
    h.shutdown();
  });
});
