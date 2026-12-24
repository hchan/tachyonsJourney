import type { Chapter } from '../types';

/** ch10: redshift and the expanding universe, with Ingrid the Infrared. Approved by the owner 2026-12-17. */
export const ch10: Chapter = {
  id: 'ch10-the-runaway-galaxies',
  title: 'The Runaway Galaxies',
  status: 'approved',
  era: '1920s on Earth, and light from far galaxies',
  quote: "The further the light, the older the story.",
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
        {
          id: 'ch10.intro.2',
          speaker: 'tachyon',
          text: 'Somebody out there must know. Hello? Anybody?',
        },
        {
          id: 'ch10.intro.3',
          speaker: 'ingrid',
          text: "Over here! You can't see me, but you might feel me. I'm Ingrid the Infrared.",
        },
        { id: 'ch10.intro.4', speaker: 'tachyon', text: 'Infrared? Is that a colour?' },
        {
          id: 'ch10.intro.5',
          speaker: 'ingrid',
          text: "It's light with waves just longer than red, too long for eyes to see. I set off as yellow light from a galaxy far away.",
        },
        {
          id: 'ch10.intro.6',
          speaker: 'ingrid',
          text: "Space stretched while I travelled. Long trip. I'm still a bit ... stretched out.",
        },
        {
          id: 'ch10.intro.7',
          speaker: 'tachyon',
          text: 'Ooh ... so far-away light gets redder. The far galaxies must be running away!',
        },
      ],
    },
    {
      id: 'ch10.ruler',
      lines: [
        {
          id: 'ch10.ruler.1',
          speaker: 'narrator',
          text: 'On Earth, in the 1920s, astronomers spotted the same reddening with big telescopes.',
        },
        {
          id: 'ch10.ruler.2',
          speaker: 'ingrid',
          text: 'Many galaxies glow with hydrogen, the simplest stuff in the universe. Hydrogen paints bright lines at exact colours. We will watch one.',
        },
        {
          id: 'ch10.ruler.5',
          speaker: 'ingrid',
          text: 'Watch that bright line slide towards red.',
        },
        {
          id: 'ch10.ruler.3',
          speaker: 'tachyon',
          text: 'Less slide, nearer galaxy. More slide, further galaxy. Got it!',
        },
        {
          id: 'ch10.ruler.4',
          speaker: 'ingrid',
          text: 'Usually. Close neighbours wobble a bit. Far away, the rule works nicely.',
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
          text: 'The oldest light we can see. About 380,000 years after the Big Bang, the universe cooled enough for light to fly free.',
        },
        {
          id: 'ch10.afterglow.3',
          speaker: 'ingrid',
          text: "It has travelled for about 13.8 billion years. Now it's stretched all the way to microwaves, waves far longer than red.",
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
          text: "That's a big question. Some very clever people are about to find out ... and the answer is a surprise.",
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
      body: 'As light crosses stretching space, its waves get stretched too. Longer waves look redder. This is redshift. Usually, the further the galaxy, the bigger its redshift.',
      tag: 'established',
    },
    {
      id: 'ch10.fact.rate',
      title: 'How fast?',
      body: "A light-year is how far light travels in a year. Each 3.3 million light-years further adds about 70 kilometres per second to a galaxy's speed. Measurements differ a little.",
      tag: 'established',
    },
    {
      id: 'ch10.fact.space-stretches',
      title: 'Space itself stretches',
      body: 'Far galaxies are not really flying like rockets. The space between them is growing. Nearby galaxies held by gravity can still move closer: Andromeda, our big neighbour galaxy, is heading our way.',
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
      body: 'Ingrid is made up for this story. Real light cannot talk. Tachyon is a what-if too: nothing we know of travels faster than light.',
      tag: 'what-if',
    },
  ],
  miniGame: {
    id: 'ch10.game',
    family: 'redshift-sort',
    mission: 'Help Ingrid line up the galaxies, from nearest to furthest.',
    howToPlay:
      'Ingrid says: smaller slide towards red (or infrared) usually means nearer. Drag cards, or press Move left or Move right. Nearest goes left; press Check.',
    hint: 'Ingrid says: a line that slid less towards red usually means a nearer galaxy. Try again as often as you like.',
    tip: {
      id: 'ch10.tip.ruler',
      title: 'A ruler made of light',
      body: 'Nobody can walk to a galaxy with a tape measure. Hubble and Lemaître showed that stretched light can work as a ruler for far galaxies instead.',
      tag: 'established',
    },
  },
  extraMiniGames: [
    {
      id: 'ch10.redshift',
      family: 'redshift-sort',
      mission: 'Sort a new sky of runaway galaxies, nearest to furthest.',
      howToPlay:
        'Ingrid says: space stretches, so far light arrives redder. Drag a card, or press Move left or Move right. Nearest goes left; press Check.',
      hint: 'Ingrid says: start with the line that has slid least towards red. You can try again as often as you like.',
      tip: {
        id: 'ch10.tip.hydrogen',
        title: "Hydrogen's fingerprint",
        body: 'Hydrogen gives out light at a few exact colours, like a fingerprint. When those colours arrive shifted towards red, astronomers know the light has been stretched.',
        tag: 'established',
      },
    },
  ],
  art: { backdrop: 'redshift-field', props: [], cast: ['tachyon', 'ingrid'] },
};
