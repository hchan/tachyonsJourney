import { describe, expect, it } from 'vitest';
import type { Chapter } from '../story/types';
import { parseMiniGameJump } from './devJump';
import { SceneKey } from './scenes/keys';

const chapters = [
  { id: 'ch05-goldilocks-zone', miniGame: { id: 'ch05.game' } },
  { id: 'ch10-fixture', miniGame: { id: 'ch10.game' } },
] as unknown as readonly Chapter[];
const map = { 'ch05.game': SceneKey.Zone };

describe('parseMiniGameJump', () => {
  it('resolves a mapped chapter', () => {
    expect(parseMiniGameJump('?minigame=ch05', chapters, map)).toEqual({
      chapterId: 'ch05-goldilocks-zone',
      miniGameId: 'ch05.game',
      sceneKey: SceneKey.Zone,
    });
  });
  it('falls back to the placeholder scene when unmapped', () => {
    expect(parseMiniGameJump('?minigame=ch10', chapters, map)?.sceneKey).toBe(SceneKey.MiniGame);
  });
  it('returns null for unknown chapters', () => {
    expect(parseMiniGameJump('?minigame=ch99', chapters, map)).toBeNull();
  });
  it('returns null for malformed or missing values', () => {
    for (const s of [
      '',
      '?minigame=',
      '?minigame=ch5',
      '?minigame=ch05-goldilocks-zone',
      '?minigame=CH05',
      '?minigame=ch05x',
      '?scene=fusion',
      '?minigame=__proto__',
    ])
      expect(parseMiniGameJump(s, chapters, map)).toBeNull();
  });
  it('does not treat prototype keys as mapped ids', () => {
    const odd = [
      { id: 'ch01-x', miniGame: { id: 'constructor' } },
    ] as unknown as readonly Chapter[];
    expect(parseMiniGameJump('?minigame=ch01', odd, map)?.sceneKey).toBe(SceneKey.MiniGame);
  });
  it('resolves a full id from extras, from the map alone, and rejects unknown ids', () => {
    const own = [
      {
        id: 'ch01-x',
        status: 'draft',
        steps: [],
        miniGame: { id: 'ch01.game' },
        extraMiniGames: [{ id: 'ch01.spin', mission: 'm' }],
      },
    ] as unknown as readonly Chapter[];
    const m = { 'ch01.spin': SceneKey.Spin, 'ch02.kitchen': SceneKey.Kitchen };
    const spin = parseMiniGameJump('?minigame=ch01.spin', own, m);
    expect(spin?.sceneKey).toBe(SceneKey.Spin);
    expect(spin?.spec?.mission).toBe('m');
    const kitchen = parseMiniGameJump('?minigame=ch02.kitchen', own, m);
    expect(kitchen?.sceneKey).toBe(SceneKey.Kitchen);
    expect(kitchen?.spec?.id).toBe('ch02.kitchen');
    expect(kitchen?.chapter?.steps).toEqual([{ kind: 'minigame', miniGameId: 'ch02.kitchen' }]);
    expect(parseMiniGameJump('?minigame=ch09.nope', own, m)).toBeNull();
  });
});
