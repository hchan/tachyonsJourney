import type { Chapter } from '../types';

/** Placeholder for ch08-dinosaurs-to-mammals. Story data is filled in by a story-data ticket (T-0015..T-0017). */
export const ch08: Chapter = {
  id: 'ch08-dinosaurs-to-mammals',
  title: 'From Dinosaurs to mammals',
  status: 'placeholder',
  era: 'Earth, dinosaurs to early mammals',
  scienceTopics: ['Extinctions', 'Evolution', 'Mammals'],
  steps: [
    { kind: 'story', beatId: 'ch08.intro' },
    { kind: 'minigame', miniGameId: 'ch08.game' },
  ],
  beats: [
    {
      id: 'ch08.intro',
      lines: [{ id: 'ch08.intro.1', speaker: 'narrator', text: 'From Dinosaurs to mammals' }],
    },
  ],
  facts: [],
  miniGame: {
    id: 'ch08.game',
    family: 'platformer',
    mission: 'Carry an acorn home for Molly.',
    howToPlay: 'Jump from the Acorn tree to her home.',
    hint: 'Take your time. You can try again as often as you like.',
  },
};
