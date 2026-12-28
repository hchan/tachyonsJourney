import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';
import type { FakeNode, SceneHarness } from './testing/sceneHarness';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
// winSparkle has its own tests, and it draws nothing that stays.
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));
// The fusion atoms are not part of the high-contrast look and need a real display list.
vi.mock('../actors/Hydrogen', () => ({
  Hydrogen: class {
    position = { x: 100, y: 200 };
    launch(): void {}
    reset(): void {}
    setHeavy(): void {}
    setHidden(): void {}
    syncOrbit(): void {}
    destroy(): void {}
  },
}));

const { createSceneHarness } = await import('./testing/sceneHarness');
const { MiniGameScene } = await import('./MiniGameScene');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { linkedSpin } = await import('../../core/spinPair');
const { FAR_PHASE, orbitPeriodMs } = await import('../../core/timingRing');

/**
 * High contrast switched in the middle of a game, for every game that draws its own high-contrast
 * look on the canvas. The switch is made only by setting `data-high-contrast` on a fake page root
 * that a fake MutationObserver watches, as in the browser: the hook is never called directly.
 *
 * Each game is played a little, then switched, in both directions (started normal, and started in
 * high contrast):
 *
 *  - drawing: the picture changes, matches a game built in that mode at the same point, and
 *    switching back gives the first picture again;
 *  - progress: the game state, the text on screen and the focus do not move;
 *  - live: there is still exactly one polite live region;
 *  - shutdown: nothing still watches the page, and no texture, DOM node, listener, timer or
 *    tween is left;
 *  - restart: the same scene started again is like a fresh one, and switches again.
 */

type SceneClass = new () => object;

interface Game {
  /** A MINIGAME_SCENES id for this game. */
  miniGameId: string;
  /** The folder under `minigames/` that holds the scene. */
  folder: string;
  load: () => Promise<SceneClass>;
  /** Makes some progress that a restart would lose. */
  play: (h: SceneHarness<object>) => void;
  /** The game state that a switch must leave alone. */
  progress: (scene: object) => unknown;
}

const as = <T>(scene: object): T => scene as T;

const frames = (h: SceneHarness<object>, count: number): void => {
  for (let i = 0; i < count; i++) h.update(16);
};

/** The fake tweens never run: this ends the last one, as time would, so its picture is drawn. */
const finishTween = (h: SceneHarness<object>): void =>
  (h.tweens.at(-1)?.config as { onComplete?: () => void } | undefined)?.onComplete?.();

const fields =
  (...names: string[]) =>
  (scene: object): unknown =>
    JSON.parse(
      JSON.stringify(
        names.map((n) => (scene as Record<string, unknown>)[n]),
        (_key, v: unknown) => (v instanceof Set ? [...v] : v),
      ),
    );

