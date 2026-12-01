/**
 * QA probe (T-0222). Only loaded when `VITE_E2E === '1'` (main.ts gates the dynamic
 * import, so a normal build contains neither this file nor the `window` property).
 * It exposes read-only snapshots for the QA runner: no listeners, no timers, no network,
 * and it never creates a ThreeHost (that would shift the memory baseline).
 */
import { peekThreeHost, type GameLike, type Rect } from '../three/ThreeHost';

export interface ProbeScene {
  readonly key: string;
  readonly active: boolean;
  readonly paused: boolean;
  readonly visible: boolean;
}

export interface CanvasBox {
  readonly css: Rect;
  readonly buffer: { readonly width: number; readonly height: number };
}

export interface ProbeBoxes {
  readonly phaser: CanvasBox | null;
  readonly three: CanvasBox | null;
}

export interface ProbeMemory {
  readonly geometries: number;
  readonly textures: number;
}

export interface TjProbe {
  scenes(): ProbeScene[];
  memory(): ProbeMemory | null;
  boxes(): ProbeBoxes;
  contexts(): number;
}

interface SceneLike {
  readonly sys: {
    readonly settings: { readonly key: string };
    isActive(): boolean;
    isPaused(): boolean;
    isVisible(): boolean;
  };
}

interface CanvasElementLike {
  readonly width: number;
  readonly height: number;
  getBoundingClientRect(): Rect;
}

export interface ProbeGame extends GameLike {
  readonly canvas: CanvasElementLike;
  readonly scene: { getScenes(isActive?: boolean): SceneLike[] };
}

export interface ProbeDoc {
  querySelectorAll(selector: string): ArrayLike<CanvasElementLike>;
}

/** The window (or a stand-in); the probe is attached as `__tjProbe`. */
export type ProbeWindow = object;

export interface InstallOptions {
  /** `import.meta.env.VITE_E2E === '1'`; false makes this a no-op. */
  readonly enabled: boolean;
  readonly win: ProbeWindow;
  readonly doc: ProbeDoc;
  readonly game: ProbeGame;
}

function boxOf(c: CanvasElementLike): CanvasBox {
  const r = c.getBoundingClientRect();
  return {
    css: { left: r.left, top: r.top, width: r.width, height: r.height },
    buffer: { width: c.width, height: c.height },
  };
}

/** Sets `window.__tjProbe` when enabled. Returns the probe, or null when disabled. */
export function installProbe({ enabled, win, doc, game }: InstallOptions): TjProbe | null {
  if (!enabled) return null;
  const threeCanvases = (): ArrayLike<CanvasElementLike> =>
    doc.querySelectorAll('#three-layer canvas');
  const probe: TjProbe = {
    scenes: () =>
      game.scene.getScenes(false).map((s) => ({
        key: s.sys.settings.key,
        active: s.sys.isActive(),
        paused: s.sys.isPaused(),
        visible: s.sys.isVisible(),
      })),
    memory() {
      const host = peekThreeHost(game);
      if (!host || host.isDestroyed) return null;
      const { geometries, textures } = host.renderer.info.memory;
      return { geometries, textures };
    },
    boxes() {
      const three = threeCanvases()[0];
      return { phaser: boxOf(game.canvas), three: three ? boxOf(three) : null };
    },
    // One back canvas per WebGL context, so the canvas count is the context count.
    contexts: () => threeCanvases().length,
  };
  Object.assign(win, { __tjProbe: probe });
  return probe;
}
