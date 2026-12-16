import { EventEmitter } from 'node:events';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  GameEvent,
  getThreeHost,
  type CanvasLike,
  type GameLike,
  type HostView,
  type Rect,
  type RendererLike,
} from './ThreeHost';
import { ThreeStage, type ThreeModule } from './ThreeStage';

class Renderer implements RendererLike {
  readonly domElement: CanvasLike = {
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    style: {
      position: '',
      left: '',
      top: '',
      width: '',
      height: '',
      pointerEvents: '',
      visibility: '',
    },
  };
  readonly info = { memory: { geometries: 0, textures: 0 } };
  renders = 0;
  forceContextLoss(): void {}
  setPixelRatio(): void {}
  setSize(): void {}
  render(): void {
    this.renders++;
  }
  dispose(): void {}
}

class View implements HostView {
  attach(): void {}
  detach(): void {}
  measure(): Rect {
    return { left: 0, top: 0, width: 1280, height: 720 };
  }
  devicePixelRatio(): number {
    return 1;
  }
}

class ThrowingStage extends ThreeStage {
  readonly camera = new this.three.PerspectiveCamera(50, 1, 0.1, 10);
  updates = 0;
  disposals = 0;
  constructor(three: ThreeModule, private readonly r: Renderer) {
    super(three);
    this.r.info.memory.geometries++;
  }
  override update(): void {
    this.updates++;
    throw new Error('boom');
  }
  override dispose(): void {
    this.disposals++;
    this.r.info.memory.geometries--;
    super.dispose();
  }
}

describe('ThreeHost poststep errors', () => {
  it('drops a throwing stage once and keeps the frame loop alive', async () => {
    const events = new EventEmitter();
    const game: GameLike & { events: EventEmitter } = {
      events,
      scale: new EventEmitter(),
      canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }) },
    };
    const renderer = new Renderer();
    const host = await getThreeHost(game, {
      view: new View(),
      loadThree: async () => THREE,
      createRenderer: () => renderer,
    });
    const before = renderer.info.memory.geometries;
    const stage = new ThrowingStage(THREE, renderer);
    host.mount(stage);
    expect(renderer.domElement.style.visibility).toBe('visible');
    expect(() => events.emit(GameEvent.PostStep, 0, 100)).not.toThrow();
    expect(stage.updates).toBe(1);
    expect(stage.disposals).toBe(1);
    expect(renderer.domElement.style.visibility).toBe('hidden');
    expect(() => events.emit(GameEvent.PostStep, 100, 100)).not.toThrow();
    expect(stage.updates).toBe(1);
    expect(stage.disposals).toBe(1);
    expect(renderer.info.memory.geometries).toBe(before);
  });
});
