import type { Chapter } from '../types';

/** Chapter 4, from README.md (typos fixed, wording kept; science rewrites are T-0041). */
export const ch04: Chapter = {
  id: 'ch04-escape-into-the-vacuum',
  title: 'The Escape into the Vacuum of the Universe',
  status: 'approved',
  era: 'Light leaving a younger star, minutes from a planet',
  quote: "Look closely: every colour tells a story.",
  scienceTopics: ['Photon energy', 'Visible spectrum'],
  steps: [
    { kind: 'story', beatId: 'ch04.escape' },
    { kind: 'minigame', miniGameId: 'ch04.barcode' },
    {
      kind: 'facts',
      factIds: ['ch04.fact.photons', 'ch04.fact.spectrum', 'ch04.fact.light-speed'],
    },
    { kind: 'story', beatId: 'ch04.cheer' },
    { kind: 'minigame', miniGameId: 'ch04.game' },
    { kind: 'story', beatId: 'ch04.found' },
  ],
  beats: [
    {
      id: 'ch04.escape',
      lines: [
        {
          id: 'ch04.escape.1',
          speaker: 'narrator',
          text: 'And so Garry finally did it. He left home! Escaping the star into empty space, the vacuum, took tens of thousands of years, maybe more.',
        },
        {
          id: 'ch04.escape.2',
          speaker: 'narrator',
          text: 'Garry was changed. On his long way out, he shared most of his energy with the star. Now he was a packet of green light.',
        },
        {
          id: 'ch04.escape.4',
          speaker: 'narrator',
          text: "The star's cooler outer gas had soaked up a few colours, leaving thin dark lines in its starlight.",
        },
        {
          id: 'ch04.escape.5',
          speaker: 'narrator',
          text: 'Each kind of atom leaves its own pattern of lines, like a barcode.',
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
        { id: 'ch04.cheer.5', speaker: 'garry', text: 'Try to keep up if you can!' },
        {
          id: 'ch04.cheer.6',
          speaker: 'narrator',
          text: 'And with that, Garry took off at the speed of light.',
        },
      ],
    },
    {
      id: 'ch04.found',
      lines: [
        {
          id: 'ch04.found.1',
          speaker: 'tachyon',
          text: 'There you are! I spotted your soft green glow.',
        },
        {
          id: 'ch04.found.2',
          speaker: 'garry',
          text: "You found me! Come on, let's go and see that planet together!",
        },
        {
          id: 'ch04.found.3',
          speaker: 'narrator',
          text: "In our story, Tachyon can zoom faster than light. That's a what-if: nothing we know of really can.",
        },
        {
          id: 'ch04.found.4',
          speaker: 'narrator',
          text: 'So the two friends set off side by side.',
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
  extraMiniGames: [
    {
      id: 'ch04.barcode',
      family: 'line-match',
      mission: 'Read the starlight barcode.',
      howToPlay:
        'Each star shows dark lines in its light. Pick the elements (kinds of atom) that make those lines, with a click, a tap or keys 1 to 4. Then press Check or Enter.',
      hint: 'No worries, try again! Each kind of atom has its own pattern of lines, a bit like a barcode.',
      tip: {
        id: 'ch04.tip.starlight-barcode',
        title: 'A barcode in starlight',
        body: "Each kind of atom soaks up its own colours of light. The dark lines in starlight show which atoms are in a star's outer layers.",
        tag: 'established',
      },
    },
  ],
  miniGame: {
    id: 'ch04.game',
    family: 'colour-pick',
    mission: 'Find Garry among all the other particles that escaped the star.',
    howToPlay:
      'Pick Garry out by his colour: green. Click or tap him, or press his number key. Garry is also the only star-shaped particle.',
    intro:
      'Light travels in waves, like ripples on a pond. Each colour has its own wave size, called its wavelength.',
    hint: 'Try again, and look for the soft green glow.',
    tip: {
      id: 'ch04.tip.eye-green',
      title: 'Eyes love green',
      body: 'In daylight, human eyes are most sensitive to green-yellow light. Picture a green lamp and a deep red lamp, giving out equal light energy. The green one looks much brighter!',
      tag: 'established',
    },
  },
  art: { backdrop: 'galaxies', props: [], cast: ['tachyon', 'garry-green'] },
};
