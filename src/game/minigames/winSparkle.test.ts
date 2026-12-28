import { describe, expect, it } from 'vitest';
import { winSparkle, SPARKLE_MS, type SparkleScene } from './winSparkle';

interface Tw {
  config: Record<string, unknown>;
  removed: boolean;
}

function fakeScene() {
  const listeners = new Map<string, Set<() => void>>();
  const images: { destroyed: boolean }[] = [];
  const tweens: Tw[] = [];
  const timers: unknown[] = [];
  const image = (): unknown => {
    const o: Record<string, unknown> = { destroyed: false };
    for (const m of ['setScale', 'setDepth', 'setAlpha']) o[m] = () => o;
    o.destroy = () => {
      o.destroyed = true;
    };
    images.push(o as { destroyed: boolean });
    return o;
  };
  const regHandlers = new Set<(p: unknown, v: unknown) => void>();
  const scene = {
    registry: {
      events: {
        on: (_e: string, fn: (p: unknown, v: unknown) => void) => regHandlers.add(fn),
        off: (_e: string, fn: (p: unknown, v: unknown) => void) => regHandlers.delete(fn),
      },
    },
    textures: { exists: () => true },
    make: {},
    add: { image },
    tweens: {
      add: (config: Record<string, unknown>) => {
        const t = { config, removed: false };
        tweens.push(t);
        return t;
      },
      killTweensOf: (target: unknown) => {
        for (const t of tweens) if (t.config.targets === target) t.removed = true;
      },
    },
    events: {
      once: (e: string, fn: () => void) => {
        if (!listeners.has(e)) listeners.set(e, new Set());
        listeners.get(e)?.add(fn);
      },
      off: (e: string, fn: () => void) => listeners.get(e)?.delete(fn),
    },
  };
  const shutdown = (): void => [...(listeners.get('shutdown') ?? [])].forEach((f) => f());
  const listenerCount = (): number => [...listeners.values()].reduce((n, s) => n + s.size, 0);
  return {
    scene: scene as unknown as SparkleScene,
    images,
    tweens,
    timers,
    shutdown,
    listenerCount,
    regHandlers,
    emitReduced: (v: unknown): void => [...regHandlers].forEach((h) => h({}, v)),
  };
}

describe('winSparkle', () => {
  it('reduced motion: one object, a fade in place with no position tween', () => {
    const f = fakeScene();
    winSparkle(f.scene, 100, 100, true);
    expect(f.images).toHaveLength(1);
    expect(f.tweens).toHaveLength(1);
    const c = f.tweens[0]?.config ?? {};
    expect('x' in c || 'y' in c).toBe(false);
    expect(c.yoyo).toBe(true);
  });

  it('normal motion: at most 14 sparks that drift and fade within 1 s', () => {
    const f = fakeScene();
    winSparkle(f.scene, 100, 100, false);
    expect(f.images.length).toBeGreaterThan(1);
    expect(f.images.length).toBeLessThanOrEqual(14);
    for (const t of f.tweens) {
      expect(t.config.x).toBeDefined();
      expect(t.config.alpha).toBe(0);
      expect(t.config.duration as number).toBeLessThanOrEqual(1000);
    }
    expect(SPARKLE_MS).toBeLessThanOrEqual(1000);
  });

  it('a given spread keeps the drift within it, and no spread keeps the usual one', () => {
    const furthest = (spread?: number): number => {
      const f = fakeScene();
      winSparkle(f.scene, 100, 100, false, spread);
      return Math.max(
        ...f.tweens.map((t) =>
          Math.hypot((t.config.x as number) - 100, (t.config.y as number) - 100),
        ),
      );
    };
    expect(furthest(60)).toBeCloseTo(60);
    expect(furthest()).toBeCloseTo(120);
  });

  it('shutdown leaves no live tweens, objects or listeners', () => {
    for (const reduced of [true, false]) {
      const f = fakeScene();
      winSparkle(f.scene, 0, 0, reduced);
      f.shutdown();
      expect(f.tweens.every((t) => t.removed)).toBe(true);
      expect(f.images.every((i) => i.destroyed)).toBe(true);
      expect(f.listenerCount()).toBe(0);
    }
  });

  it('removes itself and its shutdown listener when the last tween completes', () => {
    const f = fakeScene();
    winSparkle(f.scene, 0, 0, false);
    for (const t of f.tweens) (t.config.onComplete as () => void)();
    expect(f.images.every((i) => i.destroyed)).toBe(true);
    expect(f.listenerCount()).toBe(0);
  });

  it('a live reduced-motion change to true removes all sparks at once', () => {
    const f = fakeScene();
    winSparkle(f.scene, 0, 0, false);
    f.emitReduced(true);
    expect(f.images.every((i) => i.destroyed)).toBe(true);
    expect(f.tweens.every((t) => t.removed)).toBe(true);
    expect(f.regHandlers.size).toBe(0);
  });

  it('a false value changes nothing', () => {
    const f = fakeScene();
    winSparkle(f.scene, 0, 0, false);
    f.emitReduced(false);
    expect(f.images.some((i) => i.destroyed)).toBe(false);
    expect(f.regHandlers.size).toBe(1);
  });

  it('destroy() leaves no registry listener', () => {
    const f = fakeScene();
    winSparkle(f.scene, 0, 0, false).destroy();
    expect(f.regHandlers.size).toBe(0);
  });
});
