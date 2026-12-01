/** Typed data for code-made sound. Pure: no DOM or AudioContext types. */
import { MIN_REDUCED_ATTACK_S, type Envelope } from './mix';

export interface ToneLayer {
  readonly kind: 'tone';
  readonly wave: 'sine' | 'triangle' | 'square' | 'sawtooth';
  readonly freq: number;
  /** Optional end frequency for a glide. */
  readonly freqEnd?: number;
  readonly gain: number;
  readonly start: number;
  readonly env: Envelope;
}

export interface NoiseLayer {
  readonly kind: 'noise';
  readonly colour: 'white' | 'pink' | 'brown';
  readonly gain: number;
  readonly start: number;
  readonly env: Envelope;
}

export type Layer = ToneLayer | NoiseLayer;

export type CueId = 'click' | 'success' | 'bang' | 'fail' | 'skip';

export interface CueRecipe {
  readonly id: CueId;
  readonly layers: readonly Layer[];
  /** Softer layers used when reduced motion is on. */
  readonly reducedLayers?: readonly Layer[];
  /** Text caption for deaf and hard-of-hearing players. */
  readonly caption: string;
}

export interface PadRecipe {
  readonly id: string;
  readonly freqs: readonly number[];
  readonly gain: number;
  readonly fadeIn: number;
  readonly fadeOut: number;
}

export interface ScheduledLayer {
  readonly layer: Layer;
  readonly start: number;
  readonly env: Envelope;
}

/** Layers to play, with attacks slowed to at least 150 ms when reduced. */
export function scheduleFor(recipe: CueRecipe, reduced: boolean): ScheduledLayer[] {
  const layers = reduced ? (recipe.reducedLayers ?? recipe.layers) : recipe.layers;
  return layers.map((layer) => {
    const env = reduced
      ? { ...layer.env, attack: Math.max(layer.env.attack, MIN_REDUCED_ATTACK_S) }
      : layer.env;
    return { layer, start: layer.start, env };
  });
}

export const CUES: readonly CueRecipe[] = [
  {
    id: 'click',
    layers: [
      { kind: 'tone', wave: 'triangle', freq: 660, gain: 0.5, start: 0, env: { attack: 0.005, hold: 0.02, release: 0.08 } },
    ],
    reducedLayers: [
      { kind: 'tone', wave: 'sine', freq: 520, gain: 0.3, start: 0, env: { attack: 0.15, hold: 0.02, release: 0.15 } },
    ],
    caption: 'A soft click',
  },
  {
    id: 'success',
    layers: [
      { kind: 'tone', wave: 'sine', freq: 523, gain: 0.4, start: 0, env: { attack: 0.01, hold: 0.1, release: 0.3 } },
      { kind: 'tone', wave: 'sine', freq: 784, gain: 0.4, start: 0.12, env: { attack: 0.01, hold: 0.15, release: 0.4 } },
    ],
    caption: 'A bright rising chime',
  },
  {
    id: 'bang',
    layers: [
      { kind: 'noise', colour: 'brown', gain: 0.6, start: 0, env: { attack: 0.02, hold: 0.1, release: 1.2 } },
      { kind: 'tone', wave: 'sine', freq: 90, freqEnd: 30, gain: 0.6, start: 0, env: { attack: 0.02, hold: 0.2, release: 1.0 } },
    ],
    reducedLayers: [
      { kind: 'tone', wave: 'sine', freq: 70, freqEnd: 40, gain: 0.3, start: 0, env: { attack: 0.3, hold: 0.2, release: 1.0 } },
    ],
    caption: 'A deep, rumbling boom',
  },
  {
    id: 'fail',
    layers: [
      { kind: 'tone', wave: 'sine', freq: 440, freqEnd: 330, gain: 0.25, start: 0, env: { attack: 0.03, hold: 0.1, release: 0.4 } },
    ],
    reducedLayers: [
      { kind: 'tone', wave: 'sine', freq: 400, freqEnd: 330, gain: 0.2, start: 0, env: { attack: 0.15, hold: 0.1, release: 0.4 } },
    ],
    caption: 'A soft, gentle sigh. Try again!',
  },
  {
    id: 'skip',
    layers: [
      { kind: 'tone', wave: 'triangle', freq: 500, gain: 0.25, start: 0, env: { attack: 0.01, hold: 0.04, release: 0.15 } },
    ],
    reducedLayers: [
      { kind: 'tone', wave: 'sine', freq: 480, gain: 0.2, start: 0, env: { attack: 0.15, hold: 0.04, release: 0.15 } },
    ],
    caption: 'A quick, neutral blip',
  },
];

/** Look up a cue by id. Every CueId has a recipe, so this always resolves. */
export function cueById(id: CueId): CueRecipe {
  const cue = CUES.find((c) => c.id === id);
  if (!cue) throw new Error(`Unknown cue: ${id}`);
  return cue;
}

export const PADS: readonly PadRecipe[] = [
  { id: 'space', freqs: [110, 165, 220], gain: 0.2, fadeIn: 2, fadeOut: 2 },
];
