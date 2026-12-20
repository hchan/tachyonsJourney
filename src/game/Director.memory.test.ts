import { EventEmitter } from 'node:events';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { newSave } from '../core/contracts';
import { writeSave, type StorageLike } from '../core/save';
import type { DirectorMiniGameData, StepSceneData } from './Director';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));

const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
vi.mock('./ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));
vi.mock('./ui/DialogueBox', () => ({
  DialogueBox: class {
    show(): void {}
    destroy(): void {}
    setReducedMotion(): void {}
  },
}));

const { Director } = await import('./Director');
const { StoryScene } = await import('./scenes/StoryScene');
const { SceneKey } = await import('./scenes/keys');
const { CHAPTERS } = await import('../story/chapters');
const { DEFAULT_ENDING } = await import('../story/types');
const { GameEvent, getThreeHost } = await import('../three/ThreeHost');
const { ChapterStage } = await import('../three/stages/ChapterStage');
const { ThreeStage } = await import('../three/ThreeStage');
const { STORY_REDUCED_MOTION_KEY } = await import('./scenes/StoryScene');
const { MemoryRenderer, TestView } = await import('../three/testing/memoryRenderer');
const { SceneEvents, fakeSceneManager } = await import('./testing/fakeSceneManager');
import type { GameLike } from '../three/ThreeHost';

class FakeEl {
  children: FakeEl[] = [];
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  textContent = '';
  type = '';
  setAttribute(): void {}
  replaceChildren(...c: FakeEl[]): void {
    this.children = c;
  }
  appendChild(c: FakeEl): void {
    this.children.push(c);
  }
  addEventListener(): void {}
  removeEventListener(): void {}
  remove(): void {}
  append(c: FakeEl): void {
    this.children.push(c);
  }
  focus(): void {}
}

function memoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

async function setup() {
  vi.stubGlobal('document', {
    createElement: (t: string) => (t === 'canvas' ? { getContext: () => ({}) } : new FakeEl()),
    body: new FakeEl(),
    activeElement: null,
    querySelector: () => null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
  const gameEvents = new EventEmitter();
  const game = {
    events: gameEvents,
    scale: new EventEmitter(),
    canvas: {
      parentElement: new FakeEl(),
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }),
    },
  };
  const renderer = new MemoryRenderer();
  const host = await getThreeHost(game as unknown as GameLike, {
    view: new TestView(),
    loadThree: async () => THREE,
    createRenderer: () => renderer,
  });
  return { game, gameEvents, renderer, host };
}

/** A mini-game's 3D content: one mesh, owned, so a stage left undisposed shows in GPU memory. */
class MiniGameStage extends ThreeStage {
  readonly camera: THREE.PerspectiveCamera;
  constructor() {
    super(THREE);
    this.camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 50);
    this.camera.position.set(0, 0, 5);
    const geometry = this.own(new THREE.BoxGeometry(1, 1, 1));
    const material = this.own(new THREE.MeshBasicMaterial());
    this.scene.add(new THREE.Mesh(geometry, material));
  }
}

interface PlayOptions {
  /** False simulates a scene runner whose stop never emits `shutdown`. */
  readonly emitShutdown?: boolean;
}

/**
 * Every stage a rig mounted. CastOrb keeps one ref-counted sphere geometry at module level, so a
 * stage a mutation test leaves undisposed keeps it alive for every later rig; afterEach disposes
 * them all (dispose is idempotent) so each test starts from a clean module.
 */
const mountedStages: InstanceType<typeof ThreeStage>[] = [];

