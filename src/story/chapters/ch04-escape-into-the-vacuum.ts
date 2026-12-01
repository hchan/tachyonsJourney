import type { Chapter } from '../types';

/** Placeholder for ch04-escape-into-the-vacuum. Story data is filled in by a story-data ticket (T-0015..T-0017). */
export const ch04: Chapter = {
  id: 'ch04-escape-into-the-vacuum',
  title: 'The Escape into the Vacuum of the Universe',
  status: 'placeholder',
  era: '250 million years after the Big Bang',
  scienceTopics: ['Photon energy', 'Visible spectrum'],
  steps: [
    { kind: 'story', beatId: 'ch04.intro' },
    { kind: 'minigame', miniGameId: 'ch04.game' },
  ],
  beats: [
    {
      id: 'ch04.intro',
      lines: [
        {
          id: 'ch04.intro.1',
          speaker: 'narrator',
          text: 'The Escape into the Vacuum of the Universe',
        },
      ],
    },
  ],
  facts: [],
  miniGame: {
    id: 'ch04.game',
    family: 'colour-pick',
    mission: 'Find Garry among the escaped particles.',
    howToPlay: 'Pick Garry by his colour: green.',
    hint: 'Take your time. You can try again as often as you like.',
  },
};
