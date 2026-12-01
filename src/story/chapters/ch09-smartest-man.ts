import type { Chapter } from '../types';

/** Placeholder for ch09-smartest-man. Story data is filled in by a story-data ticket (T-0015..T-0017). */
export const ch09: Chapter = {
  id: 'ch09-smartest-man',
  title: "The smartest man in Earth's History",
  status: 'placeholder',
  era: 'Early 20th century Earth',
  scienceTopics: ['Relativity', 'Expanding universe'],
  steps: [
    { kind: 'story', beatId: 'ch09.intro' },
    { kind: 'minigame', miniGameId: 'ch09.game' },
  ],
  beats: [
    {
      id: 'ch09.intro',
      lines: [
        { id: 'ch09.intro.1', speaker: 'narrator', text: "The smartest man in Earth's History" },
      ],
    },
  ],
  facts: [],
  miniGame: {
    id: 'ch09.game',
    family: 'ratio-mixer',
    mission: 'Help Einstein balance gravity and expansion.',
    howToPlay: 'Mix gravity and expansion until Einstein is happy.',
    hint: 'Take your time. You can try again as often as you like.',
  },
};
