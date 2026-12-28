import { EventEmitter } from 'node:events';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TRAILER_SHOTS } from '../../../story/trailer';
import { MIN_FLASH_GAP_MS, fadeAlpha, shotMs, totalMs } from '../../../core/trailerTimeline';
import { BACKDROP_IDS } from '../../../three/stages/backdrops';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', RESUME: 'resume' } } },
}));
const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
vi.mock('../../ui/particleTexture', () => ({ ensureParticleTexture: () => 'particle' }));
vi.mock('../../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));
// The 3D side never resolves here: these tests cover the DOM, timing and skip behaviour.
vi.mock('../../../three/ThreeHost', () => ({ getThreeHost: () => new Promise(() => undefined) }));

const { TrailerScene } = await import('./TrailerScene');
const { SceneKey } = await import('../keys');

type Fn = (...a: unknown[]) => void;

class FakeEl {
  parent: FakeEl | undefined;
  children: FakeEl[] = [];
  style: Record<string, string> = {};
  attrs: Record<string, string> = {};
  listeners = new Map<string, Fn[]>();
  textContent = '';
  hidden = false;
  type = '';
  constructor(readonly tag: string) {}
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  append(...n: FakeEl[]): void {
    for (const c of n) {
      c.parent = this;
      this.children.push(c);
    }
  }
  addEventListener(t: string, f: Fn): void {
    this.listeners.set(t, [...(this.listeners.get(t) ?? []), f]);
  }
  removeEventListener(t: string, f: Fn): void {
    this.listeners.set(
      t,
      (this.listeners.get(t) ?? []).filter((x) => x !== f),
    );
  }
  listenerCount(): number {
    return [...this.listeners.values()].reduce((n, l) => n + l.length, 0);
  }
  readonly focus = vi.fn();
  blur(): void {}
  remove(): void {
    if (!this.parent) return;
    this.parent.children.splice(this.parent.children.indexOf(this), 1);
    this.parent = undefined;
  }
  fire(t: string, ev: object = {}): void {
    for (const f of this.listeners.get(t) ?? []) f(ev);
  }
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

const state = { modal: false };

function rig(
  opts: {
    reduced?: boolean;
    onDone?: () => void;
    particles?: (x?: number, y?: number, key?: string, config?: unknown) => unknown;
    scale?: { width: number; height: number };
    rectangle?: (...args: number[]) => void;
    /** false leaves the first caption's timer pending. */
    tick?: boolean;
    /** A dialog (the pause menu) is already open when the scene is created. */
    modal?: boolean;
  } = {},
) {
  state.modal = opts.modal === true;
  const made: FakeEl[] = [];
  const winListeners = new Map<string, Set<Fn>>();
  vi.stubGlobal('document', {
    createElement: (t: string) => {
      const e = new FakeEl(t);
      made.push(e);
      return e;
    },
    activeElement: null,
    body: {},
    querySelector: () => (state.modal ? {} : null),
  });
  vi.stubGlobal('window', {
    addEventListener: (t: string, f: Fn) =>
      winListeners.set(t, (winListeners.get(t) ?? new Set()).add(f)),
    removeEventListener: (t: string, f: Fn) => void winListeners.get(t)?.delete(f),
  });
  const root = new FakeEl('root');
  uiRoot.el = root;
  const events = new EventEmitter();
  const origOnce = events.once.bind(events);
  const regEvents = new EventEmitter();
  const input = new EventEmitter();
  const dust = { stop: vi.fn(), destroy: vi.fn(), setDepth: () => dust };
  const rect: Record<string, unknown> = { alphas: [] as number[] };
  rect['setDepth'] = () => rect;
  rect['setAlpha'] = (a: number) => {
    (rect['alphas'] as number[]).push(a);
    return rect;
  };
  rect['destroy'] = vi.fn();
  const scene = new TrailerScene() as unknown as {
    init(d: unknown): void;
    create(): void;
    update(t: number, d: number): void;
  };
  Object.assign(scene, {
    game: {},
    events: Object.assign(events, {
      once: (e: string, f: Fn, c?: unknown) => origOnce(e, c ? f.bind(c) : f),
    }),
    registry: {
      get: (k: string) => (k === 'reducedMotion' ? opts.reduced === true : undefined),
      events: regEvents,
    },
    scale: opts.scale ?? { width: 1280, height: 720 },
    add: {
      rectangle: (...args: number[]) => (opts.rectangle?.(...args), rect),
      particles: (x: number, y: number, key: string, config: unknown) => (
        opts.particles?.(x, y, key, config),
        dust
      ),
    },
    input,
    tweens: { killAll: vi.fn() },
    time: { removeAllEvents: vi.fn() },
  });
  const onDone = opts.onDone ?? vi.fn();
  scene.init({ reducedMotion: opts.reduced === true, onDone });
  scene.create();
  if (opts.tick !== false) vi.advanceTimersByTime(0);
  const caption = made.find((e) => e.attrs['aria-live'] === 'polite') as FakeEl;
  const tagEl = made.find((e) => e.attrs['data-role'] === 'tag') as FakeEl;
  const textEl = made.find((e) => e.attrs['data-role'] === 'caption-text') as FakeEl;
  const skip = made.find((e) => e.tag === 'button') as FakeEl;
  let clock = 0;
  const run = (ms: number, step = 50): void => {
    for (let left = ms; left > 0; left -= step) {
      clock += Math.min(step, left);
      scene.update(clock, Math.min(step, left));
    }
  };
  const key = (k: string, repeat = false): void => {
    for (const f of winListeners.get('keydown') ?? []) f({ key: k, repeat });
  };
  return {
    dust,
    scene,
    root,
    events,
    regEvents,
    input,
    rect,
    caption,
    tagEl,
    textEl,
    skip,
    made,
    onDone,
    run,
    key,
    winCount: () => [...winListeners.values()].reduce((n, s) => n + s.size, 0),
    shutdown: () => events.emit('shutdown'),
  };
}

beforeEach(() => void vi.useFakeTimers());

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('trailer data', () => {
  it('uses only known backdrops and never flashes faster than the limit', () => {
    for (const s of TRAILER_SHOTS) expect(BACKDROP_IDS, s.id).toContain(s.backdrop);
    expect(MIN_FLASH_GAP_MS).toBeGreaterThanOrEqual(334);
    expect(SceneKey.Trailer).toBe('setpiece-trailer');
  });
});

describe('TrailerScene captions', () => {
  it('shows one polite live caption and a Skip of at least 44 px', () => {
    const r = rig();
    expect(r.caption.attrs['aria-live']).toBe('polite');
    expect(r.textEl.textContent).toBe(TRAILER_SHOTS[0]?.caption);
    expect(r.skip.textContent).toBe('Skip');
    expect(r.skip.style['minWidth']).toMatch(/44|--hit|var/);
    expect(r.skip.style['minHeight']).toBe(r.skip.style['minWidth']);
  });

  it('leaves the live region empty at create and fills it one tick later', () => {
    const r = rig({ tick: false });
    expect(r.textEl.textContent).toBe('');
    expect(r.tagEl.textContent).toBe('');
    expect(r.tagEl.style['display']).toBe('none');
    vi.advanceTimersByTime(0);
    expect(r.textEl.textContent).toBe(TRAILER_SHOTS[0]?.caption);
  });

  it('shows a visible tag label for a tagged shot and none for an untagged one', () => {
    const r = rig();
    // Shot 0 has no tag.
    expect(r.tagEl.hidden).toBe(true);
    expect(r.tagEl.style['display']).toBe('none');
    expect(r.tagEl.textContent).toBe('');
    r.run(shotMs(0, false) + 100);
    expect(r.textEl.textContent).toBe(TRAILER_SHOTS[1]?.caption);
    expect(r.tagEl.hidden).toBe(false);
    expect(r.tagEl.style['display']).toBe('inline-block');
    expect(r.tagEl.textContent).toBe('Established');
    r.run(shotMs(1, false));
    expect(r.tagEl.textContent).toBe('Best idea');
    // The last shot has no tag again.
    r.run(totalMs(false) - shotMs(0, false) - shotMs(1, false) - 400);
    expect(r.textEl.textContent).toBe(TRAILER_SHOTS[TRAILER_SHOTS.length - 1]?.caption);
    expect(r.tagEl.hidden).toBe(true);
    expect(r.tagEl.style['display']).toBe('none');
  });

  it('drives the black overlay from the timeline, by time not frames', () => {
    const slow = rig();
    slow.run(1000, 100);
    const fast = rig();
    fast.run(1000, 10);
    const last = (r: typeof slow): number => (r.rect['alphas'] as number[]).at(-1) as number;
    expect(last(slow)).toBeCloseTo(fadeAlpha(1000, false), 5);
    expect(last(fast)).toBeCloseTo(last(slow), 5);
    expect((slow.rect['alphas'] as number[])[0]).toBe(1);
  });

  it('makes star dust in normal motion only, and removes it when reduced motion turns on', () => {
    const on = rig();
    expect(on.dust.destroy).not.toHaveBeenCalled();
    on.regEvents.emit('changedata-reducedMotion', {}, true);
    expect(on.dust.destroy).toHaveBeenCalledOnce();
    const particles = vi.fn();
    const off = rig({ reduced: true, particles });
    off.run(1000);
    expect(particles).not.toHaveBeenCalled();
    expect(rig({ particles }).dust).toBeDefined();
    expect(particles).toHaveBeenCalledOnce();
  });

  it('keeps the black cover and the dust in the 1280x720 world on a 2560x1440 scale', () => {
    const rectangle = vi.fn();
    const particles = vi.fn();
    rig({ scale: { width: 2560, height: 1440 }, rectangle, particles });
    expect(rectangle.mock.calls[0]?.slice(0, 4)).toEqual([640, 360, 1280, 720]);
    expect(particles.mock.calls[0]?.[3]).toMatchObject({
      x: { min: 0, max: 1280 },
      y: { min: 0, max: 720 },
    });
  });

  it('keeps the same shot when reduced motion turns on mid-trailer', () => {
    const r = rig();
    // 9600 ms: shot 2 at normal timing, but shot 1 (5000..11875) at reduced timing without a remap.
    r.run(9600);
    expect(r.textEl.textContent).toBe(TRAILER_SHOTS[2]?.caption);
    r.regEvents.emit('changedata-reducedMotion', {}, true);
    r.run(16);
    expect(r.textEl.textContent).toBe(TRAILER_SHOTS[2]?.caption);
  });

  it('keeps the closing fade continuous when reduced motion turns on during it', () => {
    const r = rig();
    r.run(2000);
    r.skip.fire('click', { detail: 1 });
    r.run(300);
    const alphas = r.rect['alphas'] as number[];
    const before = alphas.at(-1) as number;
    expect(before).toBeGreaterThan(0.2);
    expect(before).toBeLessThan(0.7);
    r.regEvents.emit('changedata-reducedMotion', {}, true);
    r.run(16);
    const after = alphas.at(-1) as number;
    expect(after).toBeGreaterThanOrEqual(before - 0.001);
    expect(after - before).toBeLessThan(0.2);
    expect(r.onDone).not.toHaveBeenCalled();
    r.run(1500);
    expect(r.onDone).toHaveBeenCalledOnce();
  });
});

describe('TrailerScene ending', () => {
  it('calls onDone exactly once when the shots run out', () => {
    const r = rig();
    r.run(totalMs(false) + 3000);
    expect(r.onDone).toHaveBeenCalledOnce();
  });

  it('runs longer under reduced motion, then calls onDone once', () => {
    const r = rig({ reduced: true });
    r.run(totalMs(false) + 100);
    expect(r.onDone).not.toHaveBeenCalled();
    r.run(totalMs(true));
    expect(r.onDone).toHaveBeenCalledOnce();
  });

  it('Skip fades out, then calls onDone once, however often it is pressed', () => {
    const r = rig();
    r.run(2000);
    r.skip.fire('click', { detail: 1 });
    r.skip.fire('click', { detail: 1 });
    expect(r.onDone).not.toHaveBeenCalled();
    r.run(1500);
    r.skip.fire('click', { detail: 1 });
    r.key('Enter');
    r.run(1500);
    expect(r.onDone).toHaveBeenCalledOnce();
  });

  it('a fresh key or a pointer press ends the trailer', () => {
    const a = rig();
    a.run(500);
    a.key('x');
    a.run(1500);
    expect(a.onDone).toHaveBeenCalledOnce();
    const b = rig();
    b.run(500);
    b.input.emit('pointerdown');
    b.run(1500);
    expect(b.onDone).toHaveBeenCalledOnce();
  });

  it('a lone click with no key press, as assistive technology sends, skips', () => {
    const r = rig();
    r.run(500);
    r.skip.fire('click', { detail: 0 });
    r.run(1500);
    expect(r.onDone).toHaveBeenCalledOnce();
  });

  it.each(['heldEnter', 'heldSpaceRelease', 'enterThatOpenedTheScene'] as const)(
    'the key that opened the trailer does not skip it: %s',
    (press) => {
      const r = rig();
      r.key('Enter', true);
      browserKeys((t, e) => r.skip.fire(t, e))[press]();
      r.run(2000);
      expect(r.onDone).not.toHaveBeenCalled();
    },
  );

  it('cancels a repeated keydown on Skip, and leaves a fresh one alone', () => {
    const r = rig();
    const held = vi.fn();
    r.skip.fire('keydown', { repeat: true, preventDefault: held });
    expect(held).toHaveBeenCalledOnce();
    const fresh = vi.fn();
    r.skip.fire('keydown', { repeat: false, preventDefault: fresh });
    expect(fresh).not.toHaveBeenCalled();
  });

  it.each(['freshEnter', 'freshSpace'] as const)('%s on Skip skips', (press) => {
    const r = rig();
    r.run(500);
    browserKeys((t, e) => r.skip.fire(t, e))[press]();
    r.run(1500);
    expect(r.onDone).toHaveBeenCalledOnce();
  });
});

describe('TrailerScene keys over dialogs', () => {
  it('ignores keys while a modal dialog is open, and never skips on Escape', () => {
    const r = rig();
    r.run(500);
    state.modal = true;
    r.key(' ');
    r.key('Enter');
    r.run(2000);
    expect(r.onDone).not.toHaveBeenCalled();
    state.modal = false;
    r.key('Escape');
    r.run(2000);
    expect(r.onDone).not.toHaveBeenCalled();
    r.key(' ');
    r.run(1500);
    expect(r.onDone).toHaveBeenCalledOnce();
  });
});

describe('TrailerScene focus and the pause menu', () => {
  it('focuses Skip at once when no dialog is open, and a later resume leaves focus alone', () => {
    const r = rig();
    expect(r.skip.focus).toHaveBeenCalledOnce();
    r.events.emit('resume');
    expect(r.skip.focus).toHaveBeenCalledOnce();
  });

  it('leaves focus in an open pause menu, then focuses Skip on resume', () => {
    const r = rig({ modal: true });
    expect(r.skip.focus).not.toHaveBeenCalled();
    // Still under another dialog: keep waiting.
    r.events.emit('resume');
    expect(r.skip.focus).not.toHaveBeenCalled();
    state.modal = false;
    r.events.emit('resume');
    expect(r.skip.focus).toHaveBeenCalledOnce();
    r.events.emit('resume');
    expect(r.skip.focus).toHaveBeenCalledOnce();
  });

  it('stops listening for resume on shutdown and never stacks listeners', () => {
    const r = rig({ modal: true });
    r.scene.create();
    expect(r.events.listenerCount('resume')).toBe(1);
    r.shutdown();
    expect(r.events.listenerCount('resume')).toBe(0);
  });
});

describe('TrailerScene shutdown', () => {
  it('removes every DOM node and listener, and never calls onDone', () => {
    const r = rig();
    r.run(1000);
    expect(r.root.children.length).toBeGreaterThan(0);
    r.shutdown();
    expect(r.root.children).toEqual([]);
    expect(r.skip.listenerCount()).toBe(0);
    expect(r.winCount()).toBe(0);
    expect(r.input.listenerCount('pointerdown')).toBe(0);
    expect(r.regEvents.listenerCount('changedata-reducedMotion')).toBe(0);
    expect(r.events.listenerCount('shutdown')).toBe(0);
    r.run(totalMs(false));
    r.key('x');
    expect(r.onDone).not.toHaveBeenCalled();
  });
});

describe('TrailerScene restarts', () => {
  const all = (r: ReturnType<typeof rig>, role: string): FakeEl[] =>
    r.made.filter((e) => e.attrs['data-role'] === role);

  it('cancels the first caption timer when the scene is left first, across two restarts', () => {
    const r = rig({ tick: false });
    r.shutdown();
    expect(vi.getTimerCount()).toBe(0);
    for (let i = 0; i < 2; i++) {
      r.scene.create();
      expect(vi.getTimerCount()).toBe(1);
      r.shutdown();
      expect(vi.getTimerCount()).toBe(0);
    }
    vi.runAllTimers();
    expect(all(r, 'caption-text').map((e) => e.textContent)).toEqual(['', '', '']);
  });

  it('a second create with no shutdown replaces the first run, and Skip is unarmed again', () => {
    const r = rig({ tick: false });
    r.skip.fire('keydown', { repeat: false, preventDefault: vi.fn() });
    r.scene.create();
    expect(vi.getTimerCount()).toBe(1);
    vi.advanceTimersByTime(0);
    expect(all(r, 'caption-text').map((e) => e.textContent)).toEqual([
      '',
      TRAILER_SHOTS[0]?.caption,
    ]);
    expect(r.root.children.length).toBe(2);
    expect(r.skip.listenerCount()).toBe(0);
    expect(r.winCount()).toBe(1);
    expect(r.input.listenerCount('pointerdown')).toBe(1);
    expect(r.regEvents.listenerCount('changedata-reducedMotion')).toBe(1);
    const skip = r.made.filter((e) => e.tag === 'button').at(-1) as FakeEl;
    browserKeys((t, e) => skip.fire(t, e)).enterThatOpenedTheScene();
    r.run(2000);
    expect(r.onDone).not.toHaveBeenCalled();
  });
});
