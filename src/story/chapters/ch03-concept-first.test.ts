import { describe, expect, it } from 'vitest';
import { ch03 } from './ch03-birth-of-gamma-ray';

/** Plain-words definition of a concept the game names (T-1597). */
const DEFINITION = /vacuum, the almost empty space between the stars/i;

describe('ch03 explains vacuum before the game', () => {
  it('defines vacuum in a line, fact or intro shown no later than the game step', () => {
    const gameIndex = ch03.steps.findIndex((s) => s.kind === 'minigame');
    expect(gameIndex).toBeGreaterThan(-1);
    const texts: string[] = [];
    for (const step of ch03.steps.slice(0, gameIndex + 1)) {
      if (step.kind === 'story') {
        const beat = ch03.beats.find((b) => b.id === step.beatId);
        for (const line of beat?.lines ?? []) texts.push(line.text);
      } else if (step.kind === 'facts') {
        for (const id of step.factIds) {
          const fact = ch03.facts.find((f) => f.id === id);
          if (fact) texts.push(fact.body);
        }
      }
    }
    expect(texts.some((t) => DEFINITION.test(t))).toBe(true);
  });

  it('keeps every line at 25 words or fewer', () => {
    for (const beat of ch03.beats) {
      for (const line of beat.lines) {
        expect(line.text.split(/\s+/).length).toBeLessThanOrEqual(25);
      }
    }
  });
});
