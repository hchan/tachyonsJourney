import type { Chapter } from '../types';

/** Chapter 3, from README.md (typos fixed, wording kept; science rewrites are T-0041). */
export const ch03: Chapter = {
  id: 'ch03-birth-of-gamma-ray',
  title: 'The Birth of a Big Green ... I Mean Gamma Ray',
  status: 'approved',
  era: 'A younger star, billions of years after the first ones',
  quote: 'Even light has to find its way out.',
  scienceTopics: ['Gamma rays', 'Energy of fusion'],
  steps: [
    { kind: 'story', beatId: 'ch03.wedding' },
    { kind: 'story', beatId: 'ch03.garry' },
    {
      kind: 'facts',
      factIds: [
        'ch03.fact.gamma',
        'ch03.fact.star-core',
        'ch03.fact.long-trip',
        'ch03.fact.sunlight',
      ],
    },
    { kind: 'minigame', miniGameId: 'ch03.game' },
    { kind: 'story', beatId: 'ch03.free' },
  ],
  beats: [
    {
      id: 'ch03.wedding',
      lines: [
        {
          id: 'ch03.wedding.0',
          speaker: 'narrator',
          text: 'Long after the first stars, Tachyon joined another wedding in a younger star.',
        },
        { id: 'ch03.wedding.1', speaker: 'narrator', text: 'The wedding was awesome.' },
        {
          id: 'ch03.wedding.2',
          speaker: 'narrator',
          text: 'In fact, more hydrogen particles than anyone could count were getting married at the centre of this star. The fireworks were fantastic.',
        },
      ],
    },
    {
      id: 'ch03.garry',
      lines: [
        {
          id: 'ch03.garry.1',
          speaker: 'narrator',
          text: 'But what was more exciting was that Tachyon had met a new friend: Garry the Gamma Ray.',
        },
        {
          id: 'ch03.garry.2',
          speaker: 'narrator',
          text: 'Garry was just another kid, except that he had lots and lots of energy. He was born in the nuclear fusion of the star.',
        },
        {
          id: 'ch03.garry.3',
          speaker: 'narrator',
          text: 'Garry wanted to explore. First he had to leave home, the centre of the star.',
        },
        {
          id: 'ch03.garry.3b',
          speaker: 'narrator',
          text: 'Beyond the star lay the vacuum, the almost empty space between the stars.',
        },
        {
          id: 'ch03.garry.4',
          speaker: 'narrator',
          text: 'Even with all that energy, this was not an easy task. It would take lots of hard work, and never giving up.',
        },
      ],
    },
    {
      id: 'ch03.free',
      lines: [
        {
          id: 'ch03.free.1',
          speaker: 'narrator',
          text: 'Garry jumped up to the very last platform. He could almost see outside!',
        },
        {
          id: 'ch03.free.2',
          speaker: 'garry',
          text: 'Nearly there ... just one more push!',
        },
        {
          id: 'ch03.free.3',
          speaker: 'tachyon',
          text: "You never gave up, Garry. Go on, I'm right behind you!",
        },
      ],
    },
  ],
  facts: [
    {
      id: 'ch03.fact.gamma',
      title: 'Gamma rays',
      body: 'A gamma ray is a packet of light with a huge amount of energy. Fusion in the middle of a star makes them.',
      tag: 'established',
    },
    {
      id: 'ch03.fact.star-core',
      title: 'Leaving the star',
      body: 'Light made deep inside a star bumps around for a very long time before it gets out. Its energy gets shared out into many smaller packets of light. Each packet is called a photon.',
      tag: 'established',
    },
    {
      id: 'ch03.fact.long-trip',
      title: 'A slow way out',
      body: "Energy made in the Sun's core takes somewhere between tens of thousands and a few hundred thousand years to reach the surface.",
      tag: 'established',
    },
    {
      id: 'ch03.fact.sunlight',
      title: 'Light we see and feel',
      body: 'When light finally gets out of the Sun, a bit under half of it is light we can see. Most of the rest is infrared light, which we feel as heat.',
      tag: 'established',
    },
  ],
  miniGame: {
    id: 'ch03.game',
    family: 'platformer',
    mission: 'Help Garry escape home and into the vacuum of the universe.',
    howToPlay:
      'Help Garry jump up through the window in each moving platform. Move with the arrow keys and jump with Space, or use the on-screen buttons.',
    intro:
      "Garry can't fly straight out of a star's middle. It is so crowded that light keeps bumping into things, so the trip takes a very long time.",
    hint: 'Try again, and wait until the window is right above Garry before you jump.',
    tip: {
      id: 'ch03.tip.core-heat',
      title: 'A very hot core',
      body: 'The centre of the Sun is about 15 million degrees Celsius. It is so hot and squeezed that the centres of atoms fuse there. The surface is much cooler, about 5,500 degrees Celsius.',
      tag: 'established',
    },
  },
  art: { backdrop: 'star-core', props: [], cast: ['tachyon', 'garry'] },
};
