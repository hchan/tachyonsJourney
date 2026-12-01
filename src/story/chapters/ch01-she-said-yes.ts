import type { Chapter } from '../types';

/** Placeholder for ch01-she-said-yes. Story data is filled in by a story-data ticket (T-0015..T-0017). */
export const ch01: Chapter = {
  id: 'ch01-she-said-yes',
  title: 'She said Yes',
  status: 'placeholder',
  era: 'One Planck time after the Big Bang',
  scienceTopics: ['Big Bang'],
  steps: [
    { kind: 'story', beatId: 'ch01.intro' },
    { kind: 'minigame', miniGameId: 'ch01.game' },
  ],
  beats: [
    {
      id: 'ch01.intro',
      lines: [{ id: 'ch01.intro.1', speaker: 'narrator', text: 'She said Yes' }],
    },
  ],
  facts: [],
  miniGame: {
    id: 'ch01.game',
    family: 'dodge',
    mission: 'Keep the Girl Tachyon in range.',
    howToPlay: 'Dodge the asteroids and keep up with her.',
    hint: 'Take your time. You can try again as often as you like.',
  },
};