const GAMES: readonly Game[] = [
  {
    miniGameId: 'ch04.barcode',
    folder: 'barcode',
    load: async () => (await import('./barcode/StarBarcodeGame')).StarBarcodeGame,
    play: (h) => as<{ toggle(e: string): void }>(h.scene).toggle('hydrogen'),
    progress: fields('picked', 'roundNo'),
  },
  {
    miniGameId: 'ch01.game',
    folder: 'dodge',
    load: async () => (await import('./dodge/DodgeGame')).DodgeGame,
    play: (h) => {
      as<{ keys: { right: boolean } }>(h.scene).keys.right = true;
      frames(h, 20);
    },
    progress: fields('state', 'player', 'hazards', 'elapsed'),
  },
  {
    miniGameId: 'ch09.force',
    folder: 'force',
    load: async () => (await import('./force/ForceGame')).ForceGame,
    play: (h) => {
      const s = as<{
        choose(a: unknown): void;
        questions: { answer: unknown }[];
        index: number;
      }>(h.scene);
      s.choose(s.questions[s.index]?.answer);
      finishTween(h);
    },
    progress: fields('index'),
  },
  {
    miniGameId: 'ch08.fossils',
    folder: 'fossils',
    load: async () => (await import('./fossils/FossilLayersGame')).FossilLayersGame,
    play: (h) => {
      const s = as<{
        pick(id: unknown): void;
        chooseLayer(slot: number): void;
        deck: { id: unknown }[];
      }>(h.scene);
      s.pick(s.deck[0]?.id);
      s.chooseLayer(0);
    },
    progress: fields('deck', 'stack', 'selected'),
  },
  {
    miniGameId: 'ch02.game',
    folder: 'fusion',
    load: async () => (await import('./fusion/FusionGame')).FusionGame,
    play: (h) => as<{ tap(who: string): void }>(h.scene).tap('harry'),
    progress: fields('state'),
  },
  {
    miniGameId: 'ch03.game',
    folder: 'platformer',
    load: async () => (await import('./platformer/PlatformerGame')).PlatformerGame,
    play: (h) => {
      as<{ held: { right: boolean } }>(h.scene).held.right = true;
      frames(h, 20);
    },
    progress: fields('player', 'falls', 'bestLedge'),
  },
  {
    miniGameId: 'ch09.game',
    folder: 'ratio',
    load: async () => (await import('./ratio/RatioMixerGame')).RatioMixerGame,
    play: (h) => {
      as<{ change(k: string, by: number): void }>(h.scene).change('matter', 1);
      finishTween(h);
    },
    progress: fields('mix', 'round'),
  },
  {
    miniGameId: 'ch10.redshift',
    folder: 'redshift',
    load: async () => (await import('./redshift/RedshiftGame')).RedshiftGame,
    play: (h) => as<{ moveSelected(by: number): void }>(h.scene).moveSelected(1),
    progress: fields('order', 'selected'),
  },
  {
    miniGameId: 'ch01.spin',
    folder: 'spinpair',
    load: async () => (await import('./spinpair/SpinPairGame')).SpinPairGame,
    play: (h) => {
      const s = as<{
        answer(spin: unknown): void;
        state: { phase: string; sequence: never[]; rule: never };
      }>(h.scene);
      for (let i = 0; i < 20 && s.state.phase !== 'input'; i++) h.fireAllTimers();
      s.answer(linkedSpin(s.state.sequence[0] as never, s.state.rule));
    },
    progress: fields('state'),
  },
  {
    miniGameId: 'ch12.game',
    folder: 'string',
    load: async () => (await import('./string/StringGame')).StringGame,
    play: (h) => {
      const s = as<{ tug(): void }>(h.scene);
      for (let i = 0; i < 3; i++) s.tug();
      frames(h, 30);
    },
    progress: fields('tugs', 'state', 'reachedCount', 'elapsed'),
  },
  {
    miniGameId: 'ch06.game',
    folder: 'timing',
    load: async () => (await import('./timing/TimingRingGame')).TimingRingGame,
    play: (h) => {
      const s = as<{ startedAt: number; time: { now: number }; onTap(): void }>(h.scene);
      s.startedAt = 0;
      s.time.now = orbitPeriodMs(false) * (FAR_PHASE + 1);
      s.onTap();
    },
    progress: fields('state', 'startedAt'),
  },
  {
    miniGameId: 'ch05.game',
    folder: 'zone',
    load: async () => (await import('./zone/ZoneBandGame')).ZoneBandGame,
    play: (h) => {
      as<{ steer: number }>(h.scene).steer = 1;
      frames(h, 30);
    },
    progress: fields('zone', 'steer'),
  },
];

function initFor(id: string): MiniGameInit {
  const spec: MiniGameSpec = {
    id,
    family: 'tap-sync',
    mission: 'm',
    howToPlay: 'h',
    hint: 'A hint',
  };
  return {
    chapterId: 'ch02-lost-and-alone',
    spec,
    difficulty: 'normal',
    reducedMotion: false,
    seed: 1,
  } as MiniGameInit;
}

/** A Graphics or an Image that remembers what was drawn on it and how it was set up. */
interface Drawable {
  kind: 'graphics' | 'image';
  ops: string[];
  state: Record<string, unknown>;
  destroyed: boolean;
  destroy(): void;
}

