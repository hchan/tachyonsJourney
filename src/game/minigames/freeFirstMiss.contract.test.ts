import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';
import type { FakeNode, SceneHarness } from './testing/sceneHarness';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
// winSparkle has its own tests, and the harness has no textures.
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('./testing/sceneHarness');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { LAZY_SCENE_LOADERS } = await import('../scenes/lazyScenes');

/**
 * Free-first-miss contract. In a game with a free first miss, the first miss in an attempt only
 * shows a hint: it does not call `missed()` (no fail cue, no panel, nothing reported). The second
 * miss does. The free miss is back after Retry AND after a shutdown-then-create restart of the
 * same scene (the restart is a gap the reviewers flagged for Kitchen, Ratio and Redshift).
 *
 * Every scene class in MINIGAME_SCENES must be in exactly one of FREE_FIRST_MISS (driven below)
 * or NO_FREE_FIRST_MISS (with the reason).
 */

type SceneClass = new () => object;
type H = SceneHarness<object>;

const spec = (id: string): MiniGameSpec => ({
  id,
  family: 'tap-sync',
  mission: 'm',
  howToPlay: 'h',
  hint: 'A hint',
});

function initFor(id: string): MiniGameInit {
  return {
    chapterId: 'ch02-lost-and-alone',
    spec: spec(id),
    difficulty: 'normal',
    reducedMotion: false,
    seed: 1,
  } as MiniGameInit;
}

/** The scene's private fields, for the few that the drivers must reach. */
function priv<T>(h: H): T {
  return h.scene as unknown as T;
}

/** One miss, as the game counts it. The driver may set up what the miss needs first. */
type Driver = (h: H) => void;

/** Games with a free first miss: scene class name to the driver that makes one miss. */
const FREE_FIRST_MISS: Readonly<Record<string, Driver>> = {
  // Every second fall is one missed(), so the first fall of each pair is free.
  PlatformerGame: (h) => {
    const p = priv<{ player: { y: number; grounded: boolean; platform: number } }>(h).player;
    p.y = -5000;
    p.grounded = false;
    p.platform = -1;
    h.update(16);
  },
  // Both launched together: they never fuse.
  FusionGame: (h) => {
    const s = priv<{ tap(id: string): void }>(h);
    const before = h.timers.length;
    s.tap('harry');
    s.tap('helen');
    const reveal = h.timers[before]?.config as [number, () => void] | undefined;
    reveal?.[1]();
  },
  // Tapping at game time 0 is far from the furthest point of the orbit.
  TimingRingGame: (h) => priv<{ onTap(): void }>(h).onTap(),
  // He3 beside hydrogen does not fuse.
  StarKitchenGame: (h) => {
    const s = priv<{ state: { tiles: string[] } }>(h);
    s.state = { ...s.state, tiles: s.state.tiles.map((_, i) => (i === 0 ? 'He3' : 'H')) };
    const body = (globalThis as unknown as { document: { body: FakeNode } }).document.body;
    const tiles = body.all().filter((n) => n.attrs['data-kitchen-tile'] !== undefined);
    h.click(tiles[0]);
    h.click(tiles[1]);
  },
  // A non-empty, unbalanced mix (1 : 1), then Enter. A retry clears the mix, so refill it.
  RatioMixerGame: (h) => {
    const kb = (h.scene as unknown as { input: { keyboard: { emit(e: string): void } } }).input
      .keyboard;
    const mix = priv<{ mix: { matter: number; energy: number } }>(h).mix;
    if (mix.matter === 0) kb.emit('keydown-M');
    if (mix.energy === 0) kb.emit('keydown-E');
    kb.emit('keydown-ENTER');
  },
  // The galaxies never start in order, so Enter is a wrong order.
  RedshiftGame: (h) =>
    (h.scene as unknown as { input: { keyboard: { emit(e: string): void } } }).input.keyboard.emit(
      'keydown-ENTER',
    ),
  // A wrong push: the first wrong button is not the answer.
  ForceGame: (h) => {
    const s = priv<{ question: { answer: string } }>(h);
    const wrong = (['up', 'down'] as const).find((d) => d !== s.question.answer);
    const nodes = (
      globalThis as unknown as { document: { body: FakeNode } }
    ).document.body.all();
    h.click(nodes.find((n) => n.attrs['data-force-dir'] === wrong));
  },
  // A full stack, youngest first (a wrong order), judged: each judge() is one miss.
  FossilLayersGame: (h) => {
    const s = priv<{ deck: { mya: number; id: string }[]; stack: string[]; judge(): void }>(h);
    s.stack = [...s.deck].sort((a, b) => a.mya - b.mya).map((f) => f.id);
    s.judge();
  },
};

