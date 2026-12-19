import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameResult, MiniGameSpec } from '../../story/types';
import type { FakeNode } from './testing/sceneHarness';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
// winSparkle has its own tests, and the harness has no textures.
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('./testing/sceneHarness');
const { MiniGameScene } = await import('./MiniGameScene');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { LAZY_SCENE_LOADERS } = await import('../scenes/lazyScenes');

/**
 * Cross-game contract for the keyboard Skip path. After two misses, Skip is focused and a real
 * Enter press is made, held for 5 auto-repeats: exactly one `skipped` result is reported (with
 * failedAttempts 2) and the Skip button receives exactly one click, because the held key's
 * repeats must be swallowed at the button (not only deduplicated later by the flow). A single
 * Enter with no repeats must do the same.
 */

type SceneClass = new () => object;

function initFor(id: string, reducedMotion: boolean): MiniGameInit {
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
    reducedMotion,
    seed: 1,
  } as MiniGameInit;
}

/** Returns every contract violation found (empty = the scene keeps the contract). */
function violations(
  Scene: SceneClass,
  id: string,
  reducedMotion: boolean,
  repeats: number,
): string[] {
  const bad: string[] = [];
  const h = createSceneHarness(Scene, { init: initFor(id, reducedMotion) });
  try {
    h.create();
    const driven = h.scene as unknown as { missed(): void };
    driven.missed();
    h.click(h.panelButton('Try again'));
    driven.missed();
    const skip = h.panelButton('Skip for now');
    if (skip === undefined || skip.hidden) return ['Skip not offered after two misses'];
    let clicks = 0;
    skip.addEventListener('click', () => {
      clicks += 1;
    });
    skip.focus();
    h.press('Enter', repeats);
    if (clicks !== 1)
      bad.push(`Skip got ${clicks} clicks from one Enter press (+${repeats} repeats)`);
    if (h.results.length !== 1) bad.push(`${h.results.length} results reported, not 1`);
    const r = h.results[0];
    if (r?.outcome !== 'skipped') bad.push(`outcome is ${r?.outcome}, not skipped`);
    if (r?.failedAttempts !== 2) bad.push('failedAttempts is not 2');
    h.shutdown();
  } finally {
    h.restore();
  }
  return bad;
}

/** Deliberately broken: Skip is never offered (it stays hidden). */
class NoSkipStub extends MiniGameScene {
  protected build(): void {}
  protected resetAttempt(): void {}
  missed(): void {}
}

function skipButton(): FakeNode | undefined {
  return (globalThis as unknown as { document: { body: { all(): FakeNode[] } } }).document.body
    .all()
    .find((n) => n.tag === 'button' && n.textContent === 'Skip for now');
}

/** Deliberately broken: Skip no longer swallows a held key's auto-repeats (the flow still dedups). */
class RepeatingSkipStub extends MiniGameScene {
  protected build(): void {}
  protected resetAttempt(): void {}
  missed(): void {
    super.missed();
    const skip = skipButton();
    if (skip) skip.listeners.keydown = [];
    // Focus moves to the mission line when Skip finishes: it swallows repeats too, so strip it.
    const mission = (
      globalThis as unknown as { document: { body: { all(): FakeNode[] } } }
    ).document.body
      .all()
      .find((n) => n.attrs['data-mission'] !== undefined);
    if (mission) mission.listeners.keydown = [];
  }
}

/** Deliberately broken: as above, and every Skip click reports a fresh result. */
class EveryClickSkipStub extends RepeatingSkipStub {
  private onFinish: ((r: MiniGameResult) => void) | undefined;
  init(data: { init: MiniGameInit; onFinish?: (r: MiniGameResult) => void }): void {
    this.onFinish = data.onFinish;
    super.init(data as never);
  }
  protected skip(): void {
    this.onFinish?.({
      chapterId: this.miniInit.chapterId,
      miniGameId: this.miniInit.spec.id,
      outcome: 'skipped',
      failedAttempts: 2,
    });
  }
}

/** Games that genuinely fail the contract today; they run as `it.fails` (see hintButton test). */
const KNOWN_FAILING = new Set<string>([]);

describe('every mini-game reports exactly one skipped result for a keyboard Skip', () => {
  it('the checker catches a scene that never offers Skip', () => {
    expect(violations(NoSkipStub as unknown as SceneClass, 'stub.noskip', false, 5)).toContain(
      'Skip not offered after two misses',
    );
  });

  it('the checker catches a Skip that does not swallow held-key repeats', () => {
    const bad = violations(RepeatingSkipStub as unknown as SceneClass, 'stub.repeat', false, 5);
    expect(bad).toEqual(['Skip got 6 clicks from one Enter press (+5 repeats)']);
  });

  it('the checker catches a Skip that reports a result on every click', () => {
    const bad = violations(
      EveryClickSkipStub as unknown as SceneClass,
      'stub.everyclick',
      false,
      5,
    );
    expect(bad).toContain('Skip got 6 clicks from one Enter press (+5 repeats)');
    expect(bad).toContain('6 results reported, not 1');
  });

  const entries = Object.entries(MINIGAME_SCENES);
  it('maps something to check', () => expect(entries.length).toBeGreaterThan(0));

  for (const [id, key] of entries) {
    for (const reducedMotion of [false, true]) {
      for (const repeats of [0, 5]) {
        const run = KNOWN_FAILING.has(key) ? it.fails : it;
        run(`${id} (${key}, reducedMotion=${reducedMotion}, repeats=${repeats})`, async () => {
          const load = LAZY_SCENE_LOADERS[key];
          if (load === undefined) throw new Error(`no loader for ${key}`);
          const Scene = (await load()) as unknown as SceneClass;
          expect(violations(Scene, id, reducedMotion, repeats)).toEqual([]);
        });
      }
    }
  }
});
