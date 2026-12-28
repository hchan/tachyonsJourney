import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeDocument, FakeEmitter } from '../minigames/testing/sceneHarness';
import type { ChapterArt } from '../../story/types';

interface BuiltStage {
  readonly art: ChapterArt | undefined;
  readonly options: { reducedMotion?: boolean } | undefined;
  disposed: number;
  dispose(): void;
}

const state = vi.hoisted(() => ({
  built: [] as unknown[],
  host: undefined as unknown,
  hostError: undefined as unknown,
}));

vi.mock('../../three/ThreeHost', () => ({
  getThreeHost: async () => {
    if (state.hostError) throw state.hostError;
    return state.host;
  },
}));

vi.mock('../../three/stages/ChapterStage', () => ({
  ChapterStage: class {
    disposed = 0;
    constructor(
      readonly three: unknown,
      readonly art: unknown,
      readonly options: unknown,
    ) {
      state.built.push(this);
    }
    dispose(): void {
      this.disposed++;
    }
  },
}));

const {
  mountStoryStage,
  measureClearBand,
  watchClearBand,
  watchContextLoss,
  starFallbackFade,
  CONTEXT_LOSS_FALLBACK_MS,
} = await import('./storyStage');
import type { ThreeHost } from '../../three/ThreeHost';

const art: ChapterArt = {
  backdrop: 'nebula',
  props: [{ id: 'rock', slot: 'left' }],
  cast: ['tachyon'],
};
const otherArt: ChapterArt = { backdrop: 'ocean', props: [], cast: [] };
const built = (): BuiltStage[] => state.built as BuiltStage[];

/** A host that mirrors ThreeHost: mountForScene disposes the stage on the scene's shutdown. */
function makeHost() {
  const host = {
    three: { tag: 'three' },
    mountForScene: vi.fn((events: FakeEmitter, stage: BuiltStage) => {
      events.once('shutdown', () => stage.dispose());
    }),
    unmount: vi.fn((stage: BuiltStage) => stage.dispose()),
  };
  return host;
}

function request(events: FakeEmitter, over: Record<string, unknown> = {}) {
  return {
    game: {} as never,
    events: events as never,
    art: undefined as ChapterArt | undefined,
    reducedMotion: false,
    isCurrent: () => true,
    ...over,
  };
}

function installDocument(getContext: () => unknown): void {
  const doc = new FakeDocument();
  doc.createElement = ((tag: string) => {
    const node = FakeDocument.prototype.createElement.call(doc, tag);
    Object.assign(node, { getContext });
    return node;
  }) as never;
  vi.stubGlobal('document', doc);
}

