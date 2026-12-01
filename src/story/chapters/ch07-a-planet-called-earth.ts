import type { Chapter } from '../types';

/** Placeholder for ch07-a-planet-called-earth. Story data is filled in by a story-data ticket (T-0015..T-0017). */
export const ch07: Chapter = {
  id: 'ch07-a-planet-called-earth',
  title: 'A planet called Earth',
  status: 'placeholder',
  era: 'Early Solar System',
  scienceTopics: ['Momentum', 'Habitable zone'],
  steps: [
    { kind: 'story', beatId: 'ch07.intro' },
    { kind: 'minigame', miniGameId: 'ch07.game' },
  ],
  beats: [
    {
      id: 'ch07.intro',
      lines: [{ id: 'ch07.intro.1', speaker: 'narrator', text: 'A planet called Earth' }],
    },
  ],
  facts: [],
  miniGame: {
    id: 'ch07.game',
    family: 'zone-hold',
    mission: 'Push Earth into the Goldilocks Zone.',
    howToPlay: 'Use your momentum to push Earth into the zone.',
    hint: 'Take your time. You can try again as often as you like.',
  },
};
