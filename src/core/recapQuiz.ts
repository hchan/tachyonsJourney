/**
 * Recap quiz: which finished chapter was this fact from? Pure: no phaser, three or DOM.
 * Only finished chapters (the groups passed in) are used. Randomness is seeded.
 * There is no score and no fail state: every answer gets a kind explanation.
 */
import { mulberry32 } from './rng';
import type { FactBookChapter } from './factBook';
import type { ChapterId } from '../story/types';

/** The quiz needs at least this many finished chapters with facts. */
export const MIN_RECAP_CHAPTERS = 2;
/** A round asks at most this many questions. */
export const MAX_RECAP_QUESTIONS = 5;
/** Each question offers at most this many chapters. */
export const MAX_RECAP_CHOICES = 3;

export interface RecapChoice {
  readonly id: ChapterId;
  readonly title: string;
  readonly number: number;
}

export interface RecapQuestion {
  readonly factId: string;
  readonly title: string;
  /** The chapter the fact came from; always one of `choices`. */
  readonly answer: RecapChoice;
  /** 2 or 3 distinct chapters. */
  readonly choices: readonly RecapChoice[];
}

function usable(groups: readonly FactBookChapter[]): FactBookChapter[] {
  return groups.filter((g) => g.cards.length > 0);
}

/** True when the recap quiz should be offered. */
export function canRecapQuiz(groups: readonly FactBookChapter[]): boolean {
  return usable(groups).length >= MIN_RECAP_CHAPTERS;
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const a = items[i] as T;
    items[i] = items[j] as T;
    items[j] = a;
  }
  return items;
}

/** Seeded, deterministic questions from finished chapters only. Empty below the minimum. */
export function buildRecapQuiz(
  groups: readonly FactBookChapter[],
  seed: number,
): readonly RecapQuestion[] {
  const chapters = usable(groups);
  if (chapters.length < MIN_RECAP_CHAPTERS) return [];
  const rng = mulberry32(seed);
  const pool = chapters.flatMap((g) => g.cards.map((c) => ({ g, c })));
  shuffle(pool, rng);
  return pool.slice(0, MAX_RECAP_QUESTIONS).map(({ g, c }) => {
    const toChoice = (x: FactBookChapter): RecapChoice => ({
      id: x.id,
      title: x.title,
      number: x.number,
    });
    const others = shuffle(
      chapters.filter((x) => x.id !== g.id),
      rng,
    ).slice(0, MAX_RECAP_CHOICES - 1);
    const choices = shuffle([g, ...others].map(toChoice), rng);
    return { factId: c.id, title: c.title, answer: toChoice(g), choices };
  });
}

/** Kind feedback that always names the right chapter, whatever was picked. */
export function explainRecap(answer: RecapChoice, picked: RecapChoice): string {
  const where = `Chapter ${answer.number}: ${answer.title}`;
  return picked.id === answer.id
    ? `Yes! That one is from ${where}.`
    : `Good try! That one is from ${where}. Now you know.`;
}
