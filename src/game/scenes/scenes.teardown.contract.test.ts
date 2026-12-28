import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FactCard } from '../../story/types';
import { SceneEvents } from '../testing/fakeSceneManager';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));

/** Shared fake DOM: scenes and the mocked UI pieces all build elements through it. */
const env = vi.hoisted(() => ({
  makeEl: undefined as unknown as () => unknown,
  uiRoot: undefined as unknown,
}));

vi.mock('../ui/uiRoot', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../ui/uiRoot')>()),
  uiRootFor: () => ({ el: env.uiRoot }),
  findUiRoot: () => env.uiRoot,
}));

/** Mocked UI pieces add one child to their parent and take it away on destroy, as the real ones do. */
interface Appendable {
  append(c: unknown): void;
}
function mountedChild(parent: unknown): { destroy(): void } {
  const el = env.makeEl() as { remove(): void };
  (parent as Appendable).append(el);
  return { destroy: () => el.remove() };
}
vi.mock('../ui/DialogueBox', () => ({
  DialogueBox: class {
    private readonly m: { destroy(): void };
    constructor(parent: unknown) {
      this.m = mountedChild(parent);
    }
    show(): void {}
    setReducedMotion(): void {}
    destroy(): void {
      this.m.destroy();
    }
  },
}));
vi.mock('../ui/ChapterOpeningCard', () => ({
  ChapterOpeningCard: class {
    private readonly m: { destroy(): void };
    constructor(parent: unknown) {
      this.m = mountedChild(parent);
    }
    setCalendar(): void {}
    destroy(): void {
      this.m.destroy();
    }
  },
}));
vi.mock('../ui/FactCardView', () => ({
  FactCardView: class {
    private readonly m: { destroy(): void };
    constructor(parent: unknown) {
      this.m = mountedChild(parent);
    }
    destroy(): void {
      this.m.destroy();
    }
  },
}));
vi.mock('../ui/ChapterRecapCard', () => ({
  ChapterRecapCard: class {
    private readonly m: { destroy(): void };
    constructor(parent: unknown) {
      this.m = mountedChild(parent);
    }
    destroy(): void {
      this.m.destroy();
    }
  },
}));
vi.mock('../ui/EndingChoicePanel', () => ({
  EndingChoicePanel: class {
    private readonly m: { destroy(): void };
    constructor(parent: unknown) {
      this.m = mountedChild(parent);
    }
    destroy(): void {
      this.m.destroy();
    }
  },
}));
vi.mock('../ui/EndingsFoundList', () => ({
  EndingsFoundList: class {
    private readonly m: { destroy(): void };
    constructor(parent: unknown) {
      this.m = mountedChild(parent);
    }
    destroy(): void {
      this.m.destroy();
    }
  },
}));

const { ResultScene } = await import('./ResultScene');
const { EndingChoiceScene } = await import('./EndingChoiceScene');
const { StoryScene } = await import('./StoryScene');
const { TitleScene } = await import('./TitleScene');
const { CHAPTERS } = await import('../../story/chapters');

class FakeEl {
  children: FakeEl[] = [];
  parent: FakeEl | null = null;
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  textContent = '';
  type = '';
  id = '';
  className = '';
  setAttribute(): void {}
  removeAttribute(): void {}
  append(...c: FakeEl[]): void {
    for (const n of c) this.appendChild(n);
  }
  appendChild(c: FakeEl): void {
    c.remove();
    c.parent = this;
    this.children.push(c);
  }
  replaceChildren(...c: FakeEl[]): void {
    this.children = [];
    this.append(...c);
  }
  remove(): void {
    this.parent?.children.splice(this.parent.children.indexOf(this), 1);
    this.parent = null;
  }
  contains(): boolean {
    return false;
  }
  addEventListener(): void {}
  removeEventListener(): void {}
  focus(): void {}
}

