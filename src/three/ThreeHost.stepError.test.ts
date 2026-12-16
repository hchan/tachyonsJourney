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

/** Owns a real BoxGeometry through own(); the fake renderer counts it until it is disposed. */
class GeometryStage extends ThreeStage {
  readonly camera = new this.three.PerspectiveCamera(50, 1, 0.1, 10);
  disposals = 0;
  constructor(
    three: ThreeModule,
    r: Renderer,
    private readonly throwInUpdate: boolean,
    private readonly throwInDispose = false,
  ) {
    super(three);
    const geometry = this.own(new three.BoxGeometry(1, 1, 1));
    r.info.memory.geometries++;
    geometry.addEventListener('dispose', () => {
      r.info.memory.geometries--;
    });
    this.scene.add(new three.Mesh(geometry));
  }
  override update(): void {
    if (this.throwInUpdate) throw new Error('boom');
  }
  override dispose(): void {
    this.disposals++;
    super.dispose();
    if (this.throwInDispose) throw new Error('dispose boom');
  }
}

async function setup() {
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
  return { events, renderer, host };
}

describe('ThreeHost poststep errors', () => {
  it('returns renderer memory to baseline after dropping a stage that owns real geometry', async () => {
    const { events, renderer, host } = await setup();
    const before = renderer.info.memory.geometries;
    const stage = new GeometryStage(THREE, renderer, true);
    host.mount(stage);
    expect(renderer.info.memory.geometries).toBe(before + 1);
    events.emit(GameEvent.PostStep, 0, 100);
    expect(stage.isDisposed).toBe(true);
    expect(stage.ownedCount).toBe(0);
    expect(renderer.info.memory.geometries).toBe(before);
  });

  it('disposes once when the scene shuts down after the drop', async () => {
    const { events, renderer, host } = await setup();
    const sceneEvents = new EventEmitter();
    const stage = new GeometryStage(THREE, renderer, true);
    host.mountForScene(sceneEvents, stage);
    events.emit(GameEvent.PostStep, 0, 100);
    expect(stage.disposals).toBe(1);
    expect(sceneEvents.listenerCount('shutdown')).toBe(0);
    expect(() => sceneEvents.emit('shutdown')).not.toThrow();
    expect(stage.disposals).toBe(1);
    expect(host.activeStage).toBeNull();
  });

  it('renders a new stage mounted after a drop', async () => {
    const { events, renderer, host } = await setup();
    host.mount(new GeometryStage(THREE, renderer, true));
    events.emit(GameEvent.PostStep, 0, 100);
    expect(host.activeStage).toBeNull();
    const rendersBefore = renderer.renders;
    const next = new GeometryStage(THREE, renderer, false);
    host.mount(next);
    expect(host.activeStage).toBe(next);
    expect(renderer.domElement.style.visibility).toBe('visible');
    events.emit(GameEvent.PostStep, 100, 100);
    expect(renderer.renders).toBe(rendersBefore + 1);
    expect(next.isDisposed).toBe(false);
  });

  it('clears the stage and hides the canvas when dispose throws during the drop', async () => {
    const { events, renderer, host } = await setup();
    const stage = new GeometryStage(THREE, renderer, true, true);
    host.mount(stage);
    expect(() => events.emit(GameEvent.PostStep, 0, 100)).not.toThrow();
    expect(stage.disposals).toBe(1);
    expect(host.activeStage).toBeNull();
    expect(renderer.domElement.style.visibility).toBe('hidden');
    expect(() => events.emit(GameEvent.PostStep, 100, 100)).not.toThrow();
    expect(stage.disposals).toBe(1);
  });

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
