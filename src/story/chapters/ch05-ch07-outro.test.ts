import { describe, expect, it } from 'vitest';
import { ch05 } from './ch05-goldilocks-zone';
import { ch07 } from './ch07-a-planet-called-earth';

function lastStep(ch: typeof ch05) {
  return ch.steps[ch.steps.length - 1]!;
}

describe('ch05 and ch07 outro beats and art', () => {
  for (const ch of [ch05, ch07]) {
    it(`${ch.id} ends with a story beat after the mini-game`, () => {
      const gameAt = ch.steps.findIndex((s) => s.kind === 'minigame');
      expect(gameAt).toBeGreaterThanOrEqual(0);
      const last = lastStep(ch);
      expect(gameAt).toBeLessThan(ch.steps.length - 1);
      expect(last.kind).toBe('story');
      if (last.kind !== 'story') return;
      const beat = ch.beats.find((b) => b.id === last.beatId);
      expect(beat?.lines.length).toBeGreaterThan(0);
    });
  }

  it('ch05 outro mentions Donum', () => {
    const last = lastStep(ch05);
    const beat = ch05.beats.find((b) => last.kind === 'story' && b.id === last.beatId)!;
    expect(beat.lines.map((l) => l.text).join(' ')).toContain('Donum');
  });

  it('ch05 and ch07 art', () => {
    expect(ch05.art).toEqual({ backdrop: 'star-system', props: [], cast: ['tachyon', 'garry-green'] });
    expect(ch07.art).toEqual({ backdrop: 'planet', props: [], cast: ['tachyon'] });
  });

  it('ch07 howToPlay names the real controls', () => {
    const t = ch07.miniGame!.howToPlay;
    expect(t).toMatch(/arrow/i);
    expect(t).toMatch(/Shoot/);
    expect(t).toMatch(/drag/i);
  });
});
