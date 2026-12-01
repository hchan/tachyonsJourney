import type { Chapter } from '../types';

/** Placeholder for ch02-lost-and-alone. Story data is filled in by a story-data ticket (T-0015..T-0017). */
export const ch02: Chapter = {
  id: 'ch02-lost-and-alone',
  title: 'Lost and all alone',
  status: 'placeholder',
  era: '200 million years after the Big Bang',
  scienceTopics: ['Nuclear fusion', 'Birth of stars'],
  steps: [
    { kind: 'story', beatId: 'ch02.intro' },
    { kind: 'minigame', miniGameId: 'ch02.game' },
  ],
  beats: [
    {
      id: 'ch02.intro',
      lines: [{ id: 'ch02.intro.1', speaker: 'narrator', text: 'Lost and all alone' }],
    },
  ],
  facts: [],
  miniGame: {
    id: 'ch02.game',
    family: 'tap-sync',
    mission: 'Help Harry and Helen fuse.',
    howToPlay: 'Tap both hydrogens at about the same time.',
    hint: 'Take your time. You can try again as often as you like.',
  },
};
