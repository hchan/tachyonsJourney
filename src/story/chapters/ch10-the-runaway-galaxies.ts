import type { Chapter } from '../types';

/**
 * Chapter 10 placeholder. Its story is not approved yet (T-0040); it stays a typed
 * placeholder so the game is playable end to end. Do not add story text here until approved.
 */
export const ch10: Chapter = {
  id: 'ch10-the-runaway-galaxies',
  title: 'The Runaway Galaxies (working title)',
  status: 'placeholder',
  era: 'Not decided',
  scienceTopics: ['Redshift', 'Expanding universe'],
  steps: [
    { kind: 'story', beatId: 'ch10.intro' },
    { kind: 'minigame', miniGameId: 'ch10.game' },
  ],
  beats: [
    {
      id: 'ch10.intro',
      lines: [
        { id: 'ch10.intro.1', speaker: 'narrator', text: 'The Runaway Galaxies (working title)' },
      ],
    },
  ],
  facts: [],
  miniGame: {
    id: 'ch10.game',
    family: 'placeholder',
    mission: 'This chapter is still being written.',
    howToPlay: 'Press Continue to carry on.',
    hint: 'Take your time. You can try again as often as you like.',
  },
};
