import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness, FakeEmitter } = await import('./testing/sceneHarness');
const { MiniGameScene } = await import('./MiniGameScene');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { SceneKey } = await import('../scenes/keys');
const { platformAt } = await import('../../core/platformer');
const { DODGE_PLAY_W } = await import('../../core/dodge');

/**
 * Reduced-motion contract for per-frame motion (reducedMotion.contract.test.ts only sees tweens).
 * Each MINIGAME_SCENES scene has one row: a probe that reads ONE decorative value which changes
 * with time while the game's update() runs, or a reasoned exemption.
 *
 *  1. Built with reduced motion on, update() stepped: the probe value stays still.
 *  2. Built with motion on (the probe must move, so a dead probe cannot pass), then the registry
 *     `reducedMotion` key flips on through `changedata-reducedMotion`: after the flip the value
 *     stays still.
 *
 * `calmer` is the one softer mode: the game's documented design is slower, not still (Dodge
 * stars), so the reduced drift must be strictly smaller than the motion-on drift.
 * Probes read private fields through a typed cast.
 */

type SceneClass = new () => object;
type Any = Record<string, unknown>;

interface Row {
  /** A representative MINIGAME_SCENES id (read as text by contractIds.test.ts). */
  miniGameId: string;
  load: () => Promise<SceneClass>;
  /** Present: the row is exempt and runs no check. Say why, and name the ticket for a real gap. */
  exempt?: string;
  mode?: 'still' | 'calmer';
  /** Reads the decorative value (a number) from the scene. */
  probe?: (scene: Any) => number;
}

const ROWS: Readonly<Record<string, Row>> = {
  [SceneKey.Barcode]: {
    miniGameId: 'ch04.barcode',
    load: async () => (await import('./barcode/StarBarcodeGame')).StarBarcodeGame,
    exempt: 'no update(): motion is tweens only, covered by reducedMotion.contract.test.ts',
  },
  [SceneKey.ColourPick]: {
    miniGameId: 'ch04.game',
    load: async () => (await import('./colourpick/ColourPickGame')).ColourPickGame,
    exempt: 'no update() and no motion at all',
  },
  [SceneKey.Dodge]: {
    miniGameId: 'ch01.game',
    load: async () => (await import('./dodge/DodgeGame')).DodgeGame,
    mode: 'calmer',
    // Star field drift (x of the first star). Documented design: slower, not still.
    probe: (s) => ((s.stars as { x: number }[])[0] as { x: number }).x,
  },
  [SceneKey.Force]: {
    miniGameId: 'ch09.force',
    load: async () => (await import('./force/ForceGame')).ForceGame,
    exempt: 'no update() and no per-frame motion: the wire wobble is a tween',
  },
  [SceneKey.Fossils]: {
    miniGameId: 'ch08.fossils',
    load: async () => (await import('./fossils/FossilLayersGame')).FossilLayersGame,
    exempt: 'no update(): motion is tweens only, covered by reducedMotion.contract.test.ts',
  },
  [SceneKey.Fusion]: {
    miniGameId: 'ch02.game',
    load: async () => (await import('./fusion/FusionGame')).FusionGame,
    mode: 'still',
    // Electron orbit: the x of the last setPosition on Harry's electron (proton and electron are swapped for plain recorders, as the harness sprites are proxies).
    probe: (s) => {
      const harry = (s.actors as { harry: { electron: Any; proton: Any } }).harry;
      if (!('__recorder' in harry.electron)) {
        harry.proton = { x: 300, y: 300, depth: 0 };
        harry.electron = {
          __recorder: true,
          __x: 0,
          setPosition(x: number) {
            this.__x = x;
          },
          setDepth() {},
        };
      }
      return (harry.electron as { __x: number }).__x;
    },
  },
  [SceneKey.Kitchen]: {
    miniGameId: 'ch02.kitchen',
    load: async () => (await import('./kitchen/StarKitchenGame')).StarKitchenGame,
    exempt: 'no update(): motion is tweens only, covered by reducedMotion.contract.test.ts',
  },
  [SceneKey.Platformer]: {
    miniGameId: 'ch03.game',
    load: async () => (await import('./platformer/PlatformerGame')).PlatformerGame,
    mode: 'still',
    // Moving windows: summed x offset of every platform at the player's clock.
    probe: (s) => {
      const level = s.level as { platforms: Parameters<typeof platformAt>[0][] };
      const time = (s.player as { time: number }).time;
      return level.platforms.reduce((sum, p) => sum + platformAt(p, time).x, 0);
    },
  },
  [SceneKey.Ratio]: {
    miniGameId: 'ch09.game',
    load: async () => (await import('./ratio/RatioMixerGame')).RatioMixerGame,
    exempt: 'no update(): motion is tweens only, covered by reducedMotion.contract.test.ts',
  },
  [SceneKey.Redshift]: {
    miniGameId: 'ch10.redshift',
    load: async () => (await import('./redshift/RedshiftGame')).RedshiftGame,
    exempt: 'no update() and no per-frame motion',
  },
  [SceneKey.Spin]: {
    miniGameId: 'ch01.spin',
    load: async () => (await import('./spinpair/SpinPairGame')).SpinPairGame,
    exempt: 'no update(): playback is time.delayedCall, no per-frame value',
  },
  [SceneKey.StringPath]: {
    miniGameId: 'ch12.game',
    load: async () => (await import('./string/StringGame')).StringGame,
    mode: 'still',
    // String sway at a fixed x, from the scene's own elapsed clock.
    probe: (s) => (s.bend as (x: number, shake: number) => number).call(s, 500, 0),
  },
  [SceneKey.Timing]: {
    miniGameId: 'ch06.game',
    load: async () => (await import('./timing/TimingRingGame')).TimingRingGame,
    exempt:
      'the orbit IS the game (a tap is timed to it), so it cannot stand still; under reduced motion its lap is at least 1.5x longer (longer still on this oval, to cap his top speed) with a matching window, asserted in TimingRingGame.test.ts',
  },
  [SceneKey.Zone]: {
    miniGameId: 'ch05.game',
    load: async () => (await import('./zone/ZoneBandGame')).ZoneBandGame,
    mode: 'still',
    // Steam puff lift, from the scene clock (the edge-mark pulse is drawn from the same flag).
    probe: (s) => (s.steamPuff as (i: number) => { lift: number }).call(s, 1).lift,
  },
};

