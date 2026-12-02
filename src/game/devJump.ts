import type { Chapter, MiniGameSpec } from '../story/types';
import { SceneKey } from './scenes/keys';

/** Where `?minigame=chNN` should land. */
export interface MiniGameJump {
  readonly chapterId: Chapter['id'];
  readonly miniGameId: string;
  readonly sceneKey: SceneKey;
  /** Set for a full id (`ch02.kitchen`): the spec, and the owning chapter cut to that one step (same id, to swap into the Director's list). */
  readonly spec?: MiniGameSpec;
  readonly chapter?: Chapter;
}

const PARAM = /^ch\d{2}$/;
const FULL = /^ch\d{2}\.[a-z]+$/;

/**
 * Pure parse of a dev `?minigame=chNN` query. Returns null for a missing, malformed
 * or unknown value. Ids absent from `map` fall back to the placeholder scene.
 */
export function parseMiniGameJump(
  search: string,
  chapters: readonly Pick<Chapter, 'id' | 'miniGame'>[] | readonly Chapter[],
  map: Readonly<Record<string, SceneKey>>,
): MiniGameJump | null {
  const value = new URLSearchParams(search).get('minigame');
  if (value !== null && FULL.test(value)) return byId(value, chapters as readonly Chapter[], map);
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

/** A full id: a chapter's game, an extra, or (if only mapped) a neutral preview. */
function byId(
  id: string,
  chapters: readonly Chapter[],
  map: Readonly<Record<string, SceneKey>>,
): MiniGameJump | null {
  const owner = chapters.find(
    (c) => c.miniGame.id === id || c.extraMiniGames?.some((s) => s.id === id),
  );
  const found = owner && [owner.miniGame, ...(owner.extraMiniGames ?? [])].find((s) => s.id === id);
  const base = owner ?? chapters[0];
  if (!Object.hasOwn(map, id) || !base) return null;
  const spec: MiniGameSpec = found ?? {
    id,
    family: 'placeholder',
    mission: 'Preview: try this mini-game on its own.',
    howToPlay: 'Follow the on-screen controls.',
    hint: 'Take your time and try again.',
  };
  const chapter: Chapter = {
    ...base,
    status: 'draft',
    steps: [{ kind: 'minigame', miniGameId: id }],
    miniGame: spec,
    extraMiniGames: undefined,
  };
  return { chapterId: chapter.id, miniGameId: id, sceneKey: map[id]!, spec, chapter };
}
