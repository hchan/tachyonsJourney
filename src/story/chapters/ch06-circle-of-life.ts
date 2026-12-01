import type { Chapter } from '../types';

export const ch06: Chapter = {
  id: 'ch06-circle-of-life',
  title: 'The circle of life',
  status: 'draft',
  era: 'About 3 billion years in the Donum system',
  scienceTopics: ['Photosynthesis', 'Star life cycles', 'Black holes', 'Escape speed'],
  steps: [
    { kind: 'story', beatId: 'ch06.donum' },
    { kind: 'facts', factIds: ['ch06.fact.photosynthesis', 'ch06.fact.photon-escape'] },
    { kind: 'story', beatId: 'ch06.star' },
    { kind: 'facts', factIds: ['ch06.fact.white-dwarf', 'ch06.fact.black-hole'] },
    { kind: 'minigame', miniGameId: 'ch06.game' },
  ],
  beats: [
    {
      id: 'ch06.donum',
      lines: [
        {
          id: 'ch06.donum.1',
          speaker: 'narrator',
          text: 'Together they found a planet with life. It was called Donum, and it was rich in plants.',
        },
        {
          id: 'ch06.donum.2',
          speaker: 'narrator',
          text: 'Garry was a particle of light. He gave his energy to the plants, and they used it to grow.',
        },
        {
          id: 'ch06.donum.3',
          speaker: 'narrator',
          text: 'Tachyon was sad to see Garry go. But he was happy that Garry had done what he dreamed of.',
        },
        {
          id: 'ch06.donum.4',
          speaker: 'narrator',
          text: "Maybe Garry's journey did not end. Maybe it just changed shape, like a circle of life.",
        },
        {
          id: 'ch06.donum.5',
          speaker: 'narrator',
          text: "Inspired by Garry's dream, Tachyon stayed in this solar system for about 3 billion years. He watched life on Donum grow and spread.",
        },
      ],
    },
    {
      id: 'ch06.star',
      lines: [
        {
          id: 'ch06.star.1',
          speaker: 'narrator',
          text: 'Stars have a circle of life too. Even the star at the centre of the system had to change one day.',
        },
        {
          id: 'ch06.star.2',
          speaker: 'narrator',
          text: 'A star like this one swells up, then slowly shrinks into a small, glowing white dwarf.',
        },
        {
          id: 'ch06.star.3',
          speaker: 'narrator',
          text: 'Far away, Tachyon saw a much bigger star explode. What was left of it collapsed into a black hole, and its pull was very strong.',
        },
        {
          id: 'ch06.star.4',
          speaker: 'tachyon',
          text: 'They say nothing can escape a black hole, not even light. What if I could? Tachyons are a story about going faster than light!',
        },
      ],
    },
  ],
  facts: [
    {
      id: 'ch06.fact.photosynthesis',
      title: 'Light into food',
      body: 'Plants use the energy of sunlight to make their own food. This is called photosynthesis.',
      tag: 'established',
    },
    {
      id: 'ch06.fact.photon-escape',
      title: 'A very slow trip out of the Sun',
      body: 'Light made in the middle of the Sun bounces around inside it. It takes roughly 10,000 to 170,000 years to reach the surface. Then it takes about 8 minutes to reach Earth.',
      tag: 'established',
    },
    {
      id: 'ch06.fact.white-dwarf',
      title: 'What happens to a Sun-like star',
      body: 'A star like our Sun does not explode or become a black hole. It swells up, puffs off its outer layers, and leaves a small, hot white dwarf that fades over a very long time.',
      tag: 'established',
    },
    {
      id: 'ch06.fact.black-hole',
      title: 'Black holes',
      body: 'A black hole can form when a star much bigger than our Sun ends its life. Its pull is so strong that nothing, not even light, can get out once it crosses the edge, called the horizon.',
      tag: 'established',
    },
    {
      id: 'ch06.fact.tachyon',
      title: 'Could a tachyon escape?',
      body: 'Tachyons are an idea from stories and from maths. Nobody has ever found one. Escaping a black hole is a what-if.',
      tag: 'what-if',
    },
  ],
  miniGame: {
    id: 'ch06.game',
    family: 'timing-ring',
    mission: 'Help Tachyon escape the horizon of the black hole.',
    howToPlay:
      'Tachyon circles on an oval path. Tap when he reaches the furthest point to break free.',
    hint: 'Watch the furthest point of the oval and tap just as Tachyon gets there. You can try again as often as you like.',
  },
};
