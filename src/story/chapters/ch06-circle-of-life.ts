import type { Chapter } from '../types';

/** Placeholder for ch06-circle-of-life. Story data is filled in by a story-data ticket (T-0015..T-0017). */
export const ch06: Chapter = {
  id: 'ch06-circle-of-life',
  title: 'The circle of life',
  status: 'placeholder',
  era: 'About 3 billion years in the Donum system',
  scienceTopics: ['Photosynthesis', 'Supernova', 'Black holes', 'Escape speed'],
  steps: [
    { kind: 'story', beatId: 'ch06.intro' },
    { kind: 'minigame', miniGameId: 'ch06.game' },
  ],
  beats: [
    {
      id: 'ch06.intro',
      lines: [{ id: 'ch06.intro.1', speaker: 'narrator', text: 'The circle of life' }],
    },
  ],
  facts: [],
  miniGame: {
    id: 'ch06.game',
    family: 'timing-ring',
    mission: 'Break free of the black hole.',
    howToPlay: 'Tap at the furthest point of the orbit.',
    hint: 'Take your time. You can try again as often as you like.',
  },
};
