import type { Chapter } from '../types';

/** Chapter 1, from README.md (typos fixed, wording kept; science rewrites are T-0041). */
export const ch01: Chapter = {
  id: 'ch01-she-said-yes',
  title: 'She Said Yes',
  status: 'draft',
  era: 'The very start of the universe',
  scienceTopics: ['Big Bang', 'Singularity', 'Tachyons (what-if)'],
  steps: [
    { kind: 'setpiece', setpieceId: 'bigbang' },
    { kind: 'story', beatId: 'ch01.wake' },
    { kind: 'story', beatId: 'ch01.spin' },
    {
      kind: 'facts',
      factIds: [
        'ch01.fact.big-bang',
        'ch01.fact.singularity',
        'ch01.fact.planck',
        'ch01.fact.planck-unknown',
        'ch01.fact.tachyon',
      ],
    },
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
          text: "Everything was squeezed incredibly close together. Scientists' maths stops working here, so they call it a singularity.",
        },
        { id: 'ch01.wake.3', speaker: 'tachyon', text: 'Hi, fancy meeting you here.' },
        { id: 'ch01.wake.4', speaker: 'girl-tachyon', text: "Yeah, it's cozy in here. (blush)" },
      ],
    },
    {
      id: 'ch01.spin',
      lines: [
        {
          id: 'ch01.spin.1',
          speaker: 'tachyon',
          text: "Hey, it's a bit less crowded over there. Want to join me for a spin?",
        },
        {
          id: 'ch01.spin.2',
          speaker: 'girl-tachyon',
          text: 'Yes ... (a bit reluctantly) ... *YES!* (happily, after some thought)',
        },
        {
          id: 'ch01.spin.4',
          speaker: 'narrator',
          text: 'And then ... it happened. Space itself began to grow. We call it the Big Bang. Everything rushed apart, even the Girl Tachyon.',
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
      id: 'ch01.fact.singularity',
      title: 'The singularity',
      body: 'At the very start, the maths we use stops working, so scientists call it a singularity. Nobody knows what it was really like.',
      tag: 'best-idea',
    },
    {
      id: 'ch01.fact.planck',
      title: 'A Planck time',
      body: 'A Planck time is a tiny slice of a second, far shorter than a blink.',
      tag: 'established',
    },
    {
      id: 'ch01.fact.planck-unknown',
      title: 'Before the first blink',
      body: 'What happened that early is still unknown.',
      tag: 'established',
    },
    {
      id: 'ch01.fact.tachyon',
      title: 'Tachyons',
      body: 'As far as we know, nothing can travel faster than light. A tachyon is an idea from maths, and nobody has ever found one. In this story, Tachyon is a what-if.',
      tag: 'what-if',
    },
  ],
  miniGame: {
    id: 'ch01.game',
    family: 'dodge',
    mission: 'Keep the Girl Tachyon in range.',
    howToPlay: 'Dodge the hot, glowing clumps as you try to keep up with her.',
    hint: 'Slide away from the hot clumps early, and stay close to her.',
  },
};
