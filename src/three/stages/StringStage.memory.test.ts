import { EventEmitter } from 'node:events';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GameEvent, SCENE_SHUTDOWN, getThreeHost, type GameLike } from '../ThreeHost';
import { MemoryRenderer, TestView } from '../testing/memoryRenderer';
import { StringStage } from './StringStage';

describe('StringStage GPU memory', () => {
  it('returns to baseline after each of five mounts, renders and shutdowns', async () => {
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
    const baseline = { ...renderer.info.memory };
    for (let i = 0; i < 5; i++) {
      const sceneEvents = new EventEmitter();
      const stage = new StringStage(THREE, { reducedMotion: i % 2 === 1 });
      host.mountForScene(sceneEvents, stage);
      stage.setState({ progress: i / 4, tugs: 1, msSinceTug: 150, reachedCount: i });
      game.events.emit(GameEvent.PostStep, i * 100, 100);
      expect(renderer.info.memory.geometries).toBeGreaterThan(baseline.geometries);
      expect(renderer.info.memory.textures).toBeGreaterThan(baseline.textures);
      expect(renderer.materials).toBeGreaterThan(0);

      sceneEvents.emit(SCENE_SHUTDOWN);
      expect(stage.isDisposed).toBe(true);
      expect(renderer.info.memory).toEqual(baseline);
      expect(renderer.materials).toBe(0);
    }
    host.destroy();
  });
});
