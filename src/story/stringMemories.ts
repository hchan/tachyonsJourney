import type { ChapterId } from './types';

export interface StringMemory {
  readonly friend: string;
  readonly line: string;
}

/** Per-chapter memory shown on the String game's beads. One entry per chapter ch01 to ch11. */
export const STRING_MEMORIES: Partial<Record<ChapterId, StringMemory>> = {
  'ch01-she-said-yes': { friend: 'Girl Tachyon', line: 'She said yes, then the Big Bang pulled us apart.' },
  'ch02-lost-and-alone': { friend: 'Harry and Helen', line: 'They fused into one and made a star shine.' },
  'ch03-birth-of-gamma-ray': { friend: 'Garry', line: 'You never gave up climbing out of the star.' },
  'ch04-escape-into-the-vacuum': { friend: 'Garry', line: 'You raced into space as a soft green glow.' },
  'ch05-goldilocks-zone': { friend: 'Garry', line: 'Together we found a planet that was just right.' },
  'ch06-circle-of-life': { friend: 'Garry', line: 'Your light gave the plants of Donum their energy.' },
  'ch07-a-planet-called-earth': { friend: 'Earth', line: 'I gave it a push and the water stayed runny.' },
  'ch08-dinosaurs-to-mammals': { friend: 'Molly', line: 'You hurried home with your acorn, safe and snug.' },
  'ch09-smartest-man': { friend: 'Albert Einstein', line: 'I loved your mystery push and your big ideas.' },
  'ch10-the-runaway-galaxies': { friend: 'Ingrid', line: 'Your stretched-out light was warm, even unseen.' },
  'ch11-war-within-the-universe': { friend: 'the stars', line: 'I crossed the stretching dark to find the far star.' },
};
