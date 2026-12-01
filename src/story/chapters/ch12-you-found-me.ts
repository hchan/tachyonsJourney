import type { Chapter } from '../types';

/** Placeholder for ch12-you-found-me. Story data is filled in by a story-data ticket (T-0015..T-0017). */
export const ch12: Chapter = {
  id: 'ch12-you-found-me',
  title: 'You Found Me',
  status: 'placeholder',
  era: 'Many centillion years later',
  scienceTopics: ['Phase transition', 'Cosmic strings'],
  steps: [
    { kind: 'story', beatId: 'ch12.intro' },
    { kind: 'minigame', miniGameId: 'ch12.game' },
  ],
  beats: [
    {
      id: 'ch12.intro',
      lines: [{ id: 'ch12.intro.1', speaker: 'narrator', text: 'You Found Me' }],
    },
  ],
  facts: [],
  miniGame: {
    id: 'ch12.game',
    family: 'follow-string',
    mission: 'Follow the string.',
    howToPlay: 'Follow the string past every friend you met.',
    hint: 'Take your time. You can try again as often as you like.',
  },
};
