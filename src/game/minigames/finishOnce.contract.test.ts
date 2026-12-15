import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameResult, MiniGameSpec } from '../../story/types';
import type { FakeNode } from './testing/sceneHarness';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
// winSparkle has its own tests, and the harness has no textures.
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('./testing/sceneHarness');
const { MiniGameScene, MINIGAME_FINISH_EVENT } = await import('./MiniGameScene');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { LAZY_SCENE_LOADERS } = await import('../scenes/lazyScenes');

/**
 * Cross-game contract: once a mini-game is finished, nothing reports a second result. After two
 * misses the child clicks Skip, then Skip again, Try again and misses once more: still exactly
 * one result and one minigame-finish event, and the panel buttons and Hint stay hidden.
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

function hintButton(): FakeNode | undefined {
  return (globalThis as unknown as { document: { body: { all(): FakeNode[] } } }).document.body
    .all()
    .find((n) => n.tag === 'button' && n.attrs['data-hint-button'] !== undefined);
}

/** Returns every contract violation found (empty = the scene keeps the contract). */
function violations(Scene: SceneClass, id: string, reducedMotion: boolean): string[] {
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
    if (hintButton() === undefined)
      return ['Hint button (data-hint-button) not found before finishing'];
    h.click(skip);
    if (h.results.length !== 1) bad.push(`${h.results.length} results after the first Skip, not 1`);
    h.click(skip);
    h.click(h.panelButton('Try again'));
    driven.missed();
    if (h.results.length !== 1) bad.push(`${h.results.length} results reported, not 1`);
    if (h.finishEvents.length !== 1)
      bad.push(`${h.finishEvents.length} minigame-finish events, not 1`);
    for (const label of ['Skip for now', 'Try again', 'Hint']) {
      const b = label === 'Hint' ? hintButton() : h.panelButton(label);
      if (b !== undefined && !b.hidden) bad.push(`${label} is visible after the game finished`);
    }
    h.shutdown();
  } finally {
    h.restore();
  }
  return bad;
}

/** Deliberately broken: Skip reports straight to the callback and event, bypassing the flow. */
class DirectSkipStub extends MiniGameScene {
  private onFinish: ((r: MiniGameResult) => void) | undefined;
  init(data: { init: MiniGameInit; onFinish?: (r: MiniGameResult) => void }): void {
    this.onFinish = data.onFinish;
    super.init(data as never);
  }
  protected build(): void {}
  protected resetAttempt(): void {}
  protected skip(): void {
    const r: MiniGameResult = {
      chapterId: this.miniInit.chapterId,
      miniGameId: this.miniInit.spec.id,
      outcome: 'skipped',
      failedAttempts: 2,
    };
    this.onFinish?.(r);
    this.events.emit(MINIGAME_FINISH_EVENT, r);
  }
}

describe('no mini-game reports a second result after it is finished', () => {
  it('the checker catches a Skip that bypasses the flow', () => {
    const bad = violations(DirectSkipStub as unknown as SceneClass, 'stub.direct', false);
    expect(bad).toContain('2 results reported, not 1');
    expect(bad).toContain('2 minigame-finish events, not 1');
  });

  const entries = Object.entries(MINIGAME_SCENES);
  it('maps something to check', () => expect(entries.length).toBeGreaterThan(0));

  for (const [id, key] of entries) {
    for (const reducedMotion of [false, true]) {
      it(`${id} (${key}, reducedMotion=${reducedMotion})`, async () => {
        const load = LAZY_SCENE_LOADERS[key];
        if (load === undefined) throw new Error(`no loader for ${key}`);
        const Scene = (await load()) as unknown as SceneClass;
        expect(violations(Scene, id, reducedMotion)).toEqual([]);
      });
    }
  }
});
