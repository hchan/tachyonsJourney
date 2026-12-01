/**
 * Pure rules for the chapter 4 Starlight Barcode: each element absorbs its
 * own set of colours, so a star's dark lines say what it is made of
 * (established). Wavelengths are rounded real values in nm (air), pending
 * science-fact-checker review.
 */
import { mulberry32 } from './rng';

export type ElementId = 'hydrogen' | 'helium' | 'sodium' | 'calcium';
export type Difficulty = 'gentle' | 'normal';

export const ELEMENT_IDS: readonly ElementId[] = ['hydrogen', 'helium', 'sodium', 'calcium'];

/** Strong visible lines per element, in nm (not sorted). */
export const ELEMENT_LINES_NM: Readonly<Record<ElementId, readonly number[]>> = {
  hydrogen: [656.3, 486.1, 434.0, 410.2],
  helium: [587.6, 501.6, 447.1, 402.6],
  sodium: [615.4, 589.0, 589.6, 568.8],
  calcium: [430.8, 422.7, 396.8, 393.4],
};

/** Elements in the mystery star: normal 2, gentle 1. */
export const ELEMENT_COUNT: Readonly<Record<Difficulty, number>> = { gentle: 1, normal: 2 };

export interface BarcodeRound {
  readonly seed: number;
  readonly difficulty: Difficulty;
  readonly elements: readonly ElementId[];
}

export interface Judgement {
  readonly correct: boolean;
  readonly missing: readonly ElementId[];
  readonly extra: readonly ElementId[];
}

export interface Hint {
  /** Line positions (nm, ascending) of mystery elements not yet picked. */
  readonly unmatchedNm: readonly number[];
}

/** Seeded mystery star: the same seed and difficulty give the same star. */
export function makeRound(seed: number, difficulty: Difficulty): BarcodeRound {
  const rng = mulberry32(seed);
  const pool = [...ELEMENT_IDS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }
  return { seed, difficulty, elements: pool.slice(0, ELEMENT_COUNT[difficulty]) };
}

function linesOf(elements: readonly ElementId[]): number[] {
  return elements.flatMap((e) => [...ELEMENT_LINES_NM[e]]).sort((a, b) => a - b);
}

/** All dark-line positions of the mystery star, ascending. */
export function mysteryLines(round: BarcodeRound): number[] {
  return linesOf(round.elements);
}

/** Compares the picked elements with the star's: missing and extra ones. */
export function judgePick(round: BarcodeRound, picked: readonly ElementId[]): Judgement {
  const missing = round.elements.filter((e) => !picked.includes(e));
  const extra = [...new Set(picked)].filter((e) => !round.elements.includes(e));
  return { correct: missing.length === 0 && extra.length === 0, missing, extra };
}

/** Hint: where the lines of still-missing elements sit. No penalty, no loss. */
export function hintFor(round: BarcodeRound, picked: readonly ElementId[]): Hint {
  const { missing } = judgePick(round, picked);
  return { unmatchedNm: linesOf(missing) };
}
