import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../../story/chapters/index';
import { SCENE_KEYS } from './keys';
import { MINIGAME_SCENES } from './minigameMap';

describe('MINIGAME_SCENES', () => {
  const ids = new Set(
    CHAPTERS.flatMap((c) => c.steps.flatMap((s) => (s.kind === 'minigame' ? [s.miniGameId] : []))),
  );

  it('maps only mini-game ids that exist in the chapters', () => {
    for (const id of Object.keys(MINIGAME_SCENES)) expect(ids.has(id)).toBe(true);
  });

  it('maps only to known scene keys', () => {
    for (const key of Object.values(MINIGAME_SCENES)) expect(SCENE_KEYS).toContain(key);
  });
});
