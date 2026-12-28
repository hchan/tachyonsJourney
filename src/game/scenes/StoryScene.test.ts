import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Chapter, StepRef } from '../../story/types';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } },
}));

const uiRoot = { el: {} as unknown };
vi.mock('../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));

interface FakeBox {
  parent: unknown;
  opts: { onDone: () => void; reducedMotion: boolean; onLine?: (l: { speaker: string }) => void };
  shown: unknown;
  destroy: ReturnType<typeof vi.fn>;
  setReducedMotion: ReturnType<typeof vi.fn>;
}
const boxes: FakeBox[] = [];
vi.mock('../ui/DialogueBox', () => ({
  DialogueBox: class {
    shown: unknown;
    destroy = vi.fn();
    constructor(
      public parent: unknown,
      public opts: {
        onDone: () => void;
        reducedMotion: boolean;
        onLine?: (l: { speaker: string }) => void;
      },
    ) {
      boxes.push(this);
    }
    setReducedMotion = vi.fn();
    show(lines: unknown): void {
      this.shown = lines;
    }
  },
}));

const cards: {
  opening: unknown;
  opts: { onContinue: () => void };
  destroy: ReturnType<typeof vi.fn>;
  setCalendar: ReturnType<typeof vi.fn>;
}[] = [];
vi.mock('../ui/ChapterOpeningCard', () => ({
  ChapterOpeningCard: class {
    destroy = vi.fn();
    setCalendar = vi.fn();
    constructor(
      public parent: unknown,
      public opening: unknown,
      public opts: { onContinue: () => void },
    ) {
      cards.push(this);
    }
  },
}));

const opening = vi.hoisted(() => ({ fail: false }));
vi.mock('../../core/chapterOpening', () => ({
  chapterOpening: () => {
    if (opening.fail) throw new Error('chunk failed');
    return { calendar: '1 January' };
  },
}));

const mountStoryStage = vi.fn<(req: unknown) => Promise<unknown>>(async () => undefined);
const fade = vi.hoisted(() => ({
  override: undefined as undefined | { durationMs: number; twinkle: boolean },
}));
type Watch = typeof import('./storyStage').watchClearBand;
const clearBand = vi.hoisted(() => ({ watch: undefined as unknown }));
vi.mock('./storyStage', async (orig) => {
  const actual = await orig<typeof import('./storyStage')>();
  return {
    ...actual,
    mountStoryStage: (req: unknown) => mountStoryStage(req),
    watchClearBand: (...args: Parameters<Watch>) =>
      ((clearBand.watch as Watch | undefined) ?? actual.watchClearBand)(...args),
    starFallbackFade: (r: boolean) => fade.override ?? actual.starFallbackFade(r),
  };
});

const hostState = vi.hoisted(() => ({ host: undefined as unknown }));
vi.mock('../../three/ThreeHost', async (orig) => ({
  ...(await orig<typeof import('../../three/ThreeHost')>()),
  peekThreeHost: () => hostState.host ?? null,
}));

const { StoryScene } = await import('./StoryScene');
const { linesForStep, starField } = await import('./storyBeat');

const lines = [{ id: 'a', speaker: 'Tachyon', text: 'Hi' }];
const chapter = { beats: [{ id: 'b', lines }] } as unknown as Chapter;

describe('linesForStep', () => {
  it('finds the beat, and returns nothing for a missing beat or a non-story step', () => {
    expect(linesForStep(chapter, { kind: 'story', beatId: 'b' })).toBe(lines);
    expect(linesForStep(chapter, { kind: 'story', beatId: 'nope' })).toEqual([]);
    expect(linesForStep(chapter, { kind: 'facts', factIds: [] })).toEqual([]);
  });
});

describe('starField', () => {
  it('is deterministic and in range', () => {
    expect(starField(10, 3)).toEqual(starField(10, 3));
    for (const s of starField(50)) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThan(1);
    }
    expect(starField(-1)).toEqual([]);
  });
});

/** Like Phaser's eventemitter3: off() removes only a listener whose function AND context match. */
class ContextEmitter {
  private readonly ls: { e: string; f: (...a: unknown[]) => void; c: unknown }[] = [];
  on(e: string, f: (...a: unknown[]) => void, c?: unknown): this {
    this.ls.push({ e, f, c });
    return this;
  }
  off(e: string, f: (...a: unknown[]) => void, c?: unknown): this {
    const i = this.ls.findIndex((l) => l.e === e && l.f === f && l.c === c);
    if (i >= 0) this.ls.splice(i, 1);
    return this;
  }
  emit(e: string, ...a: unknown[]): void {
    for (const l of this.ls.slice()) if (l.e === e) l.f.apply(l.c, a);
  }
  listenerCount(e: string): number {
    return this.ls.filter((l) => l.e === e).length;
  }
}

