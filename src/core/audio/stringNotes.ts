/**
 * Soft string-note cues for the chapter 12 mini-game. Pure data: no Phaser, no DOM,
 * no AudioContext. Each note is a rising pentatonic base plus a few quiet harmonics.
 */
import { harmonicLayers } from './harmonics';
import { MIN_REDUCED_ATTACK_S } from './mix';
import type { Layer } from './recipes';

export type StringNoteId = `string-note-${number}`;

export interface StringNoteRecipe {
  readonly id: StringNoteId;
  readonly layers: readonly Layer[];
  /** Fewer harmonics, attack at the reduced-motion floor. */
  readonly reducedLayers: readonly Layer[];
  readonly caption: string;
}

/** Major pentatonic ratios over the base note. */
const PENTATONIC = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3] as const;
const BASE_HZ = 220;
const OCTAVES = 2;
/** Notes available: indices above this are clamped so pitch never leaves the ceiling. */
export const STRING_NOTE_COUNT = PENTATONIC.length * OCTAVES;

const PREFIX = 'string-note-';

export function stringNoteId(i: number): StringNoteId {
  return `${PREFIX}${i}`;
}

export function isStringNoteId(id: unknown): id is StringNoteId {
  return typeof id === 'string' && new RegExp(`^${PREFIX}\\d+$`).test(id);
}

/** Base frequency of note i (clamped to the available range); rises with i. */
function baseFreq(i: number): number {
  const n = Math.min(Math.max(Math.floor(i) || 0, 0), STRING_NOTE_COUNT - 1);
  return BASE_HZ * 2 ** Math.floor(n / PENTATONIC.length) * PENTATONIC[n % PENTATONIC.length]!;
}

export function stringNoteCue(i: number): StringNoteRecipe {
  const base = baseFreq(i);
  return {
    id: stringNoteId(i),
    layers: harmonicLayers(base, 4),
    reducedLayers: harmonicLayers(base, 1, 0.08).map((l) => ({
      ...l,
      env: { ...l.env, attack: Math.max(l.env.attack, MIN_REDUCED_ATTACK_S) },
    })),
    caption: 'Soft string note',
  };
}