/** The shared harness: fake scene runner, memory renderer and ThreeHost, plus what the leak check reads. */
async function makeRig(emitShutdown?: boolean) {
  const { game, gameEvents, renderer, host } = await setup();
  const mountForScene = host.mountForScene.bind(host);
  host.mountForScene = (events, stage) => {
    mountedStages.push(stage);
    mountForScene(events, stage);
  };
  const memory = renderer.info.memory;
  const baseline = { ...memory };
  const allEvents: InstanceType<typeof SceneEvents>[] = [];
  /** Every StoryScene's pending stage mount, in start order. */
  const pendingMounts: Promise<unknown>[] = [];
  const reducedKey = `changedata-${STORY_REDUCED_MOTION_KEY}`;

  const runner = fakeSceneManager(
    {
      [SceneKey.Story]: (data) => {
        uiRoot.el = new FakeEl();
        const events = new SceneEvents();
        const registryEvents = new SceneEvents();
        allEvents.push(events, registryEvents);
        const scene = new StoryScene() as unknown as {
          create(d: unknown): void;
          mountBackdrop(...a: unknown[]): Promise<unknown>;
          [k: string]: unknown;
        };
        scene['game'] = game;
        scene['events'] = events;
        scene['registry'] = {
          get: (k: string) => (k === 'reducedMotion' ? true : undefined),
          events: registryEvents,
        };
        scene['tweens'] = { killAll: () => undefined };
        const mount = scene.mountBackdrop.bind(scene);
        scene.mountBackdrop = (...a) => {
          const p = mount(...a);
          pendingMounts.push(p);
          return p;
        };
        scene.create(data);
        return events;
      },
      [SceneKey.MiniGame]: () => {
        const events = new SceneEvents();
        allEvents.push(events);
        host.mountForScene(events, new MiniGameStage());
        return events;
      },
    },
    { emitShutdown: emitShutdown },
  );
  return {
    game,
    gameEvents,
    renderer,
    host,
    memory,
    baseline,
    allEvents,
    pendingMounts,
    runner,
    reducedKey,
  };
}

/**
 * Plays one chapter (by registry index, default chapter 1) under the real Director: every scene change is the Director's own start and
 * stop. Story scenes are the real StoryScene; mini-game scenes mount a stage for the scene's
 * life through ThreeHost, as a real mini-game does. Returns memory right after the chapter
 * hands over to the next one, and after the Director then leaves for the Title.
 */
async function playChapter(index: number, options: PlayOptions = {}) {
  const {
    gameEvents,
    renderer,
    host,
    memory,
    baseline,
    allEvents,
    pendingMounts,
    runner,
    reducedKey,
  } = await makeRig(options.emitShutdown);
  const chapter = CHAPTERS[index]!;
  const director = new Director(CHAPTERS.slice(index), runner, memoryStorage());
  director.begin();

  let storyScenes = 0;
  let miniGames = 0;
  for (let i = 0; i < chapter.steps.length; i++) {
    const { key, data } = runner.last();
    expect((data as StepSceneData).chapter.id, `${chapter.id} step ${i}`).toBe(chapter.id);
    if (key === SceneKey.Story) {
      storyScenes += 1;
      await pendingMounts[pendingMounts.length - 1];
      expect(host.activeStage, `story scene ${storyScenes}`).not.toBeNull();
      gameEvents.emit(GameEvent.PostStep, 0, 100);
      expect(memory.geometries).toBeGreaterThan(baseline.geometries);
    }
    if (key === SceneKey.MiniGame) {
      miniGames += 1;
      expect(host.activeStage, `mini-game ${miniGames}`).not.toBeNull();
      const before = memory.geometries;
      gameEvents.emit(GameEvent.PostStep, 0, 100);
      expect(memory.geometries, `mini-game ${miniGames} drew`).toBeGreaterThan(before);
      const d = data as DirectorMiniGameData;
      d.onFinish({
        chapterId: d.init.chapterId,
        miniGameId: d.init.spec.id,
        outcome: 'won',
        failedAttempts: 0,
      });
    } else {
      (data as StepSceneData).onDone();
    }
  }
  expect(storyScenes, `${chapter.id} story scenes`).toBeGreaterThan(0);
  expect(miniGames, `${chapter.id} mini-games`).toBe(
    chapter.steps.filter((st) => st.kind === 'minigame').length,
  );
  // The next chapter (or the ending, after the last) has just started; its stage loads
  // asynchronously, so nothing is mounted yet.
  const handedTo = runner.last();
  if (index < CHAPTERS.length - 1) {
    expect(handedTo.key).not.toBe(SceneKey.Ending);
    expect((handedTo.data as StepSceneData).chapter.id).not.toBe(chapter.id);
  } else {
    expect(handedTo.key).toBe(SceneKey.Ending);
  }
  const afterChapter = { memory: { ...memory }, materials: renderer.materials };
  const startedStories = runner.starts.filter((st) => st.key === SceneKey.Story).length;
  director.exitToTitle();
  // Await the pending mounts themselves, so this cannot pass before the next stage has loaded.
  expect(pendingMounts).toHaveLength(startedStories);
  await Promise.all(pendingMounts);
  const listeners = allEvents.reduce(
    (n, e) => n + e.listenerCount('shutdown') + e.listenerCount(reducedKey),
    0,
  );
  return { baseline, afterChapter, memory, renderer, host, listeners };
}

