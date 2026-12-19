import type { Chapter } from '../types';

export const ch09: Chapter = {
  id: 'ch09-smartest-man',
  title: "One of Earth's greatest scientists",
  status: 'draft',
  era: 'Late 1800s to 1930s, Earth',
  quote: "Even a great mind can change its mind.",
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
    { kind: 'minigame', miniGameId: 'ch09.force' },
    { kind: 'story', beatId: 'ch09.after' },
    { kind: 'facts', factIds: ['ch09.fact.dark', 'ch09.fact.ratio-real'] },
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
          text: 'And for E = mc², which says a tiny bit of mass holds a huge amount of energy.',
          spoken:
            'And for E equals m c squared, which says a tiny bit of mass holds a huge amount of energy.',
        },
        {
          id: 'ch09.einstein.4',
          speaker: 'narrator',
          text: 'In those days, most people thought the universe stayed the same size forever. Einstein thought so too.',
        },
        {
          id: 'ch09.einstein.5',
          speaker: 'narrator',
          text: "But gravity pulls everything together. Einstein's big idea about gravity is general relativity. He added a mystery push to keep the universe still.",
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
      body: 'In 1917 Einstein added a number, the cosmological constant, to the equations of general relativity. It worked like a gentle outward push, so the universe in his maths stayed still, neither growing nor shrinking.',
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
      body: "ESA's Planck satellite (2018) suggests the universe is about 5% ordinary matter (atoms), 27% dark matter and 68% dark energy. Nobody knows what the dark parts are. Better models may change these numbers.",
      tag: 'best-idea',
    },
    {
      id: 'ch09.fact.ratio-real',
      title: 'The real mix',
      body: 'In the real universe, dark matter and dark energy are close to 2 : 5 (Planck, 2018). But the push of dark energy is winning, so the universe is spreading out faster and faster.',
      tag: 'best-idea',
    },
  ],
  extraMiniGames: [
    {
      id: 'ch09.force',
      family: 'force-push',
      mission: 'Find which way the magnet pushes the wire.',
      howToPlay:
        'Look at the wire and the magnet, then pick the way the wire gets pushed. Tap or click a button, or use the keys 1 to 6 and Enter.',
      intro:
        'A current is electricity flowing along a wire. Near a magnet, the magnet\'s field pushes the wire! Make a corner with three fingers of your left hand: pointer for the field, N to S, middle for the current, thumb for the push.',
      hint: 'No worries, try again! Make a corner with three fingers of your left hand: pointer for the field, N to S, middle for the current, thumb for the push.',
      tip: {
        id: 'ch09.tip.compass',
        title: "Einstein's compass",
        body: 'When Einstein was about five, his father showed him a compass. He was amazed that an invisible force kept the needle pointing the same way. Today the same kind of push between magnets and electric currents spins the motors in fans and toys.',
        tag: 'established',
      },
    },
  ],
  miniGame: {
    id: 'ch09.game',
    family: 'ratio-mixer',
    mission:
      'Mix pull and push to match the real universe: 2 parts dark matter for every 5 parts dark energy.',
    howToPlay:
      'Add 2 dark matter for every 5 dark energy, then tap Mix it. Keys: M adds dark matter and N takes one away, E adds dark energy and R takes one away, Enter mixes.',
    hint: 'Add a little at a time and watch the balance. You can try again as often as you like.',
    tip: {
      id: 'ch09.tip.balance',
      title: 'Pull and push',
      body: 'Dark matter adds extra gravity that pulls galaxies together. Dark energy pushes space apart. Scientists use careful measurements to work out how much of each there is.',
      tag: 'established',
    },
  },
  art: {
    backdrop: 'lensing',
    props: [{ id: 'blackboard', slot: 'foreground' }],
    cast: ['tachyon'],
  },
};
