import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';
import type { FakeNode, SceneHarness } from './testing/sceneHarness';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
// The sparkle itself has its own tests (winSparkle.test.ts); here only the call is counted.
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('./testing/sceneHarness');
const { winSparkle } = await import('./winSparkle');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { LAZY_SCENE_LOADERS } = await import('../scenes/lazyScenes');
const { SceneKey } = await import('../scenes/keys');
const { dealFossils } = await import('../../core/fossilLayers');
const { fuse, GRID, areNeighbours } = await import('../../core/fusionChain');
const { ELEMENT_IDS } = await import('../../core/spectralLines');
const { linkedSpin } = await import('../../core/spinPair');
const { judgeOrder } = await import('../../core/redshift');
const { orbitPeriodMs, FAR_PHASE } = await import('../../core/timingRing');

/**
 * Every mapped mini-game shows the gentle win sparkle exactly once when it is won, with reduced
 * motion off and on. `winSparkle` is mocked at the top, so a game that stops calling it fails
 * here. A scene key leaves the check only through EXCEPTIONS, with a reason.
 */

type SceneClass = new () => object;
type Any = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type H = SceneHarness<object>;

/** Scene keys that do not sparkle on win. Each needs a reason; an unlisted miss fails the suite. */
const EXCEPTIONS: ReadonlyMap<string, string> = new Map([
  [SceneKey.Fusion, 'keeps its own burst (main-session decision 2026-12-02)'],
]);

const keyboard = (h: H): { emit(e: string, ...a: unknown[]): void } =>
  (h.scene as Any).input.keyboard;
const body = (): FakeNode =>
  (globalThis as unknown as { document: { body: FakeNode } }).document.body;
const sc = (h: H): Any => h.scene as Any;

/** Fires recorded timers (delayedCall args: delay, callback) in order until `until` holds. */
function fireTimers(h: H, until: () => boolean): void {
  for (let i = 0; i < h.timers.length && !until(); i++) {
    const t = h.timers[i]!;
    if (t.removed) continue;
    t.removed = true;
    ((t.config as unknown[])[1] as () => void)();
  }
}

