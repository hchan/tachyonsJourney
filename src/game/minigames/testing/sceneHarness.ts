/**
 * Test harness for MiniGameScene subclasses (node environment, no Phaser, no real DOM).
 *
 * Usage in a test file:
 *
 *   vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());
 *   const { MiniGameScene } = await import('../MiniGameScene');
 *   const { createSceneHarness } = await import('../testing/sceneHarness');
 *   const h = createSceneHarness(MyGame, { init });   // installs fake document/window
 *   h.create();                                       // init(data) then create()
 *   h.reinit();                                       // init(data) again, no shutdown, no create
 *   h.update(16);                                     // update(timeMs, deltaMs); time advances
 *   h.click(h.panelButton('Try again'));                  // drive the DOM
 *   h.shutdown();                                     // emits 'shutdown'
 *   h.restore();                                      // ALWAYS call (afterEach): removes the globals
 *
 * Surface:
 *   h.scene                 the scene instance
 *   h.results               every MiniGameResult reported (via onFinish)
 *   h.finishEvents          the same results as seen on the scene 'minigame-finish' event
 *   h.cues                  sound cue ids emitted on game.events
 *   h.liveDomNodes()        nodes under document.body beyond those present before create()
 *                           (0 after shutdown = no leak, even for nodes added straight to body)
 *   h.windowListeners()     window listeners still registered (stage frame resize)
 *   h.panelButton(label)    a button in the DOM by its text, or undefined
 *   h.click(node)           runs the node's click listeners
 *   h.timers / h.tweens     recorded scene.time.addEvent / scene.tweens.add calls, with .removed
 *   h.sceneListeners()      listeners left on scene.events
 *
 * Fakes cover scene.add.graphics/circle/zone/image, time (with .now), tweens (with killTweensOf),
 * document.createElementNS, FakeNode.replaceChildren/firstElementChild/querySelectorAll, tweens, input, input.keyboard and events. They record
 * calls and accept any method (graphics is a chainable no-op), so a game under test needs no
 * Phaser. This file has no vitest import, so it stays a plain module.
 */
import type { MiniGameInit, MiniGameResult } from '../../../story/types';

/** Factory for `vi.mock('phaser', ...)`: just enough for MiniGameScene to load. */
export function phaserMock(): unknown {
  return {
    default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
  };
}

type Listener = (...args: unknown[]) => void;

/** Minimal Phaser-style emitter with listener counting. */
export class FakeEmitter {
  private readonly map = new Map<string, { fn: Listener; ctx: unknown; once: boolean }[]>();
  on(event: string, fn: Listener, ctx?: unknown): this {
    this.add(event, fn, ctx, false);
    return this;
  }
  once(event: string, fn: Listener, ctx?: unknown): this {
    this.add(event, fn, ctx, true);
    return this;
  }
  off(event: string, fn?: Listener, ctx?: unknown): this {
    const list = this.map.get(event) ?? [];
    // Phaser: no context removes every listener with that fn; a context narrows it.
    const hit = (l: { fn: Listener; ctx: unknown }): boolean =>
      l.fn === fn && (ctx === undefined || l.ctx === ctx);
    this.map.set(event, fn ? list.filter((l) => !hit(l)) : []);
    return this;
  }
  emit(event: string, ...args: unknown[]): boolean {
    const list = [...(this.map.get(event) ?? [])];
    for (const l of list) {
      if (l.once) {
        const cur = this.map.get(event) ?? [];
        this.map.set(
          event,
          cur.filter((e) => e !== l),
        );
      }
      l.fn.apply(l.ctx, args);
    }
    return list.length > 0;
  }
  listenerCount(): number {
    let n = 0;
    for (const l of this.map.values()) n += l.length;
    return n;
  }
  private add(event: string, fn: Listener, ctx: unknown, once: boolean): void {
    const list = this.map.get(event) ?? [];
    list.push({ fn, ctx, once });
    this.map.set(event, list);
  }
}

