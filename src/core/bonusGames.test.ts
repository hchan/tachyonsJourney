import { describe, expect, it } from 'vitest';
import type { Chapter, ChapterId, MiniGameSpec } from '../story/types';
import { bonusGames } from './bonusGames';

function spec(id: string, mission = `mission ${id}`): MiniGameSpec {
  return { id, family: 'dodge', mission, howToPlay: 'h', hint: 'x' };
}

function chapter(
  id: string,
  title: string,
  extras: readonly MiniGameSpec[],
  stepIds: readonly string[],
  status: Chapter['status'] = 'draft',
): Chapter {
  return {
    id: id as ChapterId,
    title,
    status,
    era: 'e',
    scienceTopics: [],
    steps: stepIds.map((miniGameId) => ({ kind: 'minigame' as const, miniGameId })),
    beats: [],
    facts: [],
    miniGame: spec(`${id}-main`),
    extraMiniGames: extras,
  };
}

const registry: readonly Chapter[] = [
  chapter('ch01-she-said-yes', 'One', [spec('a'), spec('b')], ['a']),
  chapter('ch02-lost-and-alone', 'Two', [spec('c')], []),
  chapter('ch03-birth-of-gamma-ray', 'Three', [spec('d')], [], 'placeholder'),
  { ...chapter('ch04-escape-into-the-vacuum', 'Four', [], []), extraMiniGames: undefined },
];

describe('bonusGames', () => {
  it('leaves out games a step names and keeps registry order', () => {
    const list = bonusGames(registry, []);
    expect(list.map((g) => g.miniGameId)).toEqual(['b', 'c']);
  });

  it('fills chapter fields', () => {
    expect(bonusGames(registry, [])[1]).toEqual({
      miniGameId: 'c',
      chapterId: 'ch02-lost-and-alone',
      chapterNumber: 2,
      chapterTitle: 'Two',
      mission: 'mission c',
      unlocked: false,
    });
  });

  it('unlocks only completed chapters and ignores unknown ids', () => {
    const list = bonusGames(registry, ['ch02-lost-and-alone', 'nonsense' as ChapterId]);
    expect(list.map((g) => g.unlocked)).toEqual([false, true]);
  });

  it('skips placeholder chapters even when completed', () => {
    const list = bonusGames(registry, ['ch03-birth-of-gamma-ray']);
    expect(list.some((g) => g.miniGameId === 'd')).toBe(false);
  });
});