/** One game on a fake page, with a root element that can be watched and drawing that is recorded. */
async function start(game: Pick<Game, 'miniGameId' | 'load'>, highContrast: boolean) {
  const Scene = await game.load();
  const observers = new Set<{ filter: readonly string[]; fire: () => void }>();
  const attrs: Record<string, string> = highContrast ? { 'data-high-contrast': 'true' } : {};
  const root = {
    style: {} as Record<string, string>,
    getAttribute: (name: string): string | null => attrs[name] ?? null,
    setAttribute: (name: string, value: string): void => {
      attrs[name] = value;
      for (const o of [...observers]) if (o.filter.includes(name)) o.fire();
    },
  };
  class Observer {
    private entry: { filter: readonly string[]; fire: () => void } | undefined;
    constructor(private readonly callback: () => void) {}
    observe(target: unknown, options: { attributeFilter?: string[] }): void {
      if (target !== root) return;
      this.entry = { filter: options.attributeFilter ?? [], fire: () => this.callback() };
      observers.add(this.entry);
    }
    disconnect(): void {
      if (this.entry) observers.delete(this.entry);
    }
  }
  vi.stubGlobal('MutationObserver', Observer);

  const drawables: Drawable[] = [];
  const textures = new Map<string, string>();
  /** Calls made on a destroyed object by a scene that has been started again. */
  const misuse: string[] = [];
  const draw = (kind: Drawable['kind']) => {
    const onDestroy: (() => void)[] = [];
    const own: Drawable = {
      kind,
      ops: [],
      state: {},
      destroyed: false,
      destroy() {
        own.destroyed = true;
        for (const fn of onDestroy.splice(0)) fn();
      },
    };
    const proxy: unknown = new Proxy(own, {
      get(target, key) {
        if (typeof key === 'symbol' || key === 'then') return undefined;
        if (key in target) return (target as unknown as Record<string, unknown>)[key];
        return (...args: unknown[]) => {
          if (key === 'once' || key === 'on') {
            if (args[0] === 'destroy') onDestroy.push(args[1] as () => void);
            return proxy;
          }
          if (own.destroyed) misuse.push(`${kind}.${key}`);
          if (key === 'clear') own.ops.length = 0;
          else if (key === 'generateTexture')
            textures.set(args[0] as string, `${args[1]}x${args[2]}:${own.ops.join(';')}`);
          else if (key.startsWith('set')) own.state[key] = args;
          else own.ops.push(`${key}${JSON.stringify(args)}`);
          return proxy;
        };
      },
    });
    drawables.push(own);
    return proxy as { setPosition(x: number, y: number): void; setTexture(key: string): void };
  };

  const h = createSceneHarness(Scene, { init: initFor(game.miniGameId), holdWin: true });
  (document as unknown as { documentElement: unknown }).documentElement = root;
  Object.assign((h.scene as { add: object }).add, {
    graphics: () => draw('graphics'),
    circle: () => draw('graphics'),
    image: (x: number, y: number, key: string) => {
      const image = draw('image');
      image.setPosition(x, y);
      image.setTexture(key);
      return image;
    },
  });
  Object.assign(h.scene, {
    textures: {
      exists: (key: string) => textures.has(key),
      remove: (key: string) => textures.delete(key),
    },
  });

  const live = (): Drawable[] => drawables.filter((d) => !d.destroyed);
  const bodyNodes = (): FakeNode[] => (document.body as unknown as FakeNode).all();
  return {
    h,
    observers,
    textures,
    misuse,
    live,
    set: (on: boolean): void => root.setAttribute('data-high-contrast', String(on)),
    /** What the canvas would show: every drawn object with its set-up, and the textures held. */
    picture: (): string[] =>
      [
        ...live().flatMap((d) => {
          if (d.kind === 'graphics' && d.ops.length === 0) return [];
          const key = (d.state.setTexture as string[] | undefined)?.[0];
          const painted = d.kind === 'image' ? (textures.get(key ?? '') ?? 'MISSING') : '';
          return [`${d.kind} ${JSON.stringify(d.state)} ${painted} ${d.ops.join(';')}`];
        }),
        ...[...textures.keys()].map((k) => `texture ${k}`),
      ].sort(),
    liveRegions: (): number => bodyNodes().filter((n) => n.attrs['aria-live'] === 'polite').length,
    screen: (): string => h.screenText(),
    focused: (): unknown => (document as unknown as { activeElement?: unknown }).activeElement,
    counts: () => ({
      drawables: live().length,
      textures: textures.size,
      observers: observers.size,
      domNodes: h.liveDomNodes(),
      windowListeners: h.windowListeners(),
      sceneListeners: h.sceneListeners(),
      timers: h.timers.filter((t) => !t.removed).length,
      tweens: h.tweens.filter((t) => !t.removed).length,
    }),
    /** Scene shutdown, then what Phaser does itself: it destroys everything on the display list. */
    shutdown: (): void => {
      h.shutdown();
    },
    emptyDisplayList: (): void => {
      for (const d of live()) d.destroy();
      misuse.length = 0;
    },
    end: (): void => {
      h.restore();
      vi.unstubAllGlobals();
    },
  };
}

