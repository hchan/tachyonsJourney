import { describe, expect, it } from 'vitest';
import { ch02 } from './ch02-lost-and-alone';

/** Text the player has seen before a given step starts: story lines and facts only. */
function textBefore(stepIndex: number): string[] {
  const out: string[] = [];
  for (const step of ch02.steps.slice(0, stepIndex)) {
    if (step.kind === 'story') {
      const beat = ch02.beats.find((b) => b.id === step.beatId);
      for (const l of beat?.lines ?? []) out.push(l.text);
    } else if (step.kind === 'facts') {
      for (const id of step.factIds) {
        const f = ch02.facts.find((x) => x.id === id);
        if (f) out.push(f.body);
      }
    }
  }
  return out;
}

describe('ch02 explains helium before the kitchen game', () => {
  it('names helium in plain words before ch02.kitchen', () => {
    const at = ch02.steps.findIndex((s) => s.kind === 'minigame' && s.miniGameId === 'ch02.kitchen');
    expect(at).toBeGreaterThan(0);
    expect(textBefore(at).some((t) => /new kind of atom,? called helium/i.test(t))).toBe(true);
  });

  it('keeps every ch02 story line at 25 words or fewer', () => {
    for (const beat of ch02.beats) {
      for (const l of beat.lines) expect(l.text.split(/\s+/).length).toBeLessThanOrEqual(25);
    }
  });
});
