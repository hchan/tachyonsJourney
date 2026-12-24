import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('./testing/sceneHarness');
const { MiniGameScene } = await import('./MiniGameScene');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { LAZY_SCENE_LOADERS } = await import('../scenes/lazyScenes');

/**
 * Panel-open contract for pointer and frame input. Dodge (ch01.game, ch11.game) has no buttons: the
 * game's own miss opens the panel, then pointer down/move/up, arrow keys and more frames must not
 * count a second miss, end the game, show Skip or move the player. TimingRing (ch06.game) is tapped
 * through the scene input.
 */

type SceneClass = new () => object;
type Harness = ReturnType<typeof createSceneHarness>;
interface Driven {
  failedAttempts: number;
  player?: { x: number; y: number };
}
interface Pointerish {
  worldX: number;
  worldY: number;
}

function initFor(id: string): MiniGameInit {
  const spec: MiniGameSpec = {
    id,
    family: 'tap-sync',
    mission: 'm',
    howToPlay: 'h',
    hint: 'Shared hint',
  };
  return {
    chapterId: 'ch02-lost-and-alone',
    spec,
    difficulty: 'normal',
    reducedMotion: false,
    seed: 1,
  } as MiniGameInit;
}

const panelUp = (h: Harness): boolean => h.panelButton('Try again')?.hidden === false;

/** What a stuck-open panel must not change, read after each poke. */
function snapshot(h: Harness): string {
  const d = h.scene as unknown as Driven;
  return JSON.stringify([
    d.failedAttempts,
    h.results.length,
    h.panelButton('Skip for now')?.hidden === false,
    d.player,
  ]);
}

interface Probe {
  /** Runs frames or taps until the game's own miss opens the panel. */
  open(h: Harness): void;
  /** Input to send at the open panel; each must leave the snapshot unchanged. */
  pokes(h: Harness): (() => void)[];
}

function violations(
  Scene: SceneClass,
  id: string,
  probe: Probe,
): { bad: string[]; opened: boolean } {
  const bad: string[] = [];
  const h = createSceneHarness(Scene, { init: initFor(id) });
  try {
    h.create();
    probe.open(h);
    const opened = panelUp(h);
    if (!opened) return { bad, opened };
    const before = snapshot(h);
    probe.pokes(h).forEach((poke, i) => {
      poke();
      if (snapshot(h) !== before) bad.push(`poke ${i} changed ${before} to ${snapshot(h)}`);
    });
    h.shutdown();
    return { bad, opened };
  } finally {
    h.restore();
  }
}

const pointer = (h: Harness, ev: string, x: number, y: number): void => {
  const p: Pointerish = { worldX: x, worldY: y };
  (h.scene as unknown as { input: { emit(e: string, p: Pointerish): void } }).input.emit(ev, p);
};

const dodgeProbe: Probe = {
  open(h) {
    // A stationary player may win (star variant) or never be hit: steer at the nearest hazard so
    // the game's own bumps or range loss end the attempt tired.
    const d = h.scene as unknown as { hazards: { x: number; y: number }[] };
    pointer(h, 'pointerdown', 1200, 700);
    for (let i = 0; i < 20000 && !panelUp(h) && h.results.length === 0; i++) {
      const t = d.hazards[0];
      if (t) pointer(h, 'pointermove', t.x, t.y);
      h.update(16);
    }
    pointer(h, 'pointerup', 0, 0);
  },
  pokes: (h) => [
    () => pointer(h, 'pointerdown', 900, 100),
    () => pointer(h, 'pointermove', 1000, 500),
    () => h.update(16),
    () => pointer(h, 'pointerup', 1000, 500),
    () => {
      for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
        h.blur();
        h.press(k);
        h.update(16);
      }
    },
    () => {
      for (let i = 0; i < 120; i++) h.update(16);
    },
  ],
};

const tapZone = (h: Harness): void => {
  for (const z of h.zones) z.emit('pointerdown');
};

const tapCanvas = (h: Harness): void => pointer(h, 'pointerdown', 640, 360);

const timingProbe: Probe = {
  open(h) {
    // The first miss is a free warm-up; tap off-beat until the second opens the panel.
    for (let i = 0; i < 40 && !panelUp(h) && h.results.length === 0; i++) {
      h.update(16);
      tapCanvas(h);
    }
  },
  pokes: (h) => [
    () => tapCanvas(h),
    () => {
      tapCanvas(h);
      h.update(16);
      tapCanvas(h);
    },
    () => {
      h.blur();
      h.press(' ');
    },
  ],
};

/** Deliberately broken: pointerdown misses without checking the panel. */
class UnguardedPointerStub extends MiniGameScene {
  protected build(): void {
    this.input.on('pointerdown', () => this.missed());
  }
  protected resetAttempt(): void {}
}

/** Deliberately broken: its zone misses without checking the panel. */
class UnguardedZoneStub extends MiniGameScene {
  protected build(): void {
    this.add
      .zone(0, 0, 10, 10)
      .setInteractive()
      .on('pointerdown', () => this.missed());
  }
  protected resetAttempt(): void {}
}

const stubProbe = (open: (h: Harness) => void, poke: (h: Harness) => void): Probe => ({
  open,
  pokes: (h) => [() => poke(h)],
});

describe('pointer and frame input is ignored while the attempt panel is open', () => {
  it('the checker catches a pointerdown handler that misses behind the panel', () => {
    const probe = stubProbe(
      (h) => (h.scene as unknown as { missed(): void }).missed(),
      (h) => pointer(h, 'pointerdown', 1, 1),
    );
    const r = violations(UnguardedPointerStub as unknown as SceneClass, 'stub.pointer', probe);
    expect(r.opened).toBe(true);
    expect(r.bad.length).toBeGreaterThan(0);
  });

  it('the checker catches a zone press that misses behind the panel', () => {
    const probe = stubProbe(
      (h) => (h.scene as unknown as { missed(): void }).missed(),
      (h) => tapZone(h),
    );
    const r = violations(UnguardedZoneStub as unknown as SceneClass, 'stub.zone', probe);
    expect(r.opened).toBe(true);
    expect(r.bad.length).toBeGreaterThan(0);
  });

  const games: [string, Probe][] = [
    ['ch01.game', dodgeProbe],
    ['ch11.game', dodgeProbe],
    ['ch06.game', timingProbe],
  ];
  for (const [id, probe] of games) {
    it(`${id} ignores pointer, keys and frames while its panel is open`, async () => {
      const key = MINIGAME_SCENES[id] as keyof typeof LAZY_SCENE_LOADERS;
      const load = LAZY_SCENE_LOADERS[key];
      if (load === undefined) throw new Error(`no loader for ${id}`);
      const Scene = (await load()) as unknown as SceneClass;
      const r = violations(Scene, id, probe);
      expect(r.opened).toBe(true);
      expect(r.bad).toEqual([]);
    });
  }
});