type Session = Awaited<ReturnType<typeof start>>;
type Check = 'drawing' | 'progress' | 'live' | 'shutdown' | 'restart';
type Problems = Record<Check, string[]>;

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** A game built in one mode, read once and put away. `then` switches it before the reading. */
async function reference(game: Game, highContrast: boolean, played: boolean, then?: boolean) {
  const run = await start(game, highContrast);
  try {
    run.h.create();
    if (played) game.play(run.h);
    if (then !== undefined) run.set(then);
    return {
      picture: run.picture(),
      counts: run.counts(),
      progress: game.progress(run.h.scene),
    };
  } finally {
    run.end();
  }
}

/** What a shutdown leaves behind. Display objects are Phaser's to destroy, so are not counted. */
function leftovers(run: Session): string[] {
  const left = Object.entries(run.counts())
    .filter(([name, n]) => name !== 'drawables' && n !== 0)
    .map(([name, n]) => `${n} ${name} left after shutdown`);
  const before = run.live().length;
  run.set(true);
  run.set(false);
  if (run.live().length !== before || run.textures.size !== 0)
    left.push('a switch after shutdown still draws');
  return left;
}

/** Starts in `from`, plays, switches to the other mode, back and over again, then restarts. */
async function probe(game: Game, from: boolean, found: Problems): Promise<void> {
  const to = !from;
  const name = (on: boolean): string => (on ? 'high contrast' : 'normal');
  const note = (check: Check, problem: string): void => {
    found[check].push(`from ${name(from)}: ${problem}`);
  };
  const untouched = await reference(game, from, false);
  const playedThere = await reference(game, to, true);
  const freshThere = await reference(game, to, false);
  // Some games first draw on a frame or a switch, so this one is switched as the restarted one is.
  const freshSwitched = await reference(game, to, false, from);

  const run = await start(game, from);
  try {
    run.h.create();
    game.play(run.h);
    const first = run.picture();
    const progress = game.progress(run.h.scene);
    const screen = run.screen();
    const focused = run.focused();
    if (same(progress, untouched.progress)) note('progress', 'the game was not played');

    const look = (on: boolean, expected: string[] | undefined): void => {
      run.set(on);
      const step = `after switching to ${name(on)}`;
      const picture = run.picture();
      if (on === to && same(picture, first)) note('drawing', `${step} the drawing did not change`);
      else if (expected && !same(picture, expected))
        note('drawing', `${step} the drawing is not the one built in that mode`);
      if (picture.some((line) => line.includes('MISSING')))
        note('drawing', `${step} an image has no texture`);
      if (!same(game.progress(run.h.scene), progress)) note('progress', `${step} the state moved`);
      if (run.screen() !== screen) note('progress', `${step} the text changed`);
      if (run.focused() !== focused) note('progress', `${step} focus moved`);
      if (run.liveRegions() !== 1) note('live', `${step} ${run.liveRegions()} live regions`);
    };
    look(to, playedThere.picture);
    look(from, first);
    const counts = run.counts();
    look(to, playedThere.picture);
    look(from, first);
    if (!same(run.counts(), counts)) note('drawing', 'more switches leave more behind');
    look(to, playedThere.picture);
    if (run.observers.size !== 1) note('live', `${run.observers.size} observers while running`);

    run.shutdown();
    for (const problem of leftovers(run)) note('shutdown', problem);
    // leftovers() left the page in normal: put back the mode the restart is checked in.
    run.set(to);
    run.emptyDisplayList();

    run.h.create();
    if (!same(run.picture(), freshThere.picture))
      note('restart', 'the restarted drawing is not a fresh one');
    const fresh = freshThere.counts;
    const got = run.counts();
    for (const key of ['drawables', 'textures', 'observers', 'windowListeners'] as const)
      if (got[key] !== fresh[key]) note('restart', `${got[key]} ${key}, a fresh game ${fresh[key]}`);
    // The first create's DOM count is taken from before it, so it compares with a fresh game.
    if (got.domNodes !== fresh.domNodes) note('restart', 'extra DOM nodes');
    run.set(from);
    if (!same(run.picture(), freshSwitched.picture))
      note('restart', 'a switch after the restart does not give the fresh drawing');
    if (run.misuse.length > 0) note('restart', `destroyed objects used: ${run.misuse.join(', ')}`);
    run.shutdown();
    for (const problem of leftovers(run)) note('restart', problem);
  } finally {
    run.end();
  }
}