const playFirstChapter = (options: PlayOptions = {}) => playChapter(0, options);

type Played = Awaited<ReturnType<typeof playChapter>>;

/** Everything still held after the Director is done with chapter 1; empty means no leak. */
function leaks(r: Played): string[] {
  const out: string[] = [];
  if (JSON.stringify(r.afterChapter.memory) !== JSON.stringify(r.baseline))
    out.push('after chapter');
  if (r.afterChapter.materials !== 0) out.push('materials after chapter');
  if (r.host.activeStage !== null) out.push('active stage');
  if (JSON.stringify(r.memory) !== JSON.stringify(r.baseline)) out.push('after title');
  if (r.renderer.materials !== 0) out.push('materials after title');
  if (r.listeners !== 0) out.push(`${r.listeners} listeners`);
  return out;
}

type EntryDirector = InstanceType<typeof Director>;

/**
 * Starts the Director through a side entry (replay, bonus, dev mini-game) on a save with every
 * chapter finished, finishes each scene it starts until it reaches the Title, and returns the
 * same shape as playChapter: `afterChapter` is memory the moment the Title starts.
 */
async function playEntry(
  enter: (d: EntryDirector) => boolean,
): Promise<Played & { title: unknown }> {
  const {
    gameEvents,
    renderer,
    host,
    memory,
    baseline,
    allEvents,
    pendingMounts,
    runner,
    reducedKey,
  } = await makeRig();
  const storage = memoryStorage();
  writeSave(storage, {
    ...newSave(),
    completedChapters: CHAPTERS.map((c) => c.id),
    ending: DEFAULT_ENDING,
  });
  const director = new Director(CHAPTERS, runner, storage);
  expect(enter(director)).toBe(true);
  for (let i = 0; i < 100 && runner.last().key !== SceneKey.Title; i++) {
    const { key, data } = runner.last();
    if (key === SceneKey.Story) {
      await pendingMounts[pendingMounts.length - 1];
      gameEvents.emit(GameEvent.PostStep, 0, 100);
      (data as StepSceneData).onDone();
    } else if (key === SceneKey.MiniGame) {
      expect(host.activeStage, 'mini-game mounted').not.toBeNull();
      gameEvents.emit(GameEvent.PostStep, 0, 100);
      const d = data as DirectorMiniGameData;
      d.onFinish({
        chapterId: d.init.chapterId,
        miniGameId: d.init.spec.id,
        outcome: 'won',
        failedAttempts: 0,
      });
    } else {
      (data as StepSceneData).onDone();
    }
  }
  const title = runner.last();
  expect(title.key).toBe(SceneKey.Title);
  const afterChapter = { memory: { ...memory }, materials: renderer.materials };
  await Promise.all(pendingMounts);
  const listeners = allEvents.reduce(
    (n, e) => n + e.listenerCount('shutdown') + e.listenerCount(reducedKey),
    0,
  );
  return { baseline, afterChapter, memory, renderer, host, listeners, title: title.data };
}

afterEach(() => {
  vi.restoreAllMocks();
  for (const stage of mountedStages.splice(0)) stage.dispose();
  vi.unstubAllGlobals();
});