function makeScene() {
  const scene = new StoryScene() as unknown as Record<string, unknown> & {
    create(d: unknown): void;
  };
  const circle = {
    destroy: vi.fn(),
    setAlpha: vi.fn(),
    setPosition: vi.fn(),
    active: true,
  };
  const killAll = vi.fn();
  const tweenAdd = vi.fn();
  let shutdown: (() => void) | undefined;
  scene['game'] = { canvas: { parentElement: {} } };
  scene['cameras'] = { main: { setBackgroundColor: vi.fn() } };
  scene['scale'] = { width: 800, height: 600 };
  const veils: Array<{
    destroy: ReturnType<typeof vi.fn>;
    setSize: ReturnType<typeof vi.fn>;
    setPosition: ReturnType<typeof vi.fn>;
  }> = [];
  const makeVeil = () => {
    const v = {
      destroy: vi.fn(),
      setSize: vi.fn(() => v),
      setPosition: vi.fn(() => v),
      setAlpha: () => v,
      setDepth: () => v,
    };
    veils.push(v);
    return v;
  };
  scene['add'] = { circle: () => circle, rectangle: makeVeil };
  const timers: { ms: number; fn: () => void; removed: boolean; remove(): void }[] = [];
  scene['time'] = {
    delayedCall: (ms: number, fn: () => void) => {
      const t = {
        ms,
        fn,
        removed: false,
        remove() {
          t.removed = true;
        },
      };
      timers.push(t);
      return t;
    },
  };
  const killTweensOf = vi.fn();
  scene['tweens'] = { add: tweenAdd, killAll, killTweensOf };
  const listeners: { f: (...a: unknown[]) => void; c: unknown }[] = [];
  const regEvents = {
    on: (_e: string, f: (...a: unknown[]) => void, c: unknown) => listeners.push({ f, c }),
    off: (_e: string, f: (...a: unknown[]) => void, c: unknown) => {
      const i = listeners.findIndex((l) => l.f === f && l.c === c);
      if (i >= 0) listeners.splice(i, 1);
    },
  };
  const emit = (value: boolean) =>
    listeners.slice().forEach((l) => l.f.call(l.c, {}, value, undefined));
  scene['registry'] = {
    get: (k: string) => (k === 'reducedMotion' ? true : undefined),
    events: regEvents,
  };
  scene['events'] = {
    once: (_e: string, f: () => void, c: unknown) => (shutdown = f.bind(c)),
    off: () => undefined,
  };
  const bg = scene['cameras'] as { main: { setBackgroundColor: ReturnType<typeof vi.fn> } };
  return {
    scene,
    bg: bg.main.setBackgroundColor,
    listeners,
    emit,
    circle,
    killAll,
    killTweensOf,
    tweenAdd,
    shutdown: () => shutdown?.(),
    veils,
    pendingTimers: () => timers.filter((t) => !t.removed),
    advance: (ms: number) => {
      for (const t of timers.filter((x) => !x.removed && x.ms <= ms)) {
        t.removed = true;
        t.fn();
      }
    },
  };
}

class FakeHost {
  isContextLost = false;
  readonly contextListeners = new Set<(lost: boolean) => void>();
  onContextChange(fn: (lost: boolean) => void): () => void {
    this.contextListeners.add(fn);
    return () => void this.contextListeners.delete(fn);
  }
  lose(): void {
    this.isContextLost = true;
    for (const fn of [...this.contextListeners]) fn(true);
  }
}