/** Drives a real win for each scene. Returns after the game has reported its win. */
const DRIVERS: Readonly<Record<string, (h: H) => void>> = {
  [SceneKey.Dodge](h) {
    const s = sc(h);
    s.state = { ...s.state, progressMs: s.cfg.winMs };
    h.update(16);
  },
  [SceneKey.ColourPick](h) {
    const grid = (): FakeNode[] => {
      const g = body()
        .all()
        .find((n) => n.attrs['aria-label'] === 'Particles');
      return g ? [...g.children] : [];
    };
    for (let i = 0; i < 5 && h.results.length === 0; i++) {
      const idx = sc(h).round.candidates.findIndex((c: { shape: string }) => c.shape === 'star');
      h.click(grid()[idx]);
    }
  },
  [SceneKey.Zone](h) {
    const s = sc(h);
    for (let i = 0; i < 800 && h.results.length === 0; i++) {
      s.steer = s.zone.position > 0.5 ? -0.2 : 0;
      h.update(50);
    }
  },
  [SceneKey.Timing](h) {
    const s = sc(h);
    s.startedAt = 0;
    for (let i = 0; i < 20 && h.results.length === 0; i++) {
      const period = orbitPeriodMs((s as { miniInit: { reducedMotion: boolean } }).miniInit.reducedMotion);
      s.time.now = period * (FAR_PHASE + i);
      s.onTap();
    }
  },
  [SceneKey.Force](h) {
    const s = sc(h);
    const keys = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX'];
    const dirs = ['up', 'down', 'left', 'right', 'into', 'out'];
    for (let i = 0; i < 5 && h.results.length === 0; i++)
      keyboard(h).emit(`keydown-${keys[dirs.indexOf(s.questions[s.index].answer)]}`);
  },
  [SceneKey.Ratio](h) {
    const s = sc(h);
    for (let i = 0; i < 3 && h.results.length === 0; i++) {
      s.mix = { ...s.target() };
      keyboard(h).emit('keydown-ENTER');
    }
  },
  [SceneKey.Platformer](h) {
    const s = sc(h);
    const goal = s.level.platforms[s.level.goal];
    s.player.x = goal.x + goal.width / 2;
    s.player.y = goal.y + 0.1;
    s.player.vy = -10;
    s.player.grounded = false;
    h.update(16);
  },
  [SceneKey.StringPath](h) {
    keyboard(h).emit('keydown-S'); // skip the opening
    for (let t = 0; t < 400_000 && h.results.length === 0; t += 50) h.update(50);
  },
  [SceneKey.Spin](h) {
    const s = sc(h);
    let fired = 0;
    const play = (): void => {
      while (fired < h.timers.length) {
        const t = h.timers[fired++]!;
        if (t.removed) continue;
        ((t.config as unknown[])[1] as () => void)();
        if (s.state.phase === 'input') return;
      }
    };
    play();
    for (let r = 0; r < 3 && h.results.length === 0; r++) {
      for (let i = 0; i < s.state.sequence.length; i++) {
        const dir = linkedSpin(s.state.sequence[i], s.state.rule) as string;
        keyboard(h).emit(`keydown-${dir.toUpperCase()}`);
      }
      play();
      play();
    }
  },
  [SceneKey.Kitchen](h) {
    const s = sc(h);
    const tiles = (): FakeNode[] =>
      body()
        .all()
        .filter((n) => n.attrs['data-kitchen-tile'] !== undefined);
    for (let n = 0; n < 300 && s.state.status !== 'won'; n++) {
      let pair: [number, number] | undefined;
      for (let a = 0; a < GRID * GRID && !pair; a++)
        for (let b = 0; b < GRID * GRID && !pair; b++)
          if (areNeighbours(a, b) && fuse(s.state, a, b).ok) pair = [a, b];
      if (!pair) throw new Error('kitchen: no move');
      h.click(tiles()[pair[0]]);
      h.click(tiles()[pair[1]]);
    }
    // Motion on: the win celebrates when the merge fade ends.
    const last = h.tweens[h.tweens.length - 1];
    if (h.results.length === 0 && last) (last.config as { onComplete(): void }).onComplete();
  },
  [SceneKey.Barcode](h) {
    const names = ['ONE', 'TWO', 'THREE', 'FOUR'];
    for (let r = 0; r < 4 && h.results.length === 0; r++) {
      for (const e of sc(h).round.elements)
        keyboard(h).emit(`keydown-${names[ELEMENT_IDS.indexOf(e)]}`);
      keyboard(h).emit('keydown-ENTER');
    }
  },
  [SceneKey.Fossils](h) {
    const init = sc(h).miniInit as MiniGameInit;
    const names = dealFossils(init.seed as number, init.difficulty === 'gentle' ? 'gentle' : 'full')
      .sort((a, b) => b.mya - a.mya)
      .map((f) => f.name);
    const all = (): FakeNode[] => body().all();
    names.forEach((name, slot) => {
      h.click(all().find((n) => n.tag === 'button' && n.attrs['aria-label'] === `Fossil: ${name}`));
      h.click(
        all().find(
          (n) => n.tag === 'button' && n.attrs['data-fossil-layer'] === String(slot),
        ),
      );
    });
    fireTimers(h, () => h.results.length > 0);
  },
  [SceneKey.Redshift](h) {
    const s = sc(h);
    const cards = (): FakeNode[] =>
      body()
        .all()
        .filter((n) => n.attrs['data-card'] !== undefined);
    const dists = (): number[] => s.order.map((g: { distanceMpc: number }) => g.distanceMpc);
    for (let round = 0; round < 2 && h.results.length === 0; round++) {
      for (let pass = 0; pass < 6; pass++)
        for (let i = 1; i < s.order.length; i++)
          if (dists()[i]! < dists()[i - 1]!) {
            h.click(cards()[i]);
            keyboard(h).emit('keydown-LEFT');
          }
      expect(judgeOrder(s.order).ok).toBe(true);
      keyboard(h).emit('keydown-ENTER');
    }
  },
};

