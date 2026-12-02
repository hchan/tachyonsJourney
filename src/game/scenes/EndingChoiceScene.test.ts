import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } },
}));

const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
vi.mock('../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));

interface PanelOpts {
  onChoose(o: unknown): void;
  reducedMotion?: boolean;
}
const panels: { q: { id: string; options: { outcome: unknown }[] }; opts: PanelOpts; destroy: ReturnType<typeof vi.fn> }[] = [];
const lists: { found: unknown; destroy: ReturnType<typeof vi.fn> }[] = [];
vi.mock('../ui/EndingChoicePanel', () => ({
  EndingChoicePanel: class {
    destroy = vi.fn();
    constructor(_p: unknown, public q: never, public opts: PanelOpts) {
      panels.push(this as never);
    }
  },
}));
vi.mock('../ui/EndingsFoundList', () => ({
  EndingsFoundList: class {
    destroy = vi.fn();
    constructor(_p: unknown, public found: unknown) {
      lists.push(this);
    }
  },
}));

const { EndingChoiceScene } = await import('./EndingChoiceScene');
const { FATE_QUESTIONS } = await import('../../story/endingChoices');

function fakeEl(): Record<string, unknown> {
  const el: Record<string, unknown> = { style: {}, removed: false };
  el.remove = () => (el.removed = true);
  el.append = vi.fn();
  return el;
}

async function setup(active: unknown = null) {
  const root = fakeEl();
  uiRoot.el = root;
  (globalThis as { document?: unknown }).document = { createElement: () => fakeEl(), activeElement: active };
  panels.length = 0;
  lists.length = 0;
  const scene = new EndingChoiceScene() as unknown as {
    create(d: unknown): void;
    game: unknown;
    events: { once: ReturnType<typeof vi.fn>; off: ReturnType<typeof vi.fn> };
  };
  scene.game = {};
  scene.events = { once: vi.fn(), off: vi.fn() };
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
      events: { once: ReturnType<typeof vi.fn>; off: ReturnType<typeof vi.fn> };
    };
    scene.game = {};
    scene.events = { once: vi.fn(), off: vi.fn() };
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
      events: { once: ReturnType<typeof vi.fn>; off: ReturnType<typeof vi.fn> };
    };
    scene.game = {};
    scene.events = { once: vi.fn(), off: vi.fn() };
    const data = { onDone: vi.fn(), onEnding: vi.fn(), found: [], reducedMotion: false };
    scene.create(data);
    scene.create(data);
    await vi.waitFor(() => expect(panels).toHaveLength(1));
    const live = () => made.filter((el) => !el.removed).length;
    expect(made).toHaveLength(2);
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
      events: { once: ReturnType<typeof vi.fn>; off: ReturnType<typeof vi.fn> };
    };
    scene.game = {};
    scene.events = { once: vi.fn(), off: vi.fn() };
    const data = { onDone: vi.fn(), onEnding: vi.fn(), found: [], reducedMotion: false };
    scene.create(data);
    await vi.waitFor(() => expect(data.onDone).toHaveBeenCalledOnce());
    expect(data.onEnding).not.toHaveBeenCalled();
    vi.doUnmock('../ui/EndingChoicePanel');
  });
});
