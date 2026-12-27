import type { ChapterId, FactTag } from './types';

/**
 * Cosmic calendar events (T-0459): 13.8 billion years squeezed into one year.
 * Dates come from `toCalendar` in src/core/cosmicCalendar.ts. Pure: no phaser, three or DOM.
 * Ordered oldest first. Numbers are rounded honestly ("about").
 */
export interface CosmicEvent {
  readonly id: string;
  /** Years before today, rounded. */
  readonly yearsAgo: number;
  readonly title: string;
  /** 35 words or fewer. */
  readonly body: string;
  readonly tag: FactTag;
  readonly chapterId?: ChapterId;
  /** This event dates its chapter; without a marked event the chapter's earliest one does. */
  readonly datesChapter?: boolean;
}

export const COSMIC_EVENTS: readonly CosmicEvent[] = [
  {
    id: 'big-bang',
    yearsAgo: 13.8e9,
    title: 'The Big Bang',
    body: 'The universe was tiny, hot and crowded, then began to grow, about 13.8 billion years ago. On our calendar, that is the first moment of 1 January.',
    tag: 'established',
    chapterId: 'ch01-she-said-yes',
  },
  {
    id: 'first-stars',
    yearsAgo: 13.6e9,
    title: 'The first stars',
    body: 'Clouds of gas pulled together and the first stars lit up. They made the first heavier atoms (tiny building blocks of everything), which later became planets and people.',
    tag: 'best-idea',
    chapterId: 'ch02-lost-and-alone',
  },
  {
    id: 'milky-way',
    yearsAgo: 13.6e9 - 0.2e9,
    title: 'The Milky Way begins',
    body: 'Our home galaxy began to take shape early on. Scientists think it grew by joining with smaller galaxies over a very long time.',
    tag: 'best-idea',
    chapterId: 'ch07-a-planet-called-earth',
  },
  {
    id: 'star-factories',
    yearsAgo: 10e9,
    title: 'Stars everywhere',
    body: 'About 10 billion years ago, galaxies were making new stars faster than ever. Deep inside each star, tiny atoms squeeze together and give off gamma rays.',
    tag: 'established',
    chapterId: 'ch03-birth-of-gamma-ray',
  },
  {
    id: 'exploding-stars',
    yearsAgo: 9e9,
    title: 'Stars scatter new atoms',
    body: 'Big stars do not last long. When they explode, they throw oxygen, iron and other new atoms out into space. Some of those atoms are now inside you!',
    tag: 'established',
    chapterId: 'ch04-escape-into-the-vacuum',
  },
  {
    id: 'space-speeds-up',
    yearsAgo: 5e9,
    title: 'Space starts speeding up',
    body: 'About 5 billion years ago, the universe began to grow faster and faster. Scientists call the cause dark energy, but they do not yet know what it is.',
    tag: 'best-idea',
    chapterId: 'ch11-war-within-the-universe',
  },
  {
    id: 'sun-forms',
    yearsAgo: 4.57e9,
    title: 'The Sun forms',
    body: 'A cloud of gas and dust collapsed and our Sun switched on about 4.57 billion years ago. That is about 2 September on the calendar.',
    tag: 'established',
    chapterId: 'ch05-goldilocks-zone',
  },
  {
    id: 'earth-forms',
    yearsAgo: 4.54e9,
    title: 'Earth forms',
    body: 'Dust and rock around the young Sun stuck together and grew into our planet, Earth, about 4.54 billion years ago.',
    tag: 'established',
    chapterId: 'ch07-a-planet-called-earth',
    datesChapter: true,
  },
  {
    id: 'moon-forms',
    yearsAgo: 4.5e9,
    title: 'The Moon forms',
    body: 'The leading idea is that a young planet bumped into Earth. The cloud of rock it threw out joined together to make our Moon.',
    tag: 'best-idea',
  },
  {
    id: 'first-life',
    yearsAgo: 3.8e9,
    title: 'First life',
    body: 'Tiny living cells may have appeared in the oceans about 3.8 billion years ago. Scientists are still working out exactly when and how.',
    tag: 'best-idea',
    chapterId: 'ch06-circle-of-life',
  },
  {
    id: 'oxygen',
    yearsAgo: 2.4e9,
    title: 'Oxygen fills the air',
    body: 'Tiny living things that use sunlight made oxygen. About 2.4 billion years ago, it began to build up in the air.',
    tag: 'established',
  },
  {
    id: 'complex-life',
    yearsAgo: 575e6,
    title: 'Large living things',
    body: 'About 575 million years ago, large living things made of many cells appear in the fossil record. Smaller ones lived even earlier. On our calendar, that is about 16 December.',
    tag: 'established',
  },
  {
    id: 'animals',
    yearsAgo: 540e6,
    title: 'An explosion of animals',
    body: 'About 540 million years ago, many kinds of animals with shells, eyes and legs appeared. We know from fossils, traces of old life kept in rock.',
    tag: 'established',
  },
  {
    id: 'dinosaurs',
    yearsAgo: 230e6,
    title: 'Dinosaurs appear',
    body: 'The first dinosaurs lived about 230 million years ago. On our calendar, they arrive around 25 December.',
    tag: 'established',
    chapterId: 'ch08-dinosaurs-to-mammals',
  },
  {
    id: 'asteroid',
    yearsAgo: 66e6,
    title: 'The big asteroid',
    body: 'About 66 million years ago, a huge space rock hit Earth. The big dinosaurs died out, and small mammals had room to grow.',
    tag: 'established',
    chapterId: 'ch08-dinosaurs-to-mammals',
  },
  {
    id: 'homo-sapiens',
    yearsAgo: 300_000,
    title: 'Our species',
    body: 'Homo sapiens, our species, appeared about 300,000 years ago. On our calendar, that is not until about 23:48 on 31 December!',
    tag: 'established',
    chapterId: 'ch09-smartest-man',
  },
  {
    id: 'first-farms',
    yearsAgo: 12_000,
    title: 'The first farms',
    body: 'About 12,000 years ago, people began to farm. Soon after, some families settled down and built the first villages and towns. On our calendar, it is about 23:59:33 on 31 December.',
    tag: 'established',
  },
  {
    id: 'written-history',
    yearsAgo: 5_000,
    title: 'Written history',
    body: 'People began to write things down about 5,000 years ago. On our calendar, that is about 23:59:49, just seconds before midnight.',
    tag: 'established',
  },
  {
    id: 'runaway-galaxies',
    yearsAgo: 97,
    title: 'Galaxies are rushing apart',
    body: 'In the 1920s, scientists showed that far galaxies are moving away from us. The further away they are, the faster they go. On our calendar, that is the last second of the year.',
    tag: 'established',
    chapterId: 'ch10-the-runaway-galaxies',
  },
  {
    id: 'speed-up-found',
    yearsAgo: 28,
    title: 'Scientists spot the speed-up',
    body: 'In 1998, scientists shared a surprise. Light from exploding stars very far away was fainter than they expected. That was a clue that space is growing faster and faster.',
    tag: 'established',
    chapterId: 'ch11-war-within-the-universe',
    datesChapter: true,
  },
  {
    id: 'today',
    yearsAgo: 0,
    title: 'Today',
    body: 'You are here, in the very last moment of the year. All of written history fits in the last 11 seconds. What will you add?',
    tag: 'established',
  },
];

/** A card that is not a date on the calendar: a best idea about the far future (T-0647). */
export type CosmicFuture = Omit<CosmicEvent, 'yearsAgo'>;

export const COSMIC_FUTURE: readonly CosmicFuture[] = [
  {
    id: 'next-year',
    title: 'Next year?',
    body: 'Space keeps growing, and dark energy (we do not know what it is) makes it grow faster and faster. If that keeps going, far-away galaxies will slowly drift out of sight.',
    tag: 'best-idea',
    chapterId: 'ch11-war-within-the-universe',
  },
];
