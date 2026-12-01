/**
 * Code-made sound for the Big Bang set piece (T-0154). Pure data: no Phaser, no DOM.
 * The scene emits one of these ids on SOUND_CUE_EVENT; the synth gates it on unlock,
 * the sound and effects settings and the volume, and caps the master gain.
 */
import { BIGBANG_BEATS, FLASH_FADE_MS, type BigBangBeatId } from '../bigbangBeats';
import { MIN_REDUCED_ATTACK_S, transientsInWindow, type Transient } from './mix';
import type { Layer } from './recipes';

export type BigBangCueId = 'bang' | 'bigbang-swell' | 'bigbang-whoosh';

export interface BigBangCueRecipe {
  readonly id: BigBangCueId;
  readonly layers: readonly Layer[];
  /** Softer, slower layers for reduced motion: attack >= 150 ms and a lower peak. */
  readonly reducedLayers: readonly Layer[];
  /** Text caption for deaf and hard-of-hearing players. */
  readonly caption: string;
}

/** The bang's tail matches the flash fade, so sound and light settle together. */
const BANG_TAIL_S = FLASH_FADE_MS / 1000;

export const BIGBANG_CUES: readonly BigBangCueRecipe[] = [
  {
    id: 'bang',
    layers: [
      { kind: 'noise', colour: 'brown', gain: 0.5, start: 0, env: { attack: 0.04, hold: 0.05, release: BANG_TAIL_S } },
      { kind: 'tone', wave: 'sine', freq: 80, freqEnd: 35, gain: 0.5, start: 0, env: { attack: 0.04, hold: 0.1, release: BANG_TAIL_S } },
    ],
    reducedLayers: [
      { kind: 'tone', wave: 'sine', freq: 70, freqEnd: 40, gain: 0.25, start: 0, env: { attack: 0.3, hold: 0.1, release: BANG_TAIL_S } },
    ],
    caption: 'A deep boom, then a slow rumble',
  },
  {
    id: 'bigbang-swell',
    layers: [
      { kind: 'tone', wave: 'sine', freq: 110, gain: 0.3, start: 0, env: { attack: 1.5, hold: 1, release: 2 } },
      { kind: 'tone', wave: 'sine', freq: 165, gain: 0.25, start: 0, env: { attack: 1.8, hold: 1, release: 2 } },
      { kind: 'tone', wave: 'sine', freq: 220, gain: 0.2, start: 0, env: { attack: 2, hold: 1, release: 2 } },
    ],
    reducedLayers: [
      { kind: 'tone', wave: 'sine', freq: 110, gain: 0.15, start: 0, env: { attack: 2, hold: 1, release: 2 } },
      { kind: 'tone', wave: 'sine', freq: 165, gain: 0.12, start: 0, env: { attack: 2.2, hold: 1, release: 2 } },
    ],
    caption: 'Soft music slowly swells',
  },
  {
    id: 'bigbang-whoosh',
    layers: [
      { kind: 'noise', colour: 'pink', gain: 0.2, start: 0, env: { attack: 0.8, hold: 0.3, release: 0.9 } },
      { kind: 'tone', wave: 'sine', freq: 220, freqEnd: 440, gain: 0.2, start: 0, env: { attack: 0.8, hold: 0.3, release: 0.9 } },
    ],
    reducedLayers: [
      { kind: 'tone', wave: 'sine', freq: 220, freqEnd: 330, gain: 0.1, start: 0, env: { attack: 1, hold: 0.3, release: 0.9 } },
    ],
    caption: 'A soft rising whoosh',
  },
];

/** Cue played at a beat, or null when the beat is silent. */
export function cueIdForBeat(beat: BigBangBeatId): BigBangCueId | null {
  switch (beat) {
    case 'bang':
      return 'bang';
    case 'music':
      return 'bigbang-swell';
    case 'scream':
      return 'bigbang-whoosh';
    default:
      return null;
  }
}

export function isBigBangCueId(id: unknown): id is BigBangCueId {
  return BIGBANG_CUES.some((c) => c.id === id);
}

export function bigBangCueById(id: BigBangCueId): BigBangCueRecipe {
  const cue = BIGBANG_CUES.find((c) => c.id === id);
  if (!cue) throw new Error(`Unknown Big Bang cue: ${id}`);
  return cue;
}

/** Layers actually heard, with reduced attacks raised to the 150 ms floor. */
export function bigBangLayers(id: BigBangCueId, reduced: boolean): readonly Layer[] {
  const cue = bigBangCueById(id);
  if (!reduced) return cue.layers;
  return cue.reducedLayers.map((l) => ({ ...l, env: { ...l.env, attack: Math.max(l.env.attack, MIN_REDUCED_ATTACK_S) } }));
}

/** A sound onset faster than this counts as a transient (a flash-like pop). */
export const TRANSIENT_ATTACK_S = 0.15;

/** Every fast onset across the whole set piece, in seconds from scene start. */
export function bigBangTransients(reduced: boolean): Transient[] {
  const out: Transient[] = [];
  for (const beat of BIGBANG_BEATS) {
    const id = cueIdForBeat(beat.id);
    if (!id) continue;
    for (const l of bigBangLayers(id, reduced)) {
      if (l.env.attack < TRANSIENT_ATTACK_S) out.push({ start: beat.atMs / 1000 + l.start, attack: l.env.attack });
    }
  }
  return out;
}

/** Highest transient count in any one-second window (checked at every onset). */
export function maxTransientsPerSecond(items: readonly Transient[]): number {
  let max = 0;
  for (const t of items) max = Math.max(max, transientsInWindow(items, t.start, t.start + 1));
  return max;
}

/** Peak layer gain of a cue. */
export function bigBangPeak(id: BigBangCueId, reduced: boolean): number {
  return Math.max(...bigBangLayers(id, reduced).map((l) => l.gain));
}
