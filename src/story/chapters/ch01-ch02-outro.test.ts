import { describe, expect, it } from 'vitest';
import { ch01 } from './ch01-she-said-yes';
import { ch02 } from './ch02-lost-and-alone';

describe('ch01 and ch02 outro beats', () => {
  for (const ch of [ch01, ch02]) {
    it(`${ch.id} ends with a story beat after its mini-game`, () => {
      const last = ch.steps[ch.steps.length - 1]!;
      const gameAt = ch.steps.findIndex((s) => s.kind === 'minigame');
      expect(gameAt).toBeGreaterThanOrEqual(0);
      expect(gameAt).toBeLessThan(ch.steps.length - 1);
      expect(last.kind).toBe('story');
      if (last.kind !== 'story') return;
      const beat = ch.beats.find((b) => b.id === last.beatId);
      expect(beat?.lines.length).toBeGreaterThan(0);
    });
  }

  it('ch01 keeps both mini-games', () => {
    expect(ch01.steps.filter((s) => s.kind === 'minigame')).toHaveLength(2);
  });

  it('ch02 plays Star Kitchen right after its first game and before the fusion facts', () => {
    const at = (i: number) => ch02.steps[i];
    const game = ch02.steps.findIndex((s) => s.kind === 'minigame' && s.miniGameId === 'ch02.game');
    expect(game).toBeGreaterThanOrEqual(0);
    expect(at(game + 1)).toEqual({ kind: 'minigame', miniGameId: 'ch02.kitchen' });
    expect(at(game + 2)?.kind).toBe('facts');
  });
});
