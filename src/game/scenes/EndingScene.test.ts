import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } },
}));

const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
vi.mock('../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));

const list = vi.hoisted(() => ({
  made: [] as { found: readonly string[]; destroy: ReturnType<typeof vi.fn> }[],
  fail: false,
}));
vi.mock('../ui/EndingsFoundList', () => ({
  EndingsFoundList: class {
    destroy = vi.fn();
    constructor(
      readonly parent: unknown,
      readonly found: readonly string[],
    ) {
      if (list.fail) throw new Error('boom');
      list.made.push(this);
    }
  },
}));

const epi = vi.hoisted(() => ({
  made: [] as {
    parent: unknown;
    items: { id: string; found: boolean }[];
    destroy: ReturnType<typeof vi.fn>;
  }[],
  fail: false,
}));
vi.mock('../ui/EpilogueCards', () => ({
  EpilogueCards: class {
    destroy = vi.fn();
    constructor(
      readonly parent: unknown,
      readonly items: { id: string; found: boolean }[],
    ) {
      if (epi.fail) throw new Error('boom');
      epi.made.push(this);
    }
  },
}));

const host = vi.hoisted(() => ({ mounted: [] as unknown[], on: false, throwOnUnmount: false }));
vi.mock('../../three/ThreeHost', async () => ({
  getThreeHost: async () => {
    if (!host.on) throw new Error('no webgl');
    return {
      three: await import('three'),
      mountForScene: (_e: unknown, stage: unknown) => host.mounted.push(stage),
      unmount: () => {
        if (host.throwOnUnmount) throw new Error('dispose failed');
      },
    };
  },
}));

const journey = vi.hoisted(() => ({
  focused: 0,
  made: 0,
  fail: false,
  close: undefined as (() => void) | undefined,
}));
vi.mock('../ui/JourneyCard', () => ({
  JourneyCard: class {
    destroy = vi.fn();
    constructor(_parent: unknown, _rows: unknown, onClose: () => void) {
      journey.made++;
      if (journey.fail) throw new Error('boom');
      journey.close = onClose;
    }
    focus(): void {
      journey.focused++;
    }
  },
}));

const bus = vi.hoisted(() => {
  type H = { f: (...a: unknown[]) => void; ctx: unknown };
  const handlers = new Map<string, H[]>();
  return {
    handlers,
    on: (n: string, f: H['f'], ctx: unknown) =>
      handlers.set(n, [...(handlers.get(n) ?? []), { f, ctx }]),
    off: (n: string, f: H['f']) =>
      handlers.set(
        n,
        (handlers.get(n) ?? []).filter((h) => h.f !== f),
      ),
    emit: (n: string, ...a: unknown[]) =>
      (handlers.get(n) ?? []).forEach((h) => h.f.apply(h.ctx, a)),
  };
});

const { buildEndingDom, EndingScene, EndingBackdropStage, loadEndingBackdropKit } =
  await import('./EndingScene');
const THREE = await import('three');
const { resolveEnding } = await import('../../story/endings');

class FakeEl {
  children: FakeEl[] = [];
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  attrs: Record<string, string> = {};
  listeners = new Map<string, () => void>();
  textContent = '';
  type = '';
  id = '';
  tabIndex?: number;
  removed = false;
  constructor(readonly tag: string) {}
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  append(c: FakeEl): void {
    this.children.push(c);
  }
  appendChild(c: FakeEl): void {
    this.children.push(c);
  }
  addEventListener(n: string, f: () => void): void {
    this.listeners.set(n, f);
  }
  removeEventListener(n: string): void {
    this.listeners.delete(n);
  }
  remove(): void {
    this.removed = true;
  }
  focus(): void {}
}
const fakeDoc = { createElement: (t: string) => new FakeEl(t) } as unknown as Document;

describe('buildEndingDom', () => {
  it('renders title, every line, a what-if note and a back button', () => {
    const ending = resolveEnding('phase-transition');
    const onBack = vi.fn();
    const { root, button } = buildEndingDom(fakeDoc, ending, onBack);
    const texts = (root as unknown as FakeEl).children.map((c) => c.textContent);
    // The screen's own style element comes first.
    expect(texts[1]).toBe(ending.title);
    for (const line of ending.lines) expect(texts).toContain(line);
    expect(texts.some((t) => t.startsWith('What-if:'))).toBe(true);
    (button as unknown as FakeEl).listeners.get('click')?.();
    expect(onBack).toHaveBeenCalledOnce();
  });
});

/** A hand-wound stand-in for the scene clock (`this.time`). */
function fakeClock() {
  const pending = new Set<{ left: number; fn: () => void }>();
  return {
    pending,
    delayedCall(ms: number, fn: () => void) {
      const t = { left: ms, fn, remove: () => void pending.delete(t) };
      pending.add(t);
      return t;
    },
    advance(ms: number): void {
      for (const t of [...pending]) {
        t.left -= ms;
        if (t.left > 0) continue;
        pending.delete(t);
        t.fn();
      }
    },
  };
}

describe('EndingScene', () => {
  function setup(data: Record<string, unknown>, registry?: unknown) {
    const body = new FakeEl('ui-root');
    uiRoot.el = body;
    vi.stubGlobal('document', { createElement: fakeDoc.createElement, body: new FakeEl('body') });
    const scene = new EndingScene() as unknown as {
      create(d?: unknown): void;
      game: unknown;
      registry: { get: () => unknown; events: typeof bus };
      scene: { start: ReturnType<typeof vi.fn> };
      events: {
        once: (e: string, f: () => void, c: unknown) => void;
        off: (e: string, f?: () => void, c?: unknown) => void;
      };
      time: ReturnType<typeof fakeClock>;
    };
    let shutdown: (() => void) | undefined;
    const clock = fakeClock();
    scene.time = clock;
    scene.game = {};
    scene.registry = { get: () => registry, events: bus };
    scene.scene = { start: vi.fn() };
    scene.events = { once: (_e, f, c) => (shutdown = f.bind(c)), off: () => undefined };
    scene.create(data);
    const root = body.children[0] as FakeEl;
    return { body, root, scene, clock, shutdown: () => shutdown?.() };
  }
  const flush = () => new Promise((r) => setTimeout(r, 0));

  it('orders try-another before back, wires both, shows found list, tears down', async () => {
    list.made.length = 0;
    const onBack = vi.fn();
    const onTryAnother = vi.fn(() => true);
    const { body, root, shutdown } = setup({
      ending: 'bogus',
      onBack,
      onTryAnother,
      found: ['big-rip'],
    });
    expect(body.children).toHaveLength(1);
    // Below the Menu button (z 10), or this full-window screen swallows its clicks (T-1966).
    expect(Number(root.style['zIndex'])).toBeLessThan(10);
    expect(root.dataset['ending']).toBe('phase-transition');
    expect(root.style['position']).not.toBe('fixed');
    expect(root.style['pointerEvents']).toBe('auto');
    const actions = root.children[root.children.length - 1] as FakeEl;
    const [tryBtn, back] = actions.children as [FakeEl, FakeEl];
    expect(tryBtn.textContent).toBe('Try another ending');
    expect(back.textContent).toBe('Back to title');
    tryBtn.listeners.get('click')?.();
    back.listeners.get('click')?.();
    expect(onTryAnother).toHaveBeenCalledOnce();
    expect(onBack).toHaveBeenCalledOnce();
    await flush();
    expect(list.made).toHaveLength(1);
    expect(list.made[0]?.found).toEqual(['big-rip']);
    shutdown();
    expect(root.removed).toBe(true);
    expect(tryBtn.listeners.size).toBe(0);
    expect(back.listeners.size).toBe(0);
    expect(list.made[0]?.destroy).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });

  it('focuses the title only when no other dialog is open', () => {
    const spy = vi.spyOn(FakeEl.prototype, 'focus');
    try {
      setup({ ending: 'bogus', onBack: vi.fn() });
      expect(spy).toHaveBeenCalledTimes(1);
      spy.mockClear();
      const body = new FakeEl('ui-root');
      uiRoot.el = body;
      vi.stubGlobal('document', {
        createElement: fakeDoc.createElement,
        body: new FakeEl('body'),
        querySelector: (sel: string) => (sel === '[aria-modal="true"]' ? {} : null),
      });
      const scene = new EndingScene() as unknown as {
        create(d?: unknown): void;
        game: unknown;
        registry: unknown;
        scene: unknown;
        events: unknown;
      };
      scene.game = {};
      scene.registry = { get: () => undefined, events: bus };
      scene.scene = { start: vi.fn() };
      scene.events = { once: () => undefined, off: () => undefined };
      scene.create({ ending: 'bogus', onBack: vi.fn() });
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  const FRIEND =
    'Someone is still searching for Tachyon... One of the other endings will show you who!';
  const texts = (root: FakeEl): string[] => root.children.map((c) => c.textContent);

  it('centres safely, so tall content can be scrolled to from the top', () => {
    const { root } = setup({});
    expect(root.style['justifyContent']).toBe('safe center');
    expect(root.style['overflowY']).toBe('auto');
    vi.unstubAllGlobals();
  });

  const titleOf = (root: FakeEl): FakeEl => root.children[1] as FakeEl;

  it('focuses the title on open without scrolling, and neither button', () => {
    const spy = vi.spyOn(FakeEl.prototype, 'focus');
    try {
      const { root } = setup({ ending: 'big-rip', found: [] });
      expect(spy.mock.contexts).toEqual([titleOf(root)]);
      expect(spy.mock.calls).toEqual([[{ preventScroll: true }]]);
    } finally {
      spy.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it('lets the title take focus as a heading, without making it a Tab stop', () => {
    const { root } = setup({});
    const title = titleOf(root);
    expect(title.tag).toBe('h1');
    expect(title.attrs['role']).toBeUndefined();
    expect(title.tabIndex).toBe(-1);
    expect(title.style['outline']).toBe('none');
    vi.unstubAllGlobals();
  });

  it('keeps focus on the title when the journey card mounts, and goes to Try another on close', async () => {
    journey.focused = 0;
    journey.made = 0;
    const spy = vi.spyOn(FakeEl.prototype, 'focus');
    try {
      const { root } = setup({ completed: ['ch12-you-found-me'] });
      const tryBtn = (root.children[root.children.length - 1] as FakeEl).children[0];
      await vi.waitFor(() => expect(journey.made).toBe(1), { timeout: 2000 });
      await flush();
      expect(journey.focused).toBe(0);
      expect(spy.mock.contexts).toEqual([titleOf(root)]);
      journey.close?.();
      expect(spy.mock.contexts).toEqual([titleOf(root), tryBtn]);
      // Scrolling is allowed here, so the button comes into sight.
      expect(spy.mock.calls[1]).toEqual([]);
    } finally {
      spy.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  const READY = 'Your journey card is ready.';
  const GAP = 150;
  const statusOf = (root: FakeEl): FakeEl | undefined =>
    root.children.find((c) => c.attrs['role'] === 'status');
  const withCard = async (data: Record<string, unknown> = {}) => {
    journey.made = 0;
    const made = setup({ completed: ['ch12-you-found-me'], ...data });
    await vi.waitFor(() => expect(journey.made).toBe(1), { timeout: 2000 });
    return made;
  };

  it('says the journey card is ready once it mounts, without moving focus', async () => {
    const spy = vi.spyOn(FakeEl.prototype, 'focus');
    try {
      const { root, clock } = await withCard();
      clock.advance(GAP);
      expect(statusOf(root)?.textContent).toBe(READY);
      expect(spy.mock.contexts).toEqual([titleOf(root)]);
      expect(root.children.filter((c) => 'aria-live' in c.attrs)).toHaveLength(1);
    } finally {
      spy.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it('still says so when a dialog is open as the card mounts', async () => {
    journey.made = 0;
    const { root, clock } = setup({ completed: ['ch12-you-found-me'] });
    vi.stubGlobal('document', {
      createElement: fakeDoc.createElement,
      body: new FakeEl('body'),
      querySelector: (sel: string) => (sel === '[aria-modal="true"]' ? {} : null),
    });
    await vi.waitFor(() => expect(journey.made).toBe(1), { timeout: 2000 });
    clock.advance(GAP);
    expect(statusOf(root)?.textContent).toBe(READY);
    vi.unstubAllGlobals();
  });

  it('leaves the status line empty when there is nothing to show', async () => {
    journey.made = 0;
    const { root } = setup({ completed: [] });
    await vi.dynamicImportSettled();
    await flush();
    expect(journey.made).toBe(0);
    expect(statusOf(root)?.textContent).toBe('');
    vi.unstubAllGlobals();
  });

  it('leaves the status line empty when the card fails to load', async () => {
    journey.fail = true;
    try {
      const { root } = await withCard();
      await flush();
      expect(statusOf(root)?.textContent).toBe('');
    } finally {
      journey.fail = false;
      vi.unstubAllGlobals();
    }
  });

  it('clears the line when the card closes', async () => {
    const { root, clock } = await withCard();
    clock.advance(GAP);
    expect(statusOf(root)?.textContent).toBe(READY);
    journey.close?.();
    expect(statusOf(root)?.textContent).toBe('');
    vi.unstubAllGlobals();
  });

  it('leaves a newer message alone when the card closes', async () => {
    const { root, clock } = await withCard({ onTryAnother: () => false });
    clock.advance(GAP);
    actionsOf(root)[0].listeners.get('click')?.();
    journey.close?.();
    expect(statusOf(root)?.textContent).toBe('There is no other ending to try yet.');
    vi.unstubAllGlobals();
  });

  it('on a repeat visit, fills the empty status line only after a short gap', async () => {
    const first = await withCard();
    first.shutdown();
    journey.made = 0;
    first.scene.create({ completed: ['ch12-you-found-me'] });
    const root = first.body.children[1] as FakeEl;
    await vi.waitFor(() => expect(journey.made).toBe(1), { timeout: 2000 });
    expect(statusOf(root)?.textContent).toBe('');
    first.clock.advance(GAP - 1);
    expect(statusOf(root)?.textContent).toBe('');
    first.clock.advance(1);
    expect(statusOf(root)?.textContent).toBe(READY);
    vi.unstubAllGlobals();
  });

  it('drops the pending notice when the card closes first', async () => {
    const { root, clock } = await withCard();
    expect(clock.pending.size).toBe(1);
    journey.close?.();
    expect(clock.pending.size).toBe(0);
    clock.advance(GAP);
    expect(statusOf(root)?.textContent).toBe('');
    vi.unstubAllGlobals();
  });

  it('drops the pending notice on leaving or restarting, across two restarts', async () => {
    const data = { completed: ['ch12-you-found-me'] };
    const { body, scene, clock, shutdown } = await withCard();
    const mounted = async (): Promise<void> => {
      await vi.waitFor(() => expect(journey.made).toBe(1), { timeout: 2000 });
      expect(clock.pending.size).toBe(1);
      journey.made = 0;
    };
    await mounted();

    // Restart one: after a shutdown.
    shutdown();
    expect(clock.pending.size).toBe(0);
    scene.create(data);
    await mounted();

    // Restart two: one that skips shutdown.
    scene.create(data);
    expect(clock.pending.size).toBe(0);
    await mounted();

    shutdown();
    expect(clock.pending.size).toBe(0);
    clock.advance(GAP);
    expect((body.children as FakeEl[]).map((r) => statusOf(r)?.textContent)).toEqual(['', '', '']);
    vi.unstubAllGlobals();
  });

  it('does not overwrite a message written during the gap', async () => {
    const { root, clock } = await withCard({ onTryAnother: () => false });
    actionsOf(root)[0].listeners.get('click')?.();
    expect(clock.pending.size).toBe(0);
    clock.advance(GAP);
    expect(statusOf(root)?.textContent).toBe('There is no other ending to try yet.');
    vi.unstubAllGlobals();
  });

  const actionsOf = (root: FakeEl): [FakeEl, FakeEl] =>
    (root.children[root.children.length - 1] as FakeEl).children as [FakeEl, FakeEl];
  const describedBy = (b: FakeEl): string | undefined => b.attrs['aria-describedby'];

  it('describes Try another by the friend line only when that line shows', () => {
    const shown = setup({ ending: 'big-rip', found: [] });
    const [tryBtn, back] = actionsOf(shown.root);
    const friend = shown.root.children.find((c) => c.textContent === FRIEND);
    expect(friend?.id).toBeTruthy();
    expect(describedBy(tryBtn)).toBe(friend?.id);
    expect(describedBy(back)).toBeUndefined();
    vi.unstubAllGlobals();
    const hidden = setup({ ending: 'big-rip', found: ['phase-transition'] });
    expect(describedBy(actionsOf(hidden.root)[0])).toBeUndefined();
    vi.unstubAllGlobals();
  });

  it('leaves no duplicate id when the ending is opened again', () => {
    const { body, root, scene, shutdown } = setup({ ending: 'big-rip', found: [] });
    shutdown();
    scene.create({ ending: 'big-rip', found: [] });
    const [first, second] = body.children as [FakeEl, FakeEl];
    expect(first).toBe(root);
    expect(first.removed).toBe(true);
    const id = describedBy(actionsOf(second)[0]);
    expect(id).toBeTruthy();
    expect(id).not.toBe(describedBy(actionsOf(first)[0]));
    expect(second.children.filter((c) => c.id === id)).toHaveLength(1);
    vi.unstubAllGlobals();
  });

  it('says a friend is still searching, just before the buttons, until that ending is found', () => {
    for (const data of [
      { ending: 'big-freeze', found: ['big-freeze', 'big-rip'] },
      { ending: 'big-freeze', found: [] },
    ]) {
      const { root } = setup(data);
      expect(texts(root)[root.children.length - 2]).toBe(FRIEND);
      vi.unstubAllGlobals();
    }
  });

  it('reads the found endings from the Director save for the friend line', () => {
    const before = setup({ ending: 'big-rip' }, { state: { endingsFound: ['big-rip'] } });
    expect(texts(before.root)).toContain(FRIEND);
    vi.unstubAllGlobals();
    const after = setup({ ending: 'big-rip' }, { state: { endingsFound: ['phase-transition'] } });
    expect(texts(after.root)).not.toContain(FRIEND);
    vi.unstubAllGlobals();
  });

  it('has no friend line once that ending is found, or on that ending itself', () => {
    for (const data of [
      { ending: 'big-freeze', found: ['big-freeze', 'phase-transition'] },
      { ending: 'phase-transition', found: [] },
    ]) {
      const { root } = setup(data);
      expect(texts(root)).not.toContain(FRIEND);
      vi.unstubAllGlobals();
    }
  });

  it('uses the Director by default and says so when there is no other ending', () => {
    const director = {
      state: { endingsFound: [] },
      exitToTitle: vi.fn(),
      tryAnotherEnding: vi.fn(() => false),
    };
    const { root } = setup({}, director);
    const actions = root.children[root.children.length - 1] as FakeEl;
    const [tryBtn, back] = actions.children as [FakeEl, FakeEl];
    tryBtn.listeners.get('click')?.();
    expect(director.tryAnotherEnding).toHaveBeenCalledOnce();
    const status = root.children.find((c) => c.attrs['role'] === 'status');
    expect(status?.attrs['aria-live']).toBe('polite');
    expect(status?.textContent).toBe('There is no other ending to try yet.');
    back.listeners.get('click')?.();
    expect(director.exitToTitle).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });

  it('does not build the list if shut down before it loads', async () => {
    list.made.length = 0;
    const { shutdown } = setup({});
    shutdown();
    await flush();
    expect(list.made).toHaveLength(0);
    vi.unstubAllGlobals();
  });

  it('a stale import from a previous run does nothing after shutdown and restart', async () => {
    list.made.length = 0;
    const { scene, shutdown } = setup({ found: ['a'] });
    shutdown();
    scene.create({ found: ['b'] });
    await flush();
    expect(list.made).toHaveLength(1);
    expect(list.made[0]?.found).toEqual(['b']);
    vi.unstubAllGlobals();
  });

  it('shows the other four endings as cards for every ending, with found flags', async () => {
    const ids = ['phase-transition', 'big-rip', 'big-crunch', 'heat-death', 'cyclic'];
    for (const ending of ids) {
      epi.made.length = 0;
      const { root, shutdown } = setup({ ending, found: ['big-rip'] });
      await flush();
      expect(epi.made).toHaveLength(1);
      const made = epi.made[0];
      const shown = resolveEnding(ending).id;
      expect(made?.items).toHaveLength(4);
      expect(made?.items.map((i) => i.id)).not.toContain(shown);
      expect(made?.items.find((i) => i.id === 'big-rip')?.found).toBe(
        shown === 'big-rip' ? undefined : true,
      );
      expect(root.children).toContain(made?.parent);
      shutdown();
      expect(made?.destroy).toHaveBeenCalledOnce();
    }
    vi.unstubAllGlobals();
  });

  it('puts the cards slot right below the found list and keeps the actions last', async () => {
    epi.made.length = 0;
    list.made.length = 0;
    const { root } = setup({});
    await flush();
    const listParent = (list.made[0] as unknown as { parent: unknown }).parent;
    const at = root.children.indexOf(epi.made[0]?.parent as FakeEl);
    expect(at).toBeGreaterThan(-1);
    expect(at).toBe(root.children.indexOf(listParent as FakeEl) + 1);
    const actions = root.children[root.children.length - 1] as FakeEl;
    expect(actions.children[0]?.textContent).toBe('Try another ending');
    vi.unstubAllGlobals();
  });

  it('still works when the cards fail to load', async () => {
    epi.made.length = 0;
    epi.fail = true;
    const { root, shutdown } = setup({});
    await flush();
    expect(epi.made).toHaveLength(0);
    const actions = root.children[root.children.length - 1] as FakeEl;
    expect(actions.children).toHaveLength(2);
    shutdown();
    expect(root.removed).toBe(true);
    epi.fail = false;
    vi.unstubAllGlobals();
  });

  it('still works when the found list fails to load', async () => {
    list.made.length = 0;
    list.fail = true;
    try {
      const onBack = vi.fn();
      const onTryAnother = vi.fn(() => false);
      const { body, root, shutdown } = setup({ onBack, onTryAnother });
      await flush();
      expect(list.made).toHaveLength(0);
      const actions = root.children[root.children.length - 1] as FakeEl;
      const [tryBtn, back] = actions.children as [FakeEl, FakeEl];
      tryBtn.listeners.get('click')?.();
      back.listeners.get('click')?.();
      expect(onTryAnother).toHaveBeenCalledOnce();
      expect(onBack).toHaveBeenCalledOnce();
      expect(() => shutdown()).not.toThrow();
      expect(body.children.every((c) => c.removed)).toBe(true);
    } finally {
      list.fail = false;
      vi.unstubAllGlobals();
    }
  });

  it('ignores a second press after a successful exit, but not after a refusal', () => {
    for (const ok of [true, false]) {
      const onBack = vi.fn();
      const onTryAnother = vi.fn(() => ok);
      const { root } = setup({ onBack, onTryAnother });
      const actions = root.children[root.children.length - 1] as FakeEl;
      const [tryBtn, back] = actions.children as [FakeEl, FakeEl];
      tryBtn.listeners.get('click')?.();
      tryBtn.listeners.get('click')?.();
      back.listeners.get('click')?.();
      back.listeners.get('click')?.();
      expect(onTryAnother).toHaveBeenCalledTimes(ok ? 1 : 2);
      expect(onBack).toHaveBeenCalledOnce();
      const status = root.children.find((c) => c.attrs['role'] === 'status');
      expect(status?.textContent).toBe(ok ? '' : 'There is no other ending to try yet.');
      vi.unstubAllGlobals();
    }
  });

  it('keeps Back working when onBack throws once', () => {
    const onBack = vi
      .fn()
      .mockImplementationOnce(() => {
        throw new Error('nope');
      })
      .mockImplementation(() => undefined);
    const { root } = setup({ onBack });
    const actions = root.children[root.children.length - 1] as FakeEl;
    const back = actions.children[1] as FakeEl;
    expect(() => back.listeners.get('click')?.()).toThrow('nope');
    back.listeners.get('click')?.();
    back.listeners.get('click')?.();
    expect(onBack).toHaveBeenCalledTimes(2);
    vi.unstubAllGlobals();
  });

  it('mounts no cards when shut down during the import', async () => {
    epi.made.length = 0;
    const { shutdown } = setup({});
    shutdown();
    await flush();
    expect(epi.made).toHaveLength(0);
    vi.unstubAllGlobals();
  });
});

describe('EndingScene teardown when unmount throws', () => {
  it('still removes the DOM root and drops the host', async () => {
    host.on = true;
    host.mounted.length = 0;
    host.throwOnUnmount = true;
    const err = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const body = new FakeEl('ui-root');
    uiRoot.el = body;
    vi.stubGlobal('document', { createElement: fakeDoc.createElement, body: new FakeEl('body') });
    const scene = new EndingScene() as unknown as {
      create(d?: unknown): void;
      game: unknown;
      registry: { get: () => unknown; events: typeof bus };
      scene: { start: ReturnType<typeof vi.fn> };
      events: { once: (e: string, f: () => void, c: unknown) => void; off: () => void };
    };
    let shutdown: (() => void) | undefined;
    scene.game = {};
    scene.registry = { get: () => undefined, events: bus };
    scene.scene = { start: vi.fn() };
    scene.events = { once: (_e, f, c) => (shutdown = f.bind(c)), off: () => undefined };
    scene.create({});
    const root = body.children[0] as FakeEl;
    await vi.waitFor(() => expect(host.mounted).toHaveLength(1), { timeout: 2000 });
    expect(() => shutdown?.()).not.toThrow();
    expect(root.removed).toBe(true);
    expect(err).toHaveBeenCalled();
    err.mockRestore();
    host.throwOnUnmount = false;
    host.on = false;
    vi.unstubAllGlobals();
  });
});

describe('EndingScene live reduced motion', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    host.on = false;
    host.mounted.length = 0;
    bus.handlers.clear();
  });
  it('holds the drift after a live change and drops the listener on shutdown', async () => {
    host.on = true;
    host.mounted.length = 0;
    bus.handlers.clear();
    const body = new FakeEl('ui-root');
    uiRoot.el = body;
    vi.stubGlobal('document', { createElement: fakeDoc.createElement, body: new FakeEl('body') });
    const scene = new EndingScene() as unknown as {
      create(d?: unknown): void;
      game: unknown;
      registry: unknown;
      events: {
        once: (e: string, f: () => void, c: unknown) => void;
        off: (e: string, f?: () => void, c?: unknown) => void;
      };
    };
    let shutdown: (() => void) | undefined;
    scene.game = {};
    scene.registry = { get: () => undefined, events: bus };
    scene.events = { once: (_e, f, c) => (shutdown = f.bind(c)), off: () => undefined };
    scene.create({ ending: 'big-crunch' });
    await vi.waitFor(() => expect(host.mounted).toHaveLength(1), { timeout: 2000 });
    const stage = host.mounted[0] as InstanceType<typeof EndingBackdropStage>;
    expect(stage).toBeDefined();
    stage.update(0);
    stage.update(10_000);
    const scaleAt = (): number => stage.scene.children[0]?.scale.x ?? 0;
    expect(scaleAt()).not.toBe(1);
    bus.emit('changedata-reducedMotion', undefined, true);
    stage.update(20_000);
    const a = scaleAt();
    stage.update(60_000);
    expect(scaleAt()).toBe(a);
    expect(bus.handlers.get('changedata-reducedMotion')).toHaveLength(1);
    shutdown?.();
    expect(bus.handlers.get('changedata-reducedMotion')).toHaveLength(0);
    stage.dispose();
  });
});

describe('EndingBackdropStage', () => {
  let kit: Awaited<ReturnType<typeof loadEndingBackdropKit>>;
  beforeAll(async () => {
    kit = await loadEndingBackdropKit();
  });
  const opacities = (stage: InstanceType<typeof EndingBackdropStage>): number[] => {
    const out: number[] = [];
    stage.scene.traverse((n) => {
      const m = (n as import('three').Mesh).material as { opacity?: number } | undefined;
      if (m?.opacity !== undefined) out.push(m.opacity);
    });
    return out;
  };

  it('big-crunch pulls the backdrop closer over time and big-freeze dims it', () => {
    const crunch = new EndingBackdropStage(THREE, kit, 'big-crunch');
    crunch.update(0);
    const before = crunch.scene.children[0]?.scale.x ?? 0;
    crunch.update(120_000);
    expect(crunch.scene.children[0]?.scale.x ?? 9).toBeLessThan(before);
    crunch.dispose();

    const freeze = new EndingBackdropStage(THREE, kit, 'big-freeze');
    freeze.update(0);
    const bright = Math.max(...opacities(freeze));
    freeze.update(120_000);
    expect(Math.max(...opacities(freeze))).toBeLessThan(bright);
    freeze.dispose();
  });

  it('holds still with reduced motion', () => {
    const stage = new EndingBackdropStage(THREE, kit, 'big-crunch', true);
    stage.update(0);
    const a = stage.scene.children[0]?.scale.x;
    stage.update(120_000);
    expect(stage.scene.children[0]?.scale.x).toBe(a);
    stage.dispose();
  });

  describe.each(['big-freeze', 'big-crunch'])('%s and the reduced motion setting', (id) => {
    const poseOf = (stage: InstanceType<typeof EndingBackdropStage>) => ({
      scale: stage.scene.children[0]?.scale.x,
      opacities: opacities(stage),
    });
    /** The pose after `ms` of uninterrupted motion. */
    const poseAfter = (ms: number) => {
      const stage = new EndingBackdropStage(THREE, kit, id);
      stage.update(0);
      stage.update(ms);
      const pose = poseOf(stage);
      stage.dispose();
      return pose;
    };
    /** A stage that has moved for 30 s, first updated at a clock time other than 0. */
    const midway = () => {
      const stage = new EndingBackdropStage(THREE, kit, id);
      stage.update(1_000);
      stage.update(31_000);
      expect(poseOf(stage)).toEqual(poseAfter(30_000));
      expect(poseOf(stage)).not.toEqual(poseAfter(0));
      return stage;
    };

    it('stays exactly where it was when the setting is switched on', () => {
      const stage = midway();
      const held = poseOf(stage);
      stage.reducedMotion = true;
      stage.update(31_016);
      expect(poseOf(stage)).toEqual(held);
      stage.update(200_000);
      expect(poseOf(stage)).toEqual(held);
      stage.dispose();
    });

    it('carries on from the held pose when the setting is switched off', () => {
      const stage = midway();
      const held = poseOf(stage);
      stage.reducedMotion = true;
      stage.update(31_016);
      stage.reducedMotion = false;
      // A long gap (paused or covered canvas) before the first frame with motion back on.
      stage.update(90_000);
      expect(poseOf(stage)).toEqual(held);
      stage.update(120_000);
      expect(poseOf(stage)).toEqual(poseAfter(60_000));
      stage.dispose();
    });

    it('shows the opening pose and never moves when opened with the setting on', () => {
      const stage = new EndingBackdropStage(THREE, kit, id, true);
      for (const ms of [1_000, 31_000, 200_000]) {
        stage.update(ms);
        expect(poseOf(stage)).toEqual(poseAfter(0));
      }
      stage.dispose();
    });
  });
});