describe('StoryScene', () => {
  it('stops the star twinkle when reduced motion turns on mid-beat', async () => {
    const s = makeScene();
    const circle = s.circle as unknown as { setAlpha: ReturnType<typeof vi.fn> };
    circle.setAlpha = vi.fn();
    (s.scene['registry'] as { get: () => boolean }).get = () => false;
    mountStoryStage.mockResolvedValueOnce(undefined);
    s.scene.create({
      chapter,
      step: { kind: 'story', beatId: 'b' } as StepRef,
      stepIndex: 0,
      onDone: vi.fn(),
    });
    await Promise.resolve();
    await Promise.resolve();
    expect(s.tweenAdd).toHaveBeenCalled();
    expect(s.killTweensOf).not.toHaveBeenCalled();
    s.emit(true);
    expect(s.killTweensOf).toHaveBeenCalledOnce();
    expect(circle.setAlpha).toHaveBeenCalledWith(0.8);
    s.emit(false);
    expect(s.killTweensOf).toHaveBeenCalledOnce();
    s.shutdown();
  });

  it('highlights each line speaker on the stage, also for a late stage, and clears on shutdown', async () => {
    const stage = { reducedMotion: false, highlightSpeaker: vi.fn() };
    mountStoryStage.mockResolvedValueOnce(stage);
    const s = makeScene();
    const box0 = boxes.length;
    s.scene.create({
      chapter,
      step: { kind: 'story', beatId: 'b' } as StepRef,
      stepIndex: 0,
      onDone: vi.fn(),
    });
    const box = boxes[box0]!;
    box.opts.onLine!({ speaker: 'Tera' });
    await new Promise((r) => setTimeout(r, 10));
    expect(stage.highlightSpeaker).toHaveBeenLastCalledWith('tera');
    box.opts.onLine!({ speaker: 'narrator' });
    expect(stage.highlightSpeaker).toHaveBeenLastCalledWith('narrator');
    s.shutdown();
    expect(stage.highlightSpeaker).toHaveBeenLastCalledWith(null);
  });

  it('a rejecting backdrop still plays the lines, draws the star fallback, and leaks no rejection', async () => {
    const unhandled: unknown[] = [];
    const onUnhandled = (e: unknown): void => void unhandled.push(e);
    process.on('unhandledRejection', onUnhandled);
    try {
      const s = makeScene();
      const onDone = vi.fn();
      mountStoryStage.mockRejectedValueOnce(new Error('webgl lost'));
      const box0 = boxes.length;
      s.scene.create({
        chapter,
        step: { kind: 'story', beatId: 'b' } as StepRef,
        stepIndex: 0,
        onDone,
      });
      const box = boxes[box0]!;
      expect(box.shown).toBe(lines);
      await new Promise((r) => setTimeout(r, 10));
      expect(unhandled).toEqual([]);
      expect(s.bg).toHaveBeenCalledWith(0x05060f);
      box.opts.onDone();
      box.opts.onDone();
      expect(onDone).toHaveBeenCalledOnce();
      s.shutdown();
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });

  it('shows the beat, calls onDone once, tears down, and survives restarts', () => {
    const s = makeScene();
    const onDone = vi.fn();
    const step: StepRef = { kind: 'story', beatId: 'b' };
    for (let i = 0; i < 3; i++) {
      const box0 = boxes.length;
      s.scene.create({ chapter, step, stepIndex: 0, onDone });
      const box = boxes[box0]!;
      expect(box.parent).toBe(uiRoot.el);
      expect(box.shown).toBe(lines);
      expect(box.opts.reducedMotion).toBe(true);
      box.opts.onDone();
      box.opts.onDone();
      expect(onDone).toHaveBeenCalledTimes(i + 1);
      s.shutdown();
      expect(box.destroy).toHaveBeenCalledOnce();
    }
    expect(s.tweenAdd).not.toHaveBeenCalled();
    expect(s.killAll).toHaveBeenCalledTimes(3);
  });

  it('forwards a mid-story reducedMotion change to the box, and stops after shutdown', () => {
    const s = makeScene();
    const step: StepRef = { kind: 'story', beatId: 'b' };
    s.scene.create({ chapter, step, stepIndex: 0, onDone: vi.fn() });
    const box = boxes.at(-1)!;
    s.emit(false);
    expect(box.setReducedMotion).toHaveBeenCalledWith(false);
    s.shutdown();
    expect(s.listeners).toHaveLength(0);
    s.emit(true);
    expect(box.setReducedMotion).toHaveBeenCalledOnce();
  });

  it('has one listener after starting twice', () => {
    const s = makeScene();
    const step: StepRef = { kind: 'story', beatId: 'b' };
    s.scene.create({ chapter, step, stepIndex: 0, onDone: vi.fn() });
    s.scene.create({ chapter, step, stepIndex: 0, onDone: vi.fn() });
    expect(s.listeners).toHaveLength(1);
    s.emit(true);
    expect(boxes.at(-1)!.setReducedMotion).toHaveBeenCalledOnce();
  });

  it('a missing beat finishes at once via an empty run', () => {
    const s = makeScene();
    const onDone = vi.fn();
    s.scene.create({ chapter, step: { kind: 'story', beatId: 'zzz' }, stepIndex: 0, onDone });
    expect(boxes.at(-1)!.shown).toEqual([]);
  });

  it('paints the opaque background only on fallback, and mounts the stage otherwise', async () => {
    const step: StepRef = { kind: 'story', beatId: 'b' };
    const art = { backdrop: 'x' };
    const withArt = { ...chapter, art } as unknown as Chapter;

    const fb = makeScene();
    mountStoryStage.mockResolvedValueOnce(undefined);
    fb.scene.create({ chapter: withArt, step, stepIndex: 0, onDone: vi.fn() });
    expect(fb.bg).not.toHaveBeenCalled();
    await Promise.resolve();
    await Promise.resolve();
    expect(fb.bg).toHaveBeenCalledOnce();
    expect(mountStoryStage.mock.calls.at(-1)![0]).toMatchObject({ art, reducedMotion: true });

    const ok = makeScene();
    const stage = { reducedMotion: true, highlightSpeaker: vi.fn() };
    mountStoryStage.mockResolvedValueOnce(stage);
    ok.scene.create({ chapter, step, stepIndex: 0, onDone: vi.fn() });
    await Promise.resolve();
    await Promise.resolve();
    expect(ok.bg).not.toHaveBeenCalled();
    ok.emit(false);
    expect(stage.reducedMotion).toBe(false);
  });

  it('lays the beat art over the chapter art for that beat only', () => {
    const art = { backdrop: 'nebula', props: [], cast: ['tachyon', 'harry'] };
    const beats = [
      { id: 'b', lines },
      { id: 'c', lines, art: { backdrop: 'star-core', cast: ['tachyon'] } },
    ];
    const withBeatArt = { ...chapter, beats, art } as unknown as Chapter;
    const s = makeScene();
    const artFor = (beatId: string): unknown => {
      s.scene.create({
        chapter: withBeatArt,
        step: { kind: 'story', beatId },
        stepIndex: 0,
        onDone: vi.fn(),
      });
      const got = (mountStoryStage.mock.calls.at(-1)![0] as { art: unknown }).art;
      s.shutdown();
      return got;
    };
    expect(artFor('c')).toEqual({ backdrop: 'star-core', props: [], cast: ['tachyon'] });
    expect(artFor('b')).toBe(art);
  });

  it('gives the stage the part the box leaves free, also a late one, until shutdown', async () => {
    const watches: { apply: (band: unknown) => void; stop: ReturnType<typeof vi.fn> }[] = [];
    clearBand.watch = ((_box, _root, _lines, apply) => {
      const stop = vi.fn();
      watches.push({ apply: apply as (band: unknown) => void, stop });
      apply({ top: 0.1, bottom: 0.6 });
      return stop;
    }) as Watch;
    try {
      const s = makeScene();
      const step: StepRef = { kind: 'story', beatId: 'b' };
      for (let run = 0; run < 2; run++) {
        const stage = { highlightSpeaker: vi.fn(), frame: vi.fn() };
        mountStoryStage.mockResolvedValueOnce(stage);
        s.scene.create({ chapter, step, stepIndex: 1, onDone: vi.fn() });
        await new Promise((r) => setTimeout(r, 0));
        expect(stage.frame.mock.calls).toEqual([[{ top: 0.1, bottom: 0.6 }]]);
        // A resize or a new text size while the beat is read.
        watches[run]!.apply({ top: 0.2, bottom: 0.5 });
        expect(stage.frame).toHaveBeenLastCalledWith({ top: 0.2, bottom: 0.5 });
        expect(watches[run]!.stop).not.toHaveBeenCalled();
        s.shutdown();
        expect(watches[run]!.stop).toHaveBeenCalledOnce();
      }
      expect(watches).toHaveLength(2);
    } finally {
      clearBand.watch = undefined;
    }
  });

  describe('a friend who leaves at a line', () => {
    const beats = [
      {
        id: 'b',
        lines,
        art: { leaves: { 'garry-green': 'b.3' } },
      },
    ];
    const art = { backdrop: 'planet', props: [], cast: ['tachyon', 'garry-green'] };
    const leaving = { ...chapter, beats, art } as unknown as Chapter;
    const data = { chapter: leaving, step: { kind: 'story', beatId: 'b' }, stepIndex: 0 };
    const fakeStage = () => ({ reducedMotion: true, highlightSpeaker: vi.fn(), leave: vi.fn() });
    const settle = (): Promise<unknown> => new Promise((r) => setTimeout(r, 0));
    const say = (id: string): void =>
      boxes.at(-1)!.opts.onLine!({ id, speaker: 'narrator' } as { speaker: string });

    it('goes when that line starts, not before, and is back after a restart', async () => {
      const s = makeScene();
      for (let run = 0; run < 2; run++) {
        const stage = fakeStage();
        mountStoryStage.mockResolvedValueOnce(stage);
        s.scene.create({ ...data, onDone: vi.fn() });
        await settle();
        say('b.1');
        say('b.2');
        expect(stage.leave).not.toHaveBeenCalled();
        say('b.3');
        expect(stage.leave.mock.calls).toEqual([['garry-green']]);
        s.shutdown();
      }
    });

    it('is not there on a stage that mounts after the line has started', async () => {
      const s = makeScene();
      const stage = fakeStage();
      let arrive!: (v: unknown) => void;
      mountStoryStage.mockReturnValueOnce(new Promise((r) => (arrive = r)));
      s.scene.create({ ...data, onDone: vi.fn() });
      say('b.1');
      say('b.2');
      say('b.3');
      say('b.4');
      arrive(stage);
      await settle();
      expect(stage.leave.mock.calls).toEqual([['garry-green', true]]);
      s.shutdown();
      // The next run starts with everybody, however late its stage.
      const next = fakeStage();
      mountStoryStage.mockResolvedValueOnce(next);
      s.scene.create({ ...data, onDone: vi.fn() });
      say('b.1');
      await settle();
      expect(next.leave).not.toHaveBeenCalled();
      s.shutdown();
    });
  });

  it('ignores a stage that resolves after shutdown or a restart', async () => {
    const step: StepRef = { kind: 'story', beatId: 'b' };
    const s = makeScene();
    mountStoryStage.mockResolvedValueOnce(undefined);
    s.scene.create({ chapter, step, stepIndex: 0, onDone: vi.fn() });
    const isCurrent = (mountStoryStage.mock.calls.at(-1)![0] as { isCurrent(): boolean }).isCurrent;
    expect(isCurrent()).toBe(true);
    s.shutdown();
    expect(isCurrent()).toBe(false);
    await Promise.resolve();
    await Promise.resolve();
    expect(s.bg).not.toHaveBeenCalled();
    s.scene.create({ chapter, step, stepIndex: 0, onDone: vi.fn() });
    expect(isCurrent()).toBe(false);
  });
});

const flushCard = async (): Promise<void> => {
  for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0));
};

