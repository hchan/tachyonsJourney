import type { Chapter } from '../types';

export const ch07: Chapter = {
  id: 'ch07-a-planet-called-earth',
  title: 'A planet called Earth',
  status: 'approved',
  era: 'Early Solar System',
  quote: "A small push can change a whole world.",
  scienceTopics: ['Momentum', 'Habitable zone', 'Age of the Solar System'],
  steps: [
    { kind: 'story', beatId: 'ch07.intro' },
    { kind: 'facts', factIds: ['ch07.fact.sun', 'ch07.fact.earth', 'ch07.fact.push'] },
    { kind: 'minigame', miniGameId: 'ch07.game' },
    { kind: 'story', beatId: 'ch07.settled' },
  ],
  beats: [
    {
      id: 'ch07.intro',
      lines: [
        {
          id: 'ch07.intro.1',
          speaker: 'narrator',
          text: 'After the black hole, Tachyon wanted somewhere new. He set off to explore other galaxies, huge families of stars.',
        },
        {
          id: 'ch07.intro.2',
          speaker: 'narrator',
          text: 'He chose a galaxy called the Milky Way, and a star in it called the Sun.',
        },
        {
          id: 'ch07.intro.3',
          speaker: 'narrator',
          text: 'It was the early days of this solar system. Life was not here yet, but it might be on its way.',
        },
        {
          id: 'ch07.intro.4',
          speaker: 'tachyon',
          text: 'Earth is still finding its place around the Sun. In just the right spot, water stays liquid, like on Donum! How can I help?',
        },
      ],
    },
    {
      id: 'ch07.settled',
      art: { backdrop: 'star-system' },
      lines: [
        {
          id: 'ch07.settled.1',
          speaker: 'narrator',
          text: 'Earth rolled gently into place. In our story, Tachyon gave it a push. Really, Earth formed right here, not too hot and not too cold.',
        },
        {
          id: 'ch07.settled.2',
          speaker: 'tachyon',
          text: 'Just right! Now water can stay runny here, and life has a chance.',
        },
      ],
    },
  ],
  facts: [
    {
      id: 'ch07.fact.sun',
      title: 'Our Sun',
      body: 'The Sun is a star in the Milky Way galaxy. It is about 4.6 billion years old. It looks yellow-white from Earth.',
      tag: 'established',
    },
    {
      id: 'ch07.fact.earth',
      title: 'Earth in the zone',
      body: "Earth orbits the Sun at just the right distance for liquid water. That puts it in the Sun's Goldilocks zone.",
      tag: 'established',
    },
    {
      id: 'ch07.fact.push',
      title: 'Pushing a planet',
      body: 'In real life, Earth did not need a push to find its orbit. Tachyon pushing Earth is a story idea, a what-if.',
      tag: 'what-if',
    },
  ],
  miniGame: {
    id: 'ch07.game',
    family: 'zone-hold',
    mission: 'Help Tachyon push Earth into the Goldilocks Zone.',
    howToPlay:
      'Heavy, fast things push hard. Scientists call this momentum, the oomph of something moving. Drag back and let go to nudge Earth. Or pick a strength with the arrow keys, then press Space or Shoot.',
    hint: 'Small, gentle nudges work best. You can try again as often as you like.',
    tip: {
      id: 'ch07.tip.seasons-tilt',
      title: 'Why we have seasons',
      body: 'Earth is tilted. As it orbits, first one half and then the other leans toward the Sun. That tilt makes the seasons, not Earth being closer or farther away.',
      tag: 'established',
    },
  },
  art: {
    backdrop: 'galaxies',
    props: [{ id: 'earth', slot: 'center' }],
    cast: ['tachyon'],
  },
};
