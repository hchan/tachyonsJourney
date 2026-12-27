/**
 * ThreeHost (ADR 0002): the one owner of the three.js `WebGLRenderer` and the back
 * canvas that sits behind the transparent Phaser canvas.
 *
 * - Lazy: `getThreeHost(game)` loads three with a dynamic import on first use, so three
 *   is its own chunk and chapters without 3D never download it.
 * - One per game: repeated calls return the same host, so there is one WebGL context.
 * - Phaser owns the loop. The host renders on Phaser's `poststep` game event; three never
 *   runs its own requestAnimationFrame. It pauses on the Page Visibility `hidden` event.
 * - The back canvas is sized and placed to match the Phaser canvas on every Phaser scale
 *   `resize` and `orientationchange`, with the pixel ratio from the Phaser render scale k (buffer 1280k wide), capped (default 2).
 * - On slow frames the back buffer is drawn smaller and CSS scales it up; software drawing
 *   also goes without antialiasing. The rules are in `./renderScale`.
 * - Only the host creates or disposes the renderer. Stages are disposed when the Phaser
 *   scene they were mounted for shuts down.
 *
 * Phaser is not imported here: the host talks to the game through small structural types,
 * which a real `Phaser.Game` satisfies and which plain emitters satisfy in Node tests.
 */
import type * as THREE from 'three';
import { computeRenderScale } from '../core/renderScale';
import { DESIGN_WIDTH } from '../core/design';
import {
  drawsInSoftware,
  restartMeasuring,
  sampleFrame,
  scaleOf,
  startScaling,
  type GraphicsAnswers,
  type ScaleState,
} from './renderScale';
import type { ThreeModule, ThreeStage } from './ThreeStage';

/** Phaser game event names used by the host (Phaser.Core.Events). */
export const GameEvent = {
  PostStep: 'poststep',
  Hidden: 'hidden',
  Visible: 'visible',
  Destroy: 'destroy',
} as const;

/** Phaser scale manager event names (Phaser.Scale.Events). */
export const ScaleEvent = {
  Resize: 'resize',
  OrientationChange: 'orientationchange',
} as const;

/** Phaser scene event name (Phaser.Scenes.Events.SHUTDOWN). */
export const SCENE_SHUTDOWN = 'shutdown';

// Listener arguments are `unknown`: Phaser's and Node's emitters both accept this shape.
type Listener = (...args: unknown[]) => void;

export interface EmitterLike {
  on(event: string, fn: Listener): unknown;
  off(event: string, fn: Listener): unknown;
}

export interface OnceEmitterLike extends EmitterLike {
  once(event: string, fn: Listener): unknown;
}

export interface Rect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** The part of `Phaser.Game` the host uses. */
export interface GameLike {
  readonly events: EmitterLike;
  readonly scale: EmitterLike;
  readonly canvas: { getBoundingClientRect(): Rect };
}

/** The part of the back canvas's style the host writes. */
export interface CanvasStyleLike {
  position: string;
  left: string;
  top: string;
  width: string;
  height: string;
  pointerEvents: string;
  visibility: string;
}

export interface CanvasLike {
  readonly style: CanvasStyleLike;
  /** Present on a real canvas; the host listens for WebGL context loss through it. */
  addEventListener?(type: string, listener: (event: { preventDefault(): void }) => void): void;
  removeEventListener?(type: string, listener: (event: { preventDefault(): void }) => void): void;
}

/** The part of `THREE.WebGLRenderer` the host uses. */
export interface RendererLike {
  readonly domElement: CanvasLike;
  readonly info: { readonly memory: { readonly geometries: number; readonly textures: number } };
  setPixelRatio(ratio: number): void;
  setSize(width: number, height: number, updateStyle?: boolean): void;
  render(scene: THREE.Object3D, camera: THREE.Camera): void;
  dispose(): void;
  /** Releases the GPU context (WebGLRenderer has it). */
  forceContextLoss?(): void;
  /** What the context was really given (WebGLRenderer has it). */
  getContextAttributes?(): { readonly antialias?: boolean } | null;
}

