import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Scene: class {
      readonly sceneKey: unknown;
      constructor(key?: unknown) {
        this.sceneKey = key;
      }
    },
  },
}));

const { BootScene } = await import('./BootScene');
const { SceneKey } = await import('./keys');

function boot() {
  const scene = new BootScene() as unknown as Record<string, unknown> & { create(): void };
  const start = vi.fn();
  const other = vi.fn();
  scene.scene = new Proxy({ start }, { get: (t, k) => (k in t ? (t as never)[k] : other) });
  return { scene, start, other };
}

describe('BootScene', () => {
  it('registers under the Boot key', () => {
    expect(boot().scene.sceneKey).toBe(SceneKey.Boot);
  });

  it('create() starts Preload and nothing else', () => {
    const { scene, start, other } = boot();
    scene.create();
    expect(start).toHaveBeenCalledOnce();
    expect(start).toHaveBeenCalledWith(SceneKey.Preload);
    expect(other).not.toHaveBeenCalled();
  });

  it('does nothing before create()', () => {
    const { start } = boot();
    expect(start).not.toHaveBeenCalled();
  });

  it('two creates then no shutdown leave no listeners or DOM: it registers none', () => {
    const a = boot();
    const b = boot();
    a.scene.create();
    b.scene.create();
    expect(a.other).not.toHaveBeenCalled();
    expect(b.other).not.toHaveBeenCalled();
    expect(a.scene.events).toBeUndefined();
    expect(a.scene.load).toBeUndefined();
  });
});
