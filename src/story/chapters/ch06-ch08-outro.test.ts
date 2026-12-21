import { describe, expect, it } from 'vitest';
import { ch06 } from './ch06-circle-of-life';
import { ch08 } from './ch08-dinosaurs-to-mammals';

function lastStep(ch: typeof ch06) {
  return ch.steps[ch.steps.length - 1]!;
}

describe('ch06 and ch08 outro beats and art', () => {
  for (const ch of [ch06, ch08]) {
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

  it('ch08 plays the fossil layers after the facts and before Molly, who leads to home', () => {
    const at = (pred: (s: (typeof ch08.steps)[number]) => boolean) => ch08.steps.findIndex(pred);
    const facts = at((s) => s.kind === 'facts');
    const fossils = at((s) => s.kind === 'minigame' && s.miniGameId === 'ch08.fossils');
    const game = at((s) => s.kind === 'minigame' && s.miniGameId === 'ch08.game');
    const home = at((s) => s.kind === 'story' && s.beatId === 'ch08.home');
    expect(fossils).toBeGreaterThan(facts);
    expect(fossils).toBeLessThan(game);
    expect(game).toBe(home - 1);
  });

  it('ch06 escape beat says it is a what-if', () => {
    const last = lastStep(ch06);
    const beat = ch06.beats.find((b) => last.kind === 'story' && b.id === last.beatId)!;
    expect(beat.lines.map((l) => l.text).join(' ')).toContain('what-if');
  });

  it('ch08 outro says Molly is home', () => {
    const last = lastStep(ch08);
    const beat = ch08.beats.find((b) => last.kind === 'story' && b.id === last.beatId)!;
    expect(beat.lines.map((l) => l.text).join(' ')).toContain('Molly is home');
  });

  it('art', () => {
    expect(ch06.art).toMatchObject({ backdrop: 'planet', cast: ['tachyon', 'garry-green'] });
    expect(ch08.art).toMatchObject({ backdrop: 'planet', cast: ['tachyon', 'molly'] });
  });

  it('ch08 howToPlay names the real controls', () => {
    const t = ch08.miniGame!.howToPlay;
    expect(t).toMatch(/arrow/i);
    expect(t).toMatch(/Space/);
  });
});
