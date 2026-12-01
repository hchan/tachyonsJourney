/**
 * "How do we know?" discoveries (T-0461). Pure data: no phaser, three or DOM.
 * Matches docs/SCIENCE-NOTES.md SN-006. Each entry links to existing chapter facts
 * (chapter 10 has none yet, so it is never linked).
 */
import type { ChapterId, FactTag } from './types';

export interface Discovery {
  readonly id: string;
  readonly year: number;
  readonly who: string;
  /** What they noticed. */
  readonly clue: string;
  /** What we learned from it (35 words or fewer). */
  readonly learned: string;
  readonly tag: FactTag;
  readonly factIds: readonly string[];
  readonly chapterIds: readonly ChapterId[];
}

export const DISCOVERIES: readonly Discovery[] = [
  {
    id: 'herschel-infrared',
    year: 1800,
    who: 'William Herschel',
    clue: 'He held a thermometer just past the red end of sunlight split by a prism. It got warmer.',
    learned:
      'Sunlight holds light our eyes cannot see. Light comes in a wide range of kinds, called a spectrum, and we call this hidden part infrared.',
    tag: 'established',
    factIds: ['ch04.fact.spectrum'],
    chapterIds: ['ch04-escape-into-the-vacuum'],
  },
  {
    id: 'leavitt-cepheids',
    year: 1912,
    who: 'Henrietta Leavitt',
    clue: 'She studied pulsing stars and saw that the slower ones are brighter.',
    learned:
      'Pulse speed tells us how bright such a star really is. Comparing that with how bright it looks gives its distance, a ruler for the sky.',
    tag: 'established',
    factIds: ['ch09.fact.blunder'],
    chapterIds: ['ch09-smartest-man'],
  },
  {
    id: 'einstein-constant',
    year: 1917,
    who: 'Albert Einstein',
    clue: 'His equations said the universe should grow or shrink, but he expected it to stay still.',
    learned:
      'He added a number, the cosmological constant, to keep it still. Later he is said to have called it his biggest mistake.',
    tag: 'established',
    factIds: ['ch09.fact.static', 'ch09.fact.blunder'],
    chapterIds: ['ch09-smartest-man'],
  },
  {
    id: 'payne-hydrogen',
    year: 1925,
    who: 'Cecilia Payne',
    clue: 'She studied the light from stars and worked out what their gas is made of.',
    learned:
      'Stars are mostly hydrogen, with some helium. Hydrogen is the main fuel for the fusion that makes stars shine.',
    tag: 'established',
    factIds: ['ch02.fact.fusion'],
    chapterIds: ['ch02-lost-and-alone'],
  },
  {
    id: 'lemaitre-hubble-expansion',
    year: 1929,
    who: 'Georges Lemaître and Edwin Hubble',
    clue: 'Lemaître worked out in 1927 that space should be stretching. In 1929 Hubble showed that farther galaxies move away faster.',
    learned:
      'The universe is expanding. Both men get credit: Lemaître found the idea and an early speed, and Hubble backed it with more data.',
    tag: 'established',
    factIds: ['ch09.fact.blunder'],
    chapterIds: ['ch09-smartest-man'],
  },
  {
    id: 'zwicky-rubin-dark-matter',
    year: 1933,
    who: 'Fritz Zwicky and Vera Rubin',
    clue: 'Zwicky saw galaxies in a big group moving too fast in 1933. Rubin found in the 1970s that stars near the edges of galaxies orbit too fast.',
    learned:
      'Galaxies pull as if there is far more stuff than we can see. Most scientists call it dark matter. Nobody knows what it is made of.',
    tag: 'established',
    factIds: ['ch11.fact.dark-matter'],
    chapterIds: ['ch11-war-within-the-universe'],
  },
  {
    id: 'bethe-fusion',
    year: 1939,
    who: 'Hans Bethe',
    clue: 'He worked out the steps that could join hydrogen into helium inside a star.',
    learned:
      "Fusion, tiny atom centres joining together, happens in a star's core. It turns hydrogen into helium, and the energy it lets out makes the star shine.",
    tag: 'established',
    factIds: ['ch02.fact.fusion', 'ch03.fact.gamma'],
    chapterIds: ['ch02-lost-and-alone', 'ch03-birth-of-gamma-ray'],
  },
  {
    id: 'penzias-wilson-cmb',
    year: 1965,
    who: 'Arno Penzias and Robert Wilson',
    clue: 'Their antenna heard a faint hiss from every direction, day and night.',
    learned:
      'It was leftover light from the early universe, the cosmic microwave background. It is a big clue for the Big Bang.',
    tag: 'established',
    factIds: ['ch01.fact.big-bang'],
    chapterIds: ['ch01-she-said-yes'],
  },
  {
    id: 'supernova-acceleration',
    year: 1998,
    who: 'Saul Perlmutter, Brian Schmidt and Adam Riess',
    clue: 'Two teams measured far exploding stars and found them dimmer than expected.',
    learned:
      'The universe is expanding faster and faster. Dark energy is the name for whatever causes this. Nobody yet knows what it is.',
    tag: 'established',
    factIds: ['ch11.fact.dark-energy', 'ch09.fact.dark'],
    chapterIds: ['ch09-smartest-man', 'ch11-war-within-the-universe'],
  },
  {
    id: 'ligo-waves',
    year: 2015,
    who: 'LIGO scientists',
    clue: 'Two giant detectors felt a tiny ripple in space from two black holes that merged far away.',
    learned:
      "Gravitational waves are real. Einstein's general relativity predicted them in 1916, about a hundred years earlier.",
    tag: 'established',
    factIds: ['ch09.fact.relativity'],
    chapterIds: ['ch09-smartest-man'],
  },
  {
    id: 'planck-mix',
    year: 2018,
    who: 'The Planck satellite team',
    clue: "The satellite mapped the early universe's faint glow in fine detail.",
    learned:
      'About 5% of the universe is ordinary matter, 27% dark matter and 68% dark energy. These numbers are rounded.',
    tag: 'established',
    factIds: ['ch11.fact.shares'],
    chapterIds: ['ch11-war-within-the-universe'],
  },
];
