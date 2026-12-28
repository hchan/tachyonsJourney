import type { Chapter } from '../types';

/** ch11: dark matter and dark energy, and the best-idea Big Freeze. Draft, awaiting owner review. */
export const ch11: Chapter = {
  id: 'ch11-war-within-the-universe',
  title: 'The War Within The Universe',
  status: 'approved',
  era: 'Earth year 1998 onward',
  quote: "Not knowing is where discovery begins.",
  scienceTopics: ['Dark matter', 'Dark energy', 'Expanding universe', 'Fate of the universe'],
  steps: [
    { kind: 'story', beatId: 'ch11.intro' },
    {
      kind: 'facts',
      factIds: [
        'ch11.fact.shares',
        'ch11.fact.dark-matter',
        'ch11.fact.dark-energy',
        'ch11.fact.dark-energy-idea',
      ],
    },
    { kind: 'story', beatId: 'ch11.quest' },
    { kind: 'minigame', miniGameId: 'ch11.game' },
    { kind: 'story', beatId: 'ch11.beyond' },
    { kind: 'facts', factIds: ['ch11.fact.fate', 'ch11.fact.faster-than-light'] },
  ],
  beats: [
    {
      id: 'ch11.intro',
      art: { props: [] },
      lines: [
        {
          id: 'ch11.intro.1',
          speaker: 'narrator',
          text: "Is the stretching slowing down, or speeding up? Ingrid had promised a surprise. A universe that grows is a universe with a story.",
        },
        {
          id: 'ch11.intro.2',
          speaker: 'narrator',
          text: 'Two mysterious things shape that story. Scientists call them dark matter and dark energy. Nobody has seen either one up close.',
        },
        {
          id: 'ch11.intro.3',
          speaker: 'narrator',
          text: "Think of a tug-of-war. Dark matter's gravity gently pulls galaxies together. Dark energy is like a push that makes space stretch faster.",
        },
        {
          id: 'ch11.intro.4',
          speaker: 'tachyon',
          text: 'So who is winning the tug-of-war?',
        },
        {
          id: 'ch11.intro.5',
          speaker: 'narrator',
          text: "In 1998, astronomers found that space is stretching faster and faster. So the push seems to be winning! There's lots left to learn.",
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
          text: 'Tachyon set off for a very distant star. He had to pass asteroids, rocky lumps circling a nearby star. No rush. Slow and steady works.',
        },
      ],
    },
    {
      id: 'ch11.beyond',
      art: { props: [{ id: 'distant-star', slot: 'background' }] },
      lines: [
        {
          id: 'ch11.beyond.1',
          speaker: 'narrator',
          text: 'Tachyon reached the far star. Beyond it was more space, and more after that. No edge, no middle. The space between galaxies kept stretching.',
        },
        {
          id: 'ch11.beyond.2',
          speaker: 'tachyon',
          text: 'So light leaving the farthest galaxies today may never reach us. The space in between grows faster and faster! How amazing is that?',
        },
        {
          id: 'ch11.beyond.2b',
          speaker: 'tachyon',
          text: "Wait ... what if Girl Tachyon is out there, farther away every day? Even I couldn't catch up.",
        },
        {
          id: 'ch11.beyond.2c',
          speaker: 'tachyon',
          text: 'If only I could send her a message, like plucking a note on a guitar string.',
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
          id: 'ch11.beyond.4b',
          speaker: 'tachyon',
          text: 'So ... one day, even my journey might end?',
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
      body: 'The Planck satellite found the universe is about 5% ordinary matter, like stars and you, about 27% dark matter and about 68% dark energy. Nobody knows yet what the dark parts are.',
      tag: 'established',
    },
    {
      id: 'ch11.fact.dark-matter',
      title: 'Dark matter',
      body: 'Galaxies spin as if there is extra stuff pulling on them with gravity. We cannot see it, so we call it dark matter. What it is made of is still unknown.',
      tag: 'established',
    },
    {
      id: 'ch11.fact.dark-energy',
      title: 'Dark energy',
      body: 'Far-away galaxies are moving apart faster and faster. Dark energy is the name for whatever is causing that. We do not yet know what it really is.',
      tag: 'established',
    },
    {
      id: 'ch11.fact.dark-energy-idea',
      title: 'What might dark energy be?',
      body: "One idea is that dark energy is Einstein's cosmological constant, a push built into space itself. Scientists are still testing this and other ideas.",
      tag: 'best-idea',
    },
    {
      id: 'ch11.fact.fate',
      title: 'How might the universe end?',
      body: 'If dark energy stays as it is, the universe would keep expanding and cooling: the Big Freeze. New measurements from the DESI telescope hint that dark energy may change, so other endings are possible.',
      tag: 'best-idea',
    },
    {
      id: 'ch11.fact.faster-than-light',
      title: 'Tachyon and the speed limit',
      body: 'A tachyon is an idea from maths, and nobody has ever found one. As far as we know, nothing can travel faster than light. Tachyon is a story character.',
      tag: 'what-if',
    },
  ],
  miniGame: {
    id: 'ch11.game',
    family: 'dodge',
    mission: 'Help Tachyon reach a very distant star and see what is beyond.',
    howToPlay:
      'Steer past the asteroids until you reach the distant star. Use the arrow keys, or drag with your finger.',
    intro:
      'Asteroids are rocky leftovers from when planets formed. They circle their star, just like planets do.',
    hint: 'Take your time. Small moves work best, and you can try again as often as you like.',
    tip: {
      id: 'ch11.tip.empty-belt',
      title: 'Lots of space between rocks',
      body: 'In our game the rocks are packed close together. Real asteroid belts are mostly empty space, and the rocks are usually very far apart.',
      tag: 'established',
    },
  },
  art: {
    backdrop: 'cosmic-web',
    props: [
      { id: 'distant-star', slot: 'background' },
      { id: 'asteroid', slot: 'foreground' },
    ],
    cast: ['tachyon'],
  },
};
