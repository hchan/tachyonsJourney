import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
// winSparkle has its own tests, and the harness has no textures.
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('./testing/sceneHarness');
const { MiniGameScene } = await import('./MiniGameScene');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { LAZY_SCENE_LOADERS } = await import('../scenes/lazyScenes');

/**
 * Long-frame contract (a tab returning after 10 s). Owner decision: a hidden-tab gap is never a
 * miss. For every scene in MINIGAME_SCENES, one 10 s frame plus a 10 s jump of the scene clock
 * (Fusion and TimingRingGame read time.now directly) must count no miss (no fail cue), open no
 * panel and report no result. Exemptions go in LONG_FRAME_EXEMPT with the ticket id.
 */

type SceneClass = new () => object;

/** Scene class name to the reason (with ticket id) it is exempt. Empty: none fail today. */
const LONG_FRAME_EXEMPT: Readonly<Record<string, string>> = {};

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

/** Returns what a 10 s gap wrongly caused (empty = clean). */
function afterGap(Scene: SceneClass, id: string): string[] {
  const bad: string[] = [];
  const h = createSceneHarness(Scene, { init: initFor(id) });
  try {
    h.create();
    h.update(16);
    // The clock jump: the frame's own delta advances it by another 10 s.
    (h.scene as unknown as { time: { now: number } }).time.now += 10_000;
    h.update(10_000);
    h.update(16);
    if (h.cues.includes('fail')) bad.push('a miss was counted');
    if (h.panelButton('Try again')?.hidden === false) bad.push('a panel opened');
    if (h.results.length > 0) bad.push('a result was reported');
  } finally {
    h.shutdown();
    h.restore();
  }
  return bad;
}

/** Deliberately broken: it misses when the clock is more than 5 s past its start. */
class StaleClockStub extends MiniGameScene {
  private startedAt = 0;
  protected build(): void {
    this.startedAt = this.time.now;
  }
  update(): void {
    if (this.time.now - this.startedAt > 5000) this.missed();
  }
  protected resetAttempt(): void {}
}

describe('a hidden-tab gap is never a miss', () => {
  it('the checker catches a game that misses on a stale clock', () => {
    expect(afterGap(StaleClockStub as unknown as SceneClass, 'stub.stale')).toContain(
      'a miss was counted',
    );
  });

  const entries = Object.entries(MINIGAME_SCENES);
  it('maps something to check', () => expect(entries.length).toBeGreaterThan(0));

  for (const [id, key] of entries) {
    it(`${id} (${key})`, async () => {
      const load = LAZY_SCENE_LOADERS[key];
      if (load === undefined) throw new Error(`no loader for ${key}`);
      const Scene = (await load()) as unknown as SceneClass;
      if (Scene.name in LONG_FRAME_EXEMPT) return;
      expect(afterGap(Scene, id)).toEqual([]);
    });
  }
});
