import type { Chapter } from '../types';

export const ch05: Chapter = {
  id: 'ch05-goldilocks-zone',
  title: 'The Goldilocks Zone',
  status: 'approved',
  era: 'Looking for planets around the younger star',
  quote: "Not too hot, not too cold: just right.",
  scienceTopics: ['Habitable zone', 'Liquid water'],
  steps: [
    { kind: 'story', beatId: 'ch05.intro' },
    { kind: 'facts', factIds: ['ch05.fact.zone', 'ch05.fact.water', 'ch05.fact.life-guess'] },
    { kind: 'minigame', miniGameId: 'ch05.game' },
    { kind: 'story', beatId: 'ch05.found' },
  ],
  beats: [
    {
      id: 'ch05.intro',
      art: { props: [] },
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
          text: "Not too hot, not too cold ... just right! Like Goldilocks's porridge.",
        },
        {
          id: 'ch05.intro.5',
          speaker: 'garry',
          text: 'Too close to a star, water boils away. Too far, it freezes. Life likes it runny!',
        },
        {
          id: 'ch05.intro.6',
          speaker: 'tachyon',
          text: "Wow, I'm game! Let's find this planet before my porridge gets cold!",
        },
      ],
    },
    {
      id: 'ch05.found',
      lines: [
        {
          id: 'ch05.found.1',
          speaker: 'tachyon',
          text: 'Look! A little blue and green planet, right in the just-right zone!',
        },
        {
          id: 'ch05.found.2',
          speaker: 'garry',
          text: "It's called Donum. It might have liquid water, and maybe living things too!",
        },
        {
          id: 'ch05.found.3',
          speaker: 'tachyon',
          text: "Let's go and say hello to Donum!",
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
      body: 'Every living thing we know of needs liquid water.',
      tag: 'established',
    },
    {
      id: 'ch05.fact.life-guess',
      title: 'Life somewhere else?',
      body: 'Many scientists think life elsewhere might need liquid water too, but nobody has found out yet.',
      tag: 'best-idea',
    },
  ],
  miniGame: {
    id: 'ch05.game',
    family: 'zone-hold',
    mission: 'Find a planet in the Goldilocks Zone.',
    howToPlay:
      'Move left and right to stay in the just-right zone, not too hot and not too cold. Hold the left or right arrow key, or press the on-screen buttons.',
    intro:
      'Every star has a just-right zone. Hotter, brighter stars have theirs farther out. Cooler stars keep theirs close.',
    hint: 'Take your time. Stay in the middle, not too hot and not too cold. You can try again as often as you like.',
    tip: {
      id: 'ch05.tip.other-stars',
      title: 'Planets around other stars',
      body: "Astronomers have found thousands of planets circling other stars. A few of them orbit in their star's Goldilocks zone, so they could have liquid water.",
      tag: 'established',
    },
  },
  art: {
    backdrop: 'star-system',
    props: [{ id: 'goldilocks-planet', slot: 'center' }],
    cast: ['tachyon', 'garry-green'],
  },
};
