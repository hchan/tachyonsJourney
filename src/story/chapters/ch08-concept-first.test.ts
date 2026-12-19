import { describe, expect, it } from 'vitest';
import { ch08 } from './ch08-dinosaurs-to-mammals';

/** Text the player has seen by the time the mini-game starts. */
function textBeforeGame(): string[] {
  const out: string[] = [];
  for (const step of ch08.steps) {
    if (step.kind === 'minigame') break;
    if (step.kind === 'story') {
      const beat = ch08.beats.find((b) => b.id === step.beatId);
      for (const line of beat?.lines ?? []) out.push(line.text);
    } else if (step.kind === 'facts') {
      for (const id of step.factIds) {
        const fact = ch08.facts.find((f) => f.id === id);
        if (fact) out.push(`${fact.title} ${fact.body}`);
      }
    }
  }
  return out;
}

describe('ch08 explains evolution and species before the game', () => {
  it('glosses evolution in plain words', () => {
    const texts = [...textBeforeGame(), ch08.miniGame?.intro ?? ''];
    expect(texts.some((t) => /Evolution is how living things/i.test(t))).toBe(true);
  });

  it('glosses species in plain words', () => {
    const texts = [...textBeforeGame(), ch08.miniGame?.intro ?? ''];
    expect(texts.some((t) => /species, our kind of living thing/i.test(t))).toBe(true);
  });

  it('says Tachyon helping is made up for the story', () => {
    const texts = [...textBeforeGame(), ch08.miniGame?.intro ?? ''];
    expect(texts.some((t) => /just made up for our story/i.test(t))).toBe(true);
  });

  it('keeps every fact body at 35 words or fewer', () => {
    for (const fact of ch08.facts) {
      expect(fact.body.split(/\s+/).length, fact.id).toBeLessThanOrEqual(35);
    }
  });

  it('keeps every line at 25 words or fewer', () => {
    for (const beat of ch08.beats) {
      for (const line of beat.lines) {
        expect(line.text.split(/\s+/).length, line.id).toBeLessThanOrEqual(25);
      }
    }
  });
});
