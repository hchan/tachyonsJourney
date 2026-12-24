import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));

const h = vi.hoisted(() => ({
  root: undefined as unknown,
  lists: [] as Array<{ destroyed: boolean }>,
  getHost: (() => new Promise(() => undefined)) as () => Promise<unknown>,
}));
vi.mock('../ui/uiRoot', () => ({ uiRootFor: () => ({ el: h.root }) }));
vi.mock('../ui/EndingsFoundList', () => ({
  EndingsFoundList: class {
    destroyed = false;
    constructor() {
      h.lists.push(this);
    }
    destroy(): void {
      this.destroyed = true;
    }
  },
}));
vi.mock('../ui/EpilogueCards', () => ({
  EpilogueCards: class {
    destroy(): void {}
  },
}));
vi.mock('../../three/ThreeHost', () => ({
  getThreeHost: () => h.getHost(),
}));

const { EndingScene } = await import('./EndingScene');

/** Counts listeners by event, with Phaser's (event, fn, context) shape. */
class CountingEvents {
  private readonly subs: Array<{ e: string; fn: unknown; ctx: unknown }> = [];
  once(e: string, fn: unknown, ctx?: unknown): this {
    this.subs.push({ e, fn, ctx });
    return this;
  }
  on = this.once;
  off(e: string, fn: unknown, ctx?: unknown): this {
    const i = this.subs.findIndex((s) => s.e === e && s.fn === fn && s.ctx === ctx);
    if (i >= 0) this.subs.splice(i, 1);
    return this;
  }
  emit(e: string): void {
    for (const s of this.subs.filter((x) => x.e === e)) {
      this.off(e, s.fn, s.ctx);
      (s.fn as () => void).call(s.ctx);
    }
  }
  count(e: string): number {
    return this.subs.filter((s) => s.e === e).length;
  }
}

class FakeEl {
  children: FakeEl[] = [];
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  textContent = '';
  type = '';
  className = '';
  id = '';
  parent?: FakeEl;
  ownerDocument = {
    createElement: () => new FakeEl(),
    addEventListener: (): void => {},
    removeEventListener: (): void => {},
    querySelector: (): null => null,
  };
  setAttribute(): void {}
  appendChild(c: FakeEl): void {
    this.children.push(c);
  }
  append(...cs: FakeEl[]): void {
    for (const c of cs) {
      c.parent = this;
      this.children.push(c);
    }
  }
  addEventListener(): void {}
  removeEventListener(): void {}
  remove(): void {
    if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this);
  }
  focus(): void {
    setFocused(this);
  }
  find(cls: string): FakeEl[] {
    return [
      ...(this.className === cls ? [this] : []),
      ...this.children.flatMap((c) => c.find(cls)),
    ];
  }
}
let focused: FakeEl | undefined;
const setFocused = (e: FakeEl | undefined): void => {
  focused = e;
};

const waitFor = async (cond: () => boolean): Promise<void> => {
  for (let i = 0; i < 200 && !cond(); i++) await new Promise((r) => setTimeout(r, 10));
  if (!cond()) throw new Error('timed out');
};

afterEach(() => {
  vi.unstubAllGlobals();
  h.lists.length = 0;
  h.getHost = () => new Promise(() => undefined);
});

describe('EndingScene restart without shutdown', () => {
  it('keeps one root and one SHUTDOWN listener, and frees everything on shutdown', async () => {
    vi.stubGlobal('document', { createElement: () => new FakeEl() });
    const ui = new FakeEl();
    h.root = ui;
    const events = new CountingEvents();
    const regEvents = new CountingEvents();
    const scene = new EndingScene() as unknown as {
      create(d?: unknown): void;
      [k: string]: unknown;
    };
    scene['game'] = {};
    scene['events'] = events;
    scene['registry'] = { get: () => false, events: regEvents };
    const data = { ending: 'big-rip', found: [], onBack: () => undefined };

    scene.create(data);
    await waitFor(() => h.lists.length === 1);
    const first = h.lists[0]!;
    scene.create(data);
    expect(ui.children).toHaveLength(1);
    expect(events.count('shutdown')).toBe(1);
    expect(first.destroyed).toBe(true);

    events.emit('shutdown');
    expect(ui.children).toHaveLength(0);
    expect(events.count('shutdown')).toBe(0);
    expect(regEvents.count('changedata-reducedMotion')).toBe(0);
  });
});

