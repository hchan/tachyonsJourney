import type { ChapterId } from './types';

export interface StringMemory {
  readonly friend: string;
  readonly line: string;
}

/** Per-chapter memory shown on the String game's beads. One entry per chapter ch01 to ch11. */
export const STRING_MEMORIES: Partial<Record<ChapterId, StringMemory>> = {
  'ch01-she-said-yes': {
    friend: 'Girl Tachyon',
    line: 'You asked, I said yes, then the Big Bang pulled us apart.',
  },
  'ch02-lost-and-alone': {
    friend: 'Harry and Helen',
    line: 'We fused into one and helped a star shine.',
  },
  'ch03-birth-of-gamma-ray': {
    friend: 'Garry',
    line: 'You cheered me on as I climbed out of the star.',
  },
  'ch04-escape-into-the-vacuum': {
    friend: 'Garry',
    line: 'I raced into space as a soft green glow, and you followed.',
  },
  'ch05-goldilocks-zone': {
    friend: 'Garry',
    line: 'Together we found a planet that was just right.',
  },
  'ch06-circle-of-life': { friend: 'Garry', line: 'My light helped the plants of Donum grow.' },
  'ch07-a-planet-called-earth': {
    friend: 'Earth',
    line: 'In our story you nudged me, and my water stayed runny.',
  },
  'ch08-dinosaurs-to-mammals': {
    friend: 'Molly',
    line: 'You helped me carry my acorn home, safe and snug.',
  },
  'ch09-smartest-man': {
    friend: 'Albert Einstein',
    line: 'His mystery push may be real after all!',
  },
  'ch10-the-runaway-galaxies': {
    friend: 'Ingrid',
    line: 'My stretched-out light was warm, even unseen.',
  },
  'ch11-war-within-the-universe': {
    friend: 'the stars',
    line: 'You crossed the stretching dark to find the far star.',
  },
};
