import { describe, expect, it, vi } from 'vitest';
import { SOUND_CUE_EVENT } from '../../core/audio/cueEvents';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
// winSparkle has its own tests, and the harness has no textures.
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('./testing/sceneHarness');
const { MiniGameScene } = await import('./MiniGameScene');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { LAZY_SCENE_LOADERS } = await import('../scenes/lazyScenes');

/**
 * Late-result contract. After a mid-game shutdown nothing may be reported: not from a timer, a
 * key, or a listener left on the shared game event bus (which outlives the scene).
 * Miss once, shut down, run 10 s of frames, fire any live timer, emit a cue on the shared bus,
 * press Enter and Space: `results` stays empty.
 * The shared-bus check guards future subscribers: no scene subscribes to the bus today.
 */

type SceneClass = new () => object;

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

/** What got reported after the shutdown. */
function lateResults(Scene: SceneClass, id: string): string[] {
  const h = createSceneHarness(Scene, { init: initFor(id), browserButtons: true });
  try {
    h.create();
    (h.scene as unknown as { missed(): void }).missed();
    h.shutdown();
    h.update(10000);
    h.fireAllTimers();
    // Other scenes keep using the shared bus after this one is gone.
    (
      h.scene as unknown as { game: { events: { emit(n: string, id: string): void } } }
    ).game.events.emit(SOUND_CUE_EVENT, 'tick');
    h.press('Enter');
    h.press(' ');
    h.update(10000);
    return [...h.results, ...h.finishEvents].map((r) => JSON.stringify(r));
  } finally {
    h.restore();
  }
}

/** Deliberately broken: a listener on the shared bus is never removed and wins. */
class LeakyStub extends MiniGameScene {
  protected build(): void {
    this.game.events.on(SOUND_CUE_EVENT, (id: unknown) => void (id === 'tick' && this.win()));
  }
  protected resetAttempt(): void {}
}

/** Deliberately broken: a timer that survives shutdown and wins (not tracked by the scene). */
class TimerStub extends MiniGameScene {
  protected build(): void {
    this.time.addEvent({ delay: 1000, callback: () => this.win() });
  }
  protected resetAttempt(): void {}
}

describe('fireAllTimers positive control', () => {
  it('reports a timer that survives shutdown', () => {
    class SurvivorStub extends MiniGameScene {
      protected build(): void {
        // A raw timer the scene does not track, so the base shutdown cannot clear it.
        this.time.addEvent({ delay: 1000, callback: () => this.win() });
        this.onTeardown(() => {});
      }
      protected resetAttempt(): void {}
    }
    const h = createSceneHarness(SurvivorStub as unknown as SceneClass, {
      init: initFor('stub.survivor'),
      browserButtons: true,
    });
    try {
      h.create();
      h.shutdown();
      // Undo the base removeAllEvents so the timer really survives.
      h.timers.forEach((t) => (t.removed = false));
      h.fireAllTimers();
      expect(h.results.length + h.finishEvents.length).toBeGreaterThan(0);
    } finally {
      h.restore();
    }
  });
});

describe('nothing is reported after a mid-game shutdown', () => {
  it('the checker catches a stub whose game.events listener is never removed', () => {
    expect(lateResults(LeakyStub as unknown as SceneClass, 'stub.leaky')).not.toEqual([]);
  });

  it('the checker sees a fixed stub as clean', () => {
    class CleanStub extends MiniGameScene {
      protected build(): void {
        const fn = (id: unknown): void => void (id === 'tick' && this.win());
        this.game.events.on(SOUND_CUE_EVENT, fn);
        this.onTeardown(() => this.game.events.off(SOUND_CUE_EVENT, fn));
      }
      protected resetAttempt(): void {}
    }
    expect(lateResults(CleanStub as unknown as SceneClass, 'stub.clean')).toEqual([]);
  });

  it('the timer stub is cleared by the base shutdown (removeAllEvents)', () => {
    expect(lateResults(TimerStub as unknown as SceneClass, 'stub.timer')).toEqual([]);
  });

  for (const [id, key] of Object.entries(MINIGAME_SCENES)) {
    it(`${id} (${key}) reports nothing after a shutdown`, async () => {
      const load = LAZY_SCENE_LOADERS[key];
      if (load === undefined) throw new Error(`no loader for ${key}`);
      const Scene = (await load()) as unknown as SceneClass;
      expect(lateResults(Scene, id)).toEqual([]);
    });
  }
});
