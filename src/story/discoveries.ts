/**
 * "How do we know?" discoveries (T-0461). Pure data: no phaser, three or DOM.
 * Matches docs/SCIENCE-NOTES.md SN-006. Each entry links to existing chapter facts
 * (chapter 10 is linked through the Leavitt, Lemaitre-Hubble and Penzias-Wilson entries).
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
    id: 'romer-light-takes-time',
    year: 1676,
    who: 'Ole Rømer',
    clue: "He timed the eclipses of Jupiter's moon Io. They ran late when Earth was farther from Jupiter.",
    learned:
      'Light takes time to travel across space. His speed guess was rough, but it showed light is not instant.',
    tag: 'established',
    factIds: ['ch04.fact.light-speed'],
    chapterIds: ['ch04-escape-into-the-vacuum'],
  },
  {
    id: 'ingenhousz-photosynthesis',
    year: 1779,
    who: 'Jan Ingenhousz',
    clue: 'He put plants under water and saw tiny bubbles rise from their green leaves in sunlight, but not in the dark.',
    learned:
      'Plants use light to make the oxygen that animals breathe. We now call this photosynthesis.',
    tag: 'established',
    factIds: ['ch06.fact.photosynthesis'],
    chapterIds: ['ch06-circle-of-life'],
  },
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
    id: 'villard-gamma-rays',
    year: 1900,
    who: 'Paul Villard',
    clue: 'He studied rays from radium and found a kind that passed through things that stopped the other rays he knew.',
    learned:
      'There is a very strong kind of light, now called gamma rays. Ernest Rutherford gave them that name in 1903. Fusion inside stars makes them too.',
    tag: 'established',
    factIds: ['ch03.fact.gamma'],
    chapterIds: ['ch03-birth-of-gamma-ray'],
  },
  {
    id: 'leavitt-cepheids',
    year: 1912,
    who: 'Henrietta Leavitt',
    clue: 'She studied pulsing stars and saw that the slower ones are brighter.',
    learned:
      'Pulse speed tells us how bright such a star really is. Comparing that with how bright it looks gives its distance, a ruler for the sky.',
    tag: 'established',
    factIds: ['ch09.fact.blunder', 'ch10.fact.rate'],
    chapterIds: ['ch09-smartest-man', 'ch10-the-runaway-galaxies'],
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
    id: 'eddington-star-fusion',
    year: 1920,
    who: 'Arthur Eddington',
    clue: "He used Francis Aston's new measurements: four hydrogen atoms weigh a little more than one helium atom.",
    learned:
      'He proposed that stars shine by fusing hydrogen into helium, letting out the missing mass as energy. Later scientists, such as Hans Bethe in 1939, worked out the steps.',
    tag: 'established',
    factIds: ['ch02.fact.fusion'],
    chapterIds: ['ch02-lost-and-alone'],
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
    factIds: ['ch09.fact.blunder', 'ch10.fact.hubble'],
    chapterIds: ['ch09-smartest-man', 'ch10-the-runaway-galaxies'],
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
    id: 'patterson-earth-age',
    year: 1956,
    who: 'Clair Patterson',
    clue: 'He measured lead in a meteorite that fell to Earth, a left-over lump from when the planets formed.',
    learned:
      'Earth is about 4.5 billion years old. The Sun and planets formed together, close to the same time. These numbers are rounded.',
    tag: 'established',
    factIds: ['ch07.fact.sun'],
    chapterIds: ['ch07-a-planet-called-earth'],
  },
  {
    id: 'penzias-wilson-cmb',
    year: 1965,
    who: 'Arno Penzias and Robert Wilson',
    clue: 'Their antenna heard a faint hiss from every direction, day and night.',
    learned:
      'It was leftover light from the early universe, the cosmic microwave background. It is a big clue for the Big Bang.',
    tag: 'established',
    factIds: ['ch01.fact.big-bang', 'ch10.fact.afterglow'],
    chapterIds: ['ch01-she-said-yes', 'ch10-the-runaway-galaxies'],
  },
  {
    id: 'alvarez-iridium',
    year: 1980,
    who: 'Luis and Walter Alvarez and their team',
    clue: 'They found a thin layer of clay, 66 million years old, rich in iridium. Iridium is rare in Earth rock but common in space rocks.',
    learned:
      'A huge space rock hit Earth about 66 million years ago. It helped end the dinosaurs, except for the birds.',
    tag: 'established',
    factIds: ['ch08.fact.extinctions'],
    chapterIds: ['ch08-dinosaurs-to-mammals'],
  },
  {
    id: 'mayor-queloz-planet',
    year: 1995,
    who: 'Michel Mayor and Didier Queloz',
    clue: 'They saw a Sun-like star wobble a little, as if something unseen was tugging it.',
    learned:
      'A planet circles that star. It was the first planet found around a Sun-like star outside our own Solar System. We now know thousands of others.',
    tag: 'established',
    factIds: ['ch05.fact.zone'],
    chapterIds: ['ch05-goldilocks-zone'],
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