function initFor(id: string, reducedMotion: boolean): MiniGameInit {
  const spec: MiniGameSpec = { id, family: 'tap-sync', mission: 'm', howToPlay: 'h', hint: 'A hint' };
  return {
    chapterId: 'ch02-lost-and-alone',
    spec,
    difficulty: 'normal',
    reducedMotion,
    seed: 1,
  } as MiniGameInit;
}

const FRAME_MS = 16;
const WARM = 3;
const SPAN = 40;

/** Drift of the probe over SPAN frames, wrapped for the dodge star field. */
function drift(h: { update(ms: number): void }, read: () => number): number {
  read(); // lets a probe install its recorder before the warm-up frames
  for (let i = 0; i < WARM; i++) h.update(FRAME_MS);
  const v0 = read();
  for (let i = 0; i < SPAN; i++) h.update(FRAME_MS);
  const d = Math.abs(read() - v0);
  return d > DODGE_PLAY_W / 2 ? DODGE_PLAY_W - d : d;
}

interface Result {
  /** Drift with reduced motion from the start. */
  reduced: number;
  /** Drift with motion on, before any flip. */
  motion: number;
  /** Drift after the live flip. */
  afterFlip: number;
}

function run(Scene: SceneClass, id: string, probe: (s: Any) => number): Result {
  const a = createSceneHarness(Scene, { init: initFor(id, true), registry: { reducedMotion: true } });
  let reduced: number;
  try {
    a.create();
    reduced = drift(a, () => probe(a.scene as unknown as Any));
  } finally {
    a.restore();
  }

  const values: Record<string, unknown> = { reducedMotion: false };
  const b = createSceneHarness(Scene, { init: initFor(id, false), registry: values });
  let motion: number;
  let afterFlip: number;
  try {
    const events = new FakeEmitter();
    Object.assign((b.scene as unknown as { registry: object }).registry, { events });
    b.create();
    const read = (): number => probe(b.scene as unknown as Any);
    motion = drift(b, read);
    values.reducedMotion = true;
    events.emit('changedata-reducedMotion', {}, true);
    b.update(FRAME_MS);
    afterFlip = drift(b, read);
  } finally {
    b.restore();
  }
  return { reduced, motion, afterFlip };
}

/** Deliberately broken: a wobble driven by time that never looks at reduced motion. */
class BrokenStub extends MiniGameScene {
  private t = 0;
  protected build(): void {}
  protected resetAttempt(): void {}
  update(_time: number, delta: number): void {
    this.t += delta;
  }
  get wobble(): number {
    return Math.sin(this.t / 100) * 10;
  }
}

const ids = Object.keys(MINIGAME_SCENES);

describe('per-frame mini-game motion honours reduced motion', () => {
  it('every MINIGAME_SCENES scene has a row', () => {
    const missing = [...new Set(Object.values(MINIGAME_SCENES))].filter((s) => ROWS[s] === undefined);
    expect(missing).toEqual([]);
  });

  it('every row is a probe or a reasoned exemption', () => {
    for (const [key, row] of Object.entries(ROWS)) {
      const probed = row.probe !== undefined && row.mode !== undefined && row.exempt === undefined;
      const exempt = row.probe === undefined && (row.exempt ?? '').length > 20;
      expect(probed || exempt, key).toBe(true);
    }
  });

  for (const [key, row] of Object.entries(ROWS)) {
    if (!(row.exempt ?? '').startsWith('no update()')) continue;
    it(`${key}: the "no update()" exemption is true`, async () => {
      const Cls = await row.load();
      expect(Object.hasOwn(Cls.prototype, 'update'), `${key} now has its own update(): give it a probe`).toBe(false);
    });
  }

  it('the checker catches a stub whose wobble ignores reduced motion', () => {
    const r = run(BrokenStub as unknown as SceneClass, 'stub.game', (s) => (s as { wobble: number }).wobble);
    expect(r.reduced).toBeGreaterThan(0);
    expect(r.afterFlip).toBeGreaterThan(0);
  });

  for (const [key, row] of Object.entries(ROWS)) {
    const id = ids.find((i) => MINIGAME_SCENES[i] === key) ?? row.miniGameId;
    if (row.exempt !== undefined || row.probe === undefined) {
      it.todo(`${key}: exempt, ${row.exempt}`);
      continue;
    }
    const probe = row.probe;
    it(`${key}: decorative value is still under reduced motion, and after a live switch`, async () => {
      const r = run(await row.load(), id, probe);
      expect(r.motion, 'the probe must move with motion on').toBeGreaterThan(0);
      if (row.mode === 'calmer') {
        expect(r.reduced).toBeLessThan(r.motion);
        expect(r.afterFlip).toBeLessThan(r.motion);
      } else {
        expect(r.reduced).toBe(0);
        expect(r.afterFlip).toBe(0);
      }
    });
  }
});
