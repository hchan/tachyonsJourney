import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
// winSparkle has its own reduced-motion tests, and the harness has no textures.
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness, FakeEmitter } = await import('./testing/sceneHarness');
const { MiniGameScene } = await import('./MiniGameScene');

/**
 * Reduced-motion contract for all 13 mini-games (fixed list, like a11y.contract.test.ts).
 *
 *  1. Built with reduced motion on, then driven (the game's own tween trigger plus stepped time),
 *     no tween runs except a plain alpha fade.
 *  2. Built with motion on, a tween running, then the registry `reducedMotion` key flips on
 *     through `changedata-reducedMotion` on `scene.registry.events`: every running tween is
 *     removed or its targets are killed (the fake tweens never finish by themselves).
 *
 * Games with no tween call at all (their motion is per-frame or none) pass both checks; the
 * `trigger` column says how a tween game is made to start one.
 */

type SceneClass = new () => object;

type Any = Record<string, (...a: unknown[]) => unknown>;

interface GameCase {
  id: string;
  miniGameId: string;
  load: () => Promise<SceneClass>;
  /** Makes the game start its tween(s). Absent: the game never calls tweens.add. */
  trigger?: (scene: Any) => void;
}

const GAMES: readonly GameCase[] = [
  {
    id: 'barcode',
    miniGameId: 'ch04.barcode',
    load: async () => (await import('./barcode/StarBarcodeGame')).StarBarcodeGame,
    trigger: (s) => s.toggle?.('hydrogen'),
  },
  {
    id: 'colourpick',
    miniGameId: 'ch04.game',
    load: async () => (await import('./colourpick/ColourPickGame')).ColourPickGame,
  },
  {
    id: 'dodge',
    miniGameId: 'ch01.game',
    load: async () => (await import('./dodge/DodgeGame')).DodgeGame,
  },
  {
    id: 'fossils',
    miniGameId: 'ch08.fossils',
    load: async () => (await import('./fossils/FossilLayersGame')).FossilLayersGame,
    trigger: (s) => s.startDig?.(),
  },
  {
    id: 'fusion',
    miniGameId: 'ch02.game',
    load: async () => (await import('./fusion/FusionGame')).FusionGame,
    trigger: (s) => {
      s.burst?.();
      s.tap?.('harry');
    },
  },
  {
    id: 'kitchen',
    miniGameId: 'ch02.kitchen',
    load: async () => (await import('./kitchen/StarKitchenGame')).StarKitchenGame,
    trigger: (s) => s.animateMerge?.([0, 1]),
  },
  {
    id: 'platformer',
    miniGameId: 'ch03.game',
    load: async () => (await import('./platformer/PlatformerGame')).PlatformerGame,
  },
  {
    id: 'ratio',
    miniGameId: 'ch09.game',
    load: async () => (await import('./ratio/RatioMixerGame')).RatioMixerGame,
    trigger: (s) => s.refresh?.(false),
  },
  {
    id: 'redshift',
    miniGameId: 'ch10.redshift',
    load: async () => (await import('./redshift/RedshiftGame')).RedshiftGame,
  },
  {
    id: 'spinpair',
    miniGameId: 'ch01.spin',
    load: async () => (await import('./spinpair/SpinPairGame')).SpinPairGame,
    trigger: (s) => s.showMove?.(0, 'up'),
  },
  {
    id: 'string',
    miniGameId: 'ch12.game',
    load: async () => (await import('./string/StringGame')).StringGame,
  },
  {
    id: 'timing',
    miniGameId: 'ch06.game',
    load: async () => (await import('./timing/TimingRingGame')).TimingRingGame,
    trigger: (s) => s.flash?.(),
  },
  {
    id: 'zone',
    miniGameId: 'ch05.game',
    load: async () => (await import('./zone/ZoneBandGame')).ZoneBandGame,
  },
];

type Check = 'reduced' | 'switch';

/**
 * Game ids allowed to show a check as a todo instead of running it. Keep this EMPTY: a problem
 * must fail the suite, and a gap is added here only with a filed ticket named in a comment.
 */
const KNOWN_GAPS = new Map<string, Partial<Record<Check, string>>>([]);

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
    difficulty: 'normal',
    reducedMotion,
    seed: 1,
  } as MiniGameInit;
}

