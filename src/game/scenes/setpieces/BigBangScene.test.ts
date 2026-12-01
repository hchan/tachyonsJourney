import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Scene: class {},
    Scenes: { Events: { SHUTDOWN: 'shutdown' } },
    Sound: { Events: { UNLOCKED: 'unlocked' } },
    Cameras: { Scene2D: { Events: { FADE_OUT_COMPLETE: 'camerafadeoutcomplete' } } },
  },
}));
const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
vi.mock('../../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));

const { END_FADE_MS, END_FADE_REDUCED_MS, endFadeMs, BigBangScene } = await import('./BigBangScene');

describe('BigBangScene end fade', () => {
  it('fades for at least 300 ms, longer when motion is allowed', () => {
    expect(endFadeMs(true)).toBe(END_FADE_REDUCED_MS);
    expect(END_FADE_REDUCED_MS).toBeGreaterThanOrEqual(300);
    expect(END_FADE_MS).toBeGreaterThanOrEqual(600);
    expect(END_FADE_MS).toBeLessThanOrEqual(900);
    expect(endFadeMs(false)).toBe(END_FADE_MS);
  });

  it('mounts caption and skip in the UI root, not the canvas parent or body', () => {
    const src = readFileSync(new URL('./BigBangScene.ts', import.meta.url), 'utf8');
    expect(src).toMatch(/uiRootFor\(this\.game\)/);
    expect(src).not.toMatch(/parentElement|document\.body/);
    expect(src).not.toMatch(/position: 'fixed'/);
    expect(src).toMatch(/pointerEvents: 'auto'/);
  });

  it('finish fades the camera, reports done after it, and cleans up', () => {
    const src = readFileSync(new URL('./BigBangScene.ts', import.meta.url), 'utf8');
    expect(src).toMatch(/cam\.fadeOut\(endFadeMs\(this\.reduced\)/);
    expect(src).toMatch(/FADE_OUT_COMPLETE, this\.complete/);
    expect(src).toMatch(/off\(Phaser\.Cameras\.Scene2D\.Events\.FADE_OUT_COMPLETE/);
    expect(src).not.toMatch(/setZoom/);
  });
});

function fakeEl(): Record<string, unknown> {
  const el: Record<string, unknown> = { style: {}, removed: 0, setAttribute: vi.fn(), addEventListener: vi.fn() };
  el['remove'] = () => {
    (el['removed'] as number) += 1;
  };
  return el;
}

describe('BigBangScene teardown (T-0275)', () => {
  it('does not throw when the scene systems are already gone, and still reports done', () => {
    const root = { append: vi.fn() };
    uiRoot.el = root;
    vi.stubGlobal('document', { createElement: () => fakeEl() });
    const chain: Record<string, unknown> = {};
    chain['setDepth'] = () => chain;
    chain['setVisible'] = () => chain;
    chain['setAlpha'] = () => chain;
    const cam = { setBackgroundColor: vi.fn(), off: vi.fn(), once: vi.fn(), resetFX: vi.fn(), fadeOut: vi.fn() };
    const sound = { on: vi.fn(), off: vi.fn() };
    const tweens = { killAll: vi.fn() };
    const time = { removeAllEvents: vi.fn() };
    const scene = new BigBangScene() as unknown as Record<string, unknown> & {
      init(d: unknown): void;
      create(): void;
    };
    let shutdown: (() => void) | undefined;
    const emit = vi.fn();
    Object.assign(scene, {
      scale: { width: 1280, height: 720 },
      cameras: { main: cam },
      add: { rectangle: () => chain, image: () => chain },
      sound,
      tweens,
      time,
      registry: { get: () => true },
      events: { once: (_e: string, f: () => void, c: unknown) => (shutdown = f.bind(c)), emit },
    });
    const onDone = vi.fn();
    scene.init({ onDone });
    scene.create();
    expect(root.append).toHaveBeenCalled();

    // Phaser has nulled the systems by the time SHUTDOWN reaches us.
    for (const k of ['cameras', 'sound', 'tweens', 'time']) scene[k] = undefined;
    expect(() => shutdown?.()).not.toThrow();
    expect(() => shutdown?.()).not.toThrow();
    expect(cam.off).toHaveBeenCalledOnce();
    expect(sound.off).toHaveBeenCalledOnce();
    expect(tweens.killAll).toHaveBeenCalledOnce();

    // The next step still happens.
    (scene as unknown as { complete(): void }).complete();
    expect(onDone).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });
});
