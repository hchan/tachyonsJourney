import { EventEmitter } from 'node:events';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  GameEvent,
  getThreeHost,
  peekThreeHost,
  type CanvasLike,
  type GameLike,
  type HostView,
  type Rect,
  type RendererLike,
} from './ThreeHost';
import { ThreeStage, type ThreeModule } from './ThreeStage';

// Edge cases that pin ThreeHost's current guards. Fakes are local: the shared MemoryRenderer
// does not record setSize or render calls, which these tests need.

class CountingRenderer implements RendererLike {
  readonly domElement: CanvasLike = {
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
  setSizeCalls = 0;
  renderCalls = 0;
  setPixelRatio(): void {}
  setSize(): void {
    this.setSizeCalls++;
  }
  render(): void {
    this.renderCalls++;
  }
  dispose(): void {}
}

class MovableView implements HostView {
  rect: Rect = { left: 0, top: 0, width: 1280, height: 720 };
  attach(): void {}
  detach(): void {}
  measure(): Rect {
    return this.rect;
  }
  devicePixelRatio(): number {
    return 1;
  }
}

class CountingStage extends ThreeStage {
  readonly camera: THREE.Camera;
  disposeCalls = 0;
  constructor(three: ThreeModule) {
    super(three);
    this.camera = new three.PerspectiveCamera();
  }
  override dispose(): void {
    this.disposeCalls++;
    super.dispose();
  }
}

function makeGame(): GameLike & { events: EventEmitter; scale: EventEmitter } {
  return {
    events: new EventEmitter(),
    scale: new EventEmitter(),
    canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }) },
  };
}

async function setup() {
  const game = makeGame();
  const view = new MovableView();
  const renderer = new CountingRenderer();
  const host = await getThreeHost(game, {
    view,
    loadThree: async () => THREE,
    createRenderer: () => renderer,
  });
  return { game, view, renderer, host };
}

describe('ThreeHost edge cases', () => {
  it('peekThreeHost is null before three has loaded and after destroy()', async () => {
    const game = makeGame();
    const view = new MovableView();
    const renderer = new CountingRenderer();
    const pending = getThreeHost(game, {
      view,
      loadThree: async () => THREE,
      createRenderer: () => renderer,
    });
    expect(peekThreeHost(game)).toBeNull();
    const host = await pending;
    expect(peekThreeHost(game)).toBe(host);
    host.destroy();
    expect(peekThreeHost(game)).toBeNull();
  });

  it('sync() does nothing for a zero-size rect', async () => {
    const { view, renderer, host } = await setup();
    const before = renderer.setSizeCalls;
    view.rect = { left: 0, top: 0, width: 0, height: 720 };
    host.sync();
    view.rect = { left: 0, top: 0, width: 640, height: 0 };
    host.sync();
    expect(renderer.setSizeCalls).toBe(before);
    expect(host.cssSize).toEqual({ width: 1280, height: 720 });
  });

  it('sync() does nothing after destroy()', async () => {
    const { view, renderer, host } = await setup();
    host.destroy();
    const before = renderer.setSizeCalls;
    view.rect = { left: 5, top: 5, width: 800, height: 450 };
    host.sync();
    expect(renderer.setSizeCalls).toBe(before);
  });

  it('sync() twice with the same rect calls setSize once', async () => {
    const { view, renderer, host } = await setup();
    // The constructor already synced the initial rect.
    expect(renderer.setSizeCalls).toBe(1);
    host.sync();
    expect(renderer.setSizeCalls).toBe(1);
    view.rect = { left: 0, top: 0, width: 900, height: 506 };
    host.sync();
    host.sync();
    expect(renderer.setSizeCalls).toBe(2);
  });

  it('unmount(otherStage) disposes that stage but leaves the shown canvas visible', async () => {
    const { renderer, host } = await setup();
    const shown = new CountingStage(THREE);
    const other = new CountingStage(THREE);
    host.mount(shown);
    expect(renderer.domElement.style.visibility).toBe('visible');
    host.unmount(other);
    expect(other.disposeCalls).toBe(1);
    expect(shown.disposeCalls).toBe(0);
    expect(host.activeStage).toBe(shown);
    expect(renderer.domElement.style.visibility).toBe('visible');
  });

  it('mounting the same stage twice disposes nothing', async () => {
    const { renderer, host } = await setup();
    const stage = new CountingStage(THREE);
    host.mount(stage);
    host.mount(stage);
    expect(stage.disposeCalls).toBe(0);
    expect(stage.isDisposed).toBe(false);
    expect(host.activeStage).toBe(stage);
    expect(renderer.domElement.style.visibility).toBe('visible');
  });

  it('clearing an occlusion reason that was never set does not force a render', async () => {
    const { game, renderer, host } = await setup();
    host.mount(new CountingStage(THREE));
    game.events.emit(GameEvent.PostStep, 0, 16);
    expect(renderer.renderCalls).toBe(1);
    host.setOccluded('never-set', false);
    expect(host.isOccluded).toBe(false);
    // 1 ms later is well inside the 30 fps interval: only a forced-due frame would draw.
    game.events.emit(GameEvent.PostStep, 16, 1);
    expect(renderer.renderCalls).toBe(1);
  });
});
