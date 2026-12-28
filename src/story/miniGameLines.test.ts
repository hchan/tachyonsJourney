import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FUSION_LINES, ZONE_LINES, timingOnTimeLine, zoneStrengthLine } from './miniGameLines';

const words = (s: string): number => s.split(/\s+/).filter(Boolean).length;

describe('miniGameLines', () => {
  it('every line is non-empty and at most 25 words', () => {
    const all = [
      ...Object.values(FUSION_LINES),
      ...Object.values(ZONE_LINES),
      zoneStrengthLine(5, 15),
    ];
    for (const l of all) {
      expect(l.trim()).not.toBe('');
      expect(words(l)).toBeLessThanOrEqual(25);
    }
  });

  it('keeps the strength read-out wording', () => {
    expect(zoneStrengthLine(5, 15)).toBe('Strength 5 of 15');
  });

  it('tells a good tap that the lit path gets shorter', () => {
    expect(timingOnTimeLine(1, 3)).toBe('On time! 1 of 3. The lit path gets shorter.');
  });

  it('the scene files no longer hold the moved literals', () => {
    const files = [
      'src/game/minigames/fusion/FusionGame.ts',
      'src/game/minigames/zone/ZoneBandGame.ts',
    ].map((f) => readFileSync(f, 'utf8'));
    const moved = [...Object.values(FUSION_LINES), ...Object.values(ZONE_LINES)];
    for (const src of files) for (const l of moved) expect(src).not.toContain(`'${l}'`);
  });
});
