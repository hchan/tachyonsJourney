import type { Chapter } from '../types';

/** Chapter 2, from README.md (typos fixed, wording kept; science rewrites are T-0041). */
export const ch02: Chapter = {
  id: 'ch02-lost-and-alone',
  title: 'Lost and all alone',
  status: 'draft',
  era: '200 million years after the Big Bang',
  scienceTopics: ['Nuclear fusion', 'Birth of stars'],
  steps: [
    { kind: 'story', beatId: 'ch02.alone' },
    { kind: 'story', beatId: 'ch02.wedding' },
    { kind: 'minigame', miniGameId: 'ch02.game' },
    { kind: 'facts', factIds: ['ch02.fact.fusion', 'ch02.fact.first-stars'] },
  ],
  beats: [
    {
      id: 'ch02.alone',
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
        { id: 'ch02.wedding.1', speaker: 'Harry', text: 'Coming through!' },
        { id: 'ch02.wedding.2', speaker: 'Helen', text: 'Yipeeee!' },
        { id: 'ch02.wedding.3', speaker: 'Tachyon', text: '??' },
        { id: 'ch02.wedding.4', speaker: 'Tachyon', text: 'Where are you going?' },
        { id: 'ch02.wedding.5', speaker: 'Harry & Helen', text: "We're getting married!" },
        { id: 'ch02.wedding.6', speaker: 'Tachyon', text: "Oh, congrats! I'm so happy for you." },
        { id: 'ch02.wedding.7', speaker: 'Harry', text: 'The ceremony is at the center of the star.' },
        { id: 'ch02.wedding.8', speaker: 'Tachyon', text: "Star? What's that?" },
        { id: 'ch02.wedding.9', speaker: 'Harry', text: "Come along, we'll show you!" },
      ],
    },
  ],
  facts: [
    {
      id: 'ch02.fact.fusion',
      title: 'Nuclear fusion',
      body: 'When tiny hydrogen particles squeeze together hard enough, they join and let out energy. This is called nuclear fusion. It is the energy that makes a star shine.',
      tag: 'established',
    },
    {
      id: 'ch02.fact.first-stars',
      title: 'The first stars',
      body: 'The first stars probably lit up a few hundred million years after the Big Bang. The exact time is still being studied.',
      tag: 'best-idea',
    },
  ],
  miniGame: {
    id: 'ch02.game',
    family: 'tap-sync',
    mission: 'Help Harry and Helen "fuse" at their wedding.',
    howToPlay:
      'Harry starts at the north and Helen at the west. Tap both at about the same time so they meet in the middle and fuse.',
    hint: 'Take your time. You can try again as often as you like.',
  },
};