describe('EndingScene journey card', () => {
  const setup = (modalOpen: boolean) => {
    focused = undefined;
    vi.stubGlobal('document', {
      createElement: () => new FakeEl(),
      querySelector: () => (modalOpen ? {} : null),
    });
    const ui = new FakeEl();
    h.root = ui;
    const events = new CountingEvents();
    const scene = new EndingScene() as unknown as {
      create(d?: unknown): void;
      [k: string]: unknown;
    };
    scene['game'] = {};
    scene['events'] = events;
    scene['registry'] = { get: () => false, events: new CountingEvents() };
    const data = {
      ending: 'big-rip',
      found: [],
      completed: ['ch01-she-said-yes'],
      onBack: () => undefined,
    };
    return { ui, events, scene, data };
  };
  const cards = (ui: FakeEl) => ui.find('journey-card');

  it('mounts, is gone after shutdown, and appears once after a restart', async () => {
    const { ui, events, scene, data } = setup(false);
    scene.create(data);
    await waitFor(() => cards(ui).length === 1);
    scene.create(data);
    await waitFor(() => cards(ui).length === 1);
    await new Promise((r) => setTimeout(r, 50));
    expect(cards(ui)).toHaveLength(1);
    events.emit('shutdown');
    expect(cards(ui)).toHaveLength(0);
  });

  it('puts the card in its own slot after the cards slot', async () => {
    const { ui, scene, data } = setup(false);
    scene.create(data);
    await waitFor(() => cards(ui).length === 1);
    const root = ui.children[0]!;
    const slot = cards(ui)[0]!.parent!;
    // Slots in order: found list, cards, journey, then the status line and friend line.
    expect(root.children.indexOf(slot)).toBe(root.children.length - 4);
    expect(slot.children).toEqual(cards(ui));
  });

  it('focuses the card when no modal is open, not when one is', async () => {
    const open = setup(false);
    open.scene.create(open.data);
    await waitFor(() => cards(open.ui).length === 1);
    const button = cards(open.ui)[0]!.children.find((c) => c.type === 'button');
    expect(focused).toBe(button);
    open.events.emit('shutdown');

    const modal = setup(true);
    modal.scene.create(modal.data);
    await waitFor(() => cards(modal.ui).length === 1);
    expect(focused).toBeUndefined();
    modal.events.emit('shutdown');
  });
});

describe('EndingScene restart unmounts the first backdrop stage', () => {
  it('disposes the first stage on restart, before the second mount resolves', async () => {
    vi.stubGlobal('document', { createElement: () => new FakeEl() });
    const THREE = await import('three');
    const mounted: Array<{ dispose(): void }> = [];
    const disposed = new Set<unknown>();
    const unmount = vi.fn((st: { dispose(): void }) => {
      disposed.add(st);
      st.dispose();
    });
    const host = {
      three: THREE,
      mountForScene: vi.fn((_e: unknown, st: { dispose(): void }) => {
        mounted.push(st);
      }),
      unmount,
    };
    let calls = 0;
    h.getHost = () => (++calls === 1 ? Promise.resolve(host) : new Promise(() => undefined));
    const ui = new FakeEl();
    h.root = ui;
    const events = new CountingEvents();
    const scene = new EndingScene() as unknown as {
      create(d?: unknown): void;
      [k: string]: unknown;
    };
    scene['game'] = {};
    scene['events'] = events;
    scene['registry'] = { get: () => false, events: new CountingEvents() };
    const data = { ending: 'big-rip', found: [], onBack: () => undefined };

    scene.create(data);
    await vi.waitFor(() => expect(mounted).toHaveLength(1));
    const first = mounted[0]!;
    scene.create(data); // second mount never resolves
    expect(unmount).toHaveBeenCalledWith(first);
    expect(disposed.has(first)).toBe(true);
    events.emit('shutdown');
  });

  it('disposes the second stage on shutdown', async () => {
    vi.stubGlobal('document', { createElement: () => new FakeEl() });
    const THREE = await import('three');
    const mounted: Array<{ dispose(): void }> = [];
    const disposed: unknown[] = [];
    const host = {
      three: THREE,
      mountForScene: (_e: unknown, st: { dispose(): void }) => void mounted.push(st),
      unmount: (st: { dispose(): void }) => {
        disposed.push(st);
        st.dispose();
      },
    };
    h.getHost = () => Promise.resolve(host);
    const ui = new FakeEl();
    h.root = ui;
    const events = new CountingEvents();
    const scene = new EndingScene() as unknown as {
      create(d?: unknown): void;
      [k: string]: unknown;
    };
    scene['game'] = {};
    scene['events'] = events;
    scene['registry'] = { get: () => false, events: new CountingEvents() };
    const data = { ending: 'big-rip', found: [], onBack: () => undefined };

    scene.create(data);
    await vi.waitFor(() => expect(mounted).toHaveLength(1));
    scene.create(data);
    await vi.waitFor(() => expect(mounted).toHaveLength(2));
    events.emit('shutdown');
    expect(disposed).toContain(mounted[1]);
  });
});

