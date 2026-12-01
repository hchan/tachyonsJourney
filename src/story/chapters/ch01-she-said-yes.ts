import type { Chapter } from '../types';

/** Chapter 1, from README.md (typos fixed, wording kept; science rewrites are T-0041). */
export const ch01: Chapter = {
  id: 'ch01-she-said-yes',
  title: 'She said Yes',
  status: 'draft',
  era: 'One Planck time after the Big Bang',
  scienceTopics: ['Big Bang', 'Singularity', 'Tachyons (what-if)'],
  steps: [
    { kind: 'story', beatId: 'ch01.wake' },
    { kind: 'story', beatId: 'ch01.spin' },
    { kind: 'facts', factIds: ['ch01.fact.big-bang', 'ch01.fact.planck', 'ch01.fact.tachyon'] },
    { kind: 'minigame', miniGameId: 'ch01.game' },
  ],
  beats: [
    {
      id: 'ch01.wake',
      lines: [
        {
          id: 'ch01.wake.1',
          speaker: 'narrator',
          text: 'Tachyon wakes up and finds himself among other tachyon particles.',
        },
        {
          id: 'ch01.wake.2',
          speaker: 'narrator',
          text: 'They are all squished together, as if packed into a single point in space. This is called a singularity.',
        },
        { id: 'ch01.wake.3', speaker: 'Tachyon', text: 'Hi, fancy meeting you here.' },
        { id: 'ch01.wake.4', speaker: 'Girl Tachyon', text: "Yeah, it's cozy in here. (blush)" },
      ],
    },
    {
      id: 'ch01.spin',
      lines: [
        {
          id: 'ch01.spin.1',
          speaker: 'Tachyon',
          text: "Hey, it's a bit less crowded over there. Want to join me for a spin?",
        },
        {
          id: 'ch01.spin.2',
          speaker: 'Girl Tachyon',
          text: 'Yes ... (a bit reluctantly) ... *YES!* (happily, after some thought)',
        },
        {
          id: 'ch01.spin.3',
          speaker: 'narrator',
          text: 'But it was too late, for then it happened ... the Big Bang.',
        },
        {
          id: 'ch01.spin.4',
          speaker: 'narrator',
          text: 'The singularity exploded and particles flew outwards ... including the Girl Tachyon.',
        },
      ],
    },
  ],
  facts: [
    {
      id: 'ch01.fact.big-bang',
      title: 'The Big Bang',
      body: 'Our universe began about 13.8 billion years ago, hot and dense, and it has been growing ever since.',
      tag: 'established',
    },
    {
      id: 'ch01.fact.planck',
      title: 'A Planck time',
      body: 'A Planck time is an unimaginably tiny slice of a second. Scientists are still working out what happened that early.',
      tag: 'best-idea',
    },
    {
      id: 'ch01.fact.tachyon',
      title: 'Tachyons',
      body: 'A tachyon is an imaginary particle that always moves faster than light. No one has ever found one. In this story, Tachyon is a what-if.',
      tag: 'what-if',
    },
  ],
  miniGame: {
    id: 'ch01.game',
    family: 'dodge',
    mission: 'Keep the Girl Tachyon in range.',
    howToPlay: 'Dodge the asteroids as you try to keep up with her.',
    hint: 'Take your time. You can try again as often as you like.',
  },
};
