import type { Chapter } from '../types';

/** Placeholder for ch03-birth-of-gamma-ray. Story data is filled in by a story-data ticket (T-0015..T-0017). */
export const ch03: Chapter = {
  id: 'ch03-birth-of-gamma-ray',
  title: 'The birth of the Incredible Hulk ... I mean Gamma Ray',
  status: 'placeholder',
  era: 'Inside the first star',
  scienceTopics: ['Gamma rays', 'Energy of fusion'],
  steps: [
    { kind: 'story', beatId: 'ch03.intro' },
    { kind: 'minigame', miniGameId: 'ch03.game' },
  ],
  beats: [
    {
      id: 'ch03.intro',
      lines: [
        {
          id: 'ch03.intro.1',
          speaker: 'narrator',
          text: 'The birth of the Incredible Hulk ... I mean Gamma Ray',
        },
      ],
    },
  ],
  facts: [],
  miniGame: {
    id: 'ch03.game',
    family: 'platformer',
    mission: 'Help Garry escape into the vacuum.',
    howToPlay: 'Jump up through the window in each moving platform.',
    hint: 'Take your time. You can try again as often as you like.',
  },
};
