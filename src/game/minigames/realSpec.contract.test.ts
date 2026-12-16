import { describe, expect, it, vi } from 'vitest';
import { CHAPTERS } from '../../story/chapters';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());

const { createSceneHarness } = await import('./testing/sceneHarness');
const { MiniGameScene } = await import('./MiniGameScene');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { LAZY_SCENE_LOADERS } = await import('../scenes/lazyScenes');

/**
 * Real-spec contract: the shared tests use a made-up spec. Here every game id in MINIGAME_SCENES
 * runs with the spec its chapter really declares. One miss shows that chapter's own hint (and no
 * Skip); a second miss shows Skip, which reports `skipped`.
 */

type SceneClass = new () => object;

/** The real spec for a game id and the chapter that owns it, or undefined. */
function realSpec(
  id: string,
): { chapterId: MiniGameInit['chapterId']; spec: MiniGameSpec } | undefined {
  for (const ch of CHAPTERS) {
    const spec = [ch.miniGame, ...(ch.extraMiniGames ?? [])].find((s) => s.id === id);
    if (spec !== undefined) return { chapterId: ch.id, spec };
  }
  return undefined;
}

/** True when a visible node of the snapshot (`tag|hidden-flag|attrs|className|text`) has this text. */
function textShown(snapshot: string, text: string): boolean {
  return snapshot.split('\n').some((l) => l.endsWith('|' + text) && l.split('|')[1] !== 'hidden');
}

/** Returns every contract violation found (empty = the scene shows the chapter's real hint). */
function violations(Scene: SceneClass, id: string): string[] {
  const found = realSpec(id);
  if (found === undefined) return [`no chapter declares ${id}`];
  const { chapterId, spec } = found;
  const bad: string[] = [];
  const init = { chapterId, spec, difficulty: 'normal', reducedMotion: false, seed: 1 };
  const h = createSceneHarness(Scene, { init: init as MiniGameInit });
  try {
    h.create();
    const driven = h.scene as unknown as { missed(): void };
    driven.missed();
    if (!textShown(h.domSnapshot(), spec.hint)) bad.push('real hint not shown after one miss');
    if (h.panelButton('Skip for now')?.hidden !== true) bad.push('skip shown after one miss');
    h.click(h.panelButton('Try again'));
    driven.missed();
    const skip = h.panelButton('Skip for now');
    if (skip === undefined || skip.hidden) {
      bad.push('no skip after two misses');
      return bad;
    }
    h.click(skip);
    const r = h.results[0];
    if (h.results.length !== 1 || r?.outcome !== 'skipped') bad.push('skip did not report skipped');
    if (r?.miniGameId !== id || r.chapterId !== chapterId) bad.push('result names the wrong game');
    h.shutdown();
  } finally {
    h.restore();
  }
  return bad;
}

/** Deliberately broken: ignores spec.hint and shows a fixed text instead. */
class IgnoresHintStub extends MiniGameScene {
  protected build(): void {
    this.miniInit = { ...this.miniInit, spec: { ...this.miniInit.spec, hint: 'Shared hint' } };
  }
  protected resetAttempt(): void {}
}

describe('every mini-game shows its chapter real hint and offers Skip', () => {
  it('the checker catches a scene that ignores spec.hint', () => {
    const id = Object.keys(MINIGAME_SCENES)[0] ?? '';
    expect(violations(IgnoresHintStub as unknown as SceneClass, id)).toContain(
      'real hint not shown after one miss',
    );
  });

  const entries = Object.entries(MINIGAME_SCENES);
  it('maps something to check', () => expect(entries.length).toBeGreaterThan(0));

  for (const [id, key] of entries) {
    it(`${id} (${key})`, async () => {
      const load = LAZY_SCENE_LOADERS[key];
      if (load === undefined) throw new Error(`no loader for ${key}`);
      const Scene = (await load()) as unknown as SceneClass;
      expect(violations(Scene, id)).toEqual([]);
    });
  }
});
