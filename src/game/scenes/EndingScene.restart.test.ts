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
  parent?: FakeEl;
  setAttribute(): void {}
  appendChild(c: FakeEl): void {
    this.children.push(c);
  }
  append(c: FakeEl): void {
    c.parent = this;
    this.children.push(c);
  }
  addEventListener(): void {}
  removeEventListener(): void {}
  remove(): void {
    if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this);
  }
  focus(): void {}
}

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

describe('EndingScene restart unmounts the first backdrop stage', () => {
  it('disposes the first stage on restart, before the second mount resolves', async () => {
    vi.stubGlobal('document', { createElement: () => new FakeEl() });
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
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
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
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
