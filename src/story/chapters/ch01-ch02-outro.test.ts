import { describe, expect, it } from 'vitest';
import { ch01 } from './ch01-she-said-yes';
import { ch02 } from './ch02-lost-and-alone';

describe('ch01 and ch02 outro beats', () => {
  for (const ch of [ch01]) {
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

  it('ch01 Big Bang line anchors "it" with "mid-spin"', () => {
    const lines = ch01.beats.find((b) => b.id === 'ch01.bang')?.lines ?? [];
    expect(lines.some((l) => l.text.startsWith('And then, mid-spin ... it happened.'))).toBe(true);
  });

  it('ch01 keeps both mini-games', () => {
    expect(ch01.steps.filter((s) => s.kind === 'minigame')).toHaveLength(2);
  });

  it('ch01 shows the 3 spin facts right after the spin game and the other 5 after the bang', () => {
    const spinAt = ch01.steps.findIndex((s) => s.kind === 'minigame' && s.miniGameId === 'ch01.spin');
    expect(ch01.steps[spinAt + 1]).toEqual({
      kind: 'facts',
      factIds: ['ch01.fact.entangled', 'ch01.fact.no-signal', 'ch01.fact.inside'],
    });
    const bangAt = ch01.steps.findIndex((s) => s.kind === 'story' && s.beatId === 'ch01.bang');
    expect(ch01.steps[bangAt + 1]).toEqual({
      kind: 'facts',
      factIds: [
        'ch01.fact.big-bang',
        'ch01.fact.singularity',
        'ch01.fact.planck',
        'ch01.fact.planck-unknown',
        'ch01.fact.tachyon',
      ],
    });
  });

  it('ch02 plays the shine beat, then Star Kitchen, then the fusion facts last', () => {
    expect(ch02.steps).toEqual([
      { kind: 'story', beatId: 'ch02.alone' },
      { kind: 'story', beatId: 'ch02.wedding' },
      { kind: 'minigame', miniGameId: 'ch02.game' },
      { kind: 'story', beatId: 'ch02.shine' },
      { kind: 'minigame', miniGameId: 'ch02.kitchen' },
      { kind: 'facts', factIds: ['ch02.fact.fusion', 'ch02.fact.first-stars'] },
    ]);
  });
});
