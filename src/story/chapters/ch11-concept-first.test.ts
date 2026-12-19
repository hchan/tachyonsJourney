import { describe, expect, it } from 'vitest';
import { ch11 } from './ch11-war-within-the-universe';

/** Text the player has seen by the time the mini-game starts. */
function textBeforeGame(): string[] {
  const out: string[] = [];
  for (const step of ch11.steps) {
    if (step.kind === 'minigame') break;
    if (step.kind === 'story') {
      const beat = ch11.beats.find((b) => b.id === step.beatId);
      for (const line of beat?.lines ?? []) out.push(line.text);
    } else if (step.kind === 'facts') {
      for (const id of step.factIds) {
        const fact = ch11.facts.find((f) => f.id === id);
        if (fact) out.push(`${fact.title} ${fact.body}`);
      }
    }
  }
  return out;
}

describe('ch11 explains asteroids before the game', () => {
  it('glosses asteroids as space rock in plain words', () => {
    const texts = [...textBeforeGame(), ch11.miniGame?.intro ?? ''];
    expect(texts.some((t) => /asteroids?,? (?:are )?[^.]*\brock/i.test(t))).toBe(true);
  });

  it('keeps every line at 25 words or fewer', () => {
    for (const beat of ch11.beats) {
      for (const line of beat.lines) {
        expect(line.text.split(/\s+/).length, line.id).toBeLessThanOrEqual(25);
      }
    }
  });
});
