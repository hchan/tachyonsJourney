import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Scene: class {},
    Loader: { Events: { FILE_LOAD_ERROR: 'loaderror', PROGRESS: 'progress' } },
    Scenes: { Events: { SHUTDOWN: 'shutdown' } },
  },
}));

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
    scene.events = { once: vi.fn() };
    scene.registry = { get: () => undefined, set: (k: string, v: unknown) => store.set(k, v) };
    scene.scene = { isActive: () => true, start: (k: string) => started.push(k) };
    vi.stubGlobal(
      'FontFace',
      class {
        load = () => Promise.reject(new Error('no font'));
      },
    );
    vi.stubGlobal('document', { fonts: { add: vi.fn() } });
    (scene as unknown as { preload(): void }).preload();
    listeners.loaderror?.({ key: 'someKey' });
    (scene as unknown as { create(): void }).create();
    await new Promise((r) => setTimeout(r, 0));
    expect(store.get(MISSING_ASSETS_KEY)).toEqual(['someKey']);
    expect(started).toHaveLength(1);
    vi.unstubAllGlobals();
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
});
