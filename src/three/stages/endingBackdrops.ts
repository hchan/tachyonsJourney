import { CANONICAL_ENDING, ENDING_IDS } from '../../story/types';
import type { EndingId } from '../../story/types';
import { fadeLevel } from './backdrops';
import type { BACKDROP_IDS } from './backdrops';

/**
 * One calm backdrop motion per ending (T-0713). Pure maths, no three imports: the
 * stage applies `scale` to the backdrop group and `brightness` to its opacity.
 * Every motion is a function of elapsed seconds (never a per-frame step), changes
 * slowly, and never flashes. Nothing here is red.
 */
export type BackdropId = (typeof BACKDROP_IDS)[number];

/** What a backdrop looks like at one moment. */
export interface BackdropPose {
  /** Spread of the backdrop group: above 1 is farther apart, below 1 is closer together. */
  readonly scale: number;
  /** Opacity multiplier in [0, 1]. */
  readonly brightness: number;
}

export interface EndingBackdrop {
  readonly id: BackdropId;
  /** The pose at `elapsedSeconds`. With `reducedMotion` it is the same static pose always. */
  readonly pose: (elapsedSeconds: number, reducedMotion?: boolean) => BackdropPose;
}

/** Seconds for a motion to cover about 63 percent of its way to rest. */
const SETTLE_SECONDS = 60;

/** 0 at time 0, easing smoothly towards 1 and then resting. */
function settle(elapsedSeconds: number): number {
  return 1 - Math.exp(-Math.max(0, elapsedSeconds) / SETTLE_SECONDS);
}

type Motion = (elapsedSeconds: number) => BackdropPose;

const MOTIONS: Readonly<Record<EndingId, { id: BackdropId; motion: Motion }>> = {
  'big-rip': {
    id: 'galaxies',
    motion: (t) => ({ scale: 1 + 0.5 * settle(t), brightness: 1 }),
  },
  'big-crunch': {
    id: 'galaxies',
    motion: (t) => ({ scale: 1 - 0.5 * settle(t), brightness: 1 }),
  },
  'big-freeze': {
    id: 'star-system',
    motion: (t) => ({ scale: 1, brightness: 1 - 0.7 * settle(t) }),
  },
  'no-end': {
    id: 'nebula',
    motion: (t) => ({ scale: 1, brightness: 0.5 + 0.5 * settle(t) }),
  },
  'phase-transition': {
    id: 'cosmic-web',
    motion: (t) => ({ scale: 1, brightness: fadeLevel(t, 12) }),
  },
};

function isEndingId(id: string): id is EndingId {
  return (ENDING_IDS as readonly string[]).includes(id);
}

/** The backdrop and calm motion for an ending. An unknown id gets the canonical ending's. */
export function endingBackdrop(id: string): EndingBackdrop {
  const entry = MOTIONS[isEndingId(id) ? id : CANONICAL_ENDING];
  const still = entry.motion(0);
  return {
    id: entry.id,
    pose: (elapsedSeconds, reducedMotion = false) =>
      reducedMotion ? still : entry.motion(elapsedSeconds),
  };
}