/** Where the back canvas lives and how big the Phaser canvas is. */
export interface HostView {
  attach(canvas: CanvasLike): void;
  detach(canvas: CanvasLike): void;
  /** The Phaser canvas rectangle in CSS px, relative to the back layer. */
  measure(): Rect;
  devicePixelRatio(): number;
}

export interface ThreeHostOptions {
  readonly view?: HostView;
  readonly loadThree?: () => Promise<ThreeModule>;
  readonly createRenderer?: (three: ThreeModule) => RendererLike;
  /** Cap on the device pixel ratio, to protect phone fill-rate. Default 2. */
  readonly maxPixelRatio?: number;
}

export const DEFAULT_MAX_PIXEL_RATIO = 2;

/**
 * Pixel ratio for the back canvas: min(1280k / width, maxPixelRatio), where k is the
 * Phaser render scale (`computeRenderScale`), so both canvases share one buffer size
 * (1280k x 720k). May be below 1 on very large displays, where k is budget-capped.
 */
export function pixelRatioFor(dpr: number, maxPixelRatio: number, width: number): number {
  const k = computeRenderScale({ displayWidth: width, dpr });
  return Math.min((DESIGN_WIDTH * k) / Math.max(width, 1), maxPixelRatio);
}
export const THREE_LAYER_ID = 'three-layer';
/** The 3D canvas renders at most 30 times a second; Phaser keeps its own rate. */
export const MAX_RENDER_FPS = 30;
const RENDER_INTERVAL_MS = 1000 / MAX_RENDER_FPS;

/** Browser view: the back canvas goes in `#three-layer`, aligned with Phaser's canvas. */
export function domView(game: GameLike, layerId: string = THREE_LAYER_ID): HostView {
  const layer = document.getElementById(layerId);
  if (!layer) throw new Error(`ThreeHost: #${layerId} not found in the page`);
  return {
    attach(canvas) {
      if (canvas instanceof HTMLCanvasElement) layer.appendChild(canvas);
    },
    detach(canvas) {
      if (canvas instanceof HTMLCanvasElement && canvas.parentNode === layer)
        layer.removeChild(canvas);
    },
    measure() {
      const g = game.canvas.getBoundingClientRect();
      const l = layer.getBoundingClientRect();
      return { left: g.left - l.left, top: g.top - l.top, width: g.width, height: g.height };
    },
    devicePixelRatio() {
      return window.devicePixelRatio || 1;
    },
  };
}

function throwawayContext(attributes?: WebGLContextAttributes): WebGL2RenderingContext | null {
  return document.createElement('canvas').getContext('webgl2', attributes);
}

/** Frees a throwaway context now: browsers cap how many may be alive. Never throws. */
function releaseContext(gl: WebGL2RenderingContext | null): void {
  try {
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    // nothing else frees it sooner
  }
}

/**
 * Asks throwaway contexts about the graphics, because antialiasing has to be chosen
 * before the real one exists. The context is released at once.
 */
function askGraphics(): GraphicsAnswers {
  const none = { strict: false, plain: false, name: '' };
  let gl: WebGL2RenderingContext | null = null;
  try {
    const strict = throwawayContext({ failIfMajorPerformanceCaveat: true });
    gl = strict ?? throwawayContext();
    if (!gl) return none;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    return { strict: strict !== null, plain: true, name };
  } catch {
    return none;
  } finally {
    releaseContext(gl);
  }
}

function defaultRenderer(three: ThreeModule): RendererLike {
  return new three.WebGLRenderer({
    alpha: true,
    antialias: !drawsInSoftware(askGraphics()),
    powerPreference: 'high-performance',
  });
}

export class ThreeHost {
  readonly three: ThreeModule;
  readonly renderer: RendererLike;