/** Everything the contract counts. Each number must come back to its value before create. */
interface Counts {
  shutdownListeners: number;
  destroyListeners: number;
  registryReducedMotionListeners: number;
  timedEvents: number;
  tweens: number;
  documentKeyListeners: number;
  keyboardListeners: number;
  uiRootChildren: number;
  gameObjects: number;
}

interface SceneLike {
  init?(data?: unknown): void;
  create(data?: unknown): void;
}

/** A live scene fixture: the fakes a Phaser scene gets, each able to report a count. */
function makeEnv() {
  const root = new FakeEl();
  const body = new FakeEl();
  env.makeEl = () => new FakeEl();
  env.uiRoot = root;
  vi.stubGlobal('document', {
    createElement: (t: string) => (t === 'canvas' ? { getContext: () => null } : new FakeEl()),
    body,
    activeElement: null,
    querySelector: () => null,
  });
  vi.stubGlobal('window', {
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    localStorage: { getItem: () => null },
  });

  // Track document key listeners by identity so add/remove pairs cancel out.
  const docListeners: Array<{ type: string; fn: unknown }> = [];
  const doc = (globalThis as unknown as { document: Record<string, unknown> }).document;
  doc['addEventListener'] = (type: string, fn: unknown) => {
    docListeners.push({ type, fn });
  };
  doc['removeEventListener'] = (type: string, fn: unknown) => {
    const i = docListeners.findIndex((l) => l.type === type && l.fn === fn);
    if (i >= 0) docListeners.splice(i, 1);
  };

  const events = new SceneEvents();
  const registryEvents = new SceneEvents();
  const timers = new Set<object>();
  const tweens = new Set<{ targets?: unknown; remove(): unknown }>();
  const objects = new Set<object>();
  const keyboard = new Map<string, Set<unknown>>();
  const object = (): object => {
    const o = {
      destroy: () => objects.delete(o),
      setAlpha: () => o,
      fillStyle: () => o,
      fillCircle: () => o,
    };
    objects.add(o);
    return o;
  };

  const scene = {
    game: {
      canvas: { parentElement: body, getBoundingClientRect: () => ({}) },
      scale: new SceneEvents(),
      events: new SceneEvents(),
    },
    events,
    registry: { get: () => undefined, events: registryEvents },
    time: {
      delayedCall: () => {
        const t = { remove: () => timers.delete(t) };
        timers.add(t);
        return t;
      },
    },
    tweens: {
      add: (cfg: { targets?: unknown }) => {
        const t = { ...cfg, remove: () => tweens.delete(t) };
        tweens.add(t);
        return t;
      },
      addCounter: () => {
        const t = { remove: () => tweens.delete(t) };
        tweens.add(t);
        return t;
      },
      killAll: () => tweens.clear(),
      killTweensOf: (targets: unknown) => {
        for (const t of [...tweens]) if (t.targets === targets) tweens.delete(t);
      },
    },
    input: {
      keyboard: {
        on: (k: string, f: unknown) => {
          const s = keyboard.get(k) ?? new Set();
          s.add(f);
          keyboard.set(k, s);
        },
        off: (k: string, f: unknown) => keyboard.get(k)?.delete(f),
      },
    },
    scale: { width: 100, height: 100 },
    cameras: { main: { setBackgroundColor() {} } },
    add: { circle: object, graphics: object },
  };

  const counts = (): Counts => ({
    shutdownListeners: events.listenerCount('shutdown'),
    destroyListeners: events.listenerCount('destroy'),
    registryReducedMotionListeners: registryEvents.listenerCount('changedata-reducedMotion'),
    timedEvents: timers.size,
    tweens: tweens.size,
    documentKeyListeners: docListeners.filter((l) => l.type.startsWith('key')).length,
    keyboardListeners: [...keyboard.values()].reduce((n, s) => n + s.size, 0),
    uiRootChildren: root.children.length,
    gameObjects: objects.size,
  });
  return { scene, counts, events };
}

