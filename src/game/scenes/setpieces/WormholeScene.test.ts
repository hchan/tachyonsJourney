import { describe, expect, it, vi } from 'vitest';
import { MIN_FLASH_GAP_MS } from '../../../core/bigbangBeats';

vi.mock('phaser', () => ({
  default: {
    Scene: class {},
    Scenes: { Events: { SHUTDOWN: 'shutdown' } },
    Cameras: { Scene2D: { Events: { FADE_OUT_COMPLETE: 'camerafadeoutcomplete' } } },
    Math: { Vector2: class { constructor(public x: number, public y: number) {} } },
  },
}));
const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
vi.mock('../../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));

const m = await import('./WormholeScene');

describe('wormhole maths', () => {
  it('forms the heart over time, never by frame count', () => {
    expect(m.heartProgress(0)).toBe(0);
    expect(m.heartProgress(m.HEART_START_MS + m.HEART_FORM_MS)).toBe(1);
    expect(m.heartProgress(m.HEART_START_MS + m.HEART_FORM_MS / 2)).toBeCloseTo(0.5);
  });
  it('flows the rings and wraps', () => {
    const a = m.ringFractions(0);
    const b = m.ringFractions(1000);
    expect(b).not.toEqual(a);
    for (const f of b) expect(f >= 0 && f < 1).toBe(true);
  });
  it('uses no saturated red and at most one flash', () => {
    expect(m.WORMHOLE_COLOURS_SAFE).toBe(true);
    expect(MIN_FLASH_GAP_MS).toBeGreaterThan(300);
  });
});

function fakeEl(): Record<string, unknown> {
  const el: Record<string, unknown> = { style: {}, removed: 0, setAttribute: vi.fn(), addEventListener: vi.fn() };
  el['remove'] = () => {
    (el['removed'] as number) += 1;
  };
  return el;
}

function build(reduced: boolean) {
  uiRoot.el = { append: vi.fn() };
  const els: Record<string, unknown>[] = [];
  vi.stubGlobal('document', { createElement: () => { const e = fakeEl(); els.push(e); return e; } });
  const g: Record<string, unknown> = {};
  for (const k of ['setDepth', 'clear', 'lineStyle', 'beginPath', 'arc', 'strokePath', 'fillStyle', 'fillPoints']) g[k] = () => g;
  g['destroy'] = vi.fn();
  const rect: Record<string, unknown> = {};
  rect['setDepth'] = () => rect;
  rect['setAlpha'] = vi.fn(() => rect);
  const cam = { setBackgroundColor: vi.fn(), off: vi.fn(), once: vi.fn(), resetFX: vi.fn(), fadeOut: vi.fn() };
  const tweens = { killAll: vi.fn() };
  const time = { removeAllEvents: vi.fn() };
  const scene = new m.WormholeScene() as unknown as Record<string, unknown> & {
    init(d: unknown): void;
    create(): void;
    update(t: number, d: number): void;
  };
  let shutdown: (() => void) | undefined;
  Object.assign(scene, {
    scale: { width: 1280, height: 720 },
    cameras: { main: cam },
    add: { graphics: () => g, rectangle: () => rect },
    game: {},
    tweens,
    time,
    registry: { get: () => reduced },
    events: { once: (_e: string, f: () => void, c: unknown) => (shutdown = f.bind(c)), emit: vi.fn() },
  });
  return { scene, els, g, cam, tweens, time, shutdown: () => shutdown?.() };
}

describe('WormholeScene', () => {
  it('shutdown removes DOM nodes, tweens, timers and listeners, and survives twice', () => {
    const t = build(false);
    t.scene.init({});
    t.scene.create();
    expect(t.els.length).toBe(2);
    t.shutdown();
    for (const e of t.els) expect(e['removed']).toBe(1);
    expect(t.g['destroy']).toHaveBeenCalledTimes(1);
    expect(t.tweens.killAll).toHaveBeenCalled();
    expect(t.time.removeAllEvents).toHaveBeenCalled();
    expect(t.cam.off).toHaveBeenCalled();
    expect(() => t.shutdown()).not.toThrow();
  });

  it('full motion fades the camera at the end and then reports done', () => {
    const t = build(false);
    const onDone = vi.fn();
    t.scene.init({ onDone });
    t.scene.create();
    t.scene.update(0, m.WORMHOLE_END_MS + 1);
    expect(t.cam.fadeOut).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
    (t.cam.once.mock.calls[0]?.[1] as (() => void)).call(t.scene);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('reduced motion holds one calm frame, keeps the caption, then fades briefly', () => {
    const t = build(true);
    t.scene.init({});
    t.scene.create();
    expect(t.els[0]?.['textContent']).toBe(m.WORMHOLE_CAPTION);
    const draws = vi.spyOn(t.g as { clear: () => void }, 'clear');
    t.scene.update(0, 1000);
    expect(draws).not.toHaveBeenCalled();
    t.scene.update(0, m.WORMHOLE_REDUCED_HOLD_MS);
    expect(t.cam.fadeOut).toHaveBeenCalledTimes(1);
    expect(t.cam.fadeOut.mock.calls[0]?.[0]).toBe(300);
  });
});
