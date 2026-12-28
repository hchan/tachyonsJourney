import type { Chapter } from '../types';

/** Chapter 2, from README.md (typos fixed, wording kept; science rewrites are T-0041). */
export const ch02: Chapter = {
  id: 'ch02-lost-and-alone',
  title: 'Lost and All Alone',
  status: 'approved',
  era: '200 million years after the Big Bang',
  quote: "Mistakes can be forgiven. Keep your heart, and you keep hope.",
  scienceTopics: ['Nuclear fusion', 'Birth of stars'],
  steps: [
    { kind: 'story', beatId: 'ch02.alone' },
    { kind: 'story', beatId: 'ch02.wedding' },
    { kind: 'minigame', miniGameId: 'ch02.game' },
    { kind: 'story', beatId: 'ch02.shine' },
    { kind: 'minigame', miniGameId: 'ch02.kitchen' },
    { kind: 'facts', factIds: ['ch02.fact.fusion', 'ch02.fact.first-stars'] },
  ],
  beats: [
    {
      id: 'ch02.alone',
      art: { cast: ['tachyon'], moods: { tachyon: 'sad' } },
      lines: [
        {
          id: 'ch02.alone.1',
          speaker: 'narrator',
          text: 'But it was no use. Very soon, she was gone. They were all gone.',
        },
        { id: 'ch02.alone.2', speaker: 'narrator', text: 'Tachyon was lost ... and all alone.' },
        {
          id: 'ch02.alone.3',
          speaker: 'narrator',
          text: 'For the next 200 million years, he just stayed there, moping ... But one day ...',
        },
      ],
    },
    {
      id: 'ch02.wedding',
      lines: [
        { id: 'ch02.wedding.1', speaker: 'harry', text: 'Coming through!' },
        { id: 'ch02.wedding.2', speaker: 'helen', text: 'Yipeeee!' },
        { id: 'ch02.wedding.3', speaker: 'tachyon', text: 'Wait, what?' },
        { id: 'ch02.wedding.4', speaker: 'tachyon', text: 'Where are you going?' },
        {
          id: 'ch02.wedding.5',
          speaker: 'harry-and-helen',
          text: "We're getting married! Two little hydrogen atoms, side by side!",
        },
        { id: 'ch02.wedding.6', speaker: 'tachyon', text: "Oh, congrats! I'm so happy for you." },
        {
          id: 'ch02.wedding.7',
          speaker: 'harry',
          text: 'The ceremony is at the centre of the star.',
        },
        { id: 'ch02.wedding.8', speaker: 'tachyon', text: "Star? What's that?" },
        { id: 'ch02.wedding.9', speaker: 'harry', text: "Come along, we'll show you!" },
      ],
    },
    {
      id: 'ch02.shine',
      art: { backdrop: 'star-core', joined: ['harry', 'helen'] },
      lines: [
        {
          id: 'ch02.shine.1',
          speaker: 'narrator',
          text: 'Harry and Helen squeezed so close they fused, which means they joined into one.',
        },
        {
          id: 'ch02.shine.2',
          speaker: 'narrator',
          text: 'All around them, countless other pairs did the same, and the star began to shine.',
        },
        {
          id: 'ch02.shine.5',
          speaker: 'narrator',
          text: 'Step by step, the centres of hydrogen atoms join together and make a brand-new kind of atom, called helium.',
        },
        { id: 'ch02.shine.3', speaker: 'harry-and-helen', text: 'We did it! Thank you, Tachyon!' },
        {
          id: 'ch02.shine.4',
          speaker: 'tachyon',
          text: "Wow ... I'm not lonely any more! Who else lives in a star?",
        },
      ],
    },
  ],
  facts: [
    {
      id: 'ch02.fact.fusion',
      title: 'Nuclear fusion',
      body: 'When the centres of hydrogen atoms squeeze together and join into helium, they let out energy. This is called nuclear fusion. It is the energy that makes a star shine.',
      tag: 'established',
    },
    {
      id: 'ch02.fact.first-stars',
      title: 'The first stars',
      body: 'The first stars probably lit up about 100 to 250 million years after the Big Bang. The exact time is still being studied.',
      tag: 'best-idea',
    },
  ],
  extraMiniGames: [
    {
      id: 'ch02.kitchen',
      family: 'merge-chain',
      mission: 'Cook up helium in the Star Kitchen.',
      howToPlay:
        'Pick a tile, then pick a tile beside it to fuse them. Tap or click, or use the arrow keys to move and Enter to pick. Esc puts a tile back.',
      intro:
        "Stars cook up atoms! A star's middle is so hot and squashed that tiny atom centres crash and stick together. That's fusion.",
      hint: 'No worries, try again! Pick two tiles that sit side by side.',
      tip: {
        id: 'ch02.tip.star-kitchen',
        title: 'Stars are atom kitchens',
        body: 'Inside stars, the centres of small atoms are squeezed together to make bigger ones. Hydrogen becomes helium first. Heavier atoms come later.',
        tag: 'established',
      },
    },
  ],
  miniGame: {
    id: 'ch02.game',
    family: 'tap-sync',
    mission: 'Help Harry and Helen "fuse" at their wedding.',
    howToPlay:
      'Fusing squeezes two atom centres into one, so Harry and Helen must meet in the middle. Harry is slower: tap him (or press H) first, then Helen (or press L).',
    hint: 'Try again: tap slow Harry first, then Helen a moment later.',
    tip: {
      id: 'ch02.tip.sun-fusion',
      title: 'Fusion in our Sun',
      body: 'Right now, the Sun turns about 600 million tonnes of hydrogen into helium every second. That fusion makes the light and warmth that reach us.',
      tag: 'established',
    },
  },
  art: { backdrop: 'nebula', props: [], cast: ['tachyon', 'harry', 'helen'] },
};
