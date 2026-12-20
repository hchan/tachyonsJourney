import { DEFAULT_ENDING, ENDING_IDS } from './types';
import type { EndingId, FactTag } from './types';

/**
 * Typed data for the five endings (T-0027). Pure: no phaser, three or DOM.
 * All five endings are written (T-0411): short, kind epilogues for ages 9-13.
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
    status: 'written',
    tag: 'what-if',
    lines: [
      'The universe kept stretching, and it grew wider and wider.',
      'One by one, the stars glowed softly and rested, like lanterns at the end of a party.',
      'Tachyon drifted through the quiet and remembered every friend: Garry, Tera, and all the rest.',
      'The quiet was calm and gentle, and every memory glowed like a little star of its own.',
    ],
    note: 'Scientists think a slow Big Freeze is the most likely ending. Still, this story is a what-if, and nobody knows for sure.',
  },
  'big-crunch': {
    id: 'big-crunch',
    title: 'The Big Crunch',
    status: 'written',
    tag: 'what-if',
    lines: [
      'In this what-if, the universe slowly stopped stretching and began to gather together again.',
      'Galaxies drifted closer, like friends coming home after a long trip.',
      'Tachyon watched them come, and he smiled.',
      'Everything he loved was gathering in one place, ready for a fresh start.',
    ],
    note: 'A what-if. Most scientists do not expect this to happen. Measurements today suggest the universe will keep stretching.',
  },
  'big-rip': {
    id: 'big-rip',
    title: 'The Big Rip',
    status: 'written',
    tag: 'what-if',
    lines: [
      'In this what-if, space stretched faster and faster, until even the galaxies came gently apart.',
      'The stars let go of each other, like dandelion seeds drifting on the wind.',
      'Tachyon waved to every one of them and said thank you.',
      'Then he kept on exploring, because he was a traveller at heart.',
    ],
    note: 'A what-if. Most scientists think this is unlikely. It would need dark energy to grow stronger over time. So far, measurements have not shown that.',
  },
  'no-end': {
    id: 'no-end',
    title: 'No End to the Universe',
    status: 'written',
    tag: 'what-if',
    lines: [
      'In this what-if, the universe simply keeps going, with new stars and new friends always on the way.',
      'Tachyon kept travelling, and every corner of space had something new to show him.',
      'Sometimes he found a friend. Sometimes he made one.',
      'The journey never had to end.',
    ],
    note: 'A what-if. The universe may well go on forever. Scientists think new stars will stop being born one day, when the gas to make them runs out. But that is very, very far in the future.',
  },
};

function isEndingId(value: unknown): value is EndingId {
  return typeof value === 'string' && (ENDING_IDS as readonly string[]).includes(value);
}

/**
 * Resolve an ending id (for example from a save) to its data. Unknown, null
 * and undefined ids fall back to the default ending (`DEFAULT_ENDING`).
 */
export function resolveEnding(id?: unknown): Ending {
  return ENDINGS[isEndingId(id) ? id : DEFAULT_ENDING];
}
