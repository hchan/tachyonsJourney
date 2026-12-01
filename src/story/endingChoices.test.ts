import { describe, expect, it } from 'vitest';
import {
  FATE_START,
  FATE_QUESTIONS,
  fateOptionFor,
  fateQuestion,
  resolveFateChoice,
  type FateOutcome,
} from './endingChoices';
import { CANONICAL_ENDING, ENDING_IDS } from './types';

const allOptions = () => Object.values(FATE_QUESTIONS).flatMap((q) => q.options);

describe('fate choice data', () => {
  it('starts at q1 and every question has 3 options, phase transition first', () => {
    expect(FATE_START).toBe('q1');
    for (const q of Object.values(FATE_QUESTIONS)) {
      expect(q.options).toHaveLength(3);
      expect(q.prompt.length).toBeGreaterThan(10);
    }
    expect(fateQuestion('q2').options[0]?.outcome).toEqual({ kind: 'continue' });
  });

  it('every ending is reachable from the start', () => {
    const reached = new Set<string>();
    const seen = new Set<string>();
    const walk = (id: 'q1' | 'q2'): void => {
      if (seen.has(id)) return;
      seen.add(id);
      for (const o of FATE_QUESTIONS[id].options) {
        if (o.outcome.kind === 'question') walk(o.outcome.question);
        else reached.add(resolveFateChoice(o.outcome));
      }
    };
    walk(FATE_START);
    for (const id of ENDING_IDS) expect(reached.has(id)).toBe(true);
  });

  it('every option has a label and a tagged teach card', () => {
    for (const o of allOptions()) {
      expect(o.label.length).toBeGreaterThan(0);
      expect(['established', 'best-idea', 'what-if']).toContain(o.card.tag);
      expect(o.card.body.length).toBeGreaterThan(10);
    }
  });

  it('tags: every ending card is what-if (only the ch11 Freeze fact is best-idea)', () => {
    expect(fateOptionFor('big-freeze')?.card.tag).toBe('what-if');
    expect(fateOptionFor('big-rip')?.card.tag).toBe('what-if');
    expect(fateOptionFor('big-crunch')?.card.tag).toBe('what-if');
    expect(fateOptionFor('no-end')?.card.tag).toBe('what-if');
  });

  it('Rip and Crunch cards carry the honest caveats', () => {
    expect(fateOptionFor('big-rip')?.card.body).toContain('Measurements do not point this way');
    expect(fateOptionFor('big-crunch')?.card.body).toContain('faded, then turned around');
  });

  it('every card body is 35 words or fewer', () => {
    for (const o of allOptions()) expect(o.card.body.split(/\s+/).length).toBeLessThanOrEqual(35);
  });

  it('resolves outcomes, defaulting to phase-transition', () => {
    const o = (e: string): FateOutcome => ({ kind: 'ending', ending: e as never });
    expect(resolveFateChoice(o('big-rip'))).toBe('big-rip');
    expect(resolveFateChoice({ kind: 'continue' })).toBe(CANONICAL_ENDING);
    expect(resolveFateChoice(undefined)).toBe(CANONICAL_ENDING);
    expect(resolveFateChoice(null)).toBe(CANONICAL_ENDING);
    expect(resolveFateChoice(o('nope'))).toBe(CANONICAL_ENDING);
    expect(resolveFateChoice({ kind: 'question', question: 'q2' })).toBe(CANONICAL_ENDING);
  });
});
