import type { Chapter } from '../types';

export const ch06: Chapter = {
  id: 'ch06-circle-of-life',
  title: 'The circle of life',
  status: 'approved',
  era: 'About 3 billion years in the Donum system',
  quote: "Every ending feeds a new beginning.",
  scienceTopics: ['Photosynthesis', 'Star life cycles', 'Black holes'],
  steps: [
    { kind: 'story', beatId: 'ch06.donum' },
    {
      kind: 'facts',
      factIds: ['ch06.fact.photosynthesis', 'ch06.fact.photon-escape', 'ch06.fact.donum'],
    },
    { kind: 'story', beatId: 'ch06.star' },
    {
      kind: 'facts',
      factIds: [
        'ch06.fact.white-dwarf',
        'ch06.fact.black-hole',
        'ch06.fact.stardust',
        'ch06.fact.tachyon',
      ],
    },
    { kind: 'minigame', miniGameId: 'ch06.game' },
    { kind: 'story', beatId: 'ch06.escape' },
  ],
  beats: [
    {
      id: 'ch06.donum',
      // Garry has given his light to the plants by the line that says he is gone.
      art: { props: [], leaves: { 'garry-green': 'ch06.donum.3' } },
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
          text: "Garry's dream gave Tachyon an idea. He stayed in Donum's solar system, a star and its planets, for about 3 billion years, watching life grow.",
        },
      ],
    },
    {
      id: 'ch06.star',
      art: { cast: ['tachyon'] },
      lines: [
        {
          id: 'ch06.star.1',
          speaker: 'narrator',
          text: 'Billions of years later, even this star began to change.',
        },
        {
          id: 'ch06.star.2',
          speaker: 'narrator',
          text: 'A star like this one swells up, then puffs off its outer layers and leaves a small, glowing white dwarf.',
        },
        {
          id: 'ch06.star.3',
          speaker: 'narrator',
          text: 'Far away, a much bigger star blew up, leaving a black hole. Inside its edge, not even light escapes. That edge is the event horizon.',
        },
        {
          id: 'ch06.star.3b',
          speaker: 'narrator',
          text: 'When giant stars explode, they scatter elements like oxygen, calcium and iron. New planets, and even people, are mostly made of that stardust.',
        },
        {
          id: 'ch06.star.4',
          speaker: 'tachyon',
          text: "Not even light? Well ... I'm faster than light. Let's find out!",
        },
      ],
    },
    {
      id: 'ch06.escape',
      art: { cast: ['tachyon'], props: [{ id: 'black-hole', slot: 'background' }] },
      lines: [
        {
          id: 'ch06.escape.1',
          speaker: 'narrator',
          text: 'Nothing leaves a real black hole, not even light. But our story is a what-if: Tachyon is faster than light, so he swung free.',
        },
        {
          id: 'ch06.escape.2',
          speaker: 'tachyon',
          text: 'Phew! Not even light gets out of there, but I did! Garry would cheer for that swing!',
        },
      ],
    },
  ],
  facts: [
    {
      id: 'ch06.fact.donum',
      title: 'Is Donum real?',
      body: 'Donum is a made-up planet. So far, Earth is the only place where we know life exists.',
      tag: 'what-if',
    },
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
      body: 'A black hole can form when a star much bigger than our Sun ends its life. Its edge is called the event horizon. Once anything crosses it, nothing can get out, not even light.',
      tag: 'established',
    },
    {
      id: 'ch06.fact.stardust',
      title: 'We are made of star stuff',
      body: 'Stars forge heavier elements, and exploding stars scatter them across space. The oxygen we breathe and the iron in our blood were made in stars long ago.',
      tag: 'established',
    },
    {
      id: 'ch06.fact.tachyon',
      title: 'Could a tachyon escape?',
      body: 'Tachyons are an idea from stories and from maths. Nobody has ever found one, and as far as we know, nothing can travel faster than light. Tachyon escaping a black hole is a what-if.',
      tag: 'what-if',
    },
  ],
  miniGame: {
    id: 'ch06.game',
    family: 'timing-ring',
    mission:
      "Help Tachyon swing away before he reaches the black hole's horizon, the edge of no return.",
    howToPlay:
      'In this game, Tachyon circles on an oval path. When he is on the lit path at the far end, tap or press Space; three good taps set him free!',
    intro:
      'An orbit is a path around something heavy, like a black hole. On an oval orbit, you move slowest at the far end.',
    hint: 'Wait till Tachyon is as far out as he goes, then tap. It takes three good taps. You can try again as often as you like.',
    tip: {
      id: 'ch06.tip.green-leaves',
      title: 'Why leaves look green',
      body: 'Sunlight holds many colours. Leaves soak up red and blue light best, and bounce more of the green light back to your eyes. That is why most plants look green.',
      tag: 'established',
    },
  },
  art: {
    backdrop: 'planet',
    props: [
      { id: 'white-dwarf', slot: 'sky' },
      { id: 'black-hole', slot: 'background' },
    ],
    cast: ['tachyon', 'garry-green'],
  },
};
