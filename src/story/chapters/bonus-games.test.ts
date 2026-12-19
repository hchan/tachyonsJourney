import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, miniGameInit } from '../../core/contracts';
import { readFileSync } from 'node:fs';
import { CHAPTERS } from './index';

const BONUS = [
  { id: 'ch02.kitchen', chapter: 'ch02-lost-and-alone', family: 'merge-chain' },
  { id: 'ch04.barcode', chapter: 'ch04-escape-into-the-vacuum', family: 'line-match' },
  { id: 'ch08.fossils', chapter: 'ch08-dinosaurs-to-mammals', family: 'layer-sort' },
  { id: 'ch09.force', chapter: 'ch09-smartest-man', family: 'force-push' },
  { id: 'ch10.redshift', chapter: 'ch10-the-runaway-galaxies', family: 'redshift-sort' },
] as const;

// Story code may not import src/game, so read the scene map as text.
const SCENE_MAP = readFileSync(
  new URL('../../game/scenes/minigameMap.ts', import.meta.url),
  'utf8',
);

describe('bonus mini-game specs', () => {
  for (const b of BONUS) {
    it(`${b.id} has a full spec and a scene`, () => {
      const chapter = CHAPTERS.find((c) => c.id === b.chapter);
      expect(chapter).toBeDefined();
      const init = miniGameInit(chapter!, DEFAULT_SETTINGS, 1, b.id);
      expect(init.spec.id).toBe(b.id);
      expect(init.spec.family).toBe(b.family);
      expect(init.spec.mission.length).toBeGreaterThan(0);
      expect(init.spec.howToPlay.length).toBeGreaterThan(0);
      expect(init.spec.hint.length).toBeGreaterThan(0);
      expect(init.spec.tip?.tag).toBeDefined();
      expect(SCENE_MAP).toContain(`'${b.id}':`);
    });
  }

  it('no step names ch10.redshift, the one bonus-only game', () => {
    const named = CHAPTERS.flatMap((c) =>
      c.steps.flatMap((s) => (s.kind === 'minigame' ? [s.miniGameId] : [])),
    );
    expect(named).not.toContain('ch10.redshift');
  });

  it('ch09 plays the motor push game right after the ratio game', () => {
    const ch09 = CHAPTERS.find((c) => c.id === 'ch09-smartest-man');
    const ids = ch09!.steps.flatMap((s) => (s.kind === 'minigame' ? [s.miniGameId] : []));
    expect(ids).toEqual(['ch09.game', 'ch09.force']);
  });
});
