import type { Chapter } from '../types';

/** Chapter 4, from README.md (typos fixed, wording kept; science rewrites are T-0041). */
export const ch04: Chapter = {
  id: 'ch04-escape-into-the-vacuum',
  title: 'The Escape into the Vacuum of the Universe',
  status: 'draft',
  era: 'A younger star, billions of years after the first ones',
  scienceTopics: ['Photon energy', 'Visible spectrum'],
  steps: [
    { kind: 'story', beatId: 'ch04.escape' },
    {
      kind: 'facts',
      factIds: ['ch04.fact.photons', 'ch04.fact.spectrum', 'ch04.fact.light-speed'],
    },
    { kind: 'story', beatId: 'ch04.cheer' },
    { kind: 'minigame', miniGameId: 'ch04.game' },
  ],
  beats: [
    {
      id: 'ch04.escape',
      lines: [
        {
          id: 'ch04.escape.1',
          speaker: 'narrator',
          text: 'And so Garry finally did it. He left home! Getting from inside the star out into empty space, the vacuum, took him many thousands of years.',
        },
        {
          id: 'ch04.escape.2',
          speaker: 'narrator',
          text: 'Garry was a changed particle. On his long way out, he had shared most of his energy with the star around him. Now he was a particle of green light.',
        },
        {
          id: 'ch04.escape.3',
          speaker: 'narrator',
          text: 'Most important, his hope to travel and explore the universe had come true. He was a free particle, racing across space.',
        },
      ],
    },
    {
      id: 'ch04.cheer',
      lines: [
        { id: 'ch04.cheer.1', speaker: 'tachyon', text: 'Congratulations, Garry!' },
        {
          id: 'ch04.cheer.2',
          speaker: 'garry',
          text: "Thanks! I didn't think it was going to be that tough!",
        },
        { id: 'ch04.cheer.3', speaker: 'tachyon', text: 'You did it! So where to now, Garry?' },
        {
          id: 'ch04.cheer.4',
          speaker: 'garry',
          text: "I hear there's a planet just a few minutes away from here. Let's go!",
        },
        { id: 'ch04.cheer.5', speaker: 'garry', text: 'Try to keep up if you can! ;)' },
        {
          id: 'ch04.cheer.6',
          speaker: 'narrator',
          text: 'And with that, Garry took off at the speed of light.',
        },
      ],
    },
  ],
  facts: [
    {
      id: 'ch04.fact.photons',
      title: 'Gamma rays and photons',
      body: 'Light comes in tiny packets called photons. Gamma rays are the photons with the most energy.',
      tag: 'established',
    },
    {
      id: 'ch04.fact.spectrum',
      title: 'Green light',
      body: 'Green light is the middle of the rainbow we can see, called the visible spectrum. Its photons have much less energy than gamma rays.',
      tag: 'established',
    },
    {
      id: 'ch04.fact.light-speed',
      title: 'The speed of light',
      body: 'Light travels about 300,000 kilometres every second. Sunlight reaches Earth in about 8 minutes.',
      tag: 'established',
    },
  ],
  miniGame: {
    id: 'ch04.game',
    family: 'colour-pick',
    mission: 'Find Garry among all the other particles that escaped the star.',
    howToPlay: 'Pick Garry out by his colour: green.',
    hint: 'Look for the soft green glow.',
  },
  art: { backdrop: 'galaxies', props: [], cast: ['tachyon', 'garry-green'] },
};