/** Both directions: started normal, and started in high contrast. */
async function runCase(game: Game): Promise<Problems> {
  const found: Problems = { drawing: [], progress: [], live: [], shutdown: [], restart: [] };
  await probe(game, false, found);
  await probe(game, true, found);
  return found;
}

const CHECKS: Readonly<Record<Check, string>> = {
  drawing: 'redraws as if built in the new mode, and back again',
  progress: 'keeps the progress, the text and the focus',
  live: 'keeps one live region and one watcher',
  shutdown: 'leaves nothing behind or watching after shutdown',
  restart: 'restarts after a switch with nothing extra',
};

/**
 * Game ids allowed to show a check as a todo instead of running it. Keep this EMPTY: a problem
 * must fail the suite, and a gap is added here only with a filed ticket named in a comment.
 */
const KNOWN_GAPS = new Map<string, Partial<Record<Check, string>>>([]);

/** A game with nothing to play: the base for the deliberately broken stubs. */
abstract class Stub extends MiniGameScene {
  played = 0;
  protected resetAttempt(): void {
    this.played = 0;
  }
  protected build(): void {
    const region = document.createElement('div');
    region.setAttribute('aria-live', 'polite');
    document.body.append(this.trackDom(region));
    this.add.graphics().fillRect(0, 0, 1, 1);
  }
}

/** Broken: it has no hook, so a switch changes nothing. */
class NoHookStub extends Stub {}

/** Broken: its hook piles up a new picture and texture on every switch, and never removes them. */
class LeakyStub extends Stub {
  private switches = 0;
  protected override onHighContrastChange(): void {
    const g = this.add.graphics();
    g.fillRect(0, 0, 2, 2);
    g.generateTexture(`leak-${this.switches++}`, 2, 2);
    this.add.image(0, 0, `leak-${this.switches - 1}`);
    this.played = 0;
  }
}

const stub = (Scene: unknown): Game => ({
  miniGameId: 'stub.game',
  folder: 'stub',
  load: async () => Scene as SceneClass,
  play: (h) => {
    as<{ played: number }>(h.scene).played = 1;
  },
  progress: fields('played'),
});

describe('every game with its own high-contrast drawing follows a switch mid-game', () => {
  it('has a case for every game whose scene keeps a highContrast field', () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const folders = readdirSync(here, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .filter((d) =>
        readdirSync(join(here, d.name))
          .filter((f) => f.endsWith('Game.ts'))
          .some((f) => /this\.highContrast\b/.test(readFileSync(join(here, d.name, f), 'utf8'))),
      )
      .map((d) => d.name);
    expect(GAMES.map((g) => g.folder).sort()).toEqual(folders.sort());
    expect(GAMES.filter((g) => MINIGAME_SCENES[g.miniGameId] === undefined)).toEqual([]);
  });

  it('KNOWN_GAPS is empty, so no problem hides as a todo', () => expect(KNOWN_GAPS.size).toBe(0));

  it('the checker catches a stub with no hook', async () => {
    const found = await runCase(stub(NoHookStub));
    expect(found.drawing).toContain(
      'from normal: after switching to high contrast the drawing did not change',
    );
    expect(found.progress).toEqual([]);
  });

  it('the checker catches a stub that leaks and loses progress on a switch', async () => {
    const found = await runCase(stub(LeakyStub));
    expect(found.drawing).toContain('from normal: more switches leave more behind');
    expect(found.progress).toContain('from normal: after switching to high contrast the state moved');
    expect(found.shutdown).toContain('from normal: 5 textures left after shutdown');
    expect(found.restart).not.toEqual([]);
  });

  for (const game of GAMES) {
    const known = KNOWN_GAPS.get(game.miniGameId) ?? {};
    let result: Promise<Problems> | undefined;
    for (const [check, title] of Object.entries(CHECKS) as [Check, string][]) {
      const problem = known[check];
      if (problem !== undefined) it.todo(`${game.miniGameId}: ${problem}`);
      else
        it(`${game.miniGameId}: ${title}`, async () => {
          expect((await (result ??= runCase(game)))[check]).toEqual([]);
        });
    }
  }
});