describe('Director chapter exit GPU memory (story and mini-game scenes)', () => {
  it('returns to baseline, with no listeners left, when the Director leaves chapter 1 and then the Title', async () => {
    const r = await playFirstChapter();
    expect(leaks(r)).toEqual([]);
    expect(r.afterChapter.memory).toEqual(r.baseline);
    expect(r.afterChapter.materials).toBe(0);
    expect(r.host.activeStage).toBeNull();
    expect(r.memory).toEqual(r.baseline);
    expect(r.renderer.materials).toBe(0);
    expect(r.listeners).toBe(0);
  });

  // Every chapter with steps, draft chapter 10 included.
  const playable = CHAPTERS.map((c, i) => [c.id, i] as const).filter(
    ([, i]) => CHAPTERS[i]!.steps.length > 0,
  );

  it.each(playable)(
    'returns to baseline, with no listeners left, after %s and then the Title',
    async (_id, index) => {
      const r = await playChapter(index);
      expect(leaks(r)).toEqual([]);
      expect(r.memory).toEqual(r.baseline);
      expect(r.renderer.materials).toBe(0);
    },
  );

  it('notices a mini-game stage that is never disposed in a middle chapter', async () => {
    vi.spyOn(MiniGameStage.prototype, 'dispose').mockImplementation(() => undefined);
    const middle = Math.floor(CHAPTERS.length / 2);
    const r = await playChapter(middle);
    expect(r.afterChapter.memory.geometries).toBeGreaterThan(r.baseline.geometries);
    expect(leaks(r)).not.toEqual([]);
  });

  it('notices a stage that skips dispose on its second mount', async () => {
    const original = ChapterStage.prototype.dispose;
    let calls = 0;
    vi.spyOn(ChapterStage.prototype, 'dispose').mockImplementation(function (
      this: InstanceType<typeof ChapterStage>,
    ) {
      calls += 1;
      if (calls !== 2) original.call(this);
    });
    const r = await playFirstChapter();
    expect(calls).toBeGreaterThan(1);
    expect(r.afterChapter.memory.geometries).toBeGreaterThan(r.baseline.geometries);
  });

  it('notices a mini-game stage that is never disposed', async () => {
    vi.spyOn(MiniGameStage.prototype, 'dispose').mockImplementation(() => undefined);
    const r = await playFirstChapter();
    expect(r.afterChapter.memory.geometries).toBeGreaterThan(r.baseline.geometries);
    expect(leaks(r)).not.toEqual([]);
  });

  it('notices a scene runner whose stop never emits shutdown', async () => {
    const r = await playFirstChapter({ emitShutdown: false });
    expect(r.afterChapter.memory.geometries).toBeGreaterThan(r.baseline.geometries);
    expect(r.listeners).toBeGreaterThan(0);
    expect(leaks(r)).not.toEqual([]);
  });

  it('notices a StoryScene whose teardown does nothing', async () => {
    vi.spyOn(
      StoryScene.prototype as unknown as { teardown(): void },
      'teardown',
    ).mockImplementation(() => undefined);
    const r = await playFirstChapter();
    expect(r.listeners).toBeGreaterThan(0);
    expect(leaks(r)).not.toEqual([]);
  });
});

describe('Director side entries GPU memory (mutation)', () => {
  it('notices a bonus mini-game stage that is never disposed', async () => {
    vi.spyOn(MiniGameStage.prototype, 'dispose').mockImplementation(() => undefined);
    const r = await playEntry((d) => d.playBonus('ch10.redshift'));
    expect(r.afterChapter.memory.geometries).toBeGreaterThan(r.baseline.geometries);
    expect(leaks(r)).not.toEqual([]);
  });
});

describe('Director side entries GPU memory', () => {
  const firstId = CHAPTERS[0]!.id;

  it('returns to baseline after replaying a chapter to its end', async () => {
    const r = await playEntry((d) => d.replayChapter(firstId));
    expect(leaks(r)).toEqual([]);
    expect(r.title).toBeUndefined();
    expect(r.memory).toEqual(r.baseline);
  });

  it('returns to baseline after a bonus mini-game finishes, back to Explore', async () => {
    const r = await playEntry((d) => d.playBonus('ch10.redshift'));
    expect(leaks(r)).toEqual([]);
    expect(r.title).toEqual({ reopen: 'explore' });
    expect(r.memory).toEqual(r.baseline);
  });

  it('returns to baseline after a dev mini-game entry finishes, back to Title', async () => {
    const r = await playEntry((d) => d.startMiniGame(firstId));
    expect(leaks(r)).toEqual([]);
    expect(r.title).toBeUndefined();
    expect(r.memory).toEqual(r.baseline);
  });
});
