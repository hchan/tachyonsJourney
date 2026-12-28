import type { Chapter } from '../types';

/** Chapter 1, from README.md (typos fixed, wording kept; science rewrites are T-0041). */
export const ch01: Chapter = {
  id: 'ch01-she-said-yes',
  title: 'She Said Yes',
  status: 'approved',
  era: 'The very start of the universe',
  quote: "Every journey starts with one spin.",
  scienceTopics: ['Big Bang', 'Singularity', 'Tachyons (what-if)'],
  steps: [
    { kind: 'story', beatId: 'ch01.wake' },
    { kind: 'story', beatId: 'ch01.spin' },
    { kind: 'minigame', miniGameId: 'ch01.spin' },
    {
      kind: 'facts',
      factIds: ['ch01.fact.entangled', 'ch01.fact.no-signal', 'ch01.fact.inside'],
    },
    { kind: 'setpiece', setpieceId: 'bigbang' },
    { kind: 'story', beatId: 'ch01.bang' },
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
    { kind: 'story', beatId: 'ch01.apart' },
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
        { id: 'ch01.wake.4', speaker: 'girl-tachyon', text: "Yeah, it's cozy in here." },
        { id: 'ch01.wake.4b', speaker: 'narrator', text: 'She blushes a little.' },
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
        { id: 'ch01.spin.2', speaker: 'girl-tachyon', text: 'Yes ...' },
        {
          id: 'ch01.spin.2b',
          speaker: 'narrator',
          text: 'She thinks for a moment. Then her face lights up.',
        },
        { id: 'ch01.spin.2c', speaker: 'girl-tachyon', text: 'YES!' },
      ],
    },
    {
      id: 'ch01.bang',
      art: { cast: ['tachyon'] },
      lines: [
        {
          id: 'ch01.bang.1',
          speaker: 'narrator',
          text: 'And then, mid-spin ... it happened. Space itself began to grow. We call it the Big Bang. Everything rushed apart, even the Girl Tachyon.',
        },
      ],
    },
    {
      id: 'ch01.apart',
      art: { cast: ['tachyon'], moods: { tachyon: 'sad' } },
      lines: [
        {
          id: 'ch01.apart.1',
          speaker: 'narrator',
          text: 'Tachyon swam after her as fast as he could ...',
        },
        {
          id: 'ch01.apart.2',
          speaker: 'tachyon',
          text: "She said yes ... I'll find her again. Somehow!",
        },
        {
          id: 'ch01.apart.3',
          speaker: 'narrator',
          text: 'And off he swam, into the growing dark.',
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
    {
      id: 'ch01.fact.entangled',
      title: 'Linked spins',
      body: 'Some tiny particles can be linked. Measure one spin, and you know what the other will show. This is called entanglement. Experiments have shown it again and again.',
      tag: 'established',
    },
    {
      id: 'ch01.fact.no-signal',
      title: 'No message sent',
      body: 'Linked particles do not send a message to each other. Nothing travels between them, so they cannot be used to signal faster than light.',
      tag: 'established',
    },
    {
      id: 'ch01.fact.inside',
      title: 'Spinning inside the singularity',
      body: 'What if tachyons could spin inside the singularity? Nobody knows what it was like in there. This part of the story is a what-if.',
      tag: 'what-if',
    },
  ],
  extraMiniGames: [
    {
      id: 'ch01.spin',
      family: 'spin-pair',
      mission: 'Spin with the Girl Tachyon.',
      howToPlay: 'Watch her spins, then make yours with the arrow keys or buttons.',
      intro:
        'Your spins are linked! In some rounds, yours turns out the same as hers. In others, it turns out opposite. Watch her first.',
      hint: 'No worries, try again! Watch her spin first, then copy her or pick the opposite, as this round asks.',
      tip: {
        id: 'ch01.tip.linked-spins',
        title: 'Linked spins',
        body: "In this game, your spins are linked. Some linked pairs always match, others always show opposites. In real life the results are random and no message travels, so they can't send signals faster than light.",
        tag: 'established',
      },
    },
  ],
  miniGame: {
    id: 'ch01.game',
    family: 'dodge',
    mission: 'Keep the Girl Tachyon in range.',
    howToPlay:
      'Dodge the hot, glowing clumps to keep up with her. Steer with the arrow keys, or drag with your finger.',
    intro:
      'Just after the Big Bang, space was packed with stuff so hot it glowed. As space grew, it cooled.',
    hint: 'Slide away from the hot clumps early, and stay close to her. You can always try again!',
  },
  art: { backdrop: 'bigbang-glow', props: [], cast: ['tachyon', 'tera'] },
};
