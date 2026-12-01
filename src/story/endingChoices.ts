import { CANONICAL_ENDING, ENDING_IDS } from './types';
import type { EndingId, FactTag } from './types';

/**
 * Data for the chapter 12 "fate" choice (T-0442). Pure: no phaser, three or DOM.
 * Phase Transition comes first in every option list, and a missing or unknown
 * choice resolves to it. Nobody loses: every answer leads somewhere kind.
 */
export type FateQuestionId = 'q1' | 'q2';

export type FateOutcome =
  | { readonly kind: 'question'; readonly question: FateQuestionId }
  | { readonly kind: 'ending'; readonly ending: EndingId }
  /** Carry on with chapter 12, which is the Phase Transition story. */
  | { readonly kind: 'continue' };

export interface FateCard {
  readonly tag: FactTag;
  readonly body: string;
}

export interface FateOption {
  readonly id: string;
  readonly label: string;
  readonly outcome: FateOutcome;
  readonly card: FateCard;
}

export interface FateQuestion {
  readonly id: FateQuestionId;
  readonly prompt: string;
  readonly options: readonly FateOption[];
}

export const FATE_START: FateQuestionId = 'q1';

export const FATE_QUESTIONS: Readonly<Record<FateQuestionId, FateQuestion>> = {
  q1: {
    id: 'q1',
    prompt: 'Dark energy is a mystery push that makes space stretch faster and faster. What does it do next?',
    options: [
      {
        id: 'fate.q1.same',
        label: 'Stays the same',
        outcome: { kind: 'question', question: 'q2' },
        card: {
          tag: 'best-idea',
          body: "Dark energy may stay the same. That was the leading idea for years. A big new sky map hints it may be weakening a little. Scientists are still checking.",
        },
      },
      {
        id: 'fate.q1.stronger',
        label: 'Grows stronger',
        outcome: { kind: 'ending', ending: 'big-rip' },
        card: {
          tag: 'what-if',
          body: "What if dark energy grew stronger and pulled everything apart? This is the Big Rip. Measurements do not point this way. Even if it happened, it would be many billions of years away.",
        },
      },
      {
        id: 'fate.q1.fades',
        label: 'Fades away, and gravity wins',
        outcome: { kind: 'ending', ending: 'big-crunch' },
        card: {
          tag: 'what-if',
          body: "What if dark energy faded, then turned around, and gravity pulled everything back together? That is the Big Crunch. Hints say it may be fading. Any crunch would be billions of years away.",
        },
      },
    ],
  },
  q2: {
    id: 'q2',
    prompt: 'Far in the future, the universe is cold and quiet. What happens next?',
    options: [
      {
        id: 'fate.q2.change',
        label: 'It changes into something new, like water turning to ice',
        outcome: { kind: 'continue' },
        card: {
          tag: 'what-if',
          body: "What if space changed all at once, a little like water freezing into ice? Some physics ideas allow it. If it can happen at all, it is likely far beyond trillions of years away.",
        },
      },
      {
        id: 'fate.q2.calm',
        label: 'It stays calm and quiet',
        outcome: { kind: 'ending', ending: 'big-freeze' },
        card: {
          tag: 'what-if',
          body: "Space keeps stretching. Over trillions of years, stars run out of fuel and new ones stop forming. Everything grows cold and dark. This Big Freeze is the leading idea, and it is very far away.",
        },
      },
      {
        id: 'fate.q2.forever',
        label: 'New stars keep being born forever',
        outcome: { kind: 'ending', ending: 'no-end' },
        card: {
          tag: 'what-if',
          body: "What if new stars kept being born and the story never ended? It is a gentle dream. Scientists do not see a way for it yet, but it is lovely to wonder.",
        },
      },
    ],
  },
};

export function fateQuestion(id: FateQuestionId): FateQuestion {
  return FATE_QUESTIONS[id];
}

const isEndingId = (v: unknown): v is EndingId =>
  typeof v === 'string' && (ENDING_IDS as readonly string[]).includes(v);

/** The ending an outcome leads to. Missing, unknown or unfinished choices give Phase Transition. */
export function resolveFateChoice(outcome: FateOutcome | null | undefined): EndingId {
  if (outcome?.kind === 'ending' && isEndingId(outcome.ending)) return outcome.ending;
  return CANONICAL_ENDING;
}

/** The option that leads to `ending` (the Phase Transition option for `phase-transition`). */
export function fateOptionFor(ending: EndingId): FateOption | undefined {
  for (const q of Object.values(FATE_QUESTIONS)) {
    for (const o of q.options) {
      if (o.outcome.kind === 'question') continue;
      if (resolveFateChoice(o.outcome) === ending) return o;
    }
  }
  return undefined;
}
