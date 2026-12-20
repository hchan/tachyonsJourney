import type { FactTag } from './types';

/** Word book data. Pure: plain-language science words for ages 9-13, seeded from docs/GLOSSARY.md. */

export interface GlossaryEntry {
  readonly term: string;
  readonly meaning: string;
  /** Chapter numbers (1 to 12) where the word matters, or 'all'. */
  readonly chapters: readonly number[] | 'all';
  readonly tag: FactTag;
}

const e = (
  term: string,
  meaning: string,
  chapters: readonly number[] | 'all',
  tag: FactTag,
): GlossaryEntry => ({ term, meaning, chapters, tag });

export const GLOSSARY: readonly GlossaryEntry[] = [
  e(
    'Big Bang',
    'The hot, dense start of the universe about 13.8 billion years ago.',
    [1],
    'established',
  ),
  e(
    'Planck time',
    'A tiny span of time, far shorter than a blink: about 5 × 10⁻⁴⁴ seconds.',
    [1],
    'established',
  ),
  e('Singularity', 'A point where our equations stop working.', [1], 'best-idea'),
  e(
    'Tachyon',
    'A made-up particle that would always go faster than light. Nobody has ever found one.',
    'all',
    'what-if',
  ),
  e(
    'Nuclear fusion',
    'The centres (nuclei) of tiny atoms join to make bigger ones and let out energy.',
    [2],
    'established',
  ),
  e('Star', 'A huge ball of gas that shines by fusion.', [2], 'established'),
  e('Gamma ray', 'Light with the most energy and the shortest wavelength.', [3], 'established'),
  e('Photon', 'A tiny packet of light.', [4], 'established'),
  e(
    'Wavelength',
    'The distance between wave peaks. For light we can see, it sets the colour.',
    [4],
    'established',
  ),
  e('Visible spectrum', 'The colours we can see, from red to violet.', [4], 'established'),
  e(
    'Goldilocks zone',
    'The distance from a star where a planet is not too hot or too cold for liquid water.',
    [5],
    'established',
  ),
  e(
    'Photosynthesis',
    'How plants use sunlight to make food from water and air.',
    [6],
    'established',
  ),
  e(
    'Supernova',
    'A huge star explosion. Some come from very heavy stars, some from white dwarfs.',
    [6],
    'established',
  ),
  e('White dwarf', 'The small, hot core left by a star like our Sun.', [6], 'established'),
  e('Black hole', 'A place where gravity is so strong that nothing escapes.', [6], 'established'),
  e('Event horizon', 'The edge of a black hole, the point of no return.', [6], 'established'),
  e('Momentum', 'Mass times speed. It shows how hard something is to stop.', [7], 'established'),
  e(
    'Mass extinction',
    'A time when many kinds of living things die out. Five are known.',
    [8],
    'established',
  ),
  e('Mammal', 'A warm-blooded animal that feeds its babies milk.', [8], 'established'),
  e('Special relativity', "Einstein's 1905 idea about space, time and light.", [9], 'established'),
  e('E=mc²', 'Mass and energy are two forms of the same thing.', [9], 'established'),
  e(
    'Cosmological constant',
    'An extra number Einstein added to his equations. It may be dark energy.',
    [9],
    'best-idea',
  ),
  e(
    'Dark matter',
    'Unseen stuff we know about only from its gravity. About 27% of the universe. Nobody knows what it is.',
    [9, 11],
    'established',
  ),
  e(
    'Dark energy',
    'Whatever speeds up the stretching of space. About 68% of the universe. Nobody knows what it is.',
    [9, 11],
    'established',
  ),
  e(
    'Ordinary matter',
    'Stuff made of atoms, like stars, planets and us. About 5% of the universe.',
    [9],
    'established',
  ),
  e('Big Crunch', 'A guess that the universe falls back together.', [11], 'what-if'),
  e(
    'Big Freeze',
    'Our best idea: the universe keeps growing and gets very cold.',
    [11],
    'best-idea',
  ),
  e('Big Rip', 'A guess that stretching space tears everything apart.', [11], 'what-if'),
  e(
    'Redshift',
    'Light from far galaxies gets stretched to longer wavelengths.',
    [10],
    'established',
  ),
  e('Infrared', 'Light just past red that our eyes cannot see.', [10], 'established'),
  e(
    'Cosmic microwave background',
    'The oldest light we can see, now stretched to microwaves.',
    [10],
    'established',
  ),
  e(
    'Phase transition',
    'A sudden change of state, like water turning to ice.',
    [12],
    'established',
  ),
  e(
    'Cosmic string',
    'A thin line of energy from the early universe. Nobody has seen one.',
    [12],
    'what-if',
  ),
  e(
    'Wormhole',
    'A possible shortcut through space that appears in some maths. Nobody has seen one.',
    [12],
    'what-if',
  ),
  e(
    'Hydrogen',
    'The lightest and most common atom. Stars join hydrogen atoms together by fusion to make light and heat.',
    [2, 3],
    'established',
  ),
  e(
    'Helium',
    'The second lightest atom. Most of it was made just after the Big Bang. Stars make more by fusing hydrogen.',
    [2],
    'established',
  ),
  e(
    'Atom',
    'A tiny building block of ordinary matter. Too small to see, even with a normal microscope.',
    [2],
    'established',
  ),
  e(
    'Core',
    'The very middle of a star, hot and squeezed enough for fusion to happen.',
    [3],
    'established',
  ),
  e(
    'Energy',
    'What makes things move, heat up or glow. Stars send it out as light and heat.',
    [3],
    'established',
  ),
  e(
    'Orbit',
    'The curved path an object takes around a bigger one, like Earth around the Sun.',
    [5, 7],
    'established',
  ),
  e(
    'Liquid water',
    'Water that flows, not ice or steam. Every living thing we know of needs it.',
    [5],
    'established',
  ),
  e(
    'Galaxy',
    'A huge family of stars, gas and dust. Our home is the Milky Way.',
    [7],
    'established',
  ),
  e(
    'Evolution',
    'Slow change in living things over many generations. Those that suit their surroundings best tend to have more young.',
    [8],
    'established',
  ),
  e(
    'Habitable zone',
    'The ring around a star where a planet could have liquid water. Also called the Goldilocks zone.',
    [5],
    'established',
  ),
  e(
    'Planet',
    'A big round world that circles a star. Earth is one. It does not shine by itself.',
    [5, 6, 7],
    'established',
  ),
  e(
    'Solar system',
    'A star and everything that circles it. Ours has the Sun, eight planets and many smaller worlds.',
    [6, 7],
    'established',
  ),
  e(
    'Dinosaur',
    'A group of animals that lived for more than 150 million years. Birds are living dinosaurs.',
    [8],
    'established',
  ),
  e(
    'Asteroid',
    'A rocky or metal lump left over from when the planets formed. A big one hit Earth about 66 million years ago.',
    [8],
    'established',
  ),
  e(
    'Species',
    'One kind of living thing. Its members can have young together, and those young can have young too.',
    [8],
    'established',
  ),
  e(
    'Homo sapiens',
    'Our species: modern humans. We first appeared roughly 300,000 years ago.',
    [8],
    'established',
  ),
  e(
    'Vacuum',
    'A space with almost nothing in it. Outer space is almost, but not completely, empty.',
    [4],
    'established',
  ),
  e(
    'Speed of light',
    'How fast light travels in empty space: about 300,000 km every second. As far as we know, nothing can go faster.',
    [4],
    'established',
  ),
  e(
    'Light-year',
    'A distance, not a time: how far light travels in one year. That is about 9.5 trillion km.',
    [4, 10],
    'established',
  ),
  e(
    'Gravity',
    'The pull between everything that has mass. It keeps us on the ground and holds galaxies together.',
    [9, 10, 11],
    'established',
  ),
  e(
    'Fossil',
    'The preserved remains or traces of a living thing from long ago, often found in rock.',
    [8],
    'established',
  ),
  e(
    'General relativity',
    "Einstein's idea that mass and energy curve space and time, and this curving is gravity.",
    [9],
    'established',
  ),
  e('Electric current', 'Electricity flowing along a wire.', [9], 'established'),
  e(
    'Magnetic field',
    'The invisible push and pull around a magnet. Outside the magnet, it points from N to S.',
    [9],
    'established',
  ),
  e('Force', 'A push or a pull.', [9], 'established'),
  e(
    'Expanding universe',
    'Space is stretching, so faraway galaxies keep moving further apart.',
    [9, 10, 11],
    'established',
  ),
  e(
    'Entanglement',
    'Two tiny particles linked so that measuring one tells you what the other will show, even when they are far apart.',
    [1],
    'established',
  ),
  e(
    'Cosmic web',
    'Huge threads and sheets of galaxies with giant, nearly empty gaps between them. Dark matter may have built it.',
    [9],
    'best-idea',
  ),
  e(
    'Gravitational wave',
    'A ripple in space and time made by huge events, like two black holes crashing together. First detected in 2015.',
    [12],
    'established',
  ),
  e(
    'Nanometre',
    'A billionth of a metre. Waves of light we can see are a few hundred nanometres long.',
    [4, 10],
    'established',
  ),
];

/** A copy sorted A to Z by term. */
export function sortedGlossary(entries: readonly GlossaryEntry[]): GlossaryEntry[] {
  return [...entries].sort((a, b) => a.term.localeCompare(b.term, 'en'));
}

/** Entries whose term or meaning contains the query (case-insensitive). Empty query keeps all. */
export function filterGlossary(entries: readonly GlossaryEntry[], query: string): GlossaryEntry[] {
  const q = query.trim().toLowerCase();
  if (q === '') return [...entries];
  return entries.filter((g) => `${g.term} ${g.meaning}`.toLowerCase().includes(q));
}
