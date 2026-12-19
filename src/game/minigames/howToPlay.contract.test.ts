import { describe, expect, it, vi } from 'vitest';
import { CHAPTERS } from '../../story/chapters';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());

const { createSceneHarness } = await import('./testing/sceneHarness');
const { MiniGameScene } = await import('./MiniGameScene');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { LAZY_SCENE_LOADERS } = await import('../scenes/lazyScenes');

/**
 * How-to-play contract (T-1570): every game id in MINIGAME_SCENES, run with the spec its chapter
 * really declares, shows `spec.howToPlay` as visible text right after `create()`.
 */

type SceneClass = new () => object;

/** Game id to the reason it does not show howToPlay yet. Each entry has a follow-up ticket. */
export const EXEMPT: Readonly<Record<string, string>> = {
  'ch12.game': 'StringGame never renders spec.howToPlay (T-new-string-howtoplay)',
};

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

/** Returns every contract violation found (empty = the scene shows the real howToPlay line). */
function violations(Scene: SceneClass, id: string): string[] {
  const found = realSpec(id);
  if (found === undefined) return [`no chapter declares ${id}`];
  const { chapterId, spec } = found;
  const bad: string[] = [];
  const init = { chapterId, spec, difficulty: 'normal', reducedMotion: false, seed: 1 };
  const h = createSceneHarness(Scene, { init: init as MiniGameInit });
  try {
    h.create();
    if (!textShown(h.domSnapshot(), spec.howToPlay)) bad.push('howToPlay not shown after create');
    h.shutdown();
  } finally {
    h.restore();
  }
  return bad;
}

/** Deliberately broken: builds nothing, so the howToPlay line never appears. */
class HidesHowToPlayStub extends MiniGameScene {
  protected build(): void {}
  protected resetAttempt(): void {}
}

describe('every mini-game shows its real howToPlay line', () => {
  it('the checker catches a scene that hides the line', () => {
    const id = Object.keys(MINIGAME_SCENES)[0] ?? '';
    expect(violations(HidesHowToPlayStub as unknown as SceneClass, id)).toContain(
      'howToPlay not shown after create',
    );
  });

  const entries = Object.entries(MINIGAME_SCENES);
  it('maps something to check', () => expect(entries.length).toBeGreaterThan(0));

  for (const [id, key] of entries) {
    it(`${id} (${key})`, async () => {
      const load = LAZY_SCENE_LOADERS[key];
      if (load === undefined) throw new Error(`no loader for ${key}`);
      const Scene = (await load()) as unknown as SceneClass;
      if (EXEMPT[id] !== undefined) {
        expect(violations(Scene, id)).toContain('howToPlay not shown after create');
        return;
      }
      expect(violations(Scene, id)).toEqual([]);
    });
  }

  it('every exemption names a mapped game', () => {
    for (const id of Object.keys(EXEMPT)) expect(Object.keys(MINIGAME_SCENES)).toContain(id);
  });
});