describe('StoryScene opening card', () => {
  const steps: StepRef[] = [
    { kind: 'facts', factIds: [] },
    { kind: 'story', beatId: 'b' },
    { kind: 'story', beatId: 'b' },
  ];
  const ch = { ...chapter, id: 'x', title: 'T', era: 'E', steps } as unknown as Chapter;

  it('shows before the first story step only, then plays the lines', () => {
    const s = makeScene();
    const c0 = cards.length;
    const b0 = boxes.length;
    s.scene.create({ chapter: ch, step: steps[1], stepIndex: 1, onDone: vi.fn() });
    expect(cards).toHaveLength(c0 + 1);
    expect(boxes).toHaveLength(b0);
    cards.at(-1)!.opts.onContinue();
    expect(cards.at(-1)!.destroy).toHaveBeenCalledOnce();
    expect(boxes).toHaveLength(b0 + 1);
    expect(boxes.at(-1)!.shown).toBe(lines);
    s.shutdown();

    s.scene.create({ chapter: ch, step: steps[2], stepIndex: 2, onDone: vi.fn() });
    expect(cards).toHaveLength(c0 + 1);
    expect(boxes).toHaveLength(b0 + 2);
    s.shutdown();
  });

  it('passes the chapter quote to the opening card, and null when there is none', () => {
    const s = makeScene();
    const withQuote = { ...ch, quote: 'We are star stuff.' } as Chapter;
    s.scene.create({ chapter: withQuote, step: steps[1], stepIndex: 1, onDone: vi.fn() });
    expect((cards.at(-1)!.opening as { quote: unknown }).quote).toBe('We are star stuff.');
    s.shutdown();
    s.scene.create({ chapter: ch, step: steps[1], stepIndex: 1, onDone: vi.fn() });
    expect((cards.at(-1)!.opening as { quote: unknown }).quote).toBeNull();
    s.shutdown();
  });

  it('a reduced-motion change during the card reaches the new box', () => {
    const s = makeScene();
    let value = false;
    (s.scene['registry'] as { get: () => boolean }).get = () => value;
    s.scene.create({ chapter: ch, step: steps[1], stepIndex: 1, onDone: vi.fn() });
    value = true;
    cards.at(-1)!.opts.onContinue();
    expect(boxes.at(-1)!.opts.reducedMotion).toBe(true);
    s.shutdown();
  });

  it('a story step after the first shows the box at once, with no card', () => {
    const s = makeScene();
    const c0 = cards.length;
    const b0 = boxes.length;
    s.scene.create({ chapter: ch, step: steps[2], stepIndex: 2, onDone: vi.fn() });
    expect(cards).toHaveLength(c0);
    expect(boxes).toHaveLength(b0 + 1);
    expect(boxes.at(-1)!.shown).toBe(lines);
    s.shutdown();
  });

  it('removes the card on shutdown and never starts the lines after it', () => {
    const s = makeScene();
    const b0 = boxes.length;
    s.scene.create({ chapter: ch, step: steps[1], stepIndex: 1, onDone: vi.fn() });
    const card = cards.at(-1)!;
    s.shutdown();
    expect(card.destroy).toHaveBeenCalledOnce();
    card.opts.onContinue();
    expect(boxes).toHaveLength(b0);
  });

  it('keeps the card, without a date, when the lazy calendar load fails', async () => {
    const s = makeScene();
    opening.fail = true;
    try {
      s.scene.create({ chapter: ch, step: steps[1], stepIndex: 1, onDone: vi.fn() });
      await flushCard();
      expect(cards.at(-1)!.setCalendar).not.toHaveBeenCalled();
      expect(cards.at(-1)!.destroy).not.toHaveBeenCalled();
    } finally {
      opening.fail = false;
    }
    s.shutdown();
  });

  it('shows the card at once and fills in the calendar later, but not after shutdown', async () => {
    const s = makeScene();
    const c0 = cards.length;
    s.scene.create({ chapter: ch, step: steps[1], stepIndex: 1, onDone: vi.fn() });
    expect(cards).toHaveLength(c0 + 1);
    await flushCard();
    expect(cards.at(-1)!.setCalendar).toHaveBeenCalledOnce();
    s.shutdown();
    s.scene.create({ chapter: ch, step: steps[1], stepIndex: 1, onDone: vi.fn() });
    s.shutdown();
    await flushCard();
    expect(cards.at(-1)!.setCalendar).not.toHaveBeenCalled();
  });
});

