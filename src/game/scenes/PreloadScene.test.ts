import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Scene: class {},
    Loader: { Events: { FILE_LOAD_ERROR: 'loaderror', PROGRESS: 'progress' } },
    Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } },
  },
}));

class FakeEl {
  attrs: Record<string, string> = {};
  children: FakeEl[] = [];
  style: Record<string, string> = {};
  textContent = '';
  removed = false;
  constructor(public tag: string) {}
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  getAttribute(k: string): string | undefined {
    return this.attrs[k];
  }
  append(c: FakeEl): void {
    this.children.push(c);
  }
  remove(): void {
    this.removed = true;
    const i = uiRoot.children.indexOf(this);
    if (i >= 0) uiRoot.children.splice(i, 1);
  }
}
const uiRoot = new FakeEl('div');
vi.mock('../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot }) }));
beforeEach(() => {
  vi.stubGlobal('document', {
    createElement: (t: string) => new FakeEl(t),
    fonts: { add: vi.fn() },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const { queueManifest, trackMissingAssets, MISSING_ASSETS_KEY } = await import('./PreloadScene');
const { IMAGE_KEYS, SPRITESHEET_KEYS } = await import('../assets');

describe('queueManifest', () => {
  it('queues every manifest image, spritesheet and audio key', () => {
    const queued: string[] = [];
    const record = (key: string): unknown => queued.push(key);
    const load = {
      setPath: vi.fn(),
      image: record,
      spritesheet: record,
      audio: record,
    };
    queueManifest(load as never);
    expect(queued.sort()).toEqual([...IMAGE_KEYS, ...SPRITESHEET_KEYS].sort());
    expect(load.setPath).toHaveBeenCalledOnce();
  });
});

describe('trackMissingAssets', () => {
  it('lists the keys of failed files, once each, and stops listening on request', () => {
    let handler: ((f: { key: string }) => void) | undefined;
    const load = {
      on: (_e: string, fn: (f: { key: string }) => void) => (handler = fn),
      off: vi.fn(),
    };
    const t = trackMissingAssets(load as never);
    handler?.({ key: 'someKey' });
    handler?.({ key: 'someKey' });
    handler?.({ key: 'otherKey' });
    expect(t.missing).toEqual(['someKey', 'otherKey']);
    t.stop();
    expect(load.off).toHaveBeenCalledWith('loaderror', handler);
  });

  it('a failing loader still reaches the Title and publishes the missing keys', async () => {
    const { PreloadScene } = await import('./PreloadScene');
    const store = new Map<string, unknown>();
    const started: string[] = [];
    const listeners: Record<string, (f: { key: string }) => void> = {};
    const scene = new PreloadScene() as unknown as Record<string, unknown>;
    scene.load = {
      on: (e: string, fn: (f: { key: string }) => void) => (listeners[e] = fn),
      off: vi.fn(),
      setPath: vi.fn(),
      image: vi.fn(),
      spritesheet: vi.fn(),
      audio: vi.fn(),
    };
    scene.add = { graphics: () => ({ lineStyle: () => ({ strokeRect: vi.fn() }) }) };
    scene.game = {};
    scene.events = { once: vi.fn() };
    scene.registry = { get: () => undefined, set: (k: string, v: unknown) => store.set(k, v) };
    scene.scene = { isActive: () => true, start: (k: string) => started.push(k) };
    vi.stubGlobal(
      'FontFace',
      class {
        load = () => Promise.reject(new Error('no font'));
      },
    );

    (scene as unknown as { preload(): void }).preload();
    listeners.loaderror?.({ key: 'someKey' });
    (scene as unknown as { create(): void }).create();
    await new Promise((r) => setTimeout(r, 0));
    expect(store.get(MISSING_ASSETS_KEY)).toEqual(['someKey']);
    expect(started).toHaveLength(1);
  });
});

describe('PreloadScene shutdown', () => {
  it('removes the progress and error listeners and destroys the bar', async () => {
    const { PreloadScene } = await import('./PreloadScene');
    const handlers: Record<string, (() => void)[]> = {};
    const off = vi.fn();
    const destroy = vi.fn();
    const bar = { lineStyle: () => ({ strokeRect: vi.fn() }), destroy };
    const scene = new PreloadScene() as unknown as Record<string, unknown>;
    scene.load = {
      on: vi.fn(),
      off,
      setPath: vi.fn(),
      image: vi.fn(),
      spritesheet: vi.fn(),
      audio: vi.fn(),
    };
    scene.game = {};
    scene.add = { graphics: () => bar };
    scene.events = {
      once: (e: string, fn: () => void) => (handlers[e] ??= []).push(fn),
    };
    (scene as unknown as { preload(): void }).preload();
    for (const fn of handlers.shutdown ?? []) fn();
    const offEvents = off.mock.calls.map((c) => c[0]);
    expect(offEvents).toContain('progress');
    expect(offEvents).toContain('loaderror');
    expect(destroy).toHaveBeenCalledOnce();
  });

  it('mounts a DOM progressbar, updates it on PROGRESS, and removes it and its listener', async () => {
    const { PreloadScene } = await import('./PreloadScene');
    const handlers: Record<string, (() => void)[]> = {};
    const loadHandlers: Record<string, (v: number) => void> = {};
    const off = vi.fn();
    const scene = new PreloadScene() as unknown as Record<string, unknown>;
    scene.load = {
      on: (e: string, fn: (v: number) => void) => (loadHandlers[e] = fn),
      off,
      setPath: vi.fn(),
      image: vi.fn(),
      spritesheet: vi.fn(),
      audio: vi.fn(),
    };
    scene.game = {};
    scene.add = {
      graphics: () => ({
        lineStyle: () => ({ strokeRect: vi.fn() }),
        fillStyle: () => ({ fillRect: vi.fn() }),
        destroy: vi.fn(),
      }),
    };
    scene.events = { once: (e: string, fn: () => void) => (handlers[e] ??= []).push(fn) };
    (scene as unknown as { preload(): void }).preload();
    const el = uiRoot.children.findLast((c) => c.attrs.role === 'progressbar');
    expect(el).toBeDefined();
    expect(el?.attrs['aria-valuemin']).toBe('0');
    expect(el?.attrs['aria-valuemax']).toBe('100');
    expect(el?.attrs['aria-label']).toBe('Loading the universe...');
    loadHandlers.progress?.(0.5);
    expect(el?.attrs['aria-valuenow']).toBe('50');
    for (const fn of handlers.shutdown ?? []) fn();
    expect(el?.removed).toBe(true);
    expect(uiRoot.children).not.toContain(el);
    const offProgress = off.mock.calls.filter((c) => c[0] === 'progress');
    expect(offProgress).toHaveLength(1);
    expect(offProgress[0]?.[1]).toBe(loadHandlers.progress);
  });

  it('a second preload and shutdown never leaves two progressbars', async () => {
    const { PreloadScene } = await import('./PreloadScene');
    const handlers: (() => void)[] = [];
    const scene = new PreloadScene() as unknown as Record<string, unknown>;
    scene.load = {
      on: vi.fn(),
      off: vi.fn(),
      setPath: vi.fn(),
      image: vi.fn(),
      spritesheet: vi.fn(),
      audio: vi.fn(),
    };
    scene.game = {};
    scene.add = {
      graphics: () => ({ lineStyle: () => ({ strokeRect: vi.fn() }), destroy: vi.fn() }),
    };
    scene.events = {
      once: (e: string, fn: () => void) => void (e === 'shutdown' && handlers.push(fn)),
    };
    const bars = (): number => uiRoot.children.filter((c) => c.attrs.role === 'progressbar').length;
    const before = bars();
    const run = scene as unknown as { preload(): void };
    run.preload();
    run.preload();
    expect(bars()).toBe(before + 1);
    for (const fn of handlers.splice(0)) fn();
    expect(bars()).toBe(before);
  });
});

describe('PreloadScene teardown after a double create', () => {
  it('leaves no listeners, progressbars or live bars after one shutdown', async () => {
    const { PreloadScene } = await import('./PreloadScene');
    const emitter = () => {
      const l = new Map<string, Set<(...a: never[]) => void>>();
      return {
        on: (e: string, f: (...a: never[]) => void) =>
          void (l.get(e) ?? l.set(e, new Set()).get(e))?.add(f),
        once(e: string, f: (...a: never[]) => void) {
          const g = (): void => {
            l.get(e)?.delete(g);
            (f as () => void)();
          };
          (g as unknown as { orig: unknown }).orig = f;
          this.on(e, g);
        },
        off: (e: string, f: (...a: never[]) => void) =>
          void [...(l.get(e) ?? [])].forEach((g) => {
            if (g === f || (g as unknown as { orig?: unknown }).orig === f) l.get(e)?.delete(g);
          }),
        emit: (e: string) => [...(l.get(e) ?? [])].forEach((f) => (f as () => void)()),
        count: (e: string) => l.get(e)?.size ?? 0,
      };
    };
    const load = {
      ...emitter(),
      setPath: vi.fn(),
      image: vi.fn(),
      spritesheet: vi.fn(),
      audio: vi.fn(),
    };
    const events = emitter();
    const bars: { destroyed: boolean }[] = [];
    const scene = new PreloadScene() as unknown as Record<string, unknown>;
    scene.load = load;
    scene.events = events;
    scene.game = {};
    scene.add = {
      graphics: () => {
        const b = {
          destroyed: false,
          lineStyle: () => ({ strokeRect: vi.fn() }),
          destroy: () => void (b.destroyed = true),
        };
        bars.push(b);
        return b;
      },
    };
    const before = uiRoot.children.length;
    const run = scene as unknown as { preload(): void };
    run.preload();
    run.preload();
    events.emit('shutdown');
    expect(load.count('progress')).toBe(0);
    expect(load.count('loaderror')).toBe(0);
    expect(events.count('shutdown')).toBe(0);
    expect(uiRoot.children.length).toBe(before);
    expect(bars.every((b) => b.destroyed)).toBe(true);
  });
});

describe('PreloadScene run token', () => {
  async function setup() {
    const { PreloadScene } = await import('./PreloadScene');
    const shutdowns: (() => void)[] = [];
    const started: string[] = [];
    const resolvers: (() => void)[] = [];
    vi.stubGlobal(
      'FontFace',
      class {
        load = () => new Promise<void>((r) => resolvers.push(r));
      },
    );
    vi.stubGlobal('document', {
      createElement: (t: string) => new FakeEl(t),
      fonts: { add: vi.fn() },
    });
    const scene = new PreloadScene() as unknown as Record<string, unknown>;
    scene.events = {
      once: (e: string, fn: () => void) => void (e === 'shutdown' && shutdowns.push(fn)),
      off: vi.fn(),
    };
    scene.registry = { get: () => undefined, set: vi.fn() };
    scene.scene = { isActive: () => true, start: (k: string) => started.push(k) };
    const create = (): void => (scene as unknown as { create(): void }).create();
    const shutdown = (): void => void shutdowns.splice(0).forEach((fn) => fn());
    const flush = async (): Promise<void> => {
      resolvers.splice(0).forEach((r) => r());
      await new Promise((r) => setTimeout(r, 0));
    };
    return { create, shutdown, flush, started, resolvers };
  }

  it('create, shutdown, create, resolve both promises: starts the next scene once', async () => {
    const t = await setup();
    t.create();
    t.shutdown();
    t.create();
    await t.flush();
    expect(t.started).toHaveLength(1);
  });

  it('always starts the Title, ignoring a stray startScene registry value', async () => {
    const { SceneKey } = await import('./keys');
    const started: string[] = [];
    const { PreloadScene } = await import('./PreloadScene');
    vi.stubGlobal(
      'FontFace',
      class {
        load = () => Promise.resolve();
      },
    );
    vi.stubGlobal('document', {
      createElement: (t: string) => new FakeEl(t),
      fonts: { add: vi.fn() },
    });
    const scene = new PreloadScene() as unknown as Record<string, unknown>;
    scene.events = { once: vi.fn(), off: vi.fn() };
    scene.registry = {
      get: (k: string) => (k === 'startScene' ? 'Other' : undefined),
      set: vi.fn(),
    };
    scene.scene = { isActive: () => true, start: (k: string) => started.push(k) };
    (scene as unknown as { create(): void }).create();
    await new Promise((r) => setTimeout(r, 0));
    expect(started).toEqual([SceneKey.Title]);
  });

  it('a shutdown with no restart starts nothing', async () => {
    const t = await setup();
    t.create();
    t.shutdown();
    await t.flush();
    expect(t.started).toHaveLength(0);
  });
});

describe('PreloadScene destroy without shutdown', () => {
  it('a font load finishing after destroy starts nothing and never touches the scene plugin', async () => {
    const { PreloadScene } = await import('./PreloadScene');
    const handlers: Record<string, (() => void)[]> = {};
    const resolvers: (() => void)[] = [];
    vi.stubGlobal(
      'FontFace',
      class {
        load = () => new Promise<void>((r) => resolvers.push(r));
      },
    );
    const start = vi.fn();
    const isActive = vi.fn(() => {
      throw new Error('plugin torn down');
    });
    const scene = new PreloadScene() as unknown as Record<string, unknown>;
    scene.events = { once: (e: string, fn: () => void) => void (handlers[e] ??= []).push(fn) };
    scene.registry = { get: () => undefined, set: vi.fn() };
    scene.scene = { isActive, start };
    (scene as unknown as { create(): void }).create();
    for (const fn of handlers.destroy ?? []) fn();
    resolvers.splice(0).forEach((r) => r());
    await new Promise((r) => setTimeout(r, 0));
    expect(isActive).not.toHaveBeenCalled();
    expect(start).not.toHaveBeenCalled();
  });
});

describe('PreloadScene restarted twice', () => {
  it('preload, create and shutdown twice leave no loader or scene listeners', async () => {
    const { PreloadScene } = await import('./PreloadScene');
    const emitter = () => {
      const l = new Map<string, Set<(...a: never[]) => void>>();
      return {
        on: (e: string, f: (...a: never[]) => void) =>
          void (l.get(e) ?? l.set(e, new Set()).get(e))?.add(f),
        once(e: string, f: (...a: never[]) => void) {
          const g = (): void => {
            l.get(e)?.delete(g);
            (f as () => void)();
          };
          (g as unknown as { orig: unknown }).orig = f;
          this.on(e, g);
        },
        off: (e: string, f: (...a: never[]) => void) =>
          void [...(l.get(e) ?? [])].forEach((g) => {
            if (g === f || (g as unknown as { orig?: unknown }).orig === f) l.get(e)?.delete(g);
          }),
        emit: (e: string) => [...(l.get(e) ?? [])].forEach((f) => (f as () => void)()),
        count: (e: string) => l.get(e)?.size ?? 0,
      };
    };
    vi.stubGlobal(
      'FontFace',
      class {
        load = () => new Promise<void>(() => undefined);
      },
    );
    const load = {
      ...emitter(),
      setPath: vi.fn(),
      image: vi.fn(),
      spritesheet: vi.fn(),
      audio: vi.fn(),
    };
    const events = emitter();
    const scene = new PreloadScene() as unknown as Record<string, unknown>;
    scene.load = load;
    scene.events = events;
    scene.game = {};
    scene.add = {
      graphics: () => ({ lineStyle: () => ({ strokeRect: vi.fn() }), destroy: vi.fn() }),
    };
    scene.registry = { get: () => undefined, set: vi.fn() };
    scene.scene = { isActive: () => true, start: vi.fn() };
    const run = scene as unknown as { preload(): void; create(): void };
    const before = uiRoot.children.length;
    for (let i = 0; i < 2; i++) {
      run.preload();
      run.create();
      expect(load.count('progress')).toBe(1);
      expect(load.count('loaderror')).toBe(1);
      expect(events.count('shutdown')).toBeGreaterThan(0);
      events.emit('shutdown');
      expect(load.count('progress')).toBe(0);
      expect(load.count('loaderror')).toBe(0);
      expect(events.count('shutdown')).toBe(0);
      expect(events.count('destroy')).toBe(0);
    }
    expect(uiRoot.children.length).toBe(before);
  });
});