  private stage: ThreeStage | null = null;
  private paused = false;
  private readonly occluders = new Set<string>();
  /** Elapsed ms since the last render; `renderDue` makes the next frame draw at once. */
  private sinceRender = 0;
  private renderDue = true;
  private destroyed = false;
  private contextLost = false;
  private lastSizeKey = '';
  private size = { width: 0, height: 0 };
  private scaling: ScaleState;
  /** Phaser's time at the last timed frame, or null when the next one starts afresh. */
  private lastFrameTime: number | null = null;
  private readonly contextListeners = new Set<(lost: boolean) => void>();
  private readonly sceneHooks = new Map<ThreeStage, { events: OnceEmitterLike; fn: () => void }>();

  constructor(
    private readonly game: GameLike,
    three: ThreeModule,
    private readonly view: HostView,
    createRenderer: (three: ThreeModule) => RendererLike,
    private readonly maxPixelRatio: number,
  ) {
    this.three = three;
    this.renderer = createRenderer(three);
    this.scaling = startScaling(this.renderer.getContextAttributes?.()?.antialias ?? true);
    const style = this.renderer.domElement.style;
    style.position = 'absolute';
    style.pointerEvents = 'none';
    style.visibility = 'hidden';
    view.attach(this.renderer.domElement);
    this.renderer.domElement.addEventListener?.('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener?.('webglcontextrestored', this.onContextRestored);

    game.events.on(GameEvent.PostStep, this.onStep);
    game.events.on(GameEvent.Hidden, this.onHidden);
    game.events.on(GameEvent.Visible, this.onVisible);
    game.events.on(GameEvent.Destroy, this.onGameDestroy);
    game.scale.on(ScaleEvent.Resize, this.onResize);
    game.scale.on(ScaleEvent.OrientationChange, this.onResize);
    this.sync();
  }

  get activeStage(): ThreeStage | null {
    return this.stage;
  }

  get isPaused(): boolean {
    return this.paused;
  }

  get isOccluded(): boolean {
    return this.occluders.size > 0;
  }

  /**
   * While any reason is set (for example a DOM panel covers the game) the host does not
   * render and the last frame stays on screen. Rendering resumes when every reason is cleared.
   */
  setOccluded(reason: string, on: boolean): void {
    if (on) {
      this.occluders.add(reason);
      return;
    }
    if (this.occluders.delete(reason) && this.occluders.size === 0) {
      this.renderDue = true;
      this.restartFrameTiming();
    }
  }

  /** True between `webglcontextlost` and `webglcontextrestored`; nothing renders then. */
  get isContextLost(): boolean {
    return this.contextLost;
  }

  /**
   * Calls `fn(true)` when the WebGL context is lost and `fn(false)` when it is restored.
   * Returns an unsubscribe function. All listeners are dropped on `destroy()`.
   */
  onContextChange(fn: (lost: boolean) => void): () => void {
    this.contextListeners.add(fn);
    return () => {
      this.contextListeners.delete(fn);
    };
  }

  private notifyContext(lost: boolean): void {
    for (const fn of [...this.contextListeners]) {
      try {
        fn(lost);
      } catch {
        // one bad listener must not block the host's own state or the others
      }
    }
  }

  get isDestroyed(): boolean {
    return this.destroyed;
  }

  /** Current back-canvas size in CSS px. */
  get cssSize(): { readonly width: number; readonly height: number } {
    return this.size;
  }

  /** Shows `stage`, disposing any stage shown before it. */
  mount(stage: ThreeStage): void {
    if (this.destroyed) {
      // A scene finishing its load after teardown must not leak the stage it built.
      try {
        stage.dispose();
      } finally {
        this.assertAlive();
      }
    }
    if (this.stage === stage) return;
    if (this.stage) this.unmount(this.stage);
    this.stage = stage;
    this.renderDue = true;
    this.restartFrameTiming();
    stage.resize(this.size.width, this.size.height);
    if (!this.contextLost) this.renderer.domElement.style.visibility = 'visible';
  }

  /**
   * Shows `stage` for the life of a Phaser scene: on the scene's `shutdown` event the
   * stage is unmounted and disposed. Pass `scene.events`.
   */
  mountForScene(sceneEvents: OnceEmitterLike, stage: ThreeStage): void {
    this.mount(stage);
    const old = this.sceneHooks.get(stage);
    if (old) old.events.off(SCENE_SHUTDOWN, old.fn);
    const fn = (): void => {
      this.sceneHooks.delete(stage);
      this.unmount(stage);
    };
    this.sceneHooks.set(stage, { events: sceneEvents, fn });
    sceneEvents.once(SCENE_SHUTDOWN, fn);
  }

  /** Hides and disposes `stage`. Safe to call for a stage that is not shown. */
  unmount(stage: ThreeStage): void {
    const hook = this.sceneHooks.get(stage);
    if (hook) {
      hook.events.off(SCENE_SHUTDOWN, hook.fn);
      this.sceneHooks.delete(stage);
    }
    if (this.stage === stage) {
      this.stage = null;
      this.renderer.domElement.style.visibility = 'hidden';
    }
    stage.dispose();
  }

  /** Matches the back canvas to the Phaser canvas: position, CSS size and pixel ratio. */
  sync(): void {
    if (this.destroyed) return;
    const rect = this.view.measure();
    if (rect.width <= 0 || rect.height <= 0) return;
    const ratio =
      pixelRatioFor(this.view.devicePixelRatio(), this.maxPixelRatio, rect.width) *
      scaleOf(this.scaling);
    const key = `${rect.left}|${rect.top}|${rect.width}|${rect.height}|${ratio}`;
    if (key === this.lastSizeKey) return;
    this.lastSizeKey = key;

    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(rect.width, rect.height, false);
    const style = this.renderer.domElement.style;
    style.left = `${rect.left}px`;
    style.top = `${rect.top}px`;
    style.width = `${rect.width}px`;
    style.height = `${rect.height}px`;
    this.size = { width: rect.width, height: rect.height };
    this.stage?.resize(rect.width, rect.height);
  }

  /** Removes every listener, disposes the shown stage and the renderer, frees the canvas. */
  destroy(): void {
    if (this.destroyed) return;
    const errors: unknown[] = [];
    const attempt = (fn: () => void): void => {
      try {
        fn();
      } catch (error) {
        errors.push(error);
      }
    };
    if (this.stage) {
      const shown = this.stage;
      attempt(() => this.unmount(shown));
    }
    for (const stage of [...this.sceneHooks.keys()]) attempt(() => this.unmount(stage));
    this.game.events.off(GameEvent.PostStep, this.onStep);
    this.game.events.off(GameEvent.Hidden, this.onHidden);
    this.game.events.off(GameEvent.Visible, this.onVisible);
    this.game.events.off(GameEvent.Destroy, this.onGameDestroy);
    this.game.scale.off(ScaleEvent.Resize, this.onResize);
    this.game.scale.off(ScaleEvent.OrientationChange, this.onResize);
    this.renderer.domElement.removeEventListener?.('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener?.('webglcontextrestored', this.onContextRestored);
    attempt(() => this.view.detach(this.renderer.domElement));
    attempt(() => this.renderer.forceContextLoss?.());
    attempt(() => this.renderer.dispose());
    this.destroyed = true;
    this.contextListeners.clear();
    hosts.delete(this.game);
    ready.delete(this.game);
    if (errors.length > 0) throw new AggregateError(errors, 'ThreeHost: destroy() had errors');
  }

  // Handlers are bound arrow fields (not context arguments) so any emitter works.
  /** Phaser's `poststep` passes `(time, delta)` in ms. */
  private readonly onStep = (time: unknown, delta: unknown): void => {
    const stage = this.stage;
    if (this.paused || this.contextLost || this.occluders.size > 0 || !stage) return;
    this.measureFrame(time);
    const dt = typeof delta === 'number' ? delta : 0;
    // Elapsed time drives the cap; motion uses the `time` argument, never a frame count.
    this.sinceRender += dt;
    if (!this.renderDue && this.sinceRender < RENDER_INTERVAL_MS) return;
    // After a forced-due frame start counting from zero, else keep the remainder.
    this.sinceRender = this.renderDue ? 0 : this.sinceRender % RENDER_INTERVAL_MS;
    this.renderDue = false;
    try {
      stage.update(typeof time === 'number' ? time : 0, dt);
      this.renderer.render(stage.scene, stage.camera);
    } catch {
      // The 3D backdrop is a bonus: drop the broken stage once, keep Phaser and the DOM running.
      // Silent for players; unmount hides the canvas and disposes the stage.
      try {
        this.unmount(stage);
      } catch {
        this.stage = null;
        this.renderer.domElement.style.visibility = 'hidden';
      }
    }
  };

  /**
   * Feeds the resolution rule. It uses Phaser's time, not its delta, which is smoothed. A
   * new step is applied before this frame draws: resizing clears the canvas.
   */
  private measureFrame(time: unknown): void {
    if (typeof time !== 'number') return;
    const previous = this.lastFrameTime;
    this.lastFrameTime = time;
    if (previous === null) return;
    const level = this.scaling.level;
    this.scaling = sampleFrame(this.scaling, time - previous);
    if (this.scaling.level === level) return;
    this.sync();
    this.renderDue = true;
  }

  private restartFrameTiming(): void {
    this.lastFrameTime = null;
    this.scaling = restartMeasuring(this.scaling);
  }

  /** preventDefault tells the browser we want `webglcontextrestored` to fire. */
  private readonly onContextLost = (event: { preventDefault(): void }): void => {
    event.preventDefault();
    this.contextLost = true;
    this.renderer.domElement.style.visibility = 'hidden';
    this.notifyContext(true);
  };

  /**
   * three re-initialises its GL state and re-uploads resources itself; we show and draw again.
   * This relies on three's own `webglcontextrestored` listener, registered in the
   * WebGLRenderer constructor before ours, running first: by the time this runs the
   * renderer is usable again. Do not draw from here; the next poststep does.
   */
  private readonly onContextRestored = (): void => {
    this.contextLost = false;
    this.renderDue = true;
    this.restartFrameTiming();
    if (this.stage) this.renderer.domElement.style.visibility = 'visible';
    this.notifyContext(false);
  };

  private readonly onHidden = (): void => {
    this.paused = true;
  };

  private readonly onVisible = (): void => {
    this.paused = false;
    this.renderDue = true;
    this.restartFrameTiming();
    this.sync();
  };

  private readonly onGameDestroy = (): void => {
    this.destroy();
  };

  private readonly onResize = (): void => {
    this.sync();
  };

  private assertAlive(): void {
    if (this.destroyed) throw new Error('ThreeHost: used after destroy()');
  }
}

const hosts = new WeakMap<GameLike, Promise<ThreeHost>>();
/** Hosts that finished loading, for the synchronous `peekThreeHost`. */
const ready = new WeakMap<GameLike, ThreeHost>();

/** The game's existing host, or null. Never creates one and never loads three. */
export function peekThreeHost(game: GameLike): ThreeHost | null {
  return ready.get(game) ?? null;
}

/**
 * Returns the game's one ThreeHost, creating it (and loading three) on first call.
 * Rejects if three cannot start, for example without WebGL2; the next call retries.
 */
export function getThreeHost(game: GameLike, options: ThreeHostOptions = {}): Promise<ThreeHost> {
  const existing = hosts.get(game);
  if (existing) return existing;
  const loadThree = options.loadThree ?? ((): Promise<ThreeModule> => import('three'));
  const created = loadThree().then(
    (three) =>
      new ThreeHost(
        game,
        three,
        options.view ?? domView(game),
        options.createRenderer ?? defaultRenderer,
        options.maxPixelRatio ?? DEFAULT_MAX_PIXEL_RATIO,
      ),
  );
  void created.then(
    (host) => {
      if (hosts.get(game) === created && !host.isDestroyed) ready.set(game, host);
    },
    () => undefined,
  );
  created.catch(() => {
    if (hosts.get(game) === created) hosts.delete(game);
  });
  hosts.set(game, created);
  return created;
}
