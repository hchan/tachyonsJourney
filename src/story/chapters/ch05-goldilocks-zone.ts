import type { Chapter } from '../types';

/** Placeholder for ch05-goldilocks-zone. Story data is filled in by a story-data ticket (T-0015..T-0017). */
export const ch05: Chapter = {
  id: 'ch05-goldilocks-zone',
  title: 'The Goldilocks Zone',
  status: 'placeholder',
  era: 'Early stars and planets',
  scienceTopics: ['Habitable zone', 'Liquid water'],
  steps: [
    { kind: 'story', beatId: 'ch05.intro' },
    { kind: 'minigame', miniGameId: 'ch05.game' },
  ],
  beats: [
    {
      id: 'ch05.intro',
      lines: [{ id: 'ch05.intro.1', speaker: 'narrator', text: 'The Goldilocks Zone' }],
    },
  ],
  facts: [],
  miniGame: {
    id: 'ch05.game',
    family: 'zone-hold',
    mission: 'Find a planet in the Goldilocks Zone.',
    howToPlay: 'Move left and right between the hot sun and cold space.',
    hint: 'Take your time. You can try again as often as you like.',
  },
};