/** Lets dynamic imports and awaited mounts settle (they need real macrotasks). */
const settle = async (): Promise<void> => {
  await new Promise((r) => setTimeout(r, 50));
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

/**
 * Creates the scene three times (a restart, shutdown then create, twice), then shuts it
 * down. Returns the counts before the first create and after the final shutdown.
 */
async function runContract(build: () => SceneLike, data: unknown) {
  const { scene: fakes, counts, events } = makeEnv();
  const scene = build();
  Object.assign(scene, fakes);
  const before = counts();
  for (let run = 0; run < 3; run++) {
    scene.init?.(data);
    scene.create(data);
    await settle();
    events.emit('shutdown');
    await settle();
  }
  return { before, after: counts() };
}

const fact = (id: string): FactCard => ({ id, title: id, body: 'x', tag: 'established' });
const factChapter = {
  id: 'ch-test',
  title: 'T',
  status: 'ready',
  facts: [fact('a'), fact('b')],
  steps: [{ kind: 'facts', factIds: ['a', 'b'] }],
};
const story = CHAPTERS[0]!;
const storyStepIndex = story.steps?.findIndex((s) => s.kind === 'story') ?? -1;

interface Case {
  readonly name: string;
  readonly build: () => SceneLike;
  readonly data: unknown;
}
const CASES: readonly Case[] = [
  {
    name: 'ResultScene (cards and recap)',
    build: () => new ResultScene() as unknown as SceneLike,
    data: {
      chapter: factChapter,
      step: factChapter.steps[0],
      stepIndex: 0,
      onDone: () => undefined,
    },
  },
  {
    name: 'EndingChoiceScene',
    build: () => new EndingChoiceScene() as unknown as SceneLike,
    data: { onDone: () => undefined, onEnding: () => undefined, found: [], reducedMotion: false },
  },
  {
    name: 'StoryScene (opening card)',
    build: () => new StoryScene() as unknown as SceneLike,
    data: {
      chapter: story,
      step: story.steps?.[storyStepIndex],
      stepIndex: storyStepIndex,
      onDone: () => undefined,
    },
  },
  {
    name: 'StoryScene (plain beat)',
    build: () => new StoryScene() as unknown as SceneLike,
    data: {
      chapter: story,
      step: story.steps?.[storyStepIndex],
      stepIndex: 9999,
      onDone: () => undefined,
    },
  },
  {
    name: 'TitleScene (notice and reopen timers)',
    build: () => new TitleScene() as unknown as SceneLike,
    data: { notice: 'ending-unavailable', reopen: 'explore' },
  },
];

/** A scene that leaks one delayed call per create: the harness must catch it. */
class LeakyScene {
  time!: { delayedCall(ms: number, cb: () => void): unknown };
  create(): void {
    this.time.delayedCall(1000, () => undefined);
  }
}

afterEach(() => vi.unstubAllGlobals());

describe('step scene teardown contract', () => {
  it('has a story step to exercise', () => {
    expect(storyStepIndex).toBeGreaterThanOrEqual(0);
  });

  for (const c of CASES) {
    it(`${c.name}: counts return to their pre-create values`, async () => {
      const { before, after } = await runContract(c.build, c.data);
      expect(after).toEqual(before);
    });
  }

  it('self-check: a scene that leaks one delayedCall fails the contract', async () => {
    const { before, after } = await runContract(
      () => new LeakyScene() as unknown as SceneLike,
      undefined,
    );
    expect(before.timedEvents).toBe(0);
    expect(after.timedEvents).toBe(3);
    expect(after).not.toEqual(before);
  });

  it('self-check: a scene that leaves its shutdown listener fails the contract', async () => {
    class Stuck {
      events!: { on(e: string, fn: () => void): unknown };
      create(): void {
        this.events.on('shutdown', () => undefined);
      }
    }
    const { before, after } = await runContract(() => new Stuck() as unknown as SceneLike, undefined);
    expect(after.shutdownListeners).toBe(3);
    expect(after).not.toEqual(before);
  });
});
