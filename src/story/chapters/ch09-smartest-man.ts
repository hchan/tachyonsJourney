import type { Chapter } from '../types';

export const ch09: Chapter = {
  id: 'ch09-smartest-man',
  title: "One of the Greatest Scientists in Earth's History",
  status: 'draft',
  era: 'Early 20th century Earth',
  scienceTopics: [
    'Special relativity',
    'General relativity',
    'E = mc²',
    'Cosmological constant',
    'Expanding universe',
    'Dark matter and dark energy',
  ],
  steps: [
    { kind: 'story', beatId: 'ch09.einstein' },
    { kind: 'facts', factIds: ['ch09.fact.relativity', 'ch09.fact.static', 'ch09.fact.blunder'] },
    { kind: 'minigame', miniGameId: 'ch09.game' },
    { kind: 'story', beatId: 'ch09.after' },
    { kind: 'facts', factIds: ['ch09.fact.dark', 'ch09.fact.ratio-game', 'ch09.fact.ratio-real'] },
  ],
  beats: [
    {
      id: 'ch09.einstein',
      lines: [
        {
          id: 'ch09.einstein.1',
          speaker: 'narrator',
          text: 'As Earth changed, one of its most brilliant scientists was born. His name was Albert Einstein.',
        },
        {
          id: 'ch09.einstein.2',
          speaker: 'narrator',
          text: 'He is famous for special relativity, big ideas about space, time and speed.',
        },
        {
          id: 'ch09.einstein.3',
          speaker: 'narrator',
          text: 'And for E = mc², which says a tiny bit of mass holds a LOT of energy.',
          spoken:
            'And for E equals m c squared, which says a tiny bit of mass holds a LOT of energy.',
        },
        {
          id: 'ch09.einstein.4',
          speaker: 'narrator',
          text: 'In those days, most people thought the universe stayed the same size forever. Einstein thought so too.',
        },
        {
          id: 'ch09.einstein.5',
          speaker: 'narrator',
          text: 'But gravity pulls everything together. So Einstein added a mystery push to his theory of gravity, called general relativity, to keep the universe still.',
        },
        {
          id: 'ch09.einstein.6',
          speaker: 'tachyon',
          text: 'A mystery push? Ooh ... I love a mystery.',
        },
      ],
    },
    {
      id: 'ch09.after',
      lines: [
        {
          id: 'ch09.after.1',
          speaker: 'narrator',
          text: 'Later, scientists found that the universe is expanding. Einstein is said to have called his extra push his greatest blunder, his biggest mistake.',
        },
        {
          id: 'ch09.after.2',
          speaker: 'narrator',
          text: 'But today the story has a twist. Something like his push may be real after all. We call it dark energy.',
        },
      ],
    },
  ],
  facts: [
    {
      id: 'ch09.fact.relativity',
      title: 'Special relativity and E = mc²',
      body: 'Einstein showed in 1905 that space and time are linked, and that mass and energy are two sides of one thing: E = mc².',
      tag: 'established',
    },
    {
      id: 'ch09.fact.static',
      title: 'The cosmological constant',
      body: 'In 1917 Einstein added a number called the cosmological constant to the equations of general relativity. It worked like a gentle push outwards, so that his model universe would stay static.',
      tag: 'established',
    },
    {
      id: 'ch09.fact.blunder',
      title: 'The greatest blunder',
      body: 'In the 1920s and 1930s, telescopes showed that the universe is expanding. Einstein is said to have called his constant his greatest blunder.',
      tag: 'established',
    },
    {
      id: 'ch09.fact.dark',
      title: 'Dark matter and dark energy',
      body: 'Measurements by the Planck satellite (ESA, 2018) suggest that about 5% of the universe is ordinary matter, about 27% is dark matter and about 68% is dark energy. These numbers are rounded. Nobody knows what the dark parts are.',
      tag: 'established',
    },
    {
      id: 'ch09.fact.ratio-game',
      title: 'The mixing game',
      body: 'In the game, a 2 : 5 mix of dark matter to dark energy keeps the pull and the push even. That balance is a game rule, not a measurement.',
      tag: 'what-if',
    },
    {
      id: 'ch09.fact.ratio-real',
      title: 'The real mix',
      body: 'In the real universe today, the mix is close to 2 : 5 too (Planck, 2018). But it is not balanced. The push is winning, so the universe is spreading out faster and faster.',
      tag: 'established',
    },
  ],
  miniGame: {
    id: 'ch09.game',
    family: 'ratio-mixer',
    mission:
      'Mix dark matter (unseen stuff that pulls) and dark energy (a mystery push) until they balance.',
    howToPlay: 'Add 2 dark matter for every 5 dark energy. Then press Mix it.',
    hint: 'Add a little at a time and watch the balance. You can try again as often as you like.',
  },
};