/** Tiny fake element tree: enough for attemptPanel and stageFrame. */
export class FakeNode {
  parent: FakeNode | undefined;
  readonly children: FakeNode[] = [];
  readonly style: Record<string, string> = {};
  readonly attrs: Record<string, string> = {};
  readonly listeners: Record<string, Listener[]> = {};
  className = '';
  textContent = '';
  hidden = false;
  type = '';
  constructor(
    readonly tag: string,
    private readonly doc: FakeDocument,
  ) {}
  setAttribute(name: string, value: string): void {
    this.attrs[name] = value;
  }
  append(...nodes: FakeNode[]): void {
    for (const n of nodes) {
      n.remove();
      n.parent = this;
      this.children.push(n);
    }
  }
  appendChild(n: FakeNode): FakeNode {
    this.append(n);
    return n;
  }
  remove(): void {
    if (!this.parent) return;
    this.parent.children.splice(this.parent.children.indexOf(this), 1);
    this.parent = undefined;
  }
  addEventListener(type: string, fn: Listener): void {
    (this.listeners[type] ??= []).push(fn);
  }
  focus(): void {
    this.doc.activeElement = this;
  }
  getBoundingClientRect(): { left: number; top: number; width: number; height: number } {
    return { left: 0, top: 0, width: 800, height: 600 };
  }
  replaceChildren(...nodes: FakeNode[]): void {
    for (const c of [...this.children]) c.remove();
    this.append(...nodes);
  }
  get firstElementChild(): FakeNode | null {
    return this.children[0] ?? null;
  }
  /** Supports `tag`, `.class`, `[attr]` and comma lists, which is all the games use. */
  querySelectorAll(selector: string): FakeNode[] {
    const tests = selector.split(',').map((raw) => {
      const sel = raw.trim();
      if (sel.startsWith('.'))
        return (n: FakeNode) => n.className.split(/\s+/).includes(sel.slice(1));
      const attr = /^\[([^\]=]+)\]$/.exec(sel);
      if (attr) return (n: FakeNode) => n.attrs[attr[1] as string] !== undefined;
      return (n: FakeNode) => n.tag === sel;
    });
    return this.all()
      .slice(1)
      .filter((n) => tests.some((t) => t(n)));
  }
  get parentElement(): FakeNode | null {
    return this.parent ?? null;
  }
  /** This node and all descendants. */
  all(): FakeNode[] {
    return [this, ...this.children.flatMap((c) => c.all())];
  }
}

export class FakeDocument {
  readonly body = new FakeNode('body', this);
  activeElement: FakeNode | undefined;
  createElement(tag: string): FakeNode {
    return new FakeNode(tag, this);
  }
  createElementNS(_ns: string, tag: string): FakeNode {
    return this.createElement(tag);
  }
}

export interface RecordedTimer {
  readonly config: unknown;
  removed: boolean;
  remove(): void;
  stop(): void;
}

function chainable(): unknown {
  const target = (): unknown => proxy;
  const proxy: unknown = new Proxy(target, {
    get: (_t, key) => (key === 'then' ? undefined : target),
  });
  return proxy;
}

export interface SceneHarness<S> {
  readonly scene: S;
  readonly results: MiniGameResult[];
  readonly finishEvents: MiniGameResult[];
  readonly cues: string[];
  readonly timers: RecordedTimer[];
  readonly tweens: RecordedTimer[];
  create(): void;
  /** Runs `init` again with the same data and no shutdown (a scene restarted in place). */
  reinit(): void;
  update(deltaMs: number): void;
  shutdown(): void;
  click(node: FakeNode | undefined): void;
  panelButton(label: string): FakeNode | undefined;
  liveDomNodes(): number;
  /** Targets passed to scene.tweens.killTweensOf. */
  readonly killedTweenTargets: unknown[];
  windowListeners(): number;
  sceneListeners(): number;
  restore(): void;
}

export interface HarnessData {
  readonly init: MiniGameInit;
  /** Values the fake `scene.registry` returns, e.g. `{ reducedMotion: true }`. */
  readonly registry?: Readonly<Record<string, unknown>>;
}

