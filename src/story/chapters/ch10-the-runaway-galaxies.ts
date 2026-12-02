import type { Chapter } from '../types';

/** ch10: redshift and the expanding universe, with Ingrid the Infrared. Draft, awaiting owner review (T-0812). */
export const ch10: Chapter = {
  id: 'ch10-the-runaway-galaxies',
  title: 'The Runaway Galaxies',
  status: 'draft',
  era: '1920s on Earth, and light from far galaxies',
  scienceTopics: [
    'Redshift',
    'Expanding universe',
    'Hubble-Lemaître law',
    'Infrared light',
    'Cosmic microwave background',
  ],
  steps: [
    { kind: 'story', beatId: 'ch10.intro' },
    { kind: 'facts', factIds: ['ch10.fact.hubble', 'ch10.fact.redshift', 'ch10.fact.rate'] },
    { kind: 'story', beatId: 'ch10.ruler' },
    { kind: 'minigame', miniGameId: 'ch10.game' },
    { kind: 'story', beatId: 'ch10.afterglow' },
    {
      kind: 'facts',
      factIds: [
        'ch10.fact.space-stretches',
        'ch10.fact.infrared',
        'ch10.fact.afterglow',
        'ch10.fact.story-light',
      ],
    },
  ],
  beats: [
    {
      id: 'ch10.intro',
      lines: [
        {
          id: 'ch10.intro.1',
          speaker: 'narrator',
          text: "Tachyon could not stop thinking about Einstein's mystery push. If the universe was not standing still, what was it doing?",
        },
        { id: 'ch10.intro.2', speaker: 'tachyon', text: 'Somebody out there must know. Hello? Anybody?' },
        {
          id: 'ch10.intro.3',
          speaker: 'ingrid',
          text: "Over here! You can't see me, but you might feel me. I'm Ingrid the Infrared.",
        },
        { id: 'ch10.intro.4', speaker: 'tachyon', text: 'Infrared? Is that a colour?' },
        {
          id: 'ch10.intro.5',
          speaker: 'ingrid',
          text: "It's light just past red, too stretched for eyes to see. I set off as yellow light from a galaxy far away.",
        },
        {
          id: 'ch10.intro.6',
          speaker: 'ingrid',
          text: 'Space stretched while I travelled. The longer the trip, the more I stretched.',
        },
        {
          id: 'ch10.intro.7',
          speaker: 'tachyon',
          text: 'So far-away light gets redder ... the far galaxies must be running away!',
        },
      ],
    },
    {
      id: 'ch10.ruler',
      lines: [
        {
          id: 'ch10.ruler.1',
          speaker: 'narrator',
          text: 'On Earth, in the 1920s, astronomers did the same thing with big telescopes.',
        },
        {
          id: 'ch10.ruler.2',
          speaker: 'ingrid',
          text: 'Want to try? Each galaxy has a bright line of hydrogen light. Watch how far it slides towards red.',
        },
        {
          id: 'ch10.ruler.3',
          speaker: 'tachyon',
          text: 'Less slide, nearer galaxy. More slide, further galaxy. Got it!',
        },
        {
          id: 'ch10.ruler.4',
          speaker: 'ingrid',
          text: 'Usually, yes! Close neighbours can wobble a bit, but far away the rule works well.',
        },
      ],
    },
    {
      id: 'ch10.afterglow',
      lines: [
        {
          id: 'ch10.afterglow.1',
          speaker: 'tachyon',
          text: 'Ingrid, what is the most stretched light of all?',
        },
        {
          id: 'ch10.afterglow.2',
          speaker: 'ingrid',
          text: 'The oldest light. About 380,000 years after the Big Bang, the universe cooled enough for light to fly free.',
        },
        {
          id: 'ch10.afterglow.3',
          speaker: 'ingrid',
          text: 'It has travelled for about 13.8 billion years. Now it is stretched past red, past infrared, all the way to microwaves.',
        },
        {
          id: 'ch10.afterglow.4',
          speaker: 'narrator',
          text: 'Scientists call it the cosmic microwave background. It fills the whole sky, a faint glow from the young universe.',
        },
        {
          id: 'ch10.afterglow.5',
          speaker: 'tachyon',
          text: 'Everything is moving apart. But is the stretching slowing down ... or speeding up?',
        },
        {
          id: 'ch10.afterglow.6',
          speaker: 'ingrid',
          text: "That's a big question. Some very clever people are about to find out.",
        },
      ],
    },
  ],
  facts: [
    {
      id: 'ch10.fact.hubble',
      title: 'Further means faster',
      body: 'In 1927 Georges Lemaître, and in 1929 Edwin Hubble, showed that further galaxies are moving away from us faster. Today this is called the Hubble-Lemaître law.',
      tag: 'established',
    },
    {
      id: 'ch10.fact.redshift',
      title: 'Redshift',
      body: 'As light crosses stretching space, its waves get stretched too. Longer waves look redder. This is redshift. The further the galaxy, the bigger it usually is.',
      tag: 'established',
    },
    {
      id: 'ch10.fact.rate',
      title: 'How fast?',
      body: 'Space grows by about 70 kilometres per second for every 3.3 million light-years. Different methods give slightly different answers, so scientists are still checking.',
      tag: 'established',
    },
    {
      id: 'ch10.fact.space-stretches',
      title: 'Space itself stretches',
      body: 'Galaxies are not flying through space like rockets. The space between them is growing. Nearby galaxies held by gravity can still move closer: Andromeda is heading our way.',
      tag: 'established',
    },
    {
      id: 'ch10.fact.infrared',
      title: "Ingrid's light",
      body: 'Infrared light is just past red, so our eyes cannot see it, but we can feel some as warmth. The James Webb Space Telescope sees infrared to find very distant galaxies.',
      tag: 'established',
    },
    {
      id: 'ch10.fact.afterglow',
      title: 'The oldest light',
      body: 'About 380,000 years after the Big Bang, light could travel freely for the first time. Stretched for about 13.8 billion years, it now reaches us as microwaves.',
      tag: 'established',
    },
    {
      id: 'ch10.fact.story-light',
      title: 'Talking light?',
      body: 'Ingrid is made up for this story. Real light cannot talk. Tachyon racing alongside light is a what-if too: nothing we know of goes faster than light.',
      tag: 'what-if',
    },
  ],
  miniGame: {
    id: 'ch10.game',
    family: 'redshift-sort',
    mission: 'Help Ingrid line up the galaxies, from nearest to furthest.',
    howToPlay:
      'Drag a galaxy card, or tap it and use the Left and Right arrow keys. Put the nearest galaxy first, then press Check.',
    hint: 'Look where each line sits. Less slide towards red usually means a nearer galaxy. You can try again as often as you like.',
    tip: {
      id: 'ch10.tip.ruler',
      title: 'A ruler made of light',
      body: 'Astronomers cannot pace out the distance to a galaxy. Instead they measure how far its light has stretched. More stretch usually means further away.',
      tag: 'established',
    },
  },
  extraMiniGames: [
    {
      id: 'ch10.redshift',
      family: 'redshift-sort',
      mission: 'Sort a new sky of runaway galaxies, nearest to furthest.',
      howToPlay:
        'Drag a galaxy card, or tap it and use the Left and Right arrow keys. Put the nearest galaxy first, then press Check.',
      hint: 'Start with the line nearest the violet end. You can try again as often as you like.',
      tip: {
        id: 'ch10.tip.hydrogen',
        title: "Hydrogen's fingerprint",
        body: 'Hydrogen gives out light at a few exact colours, like a fingerprint. When those colours arrive shifted, astronomers know the light has been stretched.',
        tag: 'established',
      },
    },
  ],
  art: { backdrop: 'redshift-field', props: [], cast: ['tachyon'] },
};
