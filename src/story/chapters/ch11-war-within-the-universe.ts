import type { Chapter } from '../types';

/** Placeholder for ch11-war-within-the-universe. Story data is filled in by a story-data ticket (T-0015..T-0017). */
export const ch11: Chapter = {
  id: 'ch11-war-within-the-universe',
  title: 'The War Within The Universe',
  status: 'placeholder',
  era: 'Earth year 2015 onward',
  scienceTopics: ['Dark matter', 'Dark energy'],
  steps: [
    { kind: 'story', beatId: 'ch11.intro' },
    { kind: 'minigame', miniGameId: 'ch11.game' },
  ],
  beats: [
    {
      id: 'ch11.intro',
      lines: [{ id: 'ch11.intro.1', speaker: 'narrator', text: 'The War Within The Universe' }],
    },
  ],
  facts: [],
  miniGame: {
    id: 'ch11.game',
    family: 'dodge',
    mission: 'Reach the furthest star.',
    howToPlay: 'Steer past the asteroids to the furthest star.',
    hint: 'Take your time. You can try again as often as you like.',
  },
};
