import { describe, expect, it } from 'vitest';
import { ch03 } from './ch03-birth-of-gamma-ray';
import { ch04 } from './ch04-escape-into-the-vacuum';

describe('ch03 and ch04 outro beats', () => {
  for (const ch of [ch03, ch04]) {
    it(`${ch.id} ends with a story beat after the mini-game`, () => {
      const gameAt = ch.steps.findIndex((s) => s.kind === 'minigame');
      expect(gameAt).toBeGreaterThanOrEqual(0);
      expect(gameAt).toBeLessThan(ch.steps.length - 1);
      const last = ch.steps[ch.steps.length - 1]!;
      expect(last.kind).toBe('story');
      if (last.kind !== 'story') return;
      const beat = ch.beats.find((b) => b.id === last.beatId);
      expect(beat?.lines.length).toBeGreaterThan(0);
    });
  }

  it('ch04 plays the starlight barcode after the escape and before the facts', () => {
    const at = (pred: (s: (typeof ch04.steps)[number]) => boolean) => ch04.steps.findIndex(pred);
    const escape = at((s) => s.kind === 'story' && s.beatId === 'ch04.escape');
    const facts = at((s) => s.kind === 'facts');
    const barcode = at((s) => s.kind === 'minigame' && s.miniGameId === 'ch04.barcode');
    const cheer = at((s) => s.kind === 'story' && s.beatId === 'ch04.cheer');
    const game = at((s) => s.kind === 'minigame' && s.miniGameId === 'ch04.game');
    const found = at((s) => s.kind === 'story' && s.beatId === 'ch04.found');
    expect(barcode).toBe(escape + 1);
    expect(barcode).toBeLessThan(facts);
    expect(facts).toBeLessThan(cheer);
    expect(game).toBe(found - 1);
  });

  it('ch04 outro marks faster-than-light as a what-if', () => {
    const last = ch04.steps[ch04.steps.length - 1]!;
    const beat = ch04.beats.find((b) => last.kind === 'story' && b.id === last.beatId)!;
    expect(beat.lines.map((l) => l.text).join(' ')).toContain('what-if');
  });

  it('ch04 escape time matches the ch06 fact (tens of thousands of years)', () => {
    const text = ch04.beats.flatMap((b) => b.lines.map((l) => l.text)).join(' ');
    expect(text).toContain('tens of thousands of years, maybe more');
    expect(text).not.toMatch(/took him thousands of years/);
  });
});
