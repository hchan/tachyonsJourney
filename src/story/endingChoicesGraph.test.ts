import { describe, expect, it } from 'vitest';
import {
  FATE_QUESTIONS,
  FATE_START,
  fateOptionFor,
  resolveFateChoice,
  type FateOutcome,
  type FateQuestionId,
} from './endingChoices';
import { CANONICAL_ENDING, ENDING_IDS, type EndingId } from './types';

const questions = Object.values(FATE_QUESTIONS);
const allOptions = questions.flatMap((q) => q.options);

/** Pinned outcome per option id: swapping two outcomes turns this red. */
const EXPECTED: Readonly<Record<string, EndingId>> = {
  'fate.q1.same': CANONICAL_ENDING,
  'fate.q1.stronger': 'big-rip',
  'fate.q1.fades': 'big-crunch',
  'fate.q2.change': CANONICAL_ENDING,
  'fate.q2.calm': 'big-freeze',
  'fate.q2.forever': 'no-end',
};

describe('ending choices graph integrity', () => {
  it('option ids are unique and prefixed fate.<question>.', () => {
    const ids = allOptions.map((o) => o.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const q of questions) {
      for (const o of q.options) expect(o.id.startsWith(`fate.${q.id}.`)).toBe(true);
    }
  });

  it('pick round-trips each option outcome, unknown gives the default', () => {
    expect(allOptions.map((o) => o.id).sort()).toEqual(Object.keys(EXPECTED).sort());
    for (const o of allOptions) expect(resolveFateChoice(o.outcome)).toBe(EXPECTED[o.id]);
    expect(resolveFateChoice(undefined)).toBe(CANONICAL_ENDING);
    expect(resolveFateChoice(null)).toBe(CANONICAL_ENDING);
    const unknown = { kind: 'ending', ending: 'nope' } as unknown as FateOutcome;
    expect(resolveFateChoice(unknown)).toBe(CANONICAL_ENDING);
  });

  it('every ending is reachable in at most 2 questions', () => {
    const reached = new Set<EndingId>();
    let frontier: FateQuestionId[] = [FATE_START];
    for (let depth = 0; depth < 2 && frontier.length > 0; depth++) {
      const next: FateQuestionId[] = [];
      for (const id of frontier) {
        for (const o of FATE_QUESTIONS[id].options) {
          if (o.outcome.kind === 'question') next.push(o.outcome.question);
          else reached.add(resolveFateChoice(o.outcome));
        }
      }
      frontier = next;
    }
    for (const e of ENDING_IDS) expect(reached.has(e)).toBe(true);
  });

  it('no question outcome points at itself', () => {
    for (const q of questions) {
      for (const o of q.options) {
        if (o.outcome.kind === 'question') expect(o.outcome.question).not.toBe(q.id);
      }
    }
  });

  it('fateOptionFor an unknown ending is undefined', () => {
    expect(fateOptionFor('nope' as unknown as EndingId)).toBeUndefined();
    for (const e of ENDING_IDS) expect(fateOptionFor(e)).toBeDefined();
  });

  it('labels are unique per question', () => {
    for (const q of questions) {
      const labels = q.options.map((o) => o.label);
      expect(new Set(labels).size).toBe(labels.length);
    }
  });
});