function registryFor(values: Readonly<Record<string, unknown>>): {
  get(key: string): unknown;
} {
  return { get: (key: string) => values[key] };
}

/** Builds a scene from `SceneClass`, injects the fakes and installs a fake document/window. */
export function createSceneHarness<S>(SceneClass: new () => S, data: HarnessData): SceneHarness<S> {
  const doc = new FakeDocument();
  const canvasParent = new FakeNode('div', doc);
  doc.body.append(canvasParent);
  const canvas = new FakeNode('canvas', doc);
  canvasParent.append(canvas);

  const winListeners = new Set<Listener>();
  const win = {
    addEventListener: (_t: string, fn: Listener) => winListeners.add(fn),
    removeEventListener: (_t: string, fn: Listener) => winListeners.delete(fn),
  };
  const g = globalThis as Record<string, unknown>;
  const saved = { document: g.document, window: g.window };
  g.document = doc;
  g.window = win;

  const results: MiniGameResult[] = [];
  const finishEvents: MiniGameResult[] = [];
  const cues: string[] = [];
  const timers: RecordedTimer[] = [];
  const tweens: RecordedTimer[] = [];
  const events = new FakeEmitter();
  events.on('minigame-finish', (r) => finishEvents.push(r as MiniGameResult));
  const record = (list: RecordedTimer[], config: unknown): RecordedTimer => {
    const entry: RecordedTimer = {
      config,
      removed: false,
      remove() {
        entry.removed = true;
      },
      stop() {
        entry.removed = true;
      },
    };
    list.push(entry);
    return entry;
  };

  const killedTweenTargets: unknown[] = [];
  const scene = new SceneClass();
  Object.assign(scene as object, {
    game: {
      canvas,
      scale: new FakeEmitter(),
      events: { emit: (_name: string, id: string) => cues.push(id) },
    },
    events,
    registry: registryFor(data.registry ?? {}),
    add: { graphics: chainable, circle: chainable, zone: chainable, image: chainable },
    input: Object.assign(new FakeEmitter(), { keyboard: new FakeEmitter() }),
    time: {
      now: 0,
      addEvent: (c: unknown) => record(timers, c),
      delayedCall: (...c: unknown[]) => record(timers, c),
      removeAllEvents: () => timers.forEach((t) => (t.removed = true)),
    },
    tweens: {
      add: (c: unknown) => record(tweens, c),
      killAll: () => tweens.forEach((t) => (t.removed = true)),
      killTweensOf: (target: unknown) => killedTweenTargets.push(target),
    },
  });

  let clock = 0;
  let baseline = doc.body.all().length;
  const anyScene = scene as unknown as {
    init(d: unknown): void;
    create(): void;
    update?(time: number, delta: number): void;
  };

  return {
    scene,
    results,
    finishEvents,
    cues,
    timers,
    tweens,
    killedTweenTargets,
    create() {
      baseline = doc.body.all().length;
      anyScene.init({ init: data.init, onFinish: (r: MiniGameResult) => results.push(r) });
      anyScene.create();
    },
    reinit() {
      anyScene.init({ init: data.init, onFinish: (r: MiniGameResult) => results.push(r) });
    },
    update(deltaMs) {
      clock += deltaMs;
      (scene as unknown as { time: { now: number } }).time.now = clock;
      anyScene.update?.(clock, deltaMs);
    },
    shutdown() {
      events.emit('shutdown');
    },
    click(node) {
      for (const fn of node?.listeners.click ?? []) fn();
    },
    panelButton(label) {
      return doc.body.all().find((n) => n.tag === 'button' && n.textContent === label);
    },
    // Everything under body, so a node leaked into document.body counts, minus the pre-create tree.
    liveDomNodes: () => doc.body.all().length - baseline,
    windowListeners: () => winListeners.size,
    sceneListeners: () => events.listenerCount(),
    restore() {
      g.document = saved.document;
      g.window = saved.window;
    },
  };
}
