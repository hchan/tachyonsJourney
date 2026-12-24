/**
 * Code-made sound for the wormhole finale (T-1768). Pure data: no Phaser, no DOM.
 * The scene emits one of these ids on SOUND_CUE_EVENT; the synth gates it on unlock,
 * the sound and effects settings and the volume, and caps the master gain.
 * Every cue ends inside the scene, so the heart chord fades with it and is not chopped.
 */
import { MIN_REDUCED_ATTACK_S } from './mix';
import type { Layer } from './recipes';

export type WormholeCueId = 'wormhole-swell' | 'wormhole-heart';

export interface WormholeCueRecipe {
  readonly id: WormholeCueId;
  readonly layers: readonly Layer[];
  /** Softer, slower layers for reduced motion: attack >= 150 ms and a lower peak. */
  readonly reducedLayers: readonly Layer[];
  /** Text caption for deaf and hard-of-hearing players. */
  readonly caption: string;
}

/** Voice group the router gives to both cues, so one stop reaches them all. */
export const WORMHOLE_CUE_GROUP = 'wormhole';

export const WORMHOLE_CUES: readonly WormholeCueRecipe[] = [
  {
    id: 'wormhole-swell',
    layers: [
      { kind: 'tone', wave: 'sine', freq: 98, gain: 0.25, start: 0, env: { attack: 1.5, hold: 1.5, release: 2 } },
      { kind: 'tone', wave: 'sine', freq: 146.8, gain: 0.18, start: 0, env: { attack: 1.8, hold: 1.2, release: 2 } },
    ],
    reducedLayers: [
      { kind: 'tone', wave: 'sine', freq: 98, gain: 0.12, start: 0, env: { attack: 1.5, hold: 0.5, release: 2 } },
    ],
    caption: 'A soft swell as the wormhole glows',
  },
  {
    id: 'wormhole-heart',
    // A G major chord, in key with the chapter 12 pad.
    layers: [
      { kind: 'tone', wave: 'sine', freq: 196, gain: 0.2, start: 0, env: { attack: 0.6, hold: 1.7, release: 3.2 } },
      { kind: 'tone', wave: 'sine', freq: 246.9, gain: 0.16, start: 0, env: { attack: 0.7, hold: 1.6, release: 3.2 } },
      { kind: 'tone', wave: 'sine', freq: 293.7, gain: 0.13, start: 0, env: { attack: 0.8, hold: 1.5, release: 3.2 } },
    ],
    reducedLayers: [
      { kind: 'tone', wave: 'sine', freq: 196, gain: 0.12, start: 0, env: { attack: 0.8, hold: 0.8, release: 2.4 } },
      { kind: 'tone', wave: 'sine', freq: 246.9, gain: 0.09, start: 0, env: { attack: 0.9, hold: 0.7, release: 2.4 } },
    ],
    caption: 'A warm, gentle chord',
  },
];

export function isWormholeCueId(id: unknown): id is WormholeCueId {
  return WORMHOLE_CUES.some((c) => c.id === id);
}

export function wormholeCueById(id: WormholeCueId): WormholeCueRecipe {
  const cue = WORMHOLE_CUES.find((c) => c.id === id);
  if (!cue) throw new Error(`Unknown wormhole cue: ${id}`);
  return cue;
}

/** Layers actually heard, with reduced attacks raised to the 150 ms floor. */
export function wormholeLayers(id: WormholeCueId, reduced: boolean): readonly Layer[] {
  const cue = wormholeCueById(id);
  if (!reduced) return cue.layers;
  return cue.reducedLayers.map((l) => ({ ...l, env: { ...l.env, attack: Math.max(l.env.attack, MIN_REDUCED_ATTACK_S) } }));
}

/** Peak layer gain of a cue. */
export function wormholePeak(id: WormholeCueId, reduced: boolean): number {
  return Math.max(...wormholeLayers(id, reduced).map((l) => l.gain));
}