beforeEach(() => {
  state.built.length = 0;
  state.host = makeHost();
  state.hostError = undefined;
  installDocument(() => ({}));
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('mountStoryStage', () => {
  it('builds a chapter stage from the chapter art and mounts it for the scene', async () => {
    const events = new FakeEmitter();
    const stage = await mountStoryStage(request(events, { art, reducedMotion: true }));
    expect(built()).toHaveLength(1);
    expect(stage).toBe(built()[0]);
    expect(built()[0]!.art).toBe(art);
    expect(built()[0]!.options).toEqual({ reducedMotion: true });
    const host = state.host as ReturnType<typeof makeHost>;
    expect(host.mountForScene).toHaveBeenCalledWith(events, stage);
  });

  it('picks the stage for each chapter art, not a shared one', async () => {
    const a = await mountStoryStage(request(new FakeEmitter(), { art }));
    const b = await mountStoryStage(request(new FakeEmitter(), { art: otherArt }));
    expect(a).not.toBe(b);
    expect(built().map((s) => s.art)).toEqual([art, otherArt]);
  });

  it('falls back to the default stage when the chapter has no art', async () => {
    const stage = await mountStoryStage(request(new FakeEmitter(), { art: undefined }));
    expect(stage).toBeDefined();
    expect(built()[0]!.art).toBeUndefined();
    expect(built()[0]!.options).toEqual({ reducedMotion: false });
  });

  it('returns undefined (star field) without WebGL2 and builds nothing', async () => {
    installDocument(() => null);
    expect(await mountStoryStage(request(new FakeEmitter(), { art }))).toBeUndefined();
    expect(built()).toHaveLength(0);
  });

  it('returns undefined when probing WebGL2 throws', async () => {
    installDocument(() => {
      throw new Error('no canvas');
    });
    expect(await mountStoryStage(request(new FakeEmitter(), { art }))).toBeUndefined();
    expect(built()).toHaveLength(0);
  });

  it('releases the context it made to ask, and asks only once after a yes', async () => {
    const loseContext = vi.fn();
    const getContext = vi.fn(() => ({
      getExtension: (name: string) => (name === 'WEBGL_lose_context' ? { loseContext } : null),
    }));
    installDocument(getContext);
    await mountStoryStage(request(new FakeEmitter(), { art }));
    await mountStoryStage(request(new FakeEmitter(), { art }));
    expect(getContext).toHaveBeenCalledOnce();
    expect(loseContext).toHaveBeenCalledOnce();
    expect(built()).toHaveLength(2);
  });

  it('asks again after a no, so a brief failure does not remove 3D', async () => {
    const getContext = vi.fn<() => unknown>(() => ({})).mockReturnValueOnce(null);
    installDocument(getContext);
    expect(await mountStoryStage(request(new FakeEmitter(), { art }))).toBeUndefined();
    expect(await mountStoryStage(request(new FakeEmitter(), { art }))).toBeDefined();
    expect(getContext).toHaveBeenCalledTimes(2);
  });

  it('returns undefined when the host fails to load', async () => {
    state.hostError = new Error('three failed');
    expect(await mountStoryStage(request(new FakeEmitter(), { art }))).toBeUndefined();
    expect(built()).toHaveLength(0);
  });

  it('never mounts a late stage once the scene is no longer current', async () => {
    const events = new FakeEmitter();
    const stage = await mountStoryStage(request(events, { art, isCurrent: () => false }));
    expect(stage).toBeUndefined();
    expect(built()).toHaveLength(0);
    expect((state.host as ReturnType<typeof makeHost>).mountForScene).not.toHaveBeenCalled();
    expect(events.listenerCount()).toBe(0);
  });

  it('frees a stage whose mount throws and returns undefined', async () => {
    const host = state.host as ReturnType<typeof makeHost>;
    host.mountForScene.mockImplementation(() => {
      throw new Error('mount failed');
    });
    const stage = await mountStoryStage(request(new FakeEmitter(), { art }));
    expect(stage).toBeUndefined();
    expect(host.unmount).toHaveBeenCalledWith(built()[0]);
    expect(built()[0]!.disposed).toBe(1);
  });

  it('leaves no listeners behind and disposes the stage on shutdown, across restarts', async () => {
    for (let i = 0; i < 2; i++) {
      const events = new FakeEmitter();
      const stage = (await mountStoryStage(request(events, { art }))) as unknown as BuiltStage;
      expect(events.listenerCount()).toBe(1);
      expect(stage.disposed).toBe(0);
      events.emit('shutdown');
      expect(stage.disposed).toBe(1);
      expect(events.listenerCount()).toBe(0);
    }
    expect(built()).toHaveLength(2);
  });
});

/**
 * A picture-sized layer with a bottom-aligned dialogue box: 60px for the name and padding, and 20px
 * for every row of `perRow` characters. The sound caption's strip is 36px.
 */
function boxLayer() {
  const layout = { height: 720, perRow: 40, hidden: false };
  const inLayer = new Set<object>();
  const observers: FakeObserver[] = [];
  class FakeObserver {
    readonly seen: unknown[] = [];
    disconnected = false;
    constructor(readonly fire: () => void) {
      observers.push(this);
    }
    observe(node: unknown): void {
      this.seen.push(node);
    }
    disconnect(): void {
      this.disconnected = true;
    }
  }
  const view: { ResizeObserver: typeof FakeObserver | undefined } = {
    ResizeObserver: FakeObserver,
  };
  const root = {
    get clientHeight() {
      return layout.height;
    },
    append: (node: object) => void inLayer.add(node),
  };
  function makeBox(): Record<string, unknown> {
    const parts = {
      '.dialogue-box__speaker': { textContent: '', style: {} },
      '.dialogue-box__text': { textContent: '', style: {} },
    };
    const box: Record<string, unknown> = {
      style: {},
      setAttribute: () => undefined,
      querySelector: (selector: keyof typeof parts) => parts[selector],
      cloneNode: makeBox,
      remove: () => void inLayer.delete(box),
      ownerDocument: {
        defaultView: view,
        createElement: () => {
          const caption = { style: {}, offsetHeight: 36, remove: () => inLayer.delete(caption) };
          return caption;
        },
      },
    };
    Object.defineProperties(box, {
      offsetParent: { get: () => (layout.hidden ? null : root) },
      offsetTop: {
        get: () => {
          const rows = Math.ceil(parts['.dialogue-box__text'].textContent.length / layout.perRow);
          return layout.height - 60 - rows * 20;
        },
      },
    });
    return box;
  }
  return {
    layout,
    inLayer,
    observers,
    view,
    root: root as unknown as HTMLElement,
    box: makeBox() as unknown as HTMLElement,
  };
}

const spoken = [
  { id: 'b.1', speaker: 'narrator', text: 'x'.repeat(30) },
  { id: 'b.2', speaker: 'Tachyon', text: 'x'.repeat(110) },
  { id: 'b.3', speaker: 'Tera', text: 'x' },
];

describe('measureClearBand', () => {
  it('leaves free what the caption and the tallest line of the beat do not cover', () => {
    const { box, root, inLayer } = boxLayer();
    expect(measureClearBand(box, root, spoken)).toEqual({
      top: 36 / 720,
      bottom: (720 - 60 - 3 * 20) / 720,
    });
    expect(inLayer.size).toBe(0);
  });

  it('has nothing to say while the box is hidden or the layer has no size', () => {
    const hidden = boxLayer();
    hidden.layout.hidden = true;
    expect(measureClearBand(hidden.box, hidden.root, spoken)).toBeNull();
    const empty = boxLayer();
    empty.layout.height = 0;
    expect(measureClearBand(empty.box, empty.root, spoken)).toBeNull();
  });
});

describe('watchClearBand', () => {
  it('measures at once and again only when the free part changes, until it is told to stop', () => {
    const { box, root, layout, inLayer, observers } = boxLayer();
    const apply = vi.fn();
    const stop = watchClearBand(box, root, spoken, apply);
    expect(apply.mock.calls).toEqual([[{ top: 0.05, bottom: 600 / 720 }]]);
    expect(observers).toHaveLength(1);
    expect(observers[0]!.seen).toEqual([box, root]);
    // Another line of the same beat changes the box, not what is left free.
    observers[0]!.fire();
    expect(apply).toHaveBeenCalledOnce();
    // Larger text, or a narrower window: fewer characters to a row.
    layout.perRow = 20;
    observers[0]!.fire();
    expect(apply).toHaveBeenLastCalledWith({ top: 0.05, bottom: 540 / 720 });
    expect(inLayer.size).toBe(0);
    expect(observers[0]!.disconnected).toBe(false);
    stop();
    expect(observers[0]!.disconnected).toBe(true);
  });

  it('measures once where nothing can watch for changes', () => {
    const { box, root, view } = boxLayer();
    view.ResizeObserver = undefined;
    const apply = vi.fn();
    watchClearBand(box, root, spoken, apply)();
    expect(apply).toHaveBeenCalledOnce();
  });

  it('does nothing without a box in a page', () => {
    const apply = vi.fn();
    watchClearBand(undefined, {} as HTMLElement, spoken, apply)();
    watchClearBand({} as HTMLElement, {} as HTMLElement, spoken, apply)();
    expect(apply).not.toHaveBeenCalled();
  });
});

/** A context source with the part of ThreeHost that watchContextLoss reads. */
function contextHost() {
  const listeners = new Set<(lost: boolean) => void>();
  const host = {
    isContextLost: false,
    onContextChange: (fn: (lost: boolean) => void) => {
      listeners.add(fn);
      return () => void listeners.delete(fn);
    },
  };
  const set = (lost: boolean): void => {
    host.isContextLost = lost;
    for (const fn of [...listeners]) fn(lost);
  };
  return { host: host as unknown as ThreeHost, lose: () => set(true), restore: () => set(false) };
}

function fakeTimers() {
  const timers = new Map<number, { fn: () => void; ms: number }>();
  let next = 1;
  return {
    timers,
    setTimer: (fn: () => void, ms: number) => {
      timers.set(next, { fn, ms });
      return next++;
    },
    clearTimer: (h: unknown) => timers.delete(h as number),
    runAll: () => {
      for (const [id, t] of [...timers]) {
        timers.delete(id);
        t.fn();
      }
    },
  };
}

describe('watchContextLoss', () => {
  it('fires the fallback after the timeout and stays (no flip-flop)', () => {
    const { host, lose, restore } = contextHost();
    const t = fakeTimers();
    let fallbacks = 0;
    watchContextLoss(host, { onFallback: () => fallbacks++, ...t });
    lose();
    expect([...t.timers.values()][0]?.ms).toBe(CONTEXT_LOSS_FALLBACK_MS);
    t.runAll();
    restore();
    lose();
    expect(t.timers.size).toBe(0);
    expect(fallbacks).toBe(1);
  });

  it('a restore before the timeout cancels the fallback', () => {
    const { host, lose, restore } = contextHost();
    const t = fakeTimers();
    let fallbacks = 0;
    watchContextLoss(host, { onFallback: () => fallbacks++, ...t });
    lose();
    restore();
    expect(t.timers.size).toBe(0);
    expect(fallbacks).toBe(0);
  });

  it('starts the timer at once when the context is already lost', () => {
    const c = contextHost();
    c.lose();
    const t = fakeTimers();
    watchContextLoss(c.host, { onFallback: () => undefined, ...t });
    expect(t.timers.size).toBe(1);
  });

  it('unsubscribe (scene shutdown) removes the listener and the pending timer', () => {
    const { host, lose, restore } = contextHost();
    const t = fakeTimers();
    let fallbacks = 0;
    const off = watchContextLoss(host, { onFallback: () => fallbacks++, ...t });
    lose();
    off();
    expect(t.timers.size).toBe(0);
    restore();
    lose();
    expect(t.timers.size).toBe(0);
    expect(fallbacks).toBe(0);
  });
});

describe('starFallbackFade', () => {
  it('always fades (never a zero-length cut); reduced motion is shorter with no twinkle', () => {
    const normal = starFallbackFade(false);
    const reduced = starFallbackFade(true);
    expect(normal.durationMs).toBeGreaterThan(0);
    expect(reduced.durationMs).toBeGreaterThan(0);
    expect(reduced.durationMs).toBeLessThan(normal.durationMs);
    expect(normal.twinkle).toBe(true);
    expect(reduced.twinkle).toBe(false);
  });
});
