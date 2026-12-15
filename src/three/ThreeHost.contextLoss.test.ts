import { EventEmitter } from 'node:events';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GameEvent, SCENE_SHUTDOWN, getThreeHost, type GameLike } from './ThreeHost';
import { MemoryRenderer, TestView } from './testing/memoryRenderer';
import { PlanetStage } from './stages/PlanetStage';

// MemoryRenderer has no canvas events or render counter, so this subclass adds both and
// keeps its memory bookkeeping.
type Listener = (event: { preventDefault(): void }) => void;

class LossRenderer extends MemoryRenderer {
  readonly listeners = new Map<string, Set<Listener>>();
  renders = 0;
  constructor() {
    super();
    Object.assign(this.domElement, {
      addEventListener: (type: string, fn: Listener) => {
        const set = this.listeners.get(type) ?? new Set<Listener>();
        set.add(fn);
        this.listeners.set(type, set);
      },
      removeEventListener: (type: string, fn: Listener) => {
        this.listeners.get(type)?.delete(fn);
      },
    });
  }
  override render(scene: THREE.Object3D): void {
    this.renders++;
    super.render(scene);
  }
  fire(type: string): void {
    for (const fn of [...(this.listeners.get(type) ?? [])]) fn({ preventDefault() {} });
  }
  listenerCount(): number {
    let n = 0;
    for (const set of this.listeners.values()) n += set.size;
    return n;
  }
}

async function setup() {
  const game: GameLike & { events: EventEmitter; scale: EventEmitter } = {
    events: new EventEmitter(),
    scale: new EventEmitter(),
    canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }) },
  };
  const renderer = new LossRenderer();
  const host = await getThreeHost(game, {
    view: new TestView(),
    loadThree: async () => THREE,
    createRenderer: () => renderer,
  });
  return { game, host, renderer };
}

describe('ThreeHost context loss with memory', () => {
  it('unmount during a loss then restore: baseline memory, canvas stays hidden', async () => {
    const { game, host, renderer } = await setup();
    const baseline = { ...renderer.info.memory };
    const sceneEvents = new EventEmitter();
    const stage = new PlanetStage(THREE);
    host.mountForScene(sceneEvents, stage);
    game.events.emit(GameEvent.PostStep, 0, 100);
    expect(renderer.info.memory.geometries).toBeGreaterThan(baseline.geometries);

    renderer.fire('webglcontextlost');
    sceneEvents.emit(SCENE_SHUTDOWN);
    expect(stage.isDisposed).toBe(true);
    expect(renderer.info.memory).toEqual(baseline);

    renderer.fire('webglcontextrestored');
    expect(host.isContextLost).toBe(false);
    expect(renderer.domElement.style.visibility).toBe('hidden');
    expect(renderer.info.memory).toEqual(baseline);
    host.destroy();
  });

  it('lost, Phaser hidden then visible: nothing renders until restored', async () => {
    const { game, host, renderer } = await setup();
    host.mount(new PlanetStage(THREE));
    game.events.emit(GameEvent.PostStep, 0, 100);
    expect(renderer.renders).toBe(1);

    renderer.fire('webglcontextlost');
    game.events.emit(GameEvent.Hidden);
    game.events.emit(GameEvent.Visible);
    game.events.emit(GameEvent.PostStep, 100, 100);
    game.events.emit(GameEvent.PostStep, 200, 100);
    expect(renderer.renders).toBe(1);
    expect(renderer.domElement.style.visibility).toBe('hidden');

    renderer.fire('webglcontextrestored');
    game.events.emit(GameEvent.PostStep, 300, 100);
    expect(renderer.renders).toBe(2);
    expect(renderer.domElement.style.visibility).toBe('visible');
    host.destroy();
  });

  it('destroy() during a loss removes listeners and returns memory to baseline', async () => {
    const { game, host, renderer } = await setup();
    const baseline = { ...renderer.info.memory };
    const stage = new PlanetStage(THREE);
    host.mount(stage);
    game.events.emit(GameEvent.PostStep, 0, 100);
    expect(renderer.listenerCount()).toBe(2);

    renderer.fire('webglcontextlost');
    host.destroy();
    expect(host.isDestroyed).toBe(true);
    expect(stage.isDisposed).toBe(true);
    expect(renderer.listenerCount()).toBe(0);
    expect(renderer.info.memory).toEqual(baseline);
    for (const emitter of [game.events, game.scale]) {
      expect(emitter.eventNames()).toHaveLength(0);
    }
  });
});