describe('mountStoryStage', () => {
  it('returns undefined without WebGL2 and builds nothing', async () => {
    vi.resetModules();
    vi.doUnmock('./storyStage');
    const getThreeHost = vi.fn();
    vi.doMock('../../three/ThreeHost', () => ({ getThreeHost }));
    vi.stubGlobal('document', {
      createCanvas: 0,
      createElement: () => ({ getContext: () => null }),
    });
    const { mountStoryStage: real } = await import('./storyStage');
    const out = await real({
      game: {} as never,
      events: {} as never,
      art: undefined,
      reducedMotion: false,
      isCurrent: () => true,
    });
    expect(out).toBeUndefined();
    expect(getThreeHost).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  describe('real stage disposal', () => {
    type Listener = () => void;
    function fakeEvents() {
      const ls: Listener[] = [];
      return {
        count: () => ls.length,
        once: (_e: string, f: Listener) => void ls.push(f),
        off: (_e: string, f: Listener) => {
          const i = ls.indexOf(f);
          if (i >= 0) ls.splice(i, 1);
        },
        emit: () => ls.splice(0).forEach((f) => f()),
      };
    }

    async function setup(mountThrows = false) {
      vi.resetModules();
      vi.doUnmock('./storyStage');
      const three = await import('three');
      const stages: { scene: import('three').Scene; isDisposed: boolean }[] = [];
      const host = {
        three,
        mountForScene: vi.fn(
          (
            events: ReturnType<typeof fakeEvents>,
            stage: (typeof stages)[0] & { dispose(): void },
          ) => {
            stages.push(stage);
            if (mountThrows) throw new Error('mount failed');
            events.once('shutdown', () => stage.dispose());
          },
        ),
        unmount: vi.fn((stage: { dispose(): void }) => stage.dispose()),
      };
      vi.doMock('../../three/ThreeHost', () => ({ getThreeHost: async () => host }));
      vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({}) }) });
      const { mountStoryStage: real } = await import('./storyStage');
      return { host, stages, real };
    }

    /** Disposable GPU resources reachable from a stage, each with a dispose counter. */
    function track(scene: import('three').Scene) {
      const seen = new Set<{ addEventListener: (t: string, f: () => void) => void }>();
      let disposed = 0;
      scene.traverse((o) => {
        const m = o as import('three').Mesh;
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const r of [m.geometry, ...mats].filter(Boolean)) {
          const res = r as unknown as { addEventListener: (t: string, f: () => void) => void };
          if (seen.has(res)) continue;
          seen.add(res);
          res.addEventListener('dispose', () => disposed++);
        }
      });
      return { total: seen.size, disposed: () => disposed };
    }

    it('frees every geometry and material on shutdown, across restarts', async () => {
      const { stages, real, host } = await setup();
      for (let i = 0; i < 2; i++) {
        const events = fakeEvents();
        const stage = await real({
          game: {} as never,
          events: events as never,
          art: undefined,
          reducedMotion: false,
          isCurrent: () => true,
        });
        expect(stage).toBe(stages[i]);
        const t = track(stages[i]!.scene);
        expect(t.total).toBeGreaterThan(0);
        expect(t.disposed()).toBe(0);
        events.emit();
        expect(t.disposed()).toBe(t.total);
        expect(stages[i]!.isDisposed).toBe(true);
        expect(events.count()).toBe(0);
      }
      expect(host.mountForScene).toHaveBeenCalledTimes(2);
      vi.unstubAllGlobals();
    });

    it('builds nothing when shutdown came before the host resolved', async () => {
      const { stages, real } = await setup();
      const out = await real({
        game: {} as never,
        events: fakeEvents() as never,
        art: undefined,
        reducedMotion: false,
        isCurrent: () => false,
      });
      expect(out).toBeUndefined();
      expect(stages).toHaveLength(0);
      vi.unstubAllGlobals();
    });

    it('unmounts through the host when mounting throws', async () => {
      const { stages, real, host } = await setup(true);
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const out = await real({
        game: {} as never,
        events: fakeEvents() as never,
        art: undefined,
        reducedMotion: false,
        isCurrent: () => true,
      });
      expect(out).toBeUndefined();
      expect(host.unmount).toHaveBeenCalledWith(stages[0]);
      expect(stages[0]!.isDisposed).toBe(true);
      vi.unstubAllGlobals();
    });
  });
});

