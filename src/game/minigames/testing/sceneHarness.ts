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
 *                           Reading either one first calls the scene's `keepGoing()`, if it has one,
 *                           so a held win is reported. Pass `holdWin: true` to look before that.
 *   h.cues                  sound cue ids emitted on game.events
 *   h.liveDomNodes()        nodes under document.body beyond those present before create()
 *                           (0 after shutdown = no leak, even for nodes added straight to body)
 *   h.windowListeners()     window listeners still registered (stage frame resize)
 *   h.panelButton(label)    a button in the DOM by its text, or undefined
 *   h.click(node)           runs the node's click listeners
 *   h.zones                every add.zone() result; they keep on/off listeners, so emit 'pointerdown' to tap
 *   h.timers / h.tweens     recorded scene.time.addEvent / scene.tweens.add calls, with .removed
 *   h.sceneListeners()      listeners left on scene.events
 *   h.press(key, repeats)   one browser-like key press ('Enter', ' ', 'ArrowLeft', 'm', '1'): a keydown,
 *                           then `repeats` auto-repeat keydowns (event.repeat true), then a keyup. Each
 *                           goes to the focused element and its parents, then to window keydown/keyup
 *                           listeners and the scene's Phaser `keydown-NAME` events. A focused button
 *                           clicks on every Enter keydown that was not preventDefault()ed and once on
 *                           Space keyup, as a browser does.
 *   h.listenedKeys()        keys of the scene's `keydown-*` registrations on input.keyboard, as press() takes them
 *   h.blur()                nothing focused (a press then targets the body)
 *   h.screenText()          every node's text under body, joined: what a reader would see
 *   h.domSnapshot()         the same plus each node's tag, attributes (aria-pressed...) and hidden flag
 *
 * Fakes cover scene.add.graphics/circle/zone/image, time (with .now), tweens (with killTweensOf),
 * document.createElementNS, FakeNode.replaceChildren/firstElementChild/querySelector(All)/removeAttribute/removeEventListener, tweens, input, input.keyboard and events. They record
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
  /** Names of events that have at least one listener. */
  eventNames(): string[] {
    return [...this.map.entries()].filter(([, l]) => l.length > 0).map(([n]) => n);
  }
  /** Listeners on one event when `name` is given, on every event otherwise. */
  listenerCount(name?: string): number {
    if (name !== undefined) return this.map.get(name)?.length ?? 0;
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

/** `tag`, `.class`, `[attr]`, `[attr="value"]` and `:not()` of one, alone or run together. */
function fits(n: FakeNode, compound: string): boolean {
  const parts: string[] = compound.match(/:not\([^)]*\)|\[[^\]]*\]|\.?[\w-]+/g) ?? [];
  if (parts.join('') !== compound) return false;
  return parts.every((part) => {
    if (part.startsWith(':not(')) return !fits(n, part.slice(5, -1));
    if (part.startsWith('.')) return n.className.split(/\s+/).includes(part.slice(1));
    const attr = /^\[([^\]=]+)(?:="([^"]*)")?\]$/.exec(part);
    if (!attr) return n.tag === part;
    const [, name = '', value] = attr;
    if (value !== undefined) return n.attrs[name] === value;
    return n.attrs[name] !== undefined || (name === 'hidden' && n.hidden);
  });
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
  get tagName(): string {
    return this.tag.toUpperCase();
  }
  constructor(
    readonly tag: string,
    private readonly doc: FakeDocument,
  ) {}
  setAttribute(name: string, value: string): void {
    this.attrs[name] = value;
  }
  removeAttribute(name: string): void {
    delete this.attrs[name];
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
  removeEventListener(type: string, fn: Listener): void {
    this.listeners[type] = (this.listeners[type] ?? []).filter((f) => f !== fn);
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
  /** Supports what `fits` does, a leading `:scope > ` and comma lists. */
  querySelectorAll(selector: string): FakeNode[] {
    const child = ':scope > ';
    const tests = selector.split(',').map((raw) => {
      const sel = raw.trim();
      if (!sel.startsWith(child)) return (n: FakeNode) => fits(n, sel);
      return (n: FakeNode) => n.parent === this && fits(n, sel.slice(child.length));
    });
    return this.all()
      .slice(1)
      .filter((n) => tests.some((t) => t(n)));
  }
  querySelector(selector: string): FakeNode | null {
    return this.querySelectorAll(selector)[0] ?? null;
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

/**
 * A fake `add.zone()` result: keeps its on/off listeners (so a test can emit 'pointerdown' at it)
 * and answers any other method with a chainable no-op, like the other fakes.
 */
export type FakeZone = FakeEmitter & { setInteractive(): FakeZone };

function fakeZone(): FakeZone {
  const emitter = new FakeEmitter();
  const noop = chainable();
  const proxy: unknown = new Proxy(emitter, {
    get: (t, key) => {
      if (key === 'setInteractive') return () => proxy;
      if (key in t) {
        const v = (t as unknown as Record<string | symbol, unknown>)[key];
        return typeof v === 'function' ? v.bind(t) : v;
      }
      return key === 'then' ? undefined : noop;
    },
  });
  return proxy as FakeZone;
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
  /** Every zone the scene made with add.zone(), in order; emit 'pointerdown' on one to tap it. */
  readonly zones: FakeZone[];
  readonly timers: RecordedTimer[];
  readonly tweens: RecordedTimer[];
  create(): void;
  /** Runs `init` again with the same data and no shutdown (a scene restarted in place). */
  reinit(): void;
  update(deltaMs: number): void;
  shutdown(): void;
  /** Opt-in: runs every live recorded timer callback once, ignoring its delay (update() never does). */
  fireAllTimers(): void;
  click(node: FakeNode | undefined): void;
  panelButton(label: string): FakeNode | undefined;
  /** One key press with `repeats` auto-repeat keydowns, see the file header. */
  press(key: string, repeats?: number): void;
  /** Keys (as `press()` takes them) of every `keydown-*` the scene has registered on input.keyboard. */
  listenedKeys(): string[];
  /** Clears focus, so a later press targets the body. */
  blur(): void;
  /** Text of every node under body, joined with newlines. */
  screenText(): string;
  /** Text, tag, attributes and hidden flag of every node under body, one line each. */
  domSnapshot(): string;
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
  /** Defines a global `HTMLButtonElement` that fake buttons are instances of (default off). */
  readonly browserButtons?: boolean;
  /** Reading `results` or `finishEvents` leaves a held win held (default off). */
  readonly holdWin?: boolean;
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
  const winByType = new Map<string, Set<Listener>>();
  const win = {
    addEventListener: (t: string, fn: Listener) => {
      winListeners.add(fn);
      winByType.set(t, (winByType.get(t) ?? new Set<Listener>()).add(fn));
    },
    removeEventListener: (t: string, fn: Listener) => {
      winListeners.delete(fn);
      winByType.get(t)?.delete(fn);
    },
  };
  const g = globalThis as Record<string, unknown>;
  const saved = {
    document: g.document,
    window: g.window,
    HTMLButtonElement: g.HTMLButtonElement,
  };
  g.document = doc;
  g.window = win;
  // Opt-in (`browserButtons`): `el instanceof HTMLButtonElement` then works on fake buttons, as in
  // a browser. Off by default so older tests keep seeing no HTMLButtonElement at all.
  const fakeButtonClass = data.browserButtons === true && saved.HTMLButtonElement === undefined;
  if (fakeButtonClass)
    g.HTMLButtonElement = {
      [Symbol.hasInstance]: (v: unknown) => v instanceof FakeNode && v.tag === 'button',
    };

  const results: MiniGameResult[] = [];
  const finishEvents: MiniGameResult[] = [];
  const cues: string[] = [];
  const zones: FakeZone[] = [];
  const timers: RecordedTimer[] = [];
  const tweens: RecordedTimer[] = [];
  const events = new FakeEmitter();
  const gameListeners = new Map<string, Listener[]>();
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
      events: {
        emit: (name: string, id: string) => {
          cues.push(id);
          for (const fn of [...(gameListeners.get(name) ?? [])]) fn(id);
        },
        on: (name: string, fn: Listener) => {
          gameListeners.set(name, [...(gameListeners.get(name) ?? []), fn]);
        },
        off: (name: string, fn: Listener) => {
          gameListeners.set(
            name,
            (gameListeners.get(name) ?? []).filter((f) => f !== fn),
          );
        },
        listenerCount: () => [...gameListeners.values()].reduce((n, l) => n + l.length, 0),
      },
    },
    events,
    registry: registryFor(data.registry ?? {}),
    add: {
      graphics: chainable,
      circle: chainable,
      zone: () => {
        const z = fakeZone();
        zones.push(z);
        return z;
      },
      image: chainable,
    },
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
      killTweensOf: (target: unknown) => {
        killedTweenTargets.push(target);
        for (const t of tweens) {
          const targets = (t.config as { targets?: unknown } | null)?.targets;
          const list = Array.isArray(targets) ? targets : [targets];
          if (list.includes(target)) t.removed = true;
        }
      },
    },
  });

  let clock = 0;
  let baseline = doc.body.all().length;
  const anyScene = scene as unknown as {
    init(d: unknown): void;
    create(): void;
    update?(time: number, delta: number): void;
  };

  const phaserName = (key: string): string => {
    const named: Record<string, string> = {
      Enter: 'ENTER',
      ' ': 'SPACE',
      ArrowUp: 'UP',
      ArrowDown: 'DOWN',
      ArrowLeft: 'LEFT',
      ArrowRight: 'RIGHT',
      Escape: 'ESC',
    };
    const digits = ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'];
    return named[key] ?? digits[Number(key)] ?? key.toUpperCase();
  };
  const dispatchKey = (type: 'keydown' | 'keyup', key: string, repeat: boolean): boolean => {
    const target = doc.activeElement ?? doc.body;
    const ev = {
      type,
      key,
      repeat,
      target,
      defaultPrevented: false,
      preventDefault() {
        ev.defaultPrevented = true;
      },
      stopPropagation() {},
    };
    for (let n: FakeNode | undefined = target; n; n = n.parent)
      for (const fn of n.listeners[type] ?? []) fn(ev);
    for (const fn of [...(winByType.get(type) ?? [])]) fn(ev);
    (scene as unknown as { input: { keyboard: FakeEmitter } }).input.keyboard.emit(
      `${type}-${phaserName(key)}`,
      ev,
    );
    return !ev.defaultPrevented;
  };

  const keyFromPhaser = (name: string): string => {
    const named: Record<string, string> = {
      ENTER: 'Enter',
      SPACE: ' ',
      UP: 'ArrowUp',
      DOWN: 'ArrowDown',
      LEFT: 'ArrowLeft',
      RIGHT: 'ArrowRight',
      ESC: 'Escape',
    };
    const digits = ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'];
    const d = digits.indexOf(name);
    return named[name] ?? (d >= 0 ? String(d) : name.toLowerCase());
  };

  // Stands in for the player's "Keep going" press. keepGoing() must do nothing when no win is held.
  const releaseWin = (): void => {
    if (data.holdWin !== true) (scene as unknown as { keepGoing?(): void }).keepGoing?.();
  };

  return {
    scene,
    get results() {
      releaseWin();
      return results;
    },
    get finishEvents() {
      releaseWin();
      return finishEvents;
    },
    cues,
    zones,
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
    fireAllTimers() {
      // Opt-in: update() never runs timers, and the delay is ignored. Runs each live recorded
      // timer's callback once, with its args and scope; one-shot timers are then removed.
      for (const t of [...timers]) {
        if (t.removed) continue;
        const c = t.config;
        const cfg = (Array.isArray(c) ? undefined : c) as
          | {
              callback?: unknown;
              loop?: boolean;
              args?: unknown[];
              callbackScope?: unknown;
            }
          | null
          | undefined;
        const fn = Array.isArray(c) ? c[1] : cfg?.callback;
        const args = (Array.isArray(c) ? c[2] : cfg?.args) as unknown[] | undefined;
        const scope = Array.isArray(c) ? c[3] : cfg?.callbackScope;
        if (Array.isArray(c) || cfg?.loop !== true) t.removed = true;
        if (typeof fn === 'function') fn.apply(scope, args ?? []);
      }
    },
    click(node) {
      for (const fn of node?.listeners.click ?? []) fn();
    },
    press(key, repeats = 0) {
      // The browser clicks the button that was focused when the key went down.
      const focused = doc.activeElement?.tag === 'button' ? doc.activeElement : undefined;
      const click = (): void => {
        for (const fn of focused?.listeners.click ?? []) fn();
      };
      for (let i = 0; i <= repeats; i++)
        if (dispatchKey('keydown', key, i > 0) && key === 'Enter') click();
      if (dispatchKey('keyup', key, false) && key === ' ') click();
    },
    listenedKeys() {
      const kb = (scene as unknown as { input: { keyboard: FakeEmitter } }).input.keyboard;
      return kb
        .eventNames()
        .filter((n) => n.startsWith('keydown-'))
        .map((n) => keyFromPhaser(n.slice('keydown-'.length)));
    },
    blur() {
      doc.activeElement = undefined;
    },
    screenText() {
      return doc.body
        .all()
        .map((n) => n.textContent)
        .filter((t) => t !== '')
        .join('\n');
    },
    domSnapshot() {
      return doc.body
        .all()
        .map((n) =>
          [
            n.tag,
            n.hidden ? 'hidden' : '',
            JSON.stringify(n.attrs),
            n.className,
            n.textContent,
          ].join('|'),
        )
        .join('\n');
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
      if (fakeButtonClass) delete g.HTMLButtonElement;
    },
  };
}
