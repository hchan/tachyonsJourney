/**
 * The silent trailer: seven shots played from the Title (T-1686, T-1687).
 * Pure data. `backdrop` ids must exist in BACKDROP_IDS (src/three); the scene checks that.
 * `holdMs` is the normal-motion length of the whole shot, fades included.
 */
export type TrailerFactTag = 'established' | 'best-idea' | 'what-if';

export interface TrailerShot {
  readonly id: string;
  readonly backdrop: string;
  readonly caption: string;
  /** Present only when the caption states a science fact. */
  readonly tag?: TrailerFactTag;
  readonly holdMs: number;
}

export const TRAILER_SHOTS: readonly TrailerShot[] = [
  { id: 'title', backdrop: 'planet', caption: "Tachyon's Journey", holdMs: 4000 },
  {
    id: 'big-bang',
    backdrop: 'bigbang-glow',
    caption: 'The Big Bang. About 13.8 billion years ago, everything we can see was packed tight and hot.',
    tag: 'established',
    holdMs: 5500,
  },
  {
    id: 'inflation',
    backdrop: 'nebula',
    caption: 'In far less than a second, space may have stretched hugely. Scientists call this inflation.',
    tag: 'best-idea',
    holdMs: 5500,
  },
  {
    id: 'first-stars',
    backdrop: 'galaxies',
    caption: 'The first stars probably lit up a few hundred million years after the Big Bang.',
    tag: 'best-idea',
    holdMs: 5000,
  },
  {
    id: 'old-light',
    backdrop: 'star-system',
    caption: 'Light from faraway galaxies travels for billions of years to reach us.',
    tag: 'established',
    holdMs: 5500,
  },
  {
    id: 'black-hole',
    backdrop: 'lensing',
    caption: "Inside a black hole's edge, not even light gets out.",
    tag: 'established',
    holdMs: 6000,
  },
  {
    id: 'reunion',
    backdrop: 'wormhole',
    caption: 'Can Tachyon still find his way to her?',
    holdMs: 6000,
  },
];
