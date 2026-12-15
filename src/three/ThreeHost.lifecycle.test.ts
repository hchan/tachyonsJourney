import { EventEmitter } from 'node:events';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  domView,
  getThreeHost,
  type CanvasLike,
  type GameLike,
  type HostView,
  type Rect,
  type RendererLike,
} from './ThreeHost';
import { ThreeStage, type ThreeModule } from './ThreeStage';

class FakeRenderer implements RendererLike {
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
  setPixelRatio(): void {}
  setSize(): void {}
  render(): void {}
  dispose(): void {}
}

class FakeView implements HostView {
  rect: Rect = { left: 0, top: 0, width: 800, height: 450 };
  attach(): void {}
  detach(): void {}
  measure(): Rect {
    return this.rect;
  }
  devicePixelRatio(): number {
    return 1;
  }
}

class SpyStage extends ThreeStage {
  readonly camera: THREE.Camera;
  resizes: Array<[number, number]> = [];
  constructor(three: ThreeModule) {
    super(three);
    this.camera = new three.PerspectiveCamera(50, 1, 0.1, 10);
  }
  override resize(width: number, height: number): void {
    this.resizes.push([width, height]);
  }
}

function makeGame(): GameLike {
  return {
    events: new EventEmitter(),
    scale: new EventEmitter(),
    canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }) },
  };
}

async function makeHost(view = new FakeView()) {
  const game = makeGame();
  const host = await getThreeHost(game, {
    view,
    loadThree: async () => THREE,
    createRenderer: () => new FakeRenderer(),
  });
  return { game, host, view };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ThreeHost use after destroy', () => {
  it('mount throws once destroyed', async () => {
    const { host } = await makeHost();
    host.destroy();
    expect(() => host.mount(new SpyStage(THREE))).toThrow(/used after destroy/);
  });

  it('mountForScene throws once destroyed and registers no shutdown hook', async () => {
    const { host } = await makeHost();
    host.destroy();
    const events = new EventEmitter();
    expect(() => host.mountForScene(events, new SpyStage(THREE))).toThrow(/used after destroy/);
    expect(events.listenerCount('shutdown')).toBe(0);
  });

  it('mount disposes the stage it was given before throwing once destroyed', async () => {
    const { host } = await makeHost();
    host.destroy();
    const stage = new SpyStage(THREE);
    const dispose = vi.spyOn(stage, 'dispose');
    expect(() => host.mount(stage)).toThrow(/used after destroy/);
    expect(dispose).toHaveBeenCalledTimes(1);
  });

  it('mountForScene disposes the stage exactly once before throwing once destroyed', async () => {
    const { host } = await makeHost();
    host.destroy();
    const stage = new SpyStage(THREE);
    const dispose = vi.spyOn(stage, 'dispose');
    expect(() => host.mountForScene(new EventEmitter(), stage)).toThrow(/used after destroy/);
    expect(dispose).toHaveBeenCalledTimes(1);
  });
});

describe('domView without a layer', () => {
  it('throws naming the missing layer when #three-layer is absent', () => {
    vi.stubGlobal('document', { getElementById: () => null });
    expect(() => domView(makeGame())).toThrow(/#three-layer not found/);
  });

  it('names a custom layer id in the error', () => {
    vi.stubGlobal('document', { getElementById: () => null });
    expect(() => domView(makeGame(), 'other')).toThrow(/#other not found/);
  });
});

describe('ThreeHost mount sizing', () => {
  it('resizes the stage to the host current size on mount', async () => {
    const { host } = await makeHost();
    expect(host.cssSize).toEqual({ width: 800, height: 450 });
    const stage = new SpyStage(THREE);
    host.mount(stage);
    expect(stage.resizes).toEqual([[800, 450]]);
    host.destroy();
  });
});
