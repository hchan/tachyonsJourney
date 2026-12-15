import { EventEmitter } from 'node:events';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getThreeHost, type GameLike } from './ThreeHost';
import { MemoryRenderer, TestView } from './testing/memoryRenderer';
import {
  CONTEXT_LOSS_FALLBACK_MS,
  starFallbackFade,
  watchContextLoss,
} from '../game/scenes/storyStage';

type Listener = (event: { preventDefault(): void }) => void;

class EventRenderer extends MemoryRenderer {
  readonly listeners = new Map<string, Set<Listener>>();
  constructor() {
    super();
    Object.assign(this.domElement, {
      addEventListener: (t: string, fn: Listener) => {
        const set = this.listeners.get(t) ?? new Set<Listener>();
        set.add(fn);
        this.listeners.set(t, set);
      },
      removeEventListener: (t: string, fn: Listener) => this.listeners.get(t)?.delete(fn),
    });
  }
  fire(type: string): void {
    for (const fn of [...(this.listeners.get(type) ?? [])]) fn({ preventDefault() {} });
  }
}

async function setup() {
  const game: GameLike = {
    events: new EventEmitter(),
    scale: new EventEmitter(),
    canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }) },
  };
  const renderer = new EventRenderer();
  const host = await getThreeHost(game, {
    view: new TestView(),
    loadThree: async () => THREE,
    createRenderer: () => renderer,
  });
  return { host, renderer };
}

function fakeTimers() {
  const timers = new Map<number, { fn: () => void; ms: number }>();
  let next = 1;
  return {
    timers,
    setTimer: (fn: () => void, ms: number) => {
      timers.set(next, { fn, ms });
      return next++;
    },
    clearTimer: (h: unknown) => timers.delete(h as number),
    runAll: () => {
      for (const [id, t] of [...timers]) {
        timers.delete(id);
        t.fn();
      }
    },
  };
}

describe('ThreeHost.onContextChange', () => {
  it('notifies on loss and restore, and stops after unsubscribe', async () => {
    const { host, renderer } = await setup();
    const calls: boolean[] = [];
    const off = host.onContextChange((lost) => calls.push(lost));
    renderer.fire('webglcontextlost');
    renderer.fire('webglcontextrestored');
    off();
    renderer.fire('webglcontextlost');
    expect(calls).toEqual([true, false]);
    host.destroy();
  });
});

describe('watchContextLoss', () => {
  it('fires the fallback after the timeout and stays (no flip-flop)', async () => {
    const { host, renderer } = await setup();
    const t = fakeTimers();
    let fallbacks = 0;
    watchContextLoss(host, { onFallback: () => fallbacks++, ...t });
    renderer.fire('webglcontextlost');
    expect([...t.timers.values()][0]?.ms).toBe(CONTEXT_LOSS_FALLBACK_MS);
    t.runAll();
    renderer.fire('webglcontextrestored');
    renderer.fire('webglcontextlost');
    expect(t.timers.size).toBe(0);
    expect(fallbacks).toBe(1);
    host.destroy();
  });

  it('a restore before the timeout cancels the fallback', async () => {
    const { host, renderer } = await setup();
    const t = fakeTimers();
    let fallbacks = 0;
    watchContextLoss(host, { onFallback: () => fallbacks++, ...t });
    renderer.fire('webglcontextlost');
    renderer.fire('webglcontextrestored');
    expect(t.timers.size).toBe(0);
    expect(fallbacks).toBe(0);
    host.destroy();
  });

  it('unsubscribe (scene shutdown) removes the listener and the pending timer', async () => {
    const { host, renderer } = await setup();
    const t = fakeTimers();
    let fallbacks = 0;
    const off = watchContextLoss(host, { onFallback: () => fallbacks++, ...t });
    renderer.fire('webglcontextlost');
    off();
    expect(t.timers.size).toBe(0);
    renderer.fire('webglcontextrestored');
    renderer.fire('webglcontextlost');
    expect(t.timers.size).toBe(0);
    expect(fallbacks).toBe(0);
    host.destroy();
  });
});

describe('starFallbackFade', () => {
  it('always fades (never a zero-length cut); reduced motion is shorter with no twinkle', () => {
    const normal = starFallbackFade(false);
    const reduced = starFallbackFade(true);
    expect(normal.durationMs).toBeGreaterThan(0);
    expect(reduced.durationMs).toBeGreaterThan(0);
    expect(reduced.durationMs).toBeLessThan(normal.durationMs);
    expect(normal.twinkle).toBe(true);
    expect(reduced.twinkle).toBe(false);
  });
});