describe('EndingScene restart on a real ThreeHost', () => {
  const realHost = async () => {
    const THREE = await import('three');
    const { EventEmitter } = await import('node:events');
    const { MemoryRenderer, TestView } = await import('../../three/testing/memoryRenderer');
    const real =
      await vi.importActual<typeof import('../../three/ThreeHost')>('../../three/ThreeHost');
    const game = {
      events: new EventEmitter(),
      scale: new EventEmitter(),
      canvas: {
        parentElement: new FakeEl(),
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }),
      },
    };
    const renderer = new MemoryRenderer();
    const host = await real.getThreeHost(game as never, {
      view: new TestView(),
      loadThree: async () => THREE,
      createRenderer: () => renderer,
    });
    return { host, game, renderer, PostStep: real.GameEvent.PostStep };
  };
  const stubDom = () =>
    vi.stubGlobal('document', {
      createElement: (t: string) => (t === 'canvas' ? { getContext: () => ({}) } : new FakeEl()),
      body: new FakeEl(),
    });
  const makeScene = (game: unknown, events: CountingEvents) => {
    h.root = new FakeEl();
    const scene = new EndingScene() as unknown as {
      create(d?: unknown): void;
      [k: string]: unknown;
    };
    scene['game'] = game;
    scene['events'] = events;
    scene['registry'] = { get: () => false, events: new CountingEvents() };
    return scene;
  };
  const data = { ending: 'big-rip', found: [], onBack: () => undefined };

  it('returns geometries and textures to baseline after create, create, shutdown', async () => {
    stubDom();
    const { host, game, renderer, PostStep } = await realHost();
    h.getHost = () => Promise.resolve(host);
    const memory = renderer.info.memory;
    const baseline = { ...memory };
    const events = new CountingEvents();
    const scene = makeScene(game, events);
    const frame = () => (game.events as import('node:events').EventEmitter).emit(PostStep, 0, 100);

    scene.create(data);
    await vi.waitFor(() => expect(host.activeStage).not.toBeNull());
    const first = host.activeStage;
    frame();
    expect(memory.geometries).toBeGreaterThan(baseline.geometries);

    scene.create(data); // restart without shutdown
    expect(first?.isDisposed).toBe(true);
    await vi.waitFor(() => expect(host.activeStage).not.toBeNull());
    expect(host.activeStage).not.toBe(first);
    frame();
    expect(memory.geometries).toBeGreaterThan(baseline.geometries);
    expect(memory.textures).toBeGreaterThan(baseline.textures);
    expect(renderer.materials).toBeGreaterThan(0);

    events.emit('shutdown');
    expect(host.activeStage).toBeNull();
    expect(memory).toEqual(baseline);
    expect(renderer.materials).toBe(0);
  });

  it('never mounts a stale run whose host promise resolves after the second create', async () => {
    stubDom();
    const { host, game } = await realHost();
    const mount = vi.spyOn(host, 'mountForScene');
    let releaseFirst: () => void = () => undefined;
    let calls = 0;
    h.getHost = () =>
      ++calls === 1
        ? new Promise((res) => {
            releaseFirst = () => res(host);
          })
        : Promise.resolve(host);
    const events = new CountingEvents();
    const scene = makeScene(game, events);

    scene.create(data);
    scene.create(data);
    await vi.waitFor(() => expect(mount).toHaveBeenCalledTimes(1));
    const live = mount.mock.calls[0]![1];
    releaseFirst();
    // Let the stale run's continuation settle (its backdrop kit is already loaded).
    for (let i = 0; i < 20; i++) await Promise.resolve();
    expect(mount).toHaveBeenCalledTimes(1);
    expect(host.activeStage).toBe(live);
    events.emit('shutdown');
    expect(host.activeStage).toBeNull();
  });
});
