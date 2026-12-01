import type { Chapter } from '../types';

/** ch11: dark matter and dark energy, and the best-idea Big Freeze. Draft, awaiting owner review. */
export const ch11: Chapter = {
  id: 'ch11-war-within-the-universe',
  title: 'The War Within The Universe',
  status: 'draft',
  era: 'Earth year 2015 onward',
  scienceTopics: ['Dark matter', 'Dark energy', 'Expanding universe', 'Fate of the universe'],
  steps: [
    { kind: 'story', beatId: 'ch11.intro' },
    { kind: 'facts', factIds: ['ch11.fact.shares', 'ch11.fact.dark-matter', 'ch11.fact.dark-energy'] },
    { kind: 'story', beatId: 'ch11.quest' },
    { kind: 'minigame', miniGameId: 'ch11.game' },
    { kind: 'story', beatId: 'ch11.beyond' },
    { kind: 'facts', factIds: ['ch11.fact.fate', 'ch11.fact.faster-than-light'] },
  ],
  beats: [
    {
      id: 'ch11.intro',
      lines: [
        {
          id: 'ch11.intro.1',
          speaker: 'narrator',
          text: "Einstein's big idea changed how Tachyon felt about the sky. A universe that grows is a universe with a story.",
        },
        {
          id: 'ch11.intro.2',
          speaker: 'narrator',
          text: 'Two mysterious things shape that story. Scientists call them dark matter and dark energy. Nobody has seen either one up close.',
        },
        {
          id: 'ch11.intro.3',
          speaker: 'narrator',
          text: 'Think of a tug-of-war. Dark matter is like a gentle pull that helps hold galaxies together. Dark energy is like a push that makes space stretch faster and faster.',
        },
        {
          id: 'ch11.intro.4',
          speaker: 'tachyon',
          text: 'So who is winning the tug-of-war?',
        },
        {
          id: 'ch11.intro.5',
          speaker: 'narrator',
          text: 'Around the year 2015, most scientists thought the push was winning. They still do, but they are careful. There is a lot left to learn.',
        },
      ],
    },
    {
      id: 'ch11.quest',
      lines: [
        {
          id: 'ch11.quest.1',
          speaker: 'tachyon',
          text: 'If the universe keeps stretching, how far does it go? I want to see its edge.',
        },
        {
          id: 'ch11.quest.2',
          speaker: 'narrator',
          text: 'Tachyon set off for the most distant star he could find. Asteroids drifted across his path. No rush. Slow and steady works.',
        },
      ],
    },
    {
      id: 'ch11.beyond',
      lines: [
        {
          id: 'ch11.beyond.1',
          speaker: 'narrator',
          text: 'Tachyon reached the far star. Beyond it there was more space, and more beyond that. No edge anywhere.',
        },
        {
          id: 'ch11.beyond.2',
          speaker: 'tachyon',
          text: 'I can never reach the farthest galaxies. The space between keeps stretching.',
        },
        {
          id: 'ch11.beyond.3',
          speaker: 'narrator',
          text: 'If the push keeps going, the universe may slowly grow cold and quiet over a very, very long time.',
        },
        {
          id: 'ch11.beyond.4',
          speaker: 'narrator',
          text: "Scientists call this the Big Freeze. It's a best guess, not a promise.",
        },
        {
          id: 'ch11.beyond.5',
          speaker: 'tachyon',
          text: "Cold and quiet ... hmm. Then I'd better find someone to keep warm with.",
        },
      ],
    },
  ],
  facts: [
    {
      id: 'ch11.fact.shares',
      title: 'What the universe is made of',
      body: 'Careful measurements suggest about 5% of the universe is ordinary matter, like stars, planets and you. About 27% is dark matter and about 68% is dark energy. These are rounded best estimates, and nobody knows yet what the dark parts are made of.',
      tag: 'established',
    },
    {
      id: 'ch11.fact.dark-matter',
      title: 'Dark matter',
      body: 'Galaxies spin as if there is extra stuff pulling on them with gravity. We cannot see it, so we call it dark matter. What it is made of is still unknown.',
      tag: 'best-idea',
    },
    {
      id: 'ch11.fact.dark-energy',
      title: 'Dark energy',
      body: 'Far-away galaxies are moving apart faster and faster. Dark energy is the name for whatever is causing that. We do not yet know what it really is.',
      tag: 'best-idea',
    },
    {
      id: 'ch11.fact.fate',
      title: 'How might the universe end?',
      body: 'If dark energy keeps behaving the way it does now, the universe would keep expanding and slowly cool. This is called the Big Freeze. Some new measurements (such as DESI) hint that dark energy may change over time, so other endings are possible, and scientists keep testing them.',
      tag: 'best-idea',
    },
    {
      id: 'ch11.fact.faster-than-light',
      title: 'Tachyon and the speed limit',
      body: 'Tachyons are a made-up particle that has never been found. If they existed, they would always travel faster than light. Tachyon is a story character.',
      tag: 'what-if',
    },
  ],
  miniGame: {
    id: 'ch11.game',
    family: 'dodge',
    mission: 'Help Tachyon reach the furthest star and see what is beyond.',
    howToPlay: 'Steer past the asteroids until you reach the furthest star.',
    hint: 'Take your time. Small moves work best, and you can try again as often as you like.',
  },
};
