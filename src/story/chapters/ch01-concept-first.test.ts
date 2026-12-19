import { describe, expect, it } from 'vitest';
import { ch01 } from './ch01-she-said-yes';

const words = (s: string): number => s.trim().split(/\s+/).length;
const spin = ch01.extraMiniGames!.find((g) => g.id === 'ch01.spin')!;

describe('ch01 linked spins come before the spin game', () => {
  it('says the spins are linked in the game intro, shown at the game step', () => {
    const at = ch01.steps.findIndex((s) => s.kind === 'minigame' && s.miniGameId === 'ch01.spin');
    expect(at).toBeGreaterThan(-1);
    const before = ch01.steps.slice(0, at);
    const beats = before.flatMap((s) =>
      s.kind === 'story' ? ch01.beats.find((b) => b.id === s.beatId)!.lines.map((l) => l.text) : [],
    );
    const text = [...beats, spin.intro ?? ''].join(' ').toLowerCase();
    expect(text).toContain('linked');
  });
  it('intro names both rounds (the same and opposite) in 25 words or fewer', () => {
    expect(spin.intro).toBeDefined();
    expect(words(spin.intro!)).toBeLessThanOrEqual(25);
    expect(spin.intro).toContain('the same as hers');
    expect(spin.intro).toContain('opposite');
  });
});
