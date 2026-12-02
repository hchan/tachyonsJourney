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

/** One cited line: the reference air wavelength (nm, 2 decimals) and where it is from. */
export interface LineReference {
  readonly refNm: number;
  readonly label: string;
  readonly source: string;
}

const NIST = 'NIST Atomic Spectra Database (physics.nist.gov/asd), observed air wavelength';
const FRAUNHOFER = 'Fraunhofer line list (Wikipedia: Fraunhofer lines), air wavelength';

/** Source for every row of ELEMENT_LINES_NM, in the same order. */
export const LINE_REFERENCES: Readonly<Record<ElementId, readonly LineReference[]>> = {
  hydrogen: [
    { refNm: 656.28, label: 'H-alpha (Balmer)', source: NIST },
    { refNm: 486.13, label: 'H-beta (Balmer)', source: NIST },
    { refNm: 434.05, label: 'H-gamma (Balmer)', source: NIST },
    { refNm: 410.17, label: 'H-delta (Balmer)', source: NIST },
  ],
  helium: [
    { refNm: 587.56, label: 'He I D3', source: NIST },
    { refNm: 501.57, label: 'He I', source: NIST },
    { refNm: 447.15, label: 'He I', source: NIST },
    { refNm: 402.62, label: 'He I', source: NIST },
  ],
  sodium: [
    { refNm: 615.42, label: 'Na I', source: NIST },
    { refNm: 588.995, label: 'Na I D2', source: FRAUNHOFER },
    { refNm: 589.592, label: 'Na I D1', source: FRAUNHOFER },
    { refNm: 568.82, label: 'Na I', source: NIST },
  ],
  calcium: [
    { refNm: 430.77, label: 'Ca I (blends into Fraunhofer G)', source: NIST },
    { refNm: 422.67, label: 'Ca I', source: NIST },
    { refNm: 396.85, label: 'Ca II H', source: FRAUNHOFER },
    { refNm: 393.37, label: 'Ca II K', source: FRAUNHOFER },
  ],
};

/** Elements in the mystery star in round 1: normal 2, gentle 1. */
export const ELEMENT_COUNT: Readonly<Record<Difficulty, number>> = { gentle: 1, normal: 2 };

/** Rounds to win: normal 2, gentle 1 (main-session decision 2026-12-02). */
export const ROUND_COUNT: Readonly<Record<Difficulty, number>> = { gentle: 1, normal: 2 };

/** Elements in a round: round 2 on normal is a busier star with one more element. */
export function elementCount(difficulty: Difficulty, round: number): number {
  return ELEMENT_COUNT[difficulty] + (difficulty === 'normal' && round >= 2 ? 1 : 0);
}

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

/** Seeded mystery star: the same seed, difficulty and round give the same star. Round is 1 or 2. */
export function makeRound(seed: number, difficulty: Difficulty, round = 1): BarcodeRound {
  const r = round >= 2 ? 2 : 1;
  const rng = mulberry32(seed + (r - 1));
  const pool = [...ELEMENT_IDS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }
  return { seed, difficulty, elements: pool.slice(0, elementCount(difficulty, r)) };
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
