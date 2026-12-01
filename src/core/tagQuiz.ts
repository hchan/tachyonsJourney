/**
 * Fact book quiz: which tag does a fact have? Pure: no phaser, three or DOM.
 * Questions come only from unlocked facts, in an order set by the seed.
 * There is no score and no fail state: every answer just gets a kind explanation.
 */
import { mulberry32 } from './rng';
import type { FactBookChapter } from './factBook';
import type { FactTag } from '../story/types';

/** The quiz needs at least this many unlocked facts. */
export const MIN_QUIZ_FACTS = 3;
/** A round asks at most this many questions. */
export const MAX_QUIZ_QUESTIONS = 5;

export const TAG_CHOICES: readonly FactTag[] = ['established', 'best-idea', 'what-if'];

export interface TagQuestion {
  readonly factId: string;
  readonly title: string;
  readonly body: string;
  readonly answer: FactTag;
}

const EXPLAIN: Record<FactTag, string> = {
  established: 'Established means tested many times.',
  'best-idea': 'Best idea means our best guess so far.',
  'what-if': 'What if means a fun question, not a known fact.',
};

/** Count of facts the player has unlocked. */
export function unlockedFactCount(groups: readonly FactBookChapter[]): number {
  return groups.reduce((n, g) => n + g.cards.length, 0);
}

/** True when the quiz button should be offered. */
export function canQuiz(groups: readonly FactBookChapter[]): boolean {
  return unlockedFactCount(groups) >= MIN_QUIZ_FACTS;
}

/** Seeded, deterministic questions from unlocked facts only. Empty below the minimum. */
export function buildTagQuiz(
  groups: readonly FactBookChapter[],
  seed: number,
  max: number = MAX_QUIZ_QUESTIONS,
): readonly TagQuestion[] {
  if (!canQuiz(groups)) return [];
  const pool: TagQuestion[] = groups.flatMap((g) =>
    g.cards.map((c) => ({ factId: c.id, title: c.title, body: c.body, answer: c.tag })),
  );
  const rng = mulberry32(seed);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const a = pool[i] as TagQuestion;
    pool[i] = pool[j] as TagQuestion;
    pool[j] = a;
  }
  return pool.slice(0, Math.max(0, max));
}

/** Kind feedback that always explains the right tag, whatever was picked. */
export function explainAnswer(answer: FactTag, picked: FactTag): string {
  const lead = picked === answer ? 'Yes!' : 'Good try! Now you know.';
  return `${lead} ${EXPLAIN[answer]}`;
}
