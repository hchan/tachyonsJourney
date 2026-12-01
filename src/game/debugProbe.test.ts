import { EventEmitter } from 'node:events';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getThreeHost, peekThreeHost, type CanvasLike, type HostView } from '../three/ThreeHost';
import { installProbe, type ProbeDoc, type ProbeGame, type TjProbe } from './debugProbe';

type ProbeWindow = { __tjProbe?: TjProbe };

const rect = { left: 1, top: 2, width: 640, height: 360 };
const canvas = { width: 1280, height: 720, getBoundingClientRect: () => rect };

function makeGame(): ProbeGame & { events: EventEmitter; scale: EventEmitter } {
  return {
    events: new EventEmitter(),
    scale: new EventEmitter(),
    canvas,
    scene: {
      getScenes: () => [
        {
          sys: {
            settings: { key: 'Title' },
            isActive: () => true,
            isPaused: () => false,
            isVisible: () => true,
          },
        },
      ],
    },
  };
}

const doc = (n: number): ProbeDoc => ({
  querySelectorAll: () => Array.from({ length: n }, () => canvas),
});

const view: HostView = {
  attach: () => undefined,
  detach: () => undefined,
  measure: () => rect,
  devicePixelRatio: () => 1,
};

function renderer() {
  const domElement: CanvasLike = {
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
  return {
    domElement,
    info: { memory: { geometries: 3, textures: 4 } },
    setPixelRatio: () => undefined,
    setSize: () => undefined,
    render: () => undefined,
    dispose: () => undefined,
  };
}

describe('debug probe', () => {
  it('is a no-op without the flag', () => {
    const win: ProbeWindow = {};
    expect(installProbe({ enabled: false, win, doc: doc(0), game: makeGame() })).toBeNull();
    expect(win.__tjProbe).toBeUndefined();
  });

  it('installs with the flag and reports scenes, boxes and contexts', () => {
    const win: ProbeWindow = {};
    installProbe({ enabled: true, win, doc: doc(1), game: makeGame() });
    const p = win.__tjProbe!;
    expect(p.scenes()).toEqual([{ key: 'Title', active: true, paused: false, visible: true }]);
    expect(p.boxes().phaser).toEqual({ css: rect, buffer: { width: 1280, height: 720 } });
    expect(p.boxes().three?.buffer.width).toBe(1280);
    expect(p.contexts()).toBe(1);
  });

  it('peekThreeHost never creates a host; memory() is null until one exists', async () => {
    const game = makeGame();
    const win: ProbeWindow = {};
    installProbe({ enabled: true, win, doc: doc(0), game });
    expect(peekThreeHost(game)).toBeNull();
    expect(win.__tjProbe!.memory()).toBeNull();
    expect(win.__tjProbe!.boxes().three).toBeNull();
    // Peeking did not create a host: a later get loads three exactly once.
    let loads = 0;
    const host = await getThreeHost(game, {
      view,
      loadThree: async () => (loads++, THREE),
      createRenderer: renderer,
    });
    expect(loads).toBe(1);
    expect(peekThreeHost(game)).toBe(host);
    expect(win.__tjProbe!.memory()).toEqual({ geometries: 3, textures: 4 });
    host.destroy();
    expect(peekThreeHost(game)).toBeNull();
    expect(win.__tjProbe!.memory()).toBeNull();
  });
});
