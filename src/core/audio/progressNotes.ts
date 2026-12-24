/**
 * Soft progress-note cues for the quiet mini-games: one short note per good move.
 * Pure data: no Phaser, no DOM, no AudioContext. Each note is a rising pentatonic
 * base plus one quiet harmonic.
 */
import { harmonicLayers } from './harmonics';
import { MIN_REDUCED_ATTACK_S, type Envelope } from './mix';
import type { Layer } from './recipes';

export type ProgressNoteId = `progress-note-${number}`;

export interface ProgressNoteRecipe {
  readonly id: ProgressNoteId;
  readonly layers: readonly Layer[];
  /** One layer, lower gain, attack at the reduced-motion floor. */
  readonly reducedLayers: readonly Layer[];
  readonly caption: string;
}

/** Major pentatonic ratios over the base note. */
const PENTATONIC = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3] as const;
const BASE_HZ = 261.6;
const OCTAVES = 2;
/** Notes available: indices above this are clamped so pitch never leaves the ceiling. */
export const PROGRESS_NOTE_COUNT = PENTATONIC.length * OCTAVES;

const ENV: Envelope = { attack: 0.03, hold: 0.05, release: 0.25 };
const REDUCED_ENV: Envelope = { ...ENV, attack: MIN_REDUCED_ATTACK_S };

const PREFIX = 'progress-note-';

export function progressNoteId(i: number): ProgressNoteId {
  return `${PREFIX}${i}`;
}

export function isProgressNoteId(id: unknown): id is ProgressNoteId {
  return typeof id === 'string' && new RegExp(`^${PREFIX}\\d+$`).test(id);
}

/** Base frequency of note i (clamped to the available range); rises with i. */
function baseFreq(i: number): number {
  const n = Math.min(Math.max(Math.floor(i) || 0, 0), PROGRESS_NOTE_COUNT - 1);
  return BASE_HZ * 2 ** Math.floor(n / PENTATONIC.length) * PENTATONIC[n % PENTATONIC.length]!;
}

export function progressNoteCue(i: number): ProgressNoteRecipe {
  const base = baseFreq(i);
  return {
    id: progressNoteId(i),
    layers: harmonicLayers(base, 2, 0.1).map((l) => ({ ...l, env: ENV })),
    reducedLayers: harmonicLayers(base, 1, 0.07).map((l) => ({ ...l, env: REDUCED_ENV })),
    caption: 'Soft rising note',
  };
}
