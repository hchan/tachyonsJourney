/**
 * Fossil Layers rules: put fossils in rock layers, oldest at the bottom.
 * Pure: no phaser, three or DOM. Nobody loses: a wrong stack just gets a hint and a retry.
 */
import { mulberry32 } from './rng';
import type { FactTag } from '../story/types';

export type FossilId = 'trilobite' | 'dimetrodon' | 'stegosaurus' | 'trex' | 'mammoth';
export type FossilMode = 'gentle' | 'full';

export interface Fossil {
  readonly id: FossilId;
  readonly name: string;
  /** Rounded age in millions of years ago. */
  readonly mya: number;
  readonly ageText: string;
  /** Geological period the fossil lived in. */
  readonly period: string;
  /** Period span in millions of years ago, older end first. */
  readonly periodMya: readonly [number, number];
  /** Where the period dates come from. */
  readonly source: string;
}

const ICS = 'International Commission on Stratigraphy chart (stratigraphy.org), v2023/09';

export const FOSSILS: readonly Fossil[] = [
  {
    id: 'trilobite',
    name: 'Trilobite',
    mya: 500,
    ageText: 'about 500 million years ago',
    period: 'Cambrian',
    periodMya: [538.8, 485.4],
    source: ICS,
  },
  {
    id: 'dimetrodon',
    name: 'Dimetrodon',
    mya: 280,
    ageText: 'about 280 million years ago',
    period: 'Early Permian',
    periodMya: [298.9, 273.01],
    source: ICS,
  },
  {
    id: 'stegosaurus',
    name: 'Stegosaurus',
    mya: 150,
    ageText: 'about 150 million years ago',
    period: 'Late Jurassic',
    periodMya: [161.5, 145.0],
    source: ICS,
  },
  {
    id: 'trex',
    name: 'T. rex',
    mya: 67,
    ageText: 'about 67 million years ago',
    period: 'Late Cretaceous (Maastrichtian)',
    periodMya: [72.1, 66.0],
    source: ICS,
  },
  {
    id: 'mammoth',
    name: 'Woolly mammoth',
    mya: 0.5,
    ageText: 'less than 1 million years ago',
    period: 'Pleistocene',
    periodMya: [2.58, 0.0117],
    source: ICS,
  },
];

export const GENTLE_FOSSIL_COUNT = 3;
export const FULL_FOSSIL_COUNT = FOSSILS.length;

export const LAYER_FACT: { readonly text: string; readonly tag: FactTag } = {
  text: 'Lower rock layers are usually older, so fossils deeper down usually lived earlier.',
  tag: 'established',
};

function ageOf(id: FossilId): number {
  const f = FOSSILS.find((x) => x.id === id);
  if (!f) throw new Error(`unknown fossil ${id}`);
  return f.mya;
}

/** True when the stack (index 0 = bottom) runs from oldest to youngest going up. */
export function isOrderedOldestAtBottom(stack: readonly FossilId[]): boolean {
  for (let i = 1; i < stack.length; i++) {
    if (ageOf(stack[i - 1]!) < ageOf(stack[i]!)) return false;
  }
  return true;
}

export interface PlacementResult {
  readonly correct: boolean;
  readonly message: string;
}

/** Is `fossil` rightly placed `below` or `above` the `other` fossil? */
export function judgePlacement(
  fossil: FossilId,
  other: FossilId,
  where: 'below' | 'above',
): PlacementResult {
  const older = ageOf(fossil) > ageOf(other);
  const correct = where === 'below' ? older : !older;
  return {
    correct,
    message: correct
      ? 'Yes! Older fossils usually sit in lower layers.'
      : 'Not quite. Lower layers are usually older, so try swapping them.',
  };
}

export interface StackResult {
  readonly solved: boolean;
  /** Indexes (0 = bottom) whose fossil is not in its right slot. */
  readonly misplaced: readonly number[];
}

/** Judge a full stack against the sorted answer; wrong slots are listed for a hint. */
export function judgeStack(stack: readonly FossilId[]): StackResult {
  const answer = [...stack].sort((a, b) => ageOf(b) - ageOf(a));
  const misplaced: number[] = [];
  stack.forEach((id, i) => {
    if (id !== answer[i]) misplaced.push(i);
  });
  return { solved: misplaced.length === 0, misplaced };
}

/** Deal fossils in a seeded starting order (never already solved). */
export function dealFossils(seed: number, mode: FossilMode): Fossil[] {
  const rng = mulberry32(seed);
  const pool = [...FOSSILS];
  const count = mode === 'gentle' ? GENTLE_FOSSIL_COUNT : FULL_FOSSIL_COUNT;
  const picked: Fossil[] = [];
  while (picked.length < count) {
    picked.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]!);
  }
  if (isOrderedOldestAtBottom(picked.map((f) => f.id))) picked.reverse();
  return picked;
}
