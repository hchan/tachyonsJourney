import type { Chapter } from '../types';

export const ch05: Chapter = {
  id: 'ch05-goldilocks-zone',
  title: 'The Goldilocks Zone',
  status: 'draft',
  era: 'Early stars and planets',
  scienceTopics: ['Habitable zone', 'Liquid water'],
  steps: [
    { kind: 'story', beatId: 'ch05.intro' },
    { kind: 'facts', factIds: ['ch05.fact.zone', 'ch05.fact.water'] },
    { kind: 'minigame', miniGameId: 'ch05.game' },
  ],
  beats: [
    {
      id: 'ch05.intro',
      lines: [
        {
          id: 'ch05.intro.1',
          speaker: 'tachyon',
          text: 'So which planet should we visit?',
        },
        {
          id: 'ch05.intro.2',
          speaker: 'garry',
          text: "I don't know yet. But I heard that life can live in a Goldilocks zone. I'd love to see living things!",
        },
        {
          id: 'ch05.intro.3',
          speaker: 'tachyon',
          text: 'Goldilocks and life? Can you explain that a bit more, please?',
        },
        {
          id: 'ch05.intro.4',
          speaker: 'garry',
          text: 'Scientists think life as we know it needs a place that is not too hot and not too cold. Liquid water seems to help life the most. If a planet is too close to its star, the water turns into gas. If it is too far, the water turns into ice.',
        },
        {
          id: 'ch05.intro.5',
          speaker: 'tachyon',
          text: "Wow, I'm game! Let's find this planet!",
        },
      ],
    },
  ],
  facts: [
    {
      id: 'ch05.fact.zone',
      title: 'The Goldilocks zone',
      body: 'The habitable zone, or Goldilocks zone, is the ring around a star where a planet is not too hot and not too cold for liquid water on its surface.',
      tag: 'established',
    },
    {
      id: 'ch05.fact.water',
      title: 'Why liquid water?',
      body: 'Every living thing we know needs liquid water. Many scientists think life elsewhere might need it too, but nobody has found out yet.',
      tag: 'best-idea',
    },
  ],
  miniGame: {
    id: 'ch05.game',
    family: 'zone-hold',
    mission: 'Find a planet in the Goldilocks Zone.',
    howToPlay:
      'Move left and right between the heat of the sun and the cold of space. Stay in the just-right zone.',
    hint: 'Take your time. Stay in the middle, not too hot and not too cold. You can try again as often as you like.',
  },
};
