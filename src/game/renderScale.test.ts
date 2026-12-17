import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => {
  class Emitter {
    private map = new Map<string, Array<{ fn: (...a: unknown[]) => void; ctx: unknown; once: boolean }>>();
    on(e: string, fn: (...a: unknown[]) => void, ctx?: unknown) {
      this.add(e, fn, ctx, false);
      return this;
    }
    once(e: string, fn: (...a: unknown[]) => void, ctx?: unknown) {
      this.add(e, fn, ctx, true);
      return this;
    }
    off(e: string, fn: (...a: unknown[]) => void, ctx?: unknown) {
      this.map.set(e, (this.map.get(e) ?? []).filter((l) => !(l.fn === fn && l.ctx === ctx)));
      return this;
    }
    emit(e: string, ...a: unknown[]) {
      for (const l of [...(this.map.get(e) ?? [])]) {
        if (l.once) this.off(e, l.fn, l.ctx);
        l.fn.call(l.ctx, ...a);
      }
    }
    count(e: string) {
      return (this.map.get(e) ?? []).length;
    }
    private add(e: string, fn: (...a: unknown[]) => void, ctx: unknown, once: boolean) {
      if (!this.map.has(e)) this.map.set(e, []);
      this.map.get(e)!.push({ fn, ctx, once });
    }
  }
  class ScenePlugin {
    scene: unknown;
    systems: unknown;
    constructor(scene: { sys: unknown }) {
      this.scene = scene;
      this.systems = scene.sys;
    }
  }
  const P = {
    Plugins: { ScenePlugin },
    Scenes: { Events: { START: 'start', CREATE: 'create', SHUTDOWN: 'shutdown', DESTROY: 'destroy' } },
    Scale: { Events: { RESIZE: 'resize' } },
    Core: { Events: { DESTROY: 'destroy' } },
    __Emitter: Emitter,
  };
  return { default: P };
});

import Phaser from 'phaser';
import { RenderScalePlugin } from './renderScale';

interface Em {
  on(e: string, fn: (...a: unknown[]) => void, ctx?: unknown): Em;
  once(e: string, fn: (...a: unknown[]) => void, ctx?: unknown): Em;
  off(e: string, fn: (...a: unknown[]) => void, ctx?: unknown): Em;
  count(e: string): number;
  emit(e: string, ...a: unknown[]): void;
}
const Emitter = (Phaser as unknown as { __Emitter: new () => Em }).__Emitter;

function makeGame(canvasWidth: number, displayWidth = canvasWidth) {
  const gameSize = { width: 1280, height: 720 };
  const scale = Object.assign(new Emitter(), {
    gameSize,
    displaySize: { width: displayWidth },
    setGameSize: vi.fn((w: number, h: number) => {
      gameSize.width = w;
      gameSize.height = h;
      scale.emit('resize');
    }),
  });
  const active: unknown[] = [];
  const all: unknown[] = [];
  return {
    scale,
    events: new Emitter(),
    canvas: { getBoundingClientRect: () => ({ width: canvasWidth }) },
    scene: { getScenes: (activeOnly?: boolean) => (activeOnly ? active : all) },
    active,
    all,
  };
}

function makeScene(game: ReturnType<typeof makeGame>) {
  const events = new Emitter();
  const scene = {
    game,
    scale: game.scale,
    paused: false,
    sys: {
      events,
      game,
      isActive: () => game.active.includes(scene),
      isPaused: () => scene.paused,
      isSleeping: () => false,
    },
    cameras: { main: { zoom: 1, setZoom: vi.fn(), centerOn: vi.fn() } },
    start() {
      // Phaser rebuilds the cameras at zoom 1 before the START event reaches plugins.
      scene.cameras.main = { zoom: 1, setZoom: vi.fn(function (this: { zoom: number }, z: number) { this.zoom = z; }), centerOn: vi.fn() };
      game.active.push(scene);
      if (!game.all.includes(scene)) game.all.push(scene);
      events.emit('start');
      events.emit('create');
    },
    stop() {
      game.active.splice(game.active.indexOf(scene), 1);
      game.all.splice(game.all.indexOf(scene), 1);
      events.emit('shutdown');
    },
  };
  return { scene, events };
}

describe('RenderScalePlugin restarts', () => {
  beforeEach(() => {
    vi.stubGlobal('window', { devicePixelRatio: 2 });
  });

  it('reapplies zoom on every start and keeps listener counts flat', () => {
    const game = makeGame(1280);
    const { scene, events } = makeScene(game);
    new RenderScalePlugin(scene as never, {} as never, 'renderScale').boot();

    for (let i = 0; i < 3; i++) {
      scene.start();
      expect(scene.cameras.main.zoom).toBe(2);
      expect(events.count('start')).toBe(1);
      expect(events.count('create')).toBe(1);
      expect(game.scale.count('resize')).toBe(1);
      scene.stop();
      expect(events.count('start')).toBe(1);
    }
  });

  it('centres the main camera on the design middle after start', () => {
    const game = makeGame(1280);
    const { scene } = makeScene(game);
    new RenderScalePlugin(scene as never, {} as never, 'renderScale').boot();
    scene.start();
    expect(scene.cameras.main.centerOn).toHaveBeenLastCalledWith(640, 360);
  });

  it('falls back to the scale displaySize when the canvas rect has zero width', () => {
    const game = makeGame(0, 1280);
    const { scene } = makeScene(game);
    new RenderScalePlugin(scene as never, {} as never, 'renderScale').boot();
    scene.start();
    expect(scene.cameras.main.zoom).toBe(2);
  });

  it('uses one game-level resize listener for many scenes and zooms active ones', () => {
    const game = makeGame(1280);
    const a = makeScene(game);
    const b = makeScene(game);
    new RenderScalePlugin(a.scene as never, {} as never, 'renderScale').boot();
    new RenderScalePlugin(b.scene as never, {} as never, 'renderScale').boot();
    expect(game.scale.count('resize')).toBe(1);
    a.scene.start();
    (game.canvas as { getBoundingClientRect: () => { width: number } }).getBoundingClientRect = () => ({ width: 640 });
    game.scale.emit('resize');
    expect(a.scene.cameras.main.zoom).toBe(1);
    expect(game.scale.setGameSize).toHaveBeenCalled();
  });

  it('zooms a paused scene on resize so the camera is right after resume', () => {
    const game = makeGame(1280);
    const { scene } = makeScene(game);
    new RenderScalePlugin(scene as never, {} as never, 'renderScale').boot();
    scene.start();
    expect(scene.cameras.main.zoom).toBe(2);
    // Pause: the scene leaves the running list but stays registered.
    game.active.splice(game.active.indexOf(scene), 1);
    scene.paused = true;
    (game.canvas as { getBoundingClientRect: () => { width: number } }).getBoundingClientRect = () => ({ width: 640 });
    game.scale.emit('resize');
    // Resume: no further event is needed.
    scene.paused = false;
    game.active.push(scene);
    expect(scene.cameras.main.zoom).toBe(1);
  });

  it('removes scene listeners on destroy and the game listener on game destroy', () => {
    const game = makeGame(1280);
    const { scene, events } = makeScene(game);
    new RenderScalePlugin(scene as never, {} as never, 'renderScale').boot();
    events.emit('destroy');
    expect(events.count('start')).toBe(0);
    expect(events.count('create')).toBe(0);
    game.events.emit('destroy');
    expect(game.scale.count('resize')).toBe(0);
  });
});
