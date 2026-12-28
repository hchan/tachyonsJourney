import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', RESUME: 'resume' } } },
}));

const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
vi.mock('../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));

interface PanelOpts {
  onChoose(o: unknown): void;
  reducedMotion?: boolean;
}
const panels: {
  q: { id: string; options: { outcome: unknown }[] };
  opts: PanelOpts;
  destroy: ReturnType<typeof vi.fn>;
  parent: unknown;
}[] = [];
const lists: { parent: unknown; found: unknown; destroy: ReturnType<typeof vi.fn> }[] = [];
vi.mock('../ui/EndingChoicePanel', () => ({
  EndingChoicePanel: class {
    destroy = vi.fn();
    takeFocus = vi.fn();
    constructor(
      public parent: unknown,
      public q: never,
      public opts: PanelOpts,
    ) {
      panels.push(this as never);
    }
  },
}));
vi.mock('../ui/EndingsFoundList', () => ({
  EndingsFoundList: class {
    destroy = vi.fn();
    constructor(
      public parent: unknown,
      public found: unknown,
    ) {
      lists.push(this);
    }
  },
}));

const { ENDING_CHOICE_CSS, EndingChoiceScene } = await import('./EndingChoiceScene');
const { FATE_QUESTIONS } = await import('../../story/endingChoices');

function noReg() {
  return { get: () => undefined, events: { on: vi.fn(), off: vi.fn() } };
}

function fakeEl(): Record<string, unknown> {
  const el: Record<string, unknown> = { style: {}, removed: false };
  el.remove = () => (el.removed = true);
  el.append = vi.fn();
  return el;
}

async function setup(active: unknown = null) {
  const root = fakeEl();
  uiRoot.el = root;
  (globalThis as { document?: unknown }).document = {
    createElement: () => fakeEl(),
    activeElement: active,
  };
  panels.length = 0;
  lists.length = 0;
  const scene = new EndingChoiceScene() as unknown as {
    create(d: unknown): void;
    game: unknown;
    events: { once: ReturnType<typeof vi.fn>; on: ReturnType<typeof vi.fn>; off: ReturnType<typeof vi.fn> };
  };
  scene.game = {};
  scene.events = { once: vi.fn(), on: vi.fn(), off: vi.fn() };
  (scene as unknown as { registry: unknown }).registry = noReg();
  const data = { onDone: vi.fn(), onEnding: vi.fn(), found: ['big-rip'], reducedMotion: true };
  scene.create(data);
  await vi.waitFor(() => expect(panels.length).toBe(1));
  return { scene, data };
}

describe('EndingChoiceScene', () => {
  it('asks the first question with the found list and the reduced-motion flag', async () => {
    const { data } = await setup();
    expect(panels).toHaveLength(1);
    expect(panels[0]!.q.id).toBe('q1');
    expect(panels[0]!.opts.reducedMotion).toBe(true);
    expect(lists[0]!.found).toEqual(data.found);
  });

  it('makes its container the scroller so tall panels stay reachable', async () => {
    await setup();
    const host = uiRoot.el as { append: ReturnType<typeof vi.fn> };
    const container = host.append.mock.calls[0]![0] as { style: Record<string, string> };
    expect(container.style.overflowY).toBe('auto');
    expect(container.style.position).toBe('absolute');
  });

  it('sits below the Menu button (z 10), which it would otherwise cover', async () => {
    await setup();
    const host = uiRoot.el as { append: ReturnType<typeof vi.fn> };
    const container = host.append.mock.calls[0]![0] as { style: Record<string, string> };
    expect(Number(container.style.zIndex)).toBeLessThan(10);
  });

  it('paints a still space backdrop with rings of light, plain black in high contrast (T-2050)', () => {
    const rules = ENDING_CHOICE_CSS.split('\n');
    const sky = rules.find((l) => l.startsWith('.ending-choice {'));
    const plain = rules.find((l) => l.startsWith('html'));
    expect(sky).toContain('background-color: #0B0E2A');
    expect(sky).toContain('radial-gradient(circle at 50% 45%');
    // The sound caption adds clear borders: a sky painted from the padding box would repeat in them.
    expect(sky).toContain('background-origin: border-box');
    expect(sky).toContain('background-repeat: no-repeat');
    expect(plain).toContain('html[data-high-contrast="true"]');
    expect(plain).toContain('background: #000000');
    expect(ENDING_CHOICE_CSS).not.toMatch(/animation|transition|@keyframes/);
  });

  it('puts the question before the found strip in the page, as it is read', async () => {
    await setup();
    const host = uiRoot.el as { append: ReturnType<typeof vi.fn> };
    const container = host.append.mock.calls[0]![0] as { append: ReturnType<typeof vi.fn> };
    const [, panelSlot, listSlot] = container.append.mock.calls[0]!;
    expect(panels[0]!.parent).toBe(panelSlot);
    expect(lists[0]!.parent).toBe(listSlot);
  });

  it('routes a question outcome to the next panel, an ending to onEnding, continue to onDone', async () => {
    const { data } = await setup();
    const q1 = FATE_QUESTIONS.q1.options;
    panels[0]!.opts.onChoose(q1.find((o) => o.outcome.kind === 'question'));
    expect(panels).toHaveLength(2);
    expect(panels[0]!.destroy).toHaveBeenCalled();
    expect(panels[1]!.q.id).toBe('q2');
    panels[1]!.opts.onChoose(FATE_QUESTIONS.q2.options.find((o) => o.outcome.kind === 'ending'));
    expect(data.onEnding).toHaveBeenCalledOnce();
    panels[1]!.opts.onChoose(FATE_QUESTIONS.q2.options.find((o) => o.outcome.kind === 'continue'));
    expect(data.onDone).not.toHaveBeenCalled();
  });

  it('continue calls onDone once', async () => {
    const { data } = await setup();
    panels[0]!.opts.onChoose(FATE_QUESTIONS.q1.options[0]);
    panels[1]!.opts.onChoose(FATE_QUESTIONS.q2.options.find((o) => o.outcome.kind === 'continue'));
    expect(data.onDone).toHaveBeenCalledOnce();
    expect(data.onEnding).not.toHaveBeenCalled();
  });

  it('removes panel, list and root on shutdown', async () => {
    const { scene } = await setup();
    const shutdown = scene.events.once.mock.calls[0]![1] as () => void;
    shutdown.call(scene);
    expect(panels[0]!.destroy).toHaveBeenCalled();
    expect(lists[0]!.destroy).toHaveBeenCalled();
    expect(scene.events.off).toHaveBeenCalled();
  });

  it('mounts nothing when it shuts down before the modules load', async () => {
    const root = fakeEl();
    uiRoot.el = root;
    panels.length = 0;
    lists.length = 0;
    const scene = new EndingChoiceScene() as unknown as {
      create(d: unknown): void;
      game: unknown;
      events: { once: ReturnType<typeof vi.fn>; on: ReturnType<typeof vi.fn>; off: ReturnType<typeof vi.fn> };
    };
    scene.game = {};
    scene.events = { once: vi.fn(), on: vi.fn(), off: vi.fn() };
    (scene as unknown as { registry: unknown }).registry = noReg();
    scene.create({ onDone: vi.fn(), onEnding: vi.fn(), found: [], reducedMotion: false });
    (scene.events.once.mock.calls[0]![1] as () => void).call(scene);
    await import('../ui/EndingChoicePanel');
    await new Promise((r) => setTimeout(r, 0));
    expect(panels).toHaveLength(0);
    expect(lists).toHaveLength(0);
  });

  it('restarting create tears the first root down: 1 live root after two creates, 0 after shutdown', async () => {
    const root = fakeEl();
    uiRoot.el = root;
    const made: Record<string, unknown>[] = [];
    (globalThis as { document?: unknown }).document = {
      createElement: () => {
        const el = fakeEl();
        made.push(el);
        return el;
      },
      activeElement: null,
    };
    panels.length = 0;
    lists.length = 0;
    const scene = new EndingChoiceScene() as unknown as {
      create(d: unknown): void;
      game: unknown;
      events: { once: ReturnType<typeof vi.fn>; on: ReturnType<typeof vi.fn>; off: ReturnType<typeof vi.fn> };
    };
    scene.game = {};
    scene.events = { once: vi.fn(), on: vi.fn(), off: vi.fn() };
    (scene as unknown as { registry: unknown }).registry = noReg();
    const data = { onDone: vi.fn(), onEnding: vi.fn(), found: [], reducedMotion: false };
    scene.create(data);
    scene.create(data);
    await vi.waitFor(() => expect(panels).toHaveLength(1));
    // Roots only: the style and the two slots leave the page with their root.
    const roots = () => made.filter((el) => el.className === 'ending-choice');
    const live = () => roots().filter((el) => !el.removed).length;
    expect(roots()).toHaveLength(2);
    expect(live()).toBe(1);
    (scene.events.once.mock.calls[1]![1] as () => void).call(scene);
    expect(live()).toBe(0);
  });

  it('restores the previously focused element on shutdown if still connected', async () => {
    const prev = { isConnected: true, focus: vi.fn() };
    const a = await setup(prev);
    (a.scene.events.once.mock.calls[0]![1] as () => void).call(a.scene);
    expect(prev.focus).toHaveBeenCalledOnce();
    const gone = { isConnected: false, focus: vi.fn() };
    const b = await setup(gone);
    (b.scene.events.once.mock.calls[0]![1] as () => void).call(b.scene);
    expect(gone.focus).not.toHaveBeenCalled();
  });

  describe('resolved reduced motion', () => {
    function reg(initial?: boolean) {
      const handlers: { fn: (p: unknown, v: unknown) => void; ctx: unknown }[] = [];
      const store = new Map<string, unknown>();
      if (initial !== undefined) store.set('reducedMotion', initial);
      return {
        handlers,
        store,
        get: (k: string) => store.get(k),
        events: {
          on: (_e: string, fn: (p: unknown, v: unknown) => void, ctx: unknown) =>
            handlers.push({ fn, ctx }),
          off: (_e: string, fn: (p: unknown, v: unknown) => void, ctx: unknown) => {
            const i = handlers.findIndex((h) => h.fn === fn && h.ctx === ctx);
            if (i >= 0) handlers.splice(i, 1);
          },
        },
      };
    }
    function make(registry: ReturnType<typeof reg>, dataRM: boolean) {
      const root = fakeEl();
      uiRoot.el = root;
      (globalThis as { document?: unknown }).document = {
        createElement: () => fakeEl(),
        activeElement: null,
      };
      panels.length = 0;
      lists.length = 0;
      const scene = new EndingChoiceScene() as unknown as {
        create(d: unknown): void;
        game: unknown;
        registry: unknown;
        events: { once: ReturnType<typeof vi.fn>; on: ReturnType<typeof vi.fn>; off: ReturnType<typeof vi.fn> };
      };
      scene.game = {};
      scene.registry = registry;
      scene.events = { once: vi.fn(), on: vi.fn(), off: vi.fn() };
      const data = { onDone: vi.fn(), onEnding: vi.fn(), found: [], reducedMotion: dataRM };
      return { scene, data };
    }

    it('uses the OS preference when the setting is false and the registry is empty', async () => {
      (globalThis as { window?: unknown }).window = {
        matchMedia: () => ({ matches: true }),
      };
      try {
        const { scene, data } = make(reg(), false);
        scene.create(data);
        await vi.waitFor(() => expect(panels).toHaveLength(1));
        expect(panels[0]!.opts.reducedMotion).toBe(true);
      } finally {
        delete (globalThis as { window?: unknown }).window;
      }
    });

    it('a registry change before the second question reaches the new panel', async () => {
      const registry = reg(false);
      const { scene, data } = make(registry, false);
      scene.create(data);
      await vi.waitFor(() => expect(panels).toHaveLength(1));
      expect(panels[0]!.opts.reducedMotion).toBe(false);
      registry.store.set('reducedMotion', true);
      registry.handlers[0]!.fn.call(registry.handlers[0]!.ctx, undefined, true);
      panels[0]!.opts.onChoose(
        FATE_QUESTIONS.q1.options.find((o) => o.outcome.kind === 'question'),
      );
      expect(panels[1]!.opts.reducedMotion).toBe(true);
    });

    it('restart twice leaves 1 registry listener, shutdown 0', async () => {
      const registry = reg(false);
      const { scene, data } = make(registry, false);
      scene.create(data);
      scene.create(data);
      await vi.waitFor(() => expect(panels).toHaveLength(1));
      expect(registry.handlers).toHaveLength(1);
      (scene.events.once.mock.calls[1]![1] as () => void).call(scene);
      expect(registry.handlers).toHaveLength(0);
    });
  });

  describe('the Menu (T-2037)', () => {
    /** The scene's events, holding the resume listeners the way an emitter does. */
    function events() {
      const resumers: { fn: () => void; ctx: unknown }[] = [];
      return {
        resumers,
        once: vi.fn(),
        on: vi.fn((e: string, fn: () => void, ctx: unknown) => {
          if (e === 'resume') resumers.push({ fn, ctx });
        }),
        off: vi.fn((e: string, fn: () => void) => {
          const i = resumers.findIndex((r) => e === 'resume' && r.fn === fn);
          if (i >= 0) resumers.splice(i, 1);
        }),
        resume: (): void => resumers.forEach((r) => r.fn.call(r.ctx)),
      };
    }
    const data = () => ({ onDone: vi.fn(), onEnding: vi.fn(), found: [], reducedMotion: false });

    it('asks the panel to take the focus on resume, and removes the listener on teardown', async () => {
      uiRoot.el = fakeEl();
      (globalThis as { document?: unknown }).document = {
        createElement: () => fakeEl(),
        activeElement: null,
      };
      panels.length = 0;
      const ev = events();
      const scene = new EndingChoiceScene() as unknown as {
        create(d: unknown): void;
        game: unknown;
        events: unknown;
        registry: unknown;
      };
      Object.assign(scene, { game: {}, events: ev, registry: noReg() });
      for (let round = 0; round < 2; round++) {
        panels.length = 0;
        scene.create(data());
        // The Menu can close while the panel is still loading.
        expect(() => ev.resume()).not.toThrow();
        await vi.waitFor(() => expect(panels).toHaveLength(1));
        expect(ev.resumers).toHaveLength(1);
        ev.resume();
        const take = (panels[0] as unknown as { takeFocus: ReturnType<typeof vi.fn> }).takeFocus;
        expect(take).toHaveBeenCalledOnce();
        (ev.once.mock.calls.at(-1)![1] as () => void).call(scene);
        expect(ev.resumers).toHaveLength(0);
      }
    });

    it('opened while the panel is still loading: the Menu keeps the focus until it closes', async () => {
      vi.resetModules();
      vi.doUnmock('../ui/EndingChoicePanel');
      const { EndingChoiceScene: Real } = await import('./EndingChoiceScene');
      const doc = {
        activeElement: null as unknown,
        modal: false,
        querySelector: () => (doc.modal ? {} : null),
        createElement: (tag: string) => domEl(tag),
      };
      const made: Record<string, unknown>[] = [];
      function domEl(tag: string): Record<string, unknown> {
        const el: Record<string, unknown> = {
          tag,
          ownerDocument: doc,
          style: {},
          dataset: {},
          append: () => undefined,
          appendChild: (c: unknown) => c,
          remove: () => undefined,
          setAttribute: () => undefined,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
          focus: () => {
            doc.activeElement = el;
          },
        };
        made.push(el);
        return el;
      }
      (globalThis as { document?: unknown }).document = doc;
      uiRoot.el = domEl('div');
      const ev = events();
      const scene = new Real() as unknown as {
        create(d: unknown): void;
        game: unknown;
        events: unknown;
        registry: unknown;
      };
      Object.assign(scene, { game: {}, events: ev, registry: noReg() });
      scene.create(data());
      const menu = {};
      doc.modal = true;
      doc.activeElement = menu;
      const choice = () => made.find((el) => el.tag === 'button');
      await vi.waitFor(() => expect(choice()).toBeDefined());
      expect(doc.activeElement).toBe(menu);
      doc.modal = false;
      ev.resume();
      expect(doc.activeElement).toBe(choice());
      (ev.once.mock.calls.at(-1)![1] as () => void).call(scene);
    });
  });

  it('carries on with the story when the pieces fail to load', async () => {
    vi.resetModules();
    vi.doMock('../ui/EndingChoicePanel', () => {
      throw new Error('chunk failed');
    });
    const { EndingChoiceScene: Fresh } = await import('./EndingChoiceScene');
    uiRoot.el = fakeEl();
    const scene = new Fresh() as unknown as {
      create(d: unknown): void;
      game: unknown;
      events: { once: ReturnType<typeof vi.fn>; on: ReturnType<typeof vi.fn>; off: ReturnType<typeof vi.fn> };
    };
    scene.game = {};
    scene.events = { once: vi.fn(), on: vi.fn(), off: vi.fn() };
    (scene as unknown as { registry: unknown }).registry = noReg();
    const data = { onDone: vi.fn(), onEnding: vi.fn(), found: [], reducedMotion: false };
    scene.create(data);
    await vi.waitFor(() => expect(data.onDone).toHaveBeenCalledOnce());
    expect(data.onEnding).not.toHaveBeenCalled();
    vi.doUnmock('../ui/EndingChoicePanel');
  });
});