describe('StoryScene star fallback on context loss', () => {
  const step: StepRef = { kind: 'story', beatId: 'b' };
  type Cfg = { duration: number; repeat?: number; onComplete?: () => void };
  const tick = async (): Promise<void> => {
    await Promise.resolve();
    await Promise.resolve();
  };

  async function start(reduced: boolean) {
    const host = new FakeHost();
    hostState.host = host;
    const s = makeScene();
    (s.scene['registry'] as { get: () => boolean }).get = () => reduced;
    mountStoryStage.mockResolvedValueOnce({ reducedMotion: reduced, highlightSpeaker: vi.fn() });
    s.scene.create({ chapter, step, stepIndex: 0, onDone: vi.fn() });
    await tick();
    return { s, host };
  }
  const cfgs = (s: ReturnType<typeof makeScene>): Cfg[] =>
    s.tweenAdd.mock.calls.map((c) => c[0] as Cfg);

  afterEach(() => {
    hostState.host = undefined;
    fade.override = undefined;
  });

  it('fades in over 800 ms, then twinkles', async () => {
    const { s, host } = await start(false);
    host.lose();
    s.advance(2000);
    const fades = cfgs(s);
    expect(fades.length).toBeGreaterThan(1);
    expect(fades.every((c) => c.duration === 800)).toBe(true);
    for (const c of fades) c.onComplete?.();
    expect(cfgs(s).some((c) => c.repeat === -1)).toBe(true);
    s.shutdown();
  });

  it('fades in over 300 ms with reduced motion and never twinkles', async () => {
    const { s, host } = await start(true);
    host.lose();
    s.advance(2000);
    const n = cfgs(s).length;
    expect(cfgs(s).every((c) => c.duration === 300)).toBe(true);
    for (const c of cfgs(s)) c.onComplete?.();
    expect(cfgs(s)).toHaveLength(n);
    s.shutdown();
  });

  it('takes the twinkle decision from starFallbackFade', async () => {
    fade.override = { durationMs: 123, twinkle: false };
    const { s, host } = await start(false);
    host.lose();
    s.advance(2000);
    expect(cfgs(s).every((c) => c.duration === 123)).toBe(true);
    for (const c of cfgs(s)) c.onComplete?.();
    expect(cfgs(s).some((c) => c.repeat === -1)).toBe(false);
    s.shutdown();
  });

  it('shutdown leaves no host listener and no pending timer', async () => {
    const { s, host } = await start(false);
    host.lose();
    expect(host.contextListeners.size).toBe(1);
    expect(s.pendingTimers()).toHaveLength(1);
    s.shutdown();
    expect(host.contextListeners.size).toBe(0);
    expect(s.pendingTimers()).toHaveLength(0);
  });

  it('restarting twice leaves no host listener', async () => {
    const host = new FakeHost();
    hostState.host = host;
    const s = makeScene();
    for (let i = 0; i < 3; i++) {
      mountStoryStage.mockResolvedValueOnce({ reducedMotion: false, highlightSpeaker: vi.fn() });
      s.scene.create({ chapter, step, stepIndex: 0, onDone: vi.fn() });
      await tick();
      expect(host.contextListeners.size).toBe(1);
      s.shutdown();
      expect(host.contextListeners.size).toBe(0);
    }
  });

  it('destroys the old veil before making a new one', async () => {
    const { s, host } = await start(false);
    host.lose();
    s.advance(2000);
    (s.scene as unknown as { fadeInStarFallback(): void }).fadeInStarFallback();
    expect(s.veils).toHaveLength(2);
    expect(s.veils[0]!.destroy).toHaveBeenCalledOnce();
    s.shutdown();
  });

  /** A Story whose buffer is twice the world: records where the veil and stars are put. */
  function onLargeBuffer() {
    const s = makeScene();
    const scale = Object.assign(new ContextEmitter(), { width: 2560, height: 1440 });
    s.scene['scale'] = scale;
    const circles: number[][] = [];
    const rects: number[][] = [];
    const add = s.scene['add'] as {
      circle: (...a: number[]) => unknown;
      rectangle: (...a: number[]) => unknown;
    };
    s.scene['add'] = {
      circle: (...a: number[]) => {
        circles.push(a.slice(0, 2));
        return add.circle(...a);
      },
      rectangle: (...a: number[]) => {
        rects.push(a.slice(0, 4));
        return add.rectangle(...a);
      },
    };
    return { s, scale, circles, rects };
  }
  const inWorld = starField(80).map((st) => [st.x * 1280, st.y * 720]);

  it('puts the fallback stars in the 1280x720 world on a 2560x1440 scale', async () => {
    const { s, scale, circles } = onLargeBuffer();
    mountStoryStage.mockResolvedValueOnce(undefined);
    s.scene.create({ chapter, step, stepIndex: 0, onDone: vi.fn() });
    await tick();
    expect(circles).toEqual(inWorld);
    expect(scale.listenerCount('resize')).toBe(0);
    s.shutdown();
  });

  it('puts the context-loss veil and stars in the world, across restarts, with no listener', async () => {
    const host = new FakeHost();
    hostState.host = host;
    const { s, scale, circles, rects } = onLargeBuffer();
    for (let i = 0; i < 2; i++) {
      mountStoryStage.mockResolvedValueOnce({ reducedMotion: false, highlightSpeaker: vi.fn() });
      s.scene.create({ chapter, step, stepIndex: 0, onDone: vi.fn() });
      await tick();
      circles.length = 0;
      rects.length = 0;
      host.lose();
      s.advance(2000);
      expect(rects).toEqual([[640, 360, 1280, 720]]);
      expect(circles).toEqual(inWorld);
      expect(scale.listenerCount('resize')).toBe(0);
      s.shutdown();
    }
  });
});