/** Games with no free first miss (a scene flag), with the reason. */
const NO_FREE_FIRST_MISS: Readonly<Record<string, string>> = {
  DodgeGame:
    'missed() fires when the status turns tired (too long out of range, or enough hits); no warm-up miss',
  StringGame: 'no miss state: it never calls missed() and always ends in win()',
  ZoneBandGame: 'the failed status goes straight to missed(); there is no warm-up miss',
  StarBarcodeGame: 'a wrong barcode goes straight to missed(); there is no warm-up miss',
  ColourPickGame:
    'two free wrong picks per round (a counter, not a flag); the third opens the panel',
  SpinPairGame: 'its free replay is a core-state result (answerSpin "replay"), not a scene flag',
};

const FAILS = (h: H): number => h.cues.filter((c) => c === 'fail').length;

/** The classes behind MINIGAME_SCENES, each with the first game id that uses it. */
async function sceneClasses(): Promise<Map<string, { Scene: SceneClass; id: string }>> {
  const out = new Map<string, { Scene: SceneClass; id: string }>();
  for (const [id, key] of Object.entries(MINIGAME_SCENES)) {
    const load = LAZY_SCENE_LOADERS[key];
    if (load === undefined) throw new Error(`no loader for ${key}`);
    const Scene = (await load()) as unknown as SceneClass;
    if (!out.has(Scene.name)) out.set(Scene.name, { Scene, id });
  }
  return out;
}

const classes = await sceneClasses();

describe('every mini-game scene says whether it has a free first miss', () => {
  it('each scene class is in exactly one list', () => {
    for (const name of classes.keys()) {
      const inFree = name in FREE_FIRST_MISS;
      const inNone = name in NO_FREE_FIRST_MISS;
      expect(inFree !== inNone, `${name} must be in exactly one of the two lists`).toBe(true);
    }
  });

  it('no list names a scene that is not in MINIGAME_SCENES', () => {
    for (const name of [...Object.keys(FREE_FIRST_MISS), ...Object.keys(NO_FREE_FIRST_MISS)])
      expect(classes.has(name), `${name} is not a mini-game scene`).toBe(true);
  });

  it('every exemption carries a reason', () => {
    for (const reason of Object.values(NO_FREE_FIRST_MISS))
      expect(reason.length).toBeGreaterThan(10);
  });
});

describe('the first miss is free, then counts, in every game that has one', () => {
  for (const [name, miss] of Object.entries(FREE_FIRST_MISS)) {
    const make = (): H => {
      const found = classes.get(name);
      if (found === undefined) throw new Error(`${name} is not a mini-game scene`);
      const h = createSceneHarness(found.Scene, { init: initFor(found.id) }) as H;
      h.create();
      return h;
    };

    /** Asserts one free miss, then one that calls missed() (a fail cue, a panel, no result). */
    const freeThenCounts = (h: H): void => {
      const base = FAILS(h);
      miss(h);
      expect(FAILS(h) - base, `${name}: the first miss must be free`).toBe(0);
      expect(h.results).toEqual([]);
      miss(h);
      expect(FAILS(h) - base, `${name}: the second miss must call missed()`).toBe(1);
      expect(h.panelButton('Try again')?.hidden).toBe(false);
    };

    it(`${name}: first miss free, second counts`, () => {
      const h = make();
      try {
        freeThenCounts(h);
      } finally {
        h.shutdown();
        h.restore();
      }
    });

    it(`${name}: the free miss is back after Retry`, () => {
      const h = make();
      try {
        freeThenCounts(h);
        h.click(h.panelButton('Try again'));
        const base = FAILS(h);
        miss(h);
        expect(FAILS(h) - base, `${name}: the first miss after Retry must be free`).toBe(0);
        miss(h);
        expect(FAILS(h) - base, `${name}: the second miss after Retry must count`).toBe(1);
      } finally {
        h.shutdown();
        h.restore();
      }
    });

    it(`${name}: the free miss is back after a shutdown-then-create restart`, () => {
      const h = make();
      try {
        // Restart after both misses (the panel is up) ...
        freeThenCounts(h);
        h.shutdown();
        h.create();
        freeThenCounts(h);
        // ... and after the free miss alone was spent.
        miss(h);
        h.shutdown();
        h.create();
        freeThenCounts(h);
      } finally {
        h.shutdown();
        h.restore();
      }
    });
  }
});
