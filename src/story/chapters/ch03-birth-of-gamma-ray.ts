import type { Chapter } from '../types';

/** Chapter 3, from README.md (typos fixed, wording kept; science rewrites are T-0041). */
export const ch03: Chapter = {
  id: 'ch03-birth-of-gamma-ray',
  title: 'The birth of the Incredible Hulk ... I mean Gamma Ray',
  status: 'draft',
  era: 'Inside the first star',
  scienceTopics: ['Gamma rays', 'Energy of fusion'],
  steps: [
    { kind: 'story', beatId: 'ch03.wedding' },
    { kind: 'story', beatId: 'ch03.garry' },
    { kind: 'facts', factIds: ['ch03.fact.gamma', 'ch03.fact.star-core'] },
    { kind: 'minigame', miniGameId: 'ch03.game' },
  ],
  beats: [
    {
      id: 'ch03.wedding',
      lines: [
        { id: 'ch03.wedding.1', speaker: 'narrator', text: 'The wedding was awesome.' },
        {
          id: 'ch03.wedding.2',
          speaker: 'narrator',
          text: 'In fact, billions and trillions of hydrogen particles were getting married at the center of this star. The fireworks were fantastic.',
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
          text: 'Garry was just another kid, except that he had A LOT of energy. He was born in the nuclear fusion of the star.',
        },
        {
          id: 'ch03.garry.3',
          speaker: 'narrator',
          text: 'Garry wanted to explore the universe. First he wanted to leave home, the center of the star.',
        },
        {
          id: 'ch03.garry.4',
          speaker: 'narrator',
          text: 'Even with all that energy, this was not an easy task. It would take a lot of dedication and persistence.',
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
      body: 'Light made deep inside a star bumps around for a very long time before it gets out. It slowly loses energy on the way.',
      tag: 'established',
    },
  ],
  miniGame: {
    id: 'ch03.game',
    family: 'platformer',
    mission: 'Help Garry escape home and into the vacuum of the universe.',
    howToPlay:
      'Help Garry jump from platform to platform, going upwards. Each moving platform has a small window. Jump through the window to reach the next platform.',
    hint: 'Take your time. You can try again as often as you like.',
  },
};
