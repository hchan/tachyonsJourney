import type { Chapter } from '../types';

export const ch08: Chapter = {
  id: 'ch08-dinosaurs-to-mammals',
  title: 'From dinosaurs to mammals',
  status: 'approved',
  era: 'Earth, dinosaurs to early mammals',
  quote: "Small and furry can still go far.",
  scienceTopics: ['Mass extinctions', 'Evolution', 'Mammals'],
  steps: [
    { kind: 'story', beatId: 'ch08.intro' },
    {
      kind: 'facts',
      factIds: [
        'ch08.fact.extinctions',
        'ch08.fact.mammals',
        'ch08.fact.sapiens',
        'ch08.fact.help',
      ],
    },
    { kind: 'minigame', miniGameId: 'ch08.fossils' },
    { kind: 'minigame', miniGameId: 'ch08.game' },
    { kind: 'story', beatId: 'ch08.home' },
  ],
  beats: [
    {
      id: 'ch08.intro',
      lines: [
        {
          id: 'ch08.intro.1',
          speaker: 'narrator',
          text: 'The Goldilocks zone is the ring around a star where a planet is warm enough for liquid water. Life as we know it needs that.',
        },
        {
          id: 'ch08.intro.2',
          speaker: 'narrator',
          text: 'But life changes, and sometimes whole groups of animals disappear. Scientists call these mass extinctions.',
        },
        {
          id: 'ch08.intro.3',
          speaker: 'narrator',
          text: 'The most recent of the five big ones ended the age of the dinosaurs. Then small furry animals, the mammals, had room to grow.',
        },
        {
          id: 'ch08.intro.3b',
          speaker: 'narrator',
          text: "If the universe's whole life fit in one year, dinosaurs would vanish on 30 December.",
        },
        {
          id: 'ch08.intro.3c',
          speaker: 'narrator',
          text: 'People would arrive only about 10 minutes before midnight on 31 December.',
        },
        {
          id: 'ch08.intro.4',
          speaker: 'narrator',
          text: 'It took a very, very long time ... but it was worth the wait. Much later, our own kind appeared: Homo sapiens.',
        },
        {
          id: 'ch08.intro.5',
          speaker: 'tachyon',
          text: 'I had so much fun watching this! Maybe I can give a small mammal a helping hand. Paw? Whatever it has!',
        },
        {
          id: 'ch08.intro.6',
          speaker: 'molly',
          text: 'Hello, Tachyon! Please help me carry this acorn home.',
        },
      ],
    },
    {
      id: 'ch08.home',
      // Home: the burrow on the ground by Molly, who stands first so that it is on her side.
      // The acorn has gone indoors with her.
      art: {
        backdrop: 'woodland',
        cast: ['molly', 'tachyon'],
        props: [
          { id: 'burrow', slot: 'ground' },
          { id: 'acorn-tree', slot: 'center' },
        ],
      },
      lines: [
        {
          id: 'ch08.home.1',
          speaker: 'narrator',
          text: 'Molly hurried through her door with the acorn. She was home, safe and snug.',
        },
        {
          id: 'ch08.home.3',
          speaker: 'molly',
          text: "Thank you, Tachyon! You're one tough nut.",
        },
        {
          id: 'ch08.home.2',
          speaker: 'tachyon',
          text: 'Molly is home! Our own ancestors were small mammals living in her time. Their family tree grew a branch that leads to us.',
        },
      ],
    },
  ],
  facts: [
    {
      id: 'ch08.fact.extinctions',
      title: 'Five mass extinctions',
      body: "Scientists have found five times in Earth's past when many kinds of living things vanished together. The most recent was about 66 million years ago and ended the dinosaurs, except for birds.",
      tag: 'established',
    },
    {
      id: 'ch08.fact.mammals',
      title: 'Mammals',
      body: 'Mammals are animals with fur or hair that feed their babies milk. The first small mammals lived alongside the dinosaurs and became many more kinds afterwards.',
      tag: 'established',
    },
    {
      id: 'ch08.fact.sapiens',
      title: 'Homo sapiens',
      body: 'Humans are mammals. Our species, our kind of living thing, is called Homo sapiens. It first appeared roughly 300,000 years ago.',
      tag: 'established',
    },
    {
      id: 'ch08.fact.help',
      title: 'Tachyon helping evolution',
      body: 'Evolution is how living things slowly change over many generations. It happens naturally, with no helper. Tachyon lending a hand is just made up for our story.',
      tag: 'what-if',
    },
  ],
  extraMiniGames: [
    {
      id: 'ch08.fossils',
      family: 'layer-sort',
      mission: 'Put the fossils in the right rock layers.',
      howToPlay:
        'Pick a fossil card, then pick its rock layer, with the oldest at the bottom. Tap or click, or use the arrow keys to move and Enter to pick.',
      intro: 'Fossils are the stone-hard remains of living things from long ago.',
      hint: 'No worries, try again! Older fossils go lower down, and younger ones go nearer the top.',
      tip: {
        id: 'ch08.tip.rock-layers',
        title: 'Reading the rock layers',
        body: 'Mud and sand settle in layers and slowly turn into rock, so deeper layers are usually older. That helps scientists put fossils in order.',
        tag: 'established',
      },
    },
  ],
  miniGame: {
    id: 'ch08.game',
    family: 'platformer',
    mission: 'Help Molly the mammal carry an acorn from the acorn tree to her home.',
    howToPlay:
      'Carry the acorn home. Arrow keys move, Space jumps. On a touch screen, tap the buttons.',
    intro:
      'Many small mammals, like mice and squirrels, carry nuts and seeds away to eat later. Some forgotten ones grow into new trees.',
    hint: 'Jump a little earlier than you think. You can try again as often as you like.',
    tip: {
      id: 'ch08.tip.burrow-seeds',
      title: 'Small, hidden and hungry',
      body: 'After the asteroid hit, food was scarce. Scientists think small mammals that burrowed underground and ate seeds may have made it through. This is a best idea, not a sure answer.',
      tag: 'best-idea',
    },
  },
  art: {
    backdrop: 'planet',
    props: [
      { id: 'acorn', slot: 'ground' },
      { id: 'acorn-tree', slot: 'center' },
    ],
    cast: ['tachyon', 'molly'],
  },
};
