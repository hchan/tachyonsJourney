import { describe, expect, it } from 'vitest';
import { ch06 } from './ch06-circle-of-life';

/** Text the player has seen by the time the mini-game starts. */
function textBeforeGame(): string[] {
  const out: string[] = [];
  for (const step of ch06.steps) {
    if (step.kind === 'minigame') break;
    if (step.kind === 'story') {
      const beat = ch06.beats.find((b) => b.id === step.beatId);
      for (const line of beat?.lines ?? []) out.push(line.text);
    } else if (step.kind === 'facts') {
      for (const id of step.factIds) {
        const fact = ch06.facts.find((f) => f.id === id);
        if (fact) out.push(`${fact.title} ${fact.body}`);
      }
    }
  }
  return out;
}

describe('ch06 explains solar system before the game', () => {
  it('glosses solar system in plain words', () => {
    const texts = [...textBeforeGame(), ch06.miniGame?.intro ?? ''];
    expect(texts.some((t) => /solar system, a star and its planets/i.test(t))).toBe(true);
  });

  it('keeps every line at 25 words or fewer', () => {
    for (const beat of ch06.beats) {
      for (const line of beat.lines) {
        expect(line.text.split(/\s+/).length, line.id).toBeLessThanOrEqual(25);
      }
    }
  });
});
