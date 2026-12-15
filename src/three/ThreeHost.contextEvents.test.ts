import { EventEmitter } from 'node:events';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getThreeHost, type GameLike } from './ThreeHost';
import { MemoryRenderer, TestView } from './testing/memoryRenderer';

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