/** Config keys a tween may carry under reduced motion: a plain alpha fade, no travel or scale. */
const ALLOWED_KEYS = new Set([
  'targets',
  'alpha',
  'duration',
  'delay',
  'ease',
  'onUpdate',
  'onComplete',
]);

function motionKeys(config: unknown): string[] {
  return Object.keys((config ?? {}) as object).filter((k) => !ALLOWED_KEYS.has(k));
}

interface Probe {
  /** Tween configs that carry motion (position, scale or progress) while reduced motion is on. */
  motionTweens: string[][];
  /** Tweens made in the motion-on run. */
  started: number;
  /** Running tweens left after the switch (not removed, targets not killed). */
  stillRunning: string[][];
}

function runCase(Scene: SceneClass, miniGameId: string, trigger?: GameCase['trigger']): Probe {
  const probe: Probe = { motionTweens: [], started: 0, stillRunning: [] };

  // Phase 1: reduced motion from the start (init flag and registry key both on).
  const a = createSceneHarness(Scene, {
    init: initFor(miniGameId, true),
    registry: { reducedMotion: true },
  });
  try {
    a.create();
    trigger?.(a.scene as unknown as Any);
    for (let i = 0; i < 120; i++) a.update(16);
    probe.motionTweens = a.tweens
      .map((t) => motionKeys(t.config))
      .filter((keys) => keys.length > 0);
  } finally {
    a.restore();
  }

  // Phase 2: motion on, a tween running, then the registry key switches on.
  const values: Record<string, unknown> = { reducedMotion: false };
  const b = createSceneHarness(Scene, { init: initFor(miniGameId, false), registry: values });
  try {
    const events = new FakeEmitter();
    Object.assign((b.scene as unknown as { registry: object }).registry, { events });
    b.create();
    trigger?.(b.scene as unknown as Any);
    for (let i = 0; i < 5; i++) b.update(16);
    probe.started = b.tweens.length;
    values.reducedMotion = true;
    events.emit('changedata-reducedMotion', {}, true);
    const killed = new Set(b.killedTweenTargets);
    const targetsOf = (c: unknown): unknown[] => {
      const t = (c as { targets?: unknown }).targets;
      return Array.isArray(t) ? t : [t];
    };
    probe.stillRunning = b.tweens
      .filter((t) => !t.removed && !targetsOf(t.config).some((x) => killed.has(x)))
      .map((t) => Object.keys((t.config ?? {}) as object));
  } finally {
    b.restore();
  }
  return probe;
}

/** Deliberately broken: tweens x straight away, never looks at reduced motion. */
class BrokenStub extends MiniGameScene {
  protected build(): void {
    this.tweens.add({ targets: { x: 0 }, x: 200, duration: 500 });
  }
  protected resetAttempt(): void {}
}

describe('every mini-game honours reduced motion', () => {
  it('lists the thirteen games', () => expect(GAMES.map((g) => g.id)).toHaveLength(13));

  it('KNOWN_GAPS is empty, so no problem hides as a todo', () => expect(KNOWN_GAPS.size).toBe(0));

  it('the checker catches a stub that tweens x under reduced motion', () => {
    const p = runCase(BrokenStub as unknown as SceneClass, 'stub.game');
    expect(p.motionTweens).toEqual([['x']]);
    expect(p.stillRunning).toHaveLength(1);
  });

  for (const game of GAMES) {
    const known = KNOWN_GAPS.get(game.id) ?? {};
    const check = (kind: Check, title: string, fn: (p: Probe) => void): void => {
      const problem = known[kind];
      if (problem !== undefined) it.todo(`${game.id}: ${problem}`);
      else
        it(`${game.id}: ${title}`, async () => {
          fn(runCase(await game.load(), game.miniGameId, game.trigger));
        });
    };
    check('reduced', 'runs no position, scale or progress tween when reduced', (p) =>
      expect(p.motionTweens).toEqual([]),
    );
    check('switch', 'kills running tweens when reduced motion switches on', (p) => {
      if (game.trigger) expect(p.started).toBeGreaterThan(0);
      expect(p.stillRunning).toEqual([]);
    });
  }
});