function initFor(id: string, reducedMotion: boolean): MiniGameInit {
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
    difficulty: 'gentle',
    reducedMotion,
    seed: 4,
  } as MiniGameInit;
}

/** One representative mini-game id per scene key (ids that share a scene run the same win). */
const CASES = new Map<string, string>();
for (const [id, key] of Object.entries(MINIGAME_SCENES)) if (!CASES.has(key)) CASES.set(key, id);

describe('every mapped mini-game win shows the gentle sparkle', () => {
  it('maps something to check', () => expect(CASES.size).toBeGreaterThan(0));

  it('every exception names a mapped scene and gives a reason', () => {
    for (const [key, reason] of EXCEPTIONS) {
      expect(CASES.has(key), key).toBe(true);
      expect(reason.length).toBeGreaterThan(10);
    }
  });

  it('every mapped scene has a driver or an exception, and no stale driver', () => {
    const missing = [...CASES.keys()].filter((k) => !EXCEPTIONS.has(k) && !(k in DRIVERS));
    expect(missing).toEqual([]);
    expect(Object.keys(DRIVERS).filter((k) => !CASES.has(k) || EXCEPTIONS.has(k))).toEqual([]);
  });

  for (const [key, id] of CASES) {
    if (EXCEPTIONS.has(key)) continue;
    for (const reducedMotion of [false, true]) {
      it(`${id} (${key}, reducedMotion=${reducedMotion}) sparkles exactly once on a win`, async () => {
        const load = LAZY_SCENE_LOADERS[key as keyof typeof LAZY_SCENE_LOADERS];
        if (load === undefined) throw new Error(`no loader for ${key}`);
        const Scene = (await load()) as unknown as SceneClass;
        vi.mocked(winSparkle).mockClear();
        const h = createSceneHarness(Scene, {
          init: initFor(id, reducedMotion),
          registry: { reducedMotion },
        }) as H;
        try {
          h.create();
          expect(winSparkle).not.toHaveBeenCalled();
          DRIVERS[key]!(h);
          expect(h.results.map((r) => r.outcome)).toEqual(['won']);
          expect(winSparkle).toHaveBeenCalledTimes(1);
          expect(vi.mocked(winSparkle).mock.calls[0]?.[3]).toBe(reducedMotion);
          h.update(16);
          expect(winSparkle).toHaveBeenCalledTimes(1);
        } finally {
          h.restore();
        }
      });
    }
  }
});

/**
 * A win after a miss. `missed()` is called straight on the scene, so the free first miss inside a
 * game (see freeFirstMiss.contract.test.ts) is not in the way: this is exactly one counted miss.
 * The win must report failedAttempts 1 and close the panel (Try again, Skip, Hint all hidden).
 */
describe('a win after one miss reports it and closes the panel', () => {
  for (const [key, id] of CASES) {
    if (EXCEPTIONS.has(key)) continue;
    it(`${id} (${key}) wins with failedAttempts 1 and no panel buttons`, async () => {
      const load = LAZY_SCENE_LOADERS[key as keyof typeof LAZY_SCENE_LOADERS];
      if (load === undefined) throw new Error(`no loader for ${key}`);
      const Scene = (await load()) as unknown as SceneClass;
      const h = createSceneHarness(Scene, {
        init: initFor(id, false),
        registry: { reducedMotion: false },
      }) as H;
      try {
        h.create();
        sc(h).missed();
        expect(h.results).toEqual([]);
        expect(h.panelButton('Try again')?.hidden, 'panel is up after the miss').toBe(false);
        DRIVERS[key]!(h);
        expect(h.results.map((r) => r.outcome)).toEqual(['won']);
        expect(h.results[0]?.failedAttempts).toBe(1);
        for (const label of ['Try again', 'Skip for now', 'Hint'])
          expect(h.panelButton(label)?.hidden, `${label} hidden after the win`).toBe(true);
      } finally {
        h.restore();
      }
    });
  }
});
