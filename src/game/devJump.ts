import type { Chapter } from '../story/types';
import { SceneKey } from './scenes/keys';

/** Where `?minigame=chNN` should land. */
export interface MiniGameJump {
  readonly chapterId: string;
  readonly miniGameId: string;
  readonly sceneKey: SceneKey;
}

const PARAM = /^ch\d{2}$/;

/**
 * Pure parse of a dev `?minigame=chNN` query. Returns null for a missing, malformed
 * or unknown value. Ids absent from `map` fall back to the placeholder scene.
 */
export function parseMiniGameJump(
  search: string,
  chapters: readonly Pick<Chapter, 'id' | 'miniGame'>[],
  map: Readonly<Record<string, SceneKey>>,
): MiniGameJump | null {
  const value = new URLSearchParams(search).get('minigame');
  if (value === null || !PARAM.test(value)) return null;
  const chapter = chapters.find((c) => c.id.startsWith(`${value}-`));
  if (!chapter) return null;
  const miniGameId = chapter.miniGame.id;
  return {
    chapterId: chapter.id,
    miniGameId,
    sceneKey: Object.hasOwn(map, miniGameId) ? map[miniGameId]! : SceneKey.MiniGame,
  };
}
