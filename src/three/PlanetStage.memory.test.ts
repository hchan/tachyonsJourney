import { EventEmitter } from 'node:events';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GameEvent, SCENE_SHUTDOWN, getThreeHost, type GameLike } from './ThreeHost';
import { MemoryRenderer, TestView } from './testing/memoryRenderer';
import { PlanetStage } from './stages/PlanetStage';

async function setup() {
  const game: GameLike & { events: EventEmitter } = {
    events: new EventEmitter(),
    scale: new EventEmitter(),
    canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }) },
  };
  const renderer = new MemoryRenderer();
  const host = await getThreeHost(game, {
    view: new TestView(),
    loadThree: async () => THREE,
    createRenderer: () => renderer,
  });
  return { game, host, renderer };
}

describe('PlanetStage GPU memory', () => {
  it('returns geometries and textures to baseline when the scene shuts down', async () => {
    const { game, host, renderer } = await setup();
    const memory = renderer.info.memory;
    const baseline = { ...memory };
    const sceneEvents = new EventEmitter();

    const stage = new PlanetStage(THREE);
    host.mountForScene(sceneEvents, stage);
    game.events.emit(GameEvent.PostStep, 0, 16);
    expect(memory.geometries).toBeGreaterThan(baseline.geometries);
    expect(memory.textures).toBeGreaterThan(baseline.textures);
    expect(renderer.materials).toBeGreaterThan(0);

    sceneEvents.emit(SCENE_SHUTDOWN);
    expect(stage.isDisposed).toBe(true);
    expect(memory).toEqual(baseline);
    expect(renderer.materials).toBe(0);
    host.destroy();
  });

  it('stays at baseline over repeated enter and exit', async () => {
    const { game, host, renderer } = await setup();
    const baseline = { ...renderer.info.memory };
    for (let i = 0; i < 5; i++) {
      const sceneEvents = new EventEmitter();
      host.mountForScene(sceneEvents, new PlanetStage(THREE, { seed: i }));
      game.events.emit(GameEvent.PostStep, i * 100, 100);
      sceneEvents.emit(SCENE_SHUTDOWN);
      expect(renderer.info.memory).toEqual(baseline);
      expect(renderer.materials).toBe(0);
    }
    host.destroy();
  });
});
