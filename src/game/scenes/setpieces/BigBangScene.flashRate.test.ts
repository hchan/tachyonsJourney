import { afterEach, describe, expect, it, vi } from 'vitest';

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
// The scene reads BIGBANG_BEATS in place at init, so tests mutate this array to change the beats.
vi.mock('../../../core/bigbangBeats', async (orig) => {
  const real = await orig<typeof import('../../../core/bigbangBeats')>();
  return { ...real, BIGBANG_BEATS: [...real.BIGBANG_BEATS] };
});
vi.mock('../../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));

const { BigBangScene, REDUCED_MOTION_REGISTRY_KEY } = await import('./BigBangScene');
const { BIGBANG_BEATS, SCREAM_AT_MS, isSaturatedRed } = await import('../../../core/bigbangBeats');
const REAL_BEATS = [...BIGBANG_BEATS];
type MutableBeats = Array<{ atMs: number; id: string }>;

const CANVAS = 1;
const WEBGL = 2;
const MAX_PER_SECOND = 3;
const STEP_MS = 16;
/** Past the end of the scream in every mode. */
const RUN_MS = 16000;
// Today's pace, written out here so that a faster glow or fade fails.
const RISE_MS = 450;
const CALM_RISE_MS = 1200;
const CALM_FADE_MS = 1200;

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

interface FakeImage {
  key: string;
  tint: number;
  alpha: number;
  h: number;
  angle: number;
  visible: boolean;
  [method: string]: unknown;
}

function fakeImage(key: string): FakeImage {
  const img: FakeImage = { key, tint: 0xffffff, alpha: 1, h: 0, angle: 0, visible: true };
  const set =
    (f: (...a: number[]) => void) =>
    (...a: number[]) => {
      f(...a);
      return img;
    };
  img['setDepth'] = set(() => {});
  img['setFrame'] = set(() => {});
  img['destroy'] = set(() => {});
  img['setAngle'] = set((a) => (img.angle = a!));
  img['setAlpha'] = set((a) => (img.alpha = a!));
  img['setDisplaySize'] = set((_w, h) => (img.h = h!));
  img['setVisible'] = (v: boolean) => {
    img.visible = v;
    return img;
  };
  return img;
}

interface FakeSparks {
  alpha: number;
  live: boolean;
  stopped: boolean;
  timeScale: number;
  config: { emitting: boolean; alpha: { start: number; end: number }; tint: number[] };
  explode: ReturnType<typeof vi.fn>;
}

/** The scene with stand-ins that keep everything it draws, so a frame can be measured. */
function build(reduced = false, renderer = WEBGL) {
  uiRoot.el = { append: vi.fn() };
  vi.stubGlobal('document', { activeElement: null, createElement: () => fakeEl() });
  const images: FakeImage[] = [];
  const sparks: FakeSparks[] = [];
  const background = { colour: 0 };
  const textures = new Set<string>();
  const fadeOut = vi.fn();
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
    elapsedMs: number;
    bang(): void;
  };
  const eventsOnce = vi.fn();
  Object.assign(scene, {
    scale: { width: 1280, height: 720 },
    cameras: {
      main: {
        setBackgroundColor: (c: number) => (background.colour = c),
        off: vi.fn(),
        once: vi.fn(),
        resetFX: vi.fn(),
        fadeOut,
      },
    },
    add: {
      image: (_x: number, _y: number, key: string) => {
        const img = fakeImage(key);
        images.push(img);
        return img;
      },
      particles: (_x: number, _y: number, _key: string, config: FakeSparks['config']) => {
        const e = {
          alpha: 1,
          live: true,
          stopped: false,
          timeScale: 1,
          config,
          explode: vi.fn(),
          stop: () => void (e.stopped = true),
          destroy: () => void (e.live = false),
        };
        sparks.push(e);
        return e;
      },
    },
    textures: {
      exists: (k: string) => k === 'tachyonScreaming' || k === 'particle' || textures.has(k),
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
      remove: (k: string) => textures.delete(k),
    },
    game: {
      renderer: { type: renderer },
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
  const calm = () => regEvents.emit(`changedata-${REDUCED_MOTION_REGISTRY_KEY}`, undefined, true);
  return { scene, images, sparks, background, cues, clock, calm, fadeOut, shutdown };
}

type Harness = ReturnType<typeof build>;

const channels = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const luminance = (c: number) =>
  channels(c)
    .map((v) => v / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i]!, 0);

interface Layer {
  /** Relative luminance of the layer's colour times its alpha. */
  light: number;
  /** Strongest channel (0 to 255) times alpha: rises in a straight line with the glow. */
  level: number;
}

const layer = (colour: number, alpha: number): Layer => ({
  light: luminance(colour) * alpha,
  level: Math.max(...channels(colour)) * alpha,
});

/** Everything that glows in one frame, by name. Tachyon is measured on his own. */
function drawn(h: Harness): Record<string, Layer> {
  const out: Record<string, Layer> = { sky: layer(h.background.colour, 1) };
  h.images
    .filter((i) => i.key !== 'tachyonScreaming')
    .forEach((i, n) => (out[`${i.key} ${n}`] = layer(i.tint, i.alpha)));
  h.sparks.forEach((s, n) => (out[`sparks ${n}`] = layer(0xffffff, s.live ? s.alpha : 0)));
  return out;
}

interface Frame {
  at: number;
  layers: Record<string, Layer>;
  face: { shown: boolean; alpha: number; h: number; angle: number };
  faded: boolean;
}

/** Step the scene up to `until`, measuring every frame. `each` runs before the frame at `at`. */
function run(h: Harness, until = RUN_MS, each?: (at: number) => void): Frame[] {
  const frames: Frame[] = [];
  for (let at = 0; at <= until; at += at < 2000 ? 10 : STEP_MS) {
    h.clock.now = at;
    each?.(at);
    h.scene.update(at, at - h.scene.elapsedMs);
    const face = h.images.find((i) => i.key === 'tachyonScreaming')!;
    frames.push({
      at,
      layers: drawn(h),
      face: { shown: face.visible, alpha: face.alpha, h: face.h, angle: face.angle },
      faded: h.fadeOut.mock.calls.length > 0,
    });
  }
  return frames;
}

/** How often a series gets brighter: a rise counts once, and again only after a fall. */
function brightenings(series: number[], tolerance = 0.001): number {
  let count = 0;
  let rising = false;
  let mark = series[0] ?? 0;
  for (const v of series) {
    if (rising ? v < mark - tolerance : v > mark + tolerance) {
      rising = !rising;
      if (rising) count++;
      mark = v;
    } else mark = rising ? Math.max(mark, v) : Math.min(mark, v);
  }
  return count;
}

const namesIn = (frames: Frame[]) => Object.keys(frames.at(-1)!.layers);
const series = (frames: Frame[], name: string, part: keyof Layer = 'light') =>
  frames.map((f) => f.layers[name]?.[part] ?? 0);

/** Each layer starts dark and comes up once, no faster than a smooth rise over `riseMs`. */
function expectOneRise(frames: Frame[], riseMs: number): void {
  for (const name of namesIn(frames)) {
    expect(brightenings(series(frames, name)), name).toBe(1);
    const level = series(frames, name, 'level');
    const full = level[frames.findIndex((f) => f.at >= riseMs)]!;
    expect(full, name).toBeGreaterThan(20);
    expect(level[0], name).toBeLessThan(1);
    for (let i = 1; i < frames.length && frames[i]!.at <= riseMs; i++) {
      const x = frames[i]!.at / riseMs;
      // Below the smooth curve, and never a jump (its steepest slope is 1.5). 1 is rounding.
      expect(level[i], `${name} at ${frames[i]!.at}`).toBeLessThanOrEqual(
        full * x * x * (3 - 2 * x) * 1.02 + 1,
      );
      expect(level[i]! - level[i - 1]!, `${name} at ${frames[i]!.at}`).toBeLessThanOrEqual(
        (full * 1.5 * (frames[i]!.at - frames[i - 1]!.at)) / riseMs + 1,
      );
    }
  }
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

describe('BigBangScene flash rate (T-1143, T-2060): what is drawn', () => {
  it('counts a second rise', () => {
    expect(brightenings([0, 0.5, 1, 1, 0.8, 0.2])).toBe(1);
    expect(brightenings([0, 1, 0.5, 1, 0.4, 0.6])).toBe(3);
  });

  it('sky, clumps and sparks brighten once, over 450 ms from black', () => {
    const h = build();
    const frames = run(h);
    const names = namesIn(frames);
    expect(names.filter((n) => n.startsWith('bigbang-puff'))).toHaveLength(24);
    expect(names.filter((n) => n.startsWith('bigbang-mottle'))).toHaveLength(1);
    expect(names.filter((n) => n.startsWith('sparks'))).toHaveLength(1);
    expectOneRise(frames, RISE_MS);
    h.shutdown();
  });

  it('Canvas renderer: the plain sky and the sparks brighten once', () => {
    const h = build(false, CANVAS);
    const frames = run(h);
    expect(namesIn(frames)).toEqual(['sky', 'sparks 0']);
    expectOneRise(frames, RISE_MS);
    h.shutdown();
  });

  it('reduced motion from the start: one rise over 1200 ms, and no sparks', () => {
    for (const renderer of [WEBGL, CANVAS]) {
      const h = build(true, renderer);
      expectOneRise(run(h), CALM_RISE_MS);
      expect(h.sparks).toEqual([]);
      h.shutdown();
    }
  });

  it('the sparks come in one burst, only dim, and are not red', () => {
    const h = build();
    run(h);
    expect(h.sparks).toHaveLength(1);
    const { config, explode } = h.sparks[0]!;
    expect(explode).toHaveBeenCalledOnce();
    expect(config.emitting).toBe(false);
    expect(config.alpha.end).toBeLessThanOrEqual(config.alpha.start);
    for (const tint of config.tint) expect(isSaturatedRed(tint)).toBe(false);
    h.shutdown();
  });

  it('repeated bangs draw nothing extra', () => {
    const beats = BIGBANG_BEATS as unknown as MutableBeats;
    beats.splice(
      0,
      Infinity,
      ...[0, 100, 200, 300, 400, 500, 600, 700, 800, 900].map((atMs) => ({ atMs, id: 'bang' })),
      ...REAL_BEATS.filter((b) => b.id !== 'bang'),
    );
    const h = build();
    const frames = run(h);
    expect(h.cues.filter((c) => c.cue === 'bang').length).toBeGreaterThan(MAX_PER_SECOND);
    expect(h.sparks).toHaveLength(1);
    expectOneRise(frames, RISE_MS);
    h.shutdown();
  });

  it('asks for at most 3 bang cues in any 1000 ms window (the beat list itself)', () => {
    const h = build();
    run(h);
    const bangs = h.cues.filter((c) => c.cue === 'bang').map((c) => c.at);
    expect(bangs.length).toBeGreaterThan(0);
    expect(maxInAnyWindow(bangs, 1000)).toBeLessThanOrEqual(MAX_PER_SECOND);
    h.shutdown();
  });

  it('reduced motion turned on during the rise: still one rise', () => {
    const h = build();
    const frames = run(h, RUN_MS, (at) => at === 200 && h.calm());
    for (const name of namesIn(frames)) expect(brightenings(series(frames, name)), name).toBe(1);
    h.shutdown();
  });

  it('reduced motion turned on mid-scene: nothing brightens, and the sparks fade out', () => {
    const h = build();
    const TOGGLE = 3008;
    const frames = run(h, RUN_MS, (at) => at === TOGGLE && h.calm());
    const from = frames.findIndex((f) => f.at === TOGGLE);
    expect(from).toBeGreaterThan(0);
    for (const name of namesIn(frames)) expect(brightenings(series(frames, name)), name).toBe(1);

    const level = series(frames, 'sparks 0', 'level');
    expect(h.sparks[0]).toMatchObject({ stopped: true, timeScale: 0 });
    for (let i = from; i < frames.length; i++) {
      // Never up, and never more than a small step down: a fade, not a cut.
      expect(level[i]! - level[i - 1]!).toBeLessThanOrEqual(0);
      expect(level[i - 1]! - level[i]!).toBeLessThanOrEqual((255 * STEP_MS) / 500);
    }
    expect(level[frames.findIndex((f) => f.at >= TOGGLE + 250)]).toBeGreaterThan(50);
    expect(level.at(-1)).toBe(0);
    expect(h.sparks[0]!.live).toBe(false);
    h.shutdown();
  });

  it('Tachyon arrives once, small and solid, and only grows', () => {
    const h = build();
    const frames = run(h);
    const shown = frames.filter((f) => f.face.shown);
    expect(shown[0]!.at).toBeGreaterThanOrEqual(SCREAM_AT_MS);
    expect(shown).toEqual(frames.slice(frames.indexOf(shown[0]!)));
    expect(shown[0]!.face.h).toBeLessThanOrEqual(0.2 * 720);
    for (let i = 1; i < shown.length; i++) {
      expect(shown[i]!.face.alpha).toBe(1);
      expect(shown[i]!.face.h).toBeGreaterThanOrEqual(shown[i - 1]!.face.h);
    }
    h.shutdown();
  });

  it('reduced motion: Tachyon fades in, never faster than over 1200 ms', () => {
    const h = build(true);
    const shown = run(h).filter((f) => f.face.shown);
    let last = { at: SCREAM_AT_MS, alpha: 0 };
    for (const f of shown) {
      expect(f.face.alpha - last.alpha).toBeGreaterThanOrEqual(0);
      expect(f.face.alpha - last.alpha).toBeLessThanOrEqual((f.at - last.at) / CALM_FADE_MS + 1e-9);
      last = { at: f.at, alpha: f.face.alpha };
    }
    expect(last.alpha).toBe(1);
    h.shutdown();
  });

  it('reduced motion turned on during the scream: Tachyon holds still and fades out, then the end', () => {
    const h = build();
    let toggle = 0;
    const frames = run(h, RUN_MS, (at) => {
      if (toggle === 0 && at >= 11500) {
        toggle = at;
        h.calm();
      }
    });
    const from = frames.findIndex((f) => f.at === toggle);
    const held = frames[from - 1]!.face;
    expect(held.alpha).toBe(1);
    for (let i = from; i < frames.length; i++) {
      const { face } = frames[i]!;
      expect([face.shown, face.h, face.angle]).toEqual([true, held.h, held.angle]);
      const step = frames[i - 1]!.face.alpha - face.alpha;
      expect(step).toBeGreaterThanOrEqual(0);
      expect(step).toBeLessThanOrEqual(STEP_MS / CALM_FADE_MS + 1e-9);
      // The end starts only once he has gone.
      if (face.alpha > 0) expect(frames[i]!.faded).toBe(false);
    }
    expect(frames.at(-1)!.face.alpha).toBe(0);
    expect(h.fadeOut).toHaveBeenCalledOnce();
    h.shutdown();
  });
});
