import { CANONICAL_ENDING, ENDING_IDS } from './types';
import type { EndingId, FactTag } from './types';

/**
 * Typed data for the five endings (T-0027). Pure: no phaser, three or DOM.
 * Only `phase-transition` is fully written. The other four are short, kind
 * placeholders (`status: 'draft'`) until the epilogue cards land (T-0055).
 * Every ending is a story, so every one carries the `what-if` tag.
 */
export interface Ending {
  readonly id: EndingId;
  readonly title: string;
  /** `draft`: placeholder text awaiting the epilogue ticket and owner review. */
  readonly status: 'draft' | 'written';
  readonly tag: FactTag;
  /** Credits-style lines, shown in order. Short, kind, nothing frightening. */
  readonly lines: readonly string[];
  /** Short honest note on the real science, shown under the lines. */
  readonly note: string;
}

export const ENDINGS: Readonly<Record<EndingId, Ending>> = {
  'phase-transition': {
    id: 'phase-transition',
    title: 'The Phase Transition',
    status: 'written',
    tag: 'what-if',
    lines: [
      'Far, far in the future, the universe changed a little like water turning into ice.',
      'Thin glowing strings appeared, and one of them led Tachyon to a friend.',
      'Hand in hand, Tachyon and Tera stepped through a wormhole into a brand new universe.',
      'A new story began.',
    ],
    note: 'This is a what-if. Nobody knows how the universe will end. We chose this happy ending for Tachyon.',
  },
  'big-freeze': {
    id: 'big-freeze',
    title: 'The Big Freeze',
    status: 'draft',
    tag: 'what-if',
    lines: [
      'The universe kept stretching, and the stars glowed softly, one by one, until they rested.',
      'Tachyon drifted through the quiet and remembered every friend.',
    ],
    note: 'Scientists think a slow Big Freeze is the most likely ending. Still, this story is a what-if, and nobody knows for sure.',
  },
  'big-crunch': {
    id: 'big-crunch',
    title: 'The Big Crunch',
    status: 'draft',
    tag: 'what-if',
    lines: [
      'In this what-if, the universe slowly stopped stretching and began to gather together again.',
      'Tachyon smiled, ready for a fresh start.',
    ],
    note: 'A what-if. Scientists do not expect this to happen.',
  },
  'big-rip': {
    id: 'big-rip',
    title: 'The Big Rip',
    status: 'draft',
    tag: 'what-if',
    lines: [
      'In this what-if, space stretched faster and faster until even galaxies and stars gently came apart.',
      'Tachyon waved to them all and kept on exploring.',
    ],
    note: 'A what-if. Most scientists think this is unlikely.',
  },
  'no-end': {
    id: 'no-end',
    title: 'No End to the Universe',
    status: 'draft',
    tag: 'what-if',
    lines: [
      'In this what-if, the universe simply keeps going, with new stars and new friends always on the way.',
      'Tachyon kept travelling, and the journey never had to end.',
    ],
    note: 'A what-if about a universe with no ending.',
  },
};

function isEndingId(value: unknown): value is EndingId {
  return typeof value === 'string' && (ENDING_IDS as readonly string[]).includes(value);
}

/**
 * Resolve an ending id (for example from a save) to its data. Phase 1 always
 * shows the canonical ending; null, undefined and unknown ids fall back to it.
 */
export function resolveEnding(id?: unknown): Ending {
  return ENDINGS[isEndingId(id) ? id : CANONICAL_ENDING];
}
