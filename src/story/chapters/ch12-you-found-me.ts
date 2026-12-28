import type { Chapter } from '../types';

/** ch12: the fate choice; Phase Transition (`DEFAULT_ENDING`) is the default ending. Draft, awaiting owner review. */
export const ch12: Chapter = {
  id: 'ch12-you-found-me',
  title: 'You Found Me',
  status: 'approved',
  era: 'An unimaginably long time later',
  quote: "No one stays lost for good. Someone is always searching.",
  scienceTopics: ['Phase transition', 'Cosmic strings', 'Wormholes', 'Fate of the universe'],
  steps: [
    { kind: 'choice', choiceId: 'ending-fate' },
    { kind: 'story', beatId: 'ch12.intro' },
    { kind: 'facts', factIds: ['ch12.fact.phase', 'ch12.fact.phase-again', 'ch12.fact.strings'] },
    { kind: 'story', beatId: 'ch12.string' },
    { kind: 'minigame', miniGameId: 'ch12.game' },
    { kind: 'story', beatId: 'ch12.reunion' },
    { kind: 'setpiece', setpieceId: 'wormhole' },
    { kind: 'facts', factIds: ['ch12.fact.wormhole', 'ch12.fact.ending'] },
  ],
  beats: [
    {
      id: 'ch12.intro',
      art: {
        backdrop: 'cosmic-web',
        props: [],
        cast: ['tachyon'],
        moods: { tachyon: 'sad' },
      },
      lines: [
        {
          id: 'ch12.intro.1',
          speaker: 'narrator',
          text: 'A very, very long time passed. The stars Tachyon knew were long gone, and everything had changed.',
        },
        {
          id: 'ch12.intro.2',
          speaker: 'narrator',
          text: 'Whichever way the universe went, Tachyon ended up far from everyone. He floated alone in the quiet, and he missed his friends.',
        },
        {
          id: 'ch12.intro.3',
          speaker: 'tachyon',
          text: "It's so quiet out here. I wonder if anyone is still out there.",
        },
        {
          id: 'ch12.intro.4',
          speaker: 'narrator',
          text: 'Then something new began to happen. The universe itself started to change, a little like water turning into ice.',
        },
      ],
    },
    {
      id: 'ch12.string',
      art: { backdrop: 'cosmic-web', cast: ['tachyon'] },
      lines: [
        {
          id: 'ch12.string.1',
          speaker: 'narrator',
          text: 'Thin glowing lines appeared in the dark, like cracks in ice. They joined like a web, and many led to one spot.',
        },
        {
          id: 'ch12.string.2',
          speaker: 'tachyon',
          text: "Let me try something. I'll give this string a little tug.",
        },
        {
          id: 'ch12.string.3',
          speaker: 'narrator',
          text: 'A soft note hummed down the string. A moment later, a note came back. Tachyon tugged again, and again it answered.',
        },
        {
          id: 'ch12.string.4',
          speaker: 'tachyon',
          text: "Someone is answering me! I'm going to follow it!",
        },
        {
          id: 'ch12.string.5',
          speaker: 'narrator',
          text: 'As Tachyon sped along the string, he remembered every friend he had met on his journey.',
        },
        {
          id: 'ch12.string.6',
          speaker: 'narrator',
          text: 'He thought of Harry and Helen, who fused into one and helped a star shine.',
        },
        {
          id: 'ch12.string.7',
          speaker: 'narrator',
          text: 'He thought of Garry, who turned from a gamma ray into green light.',
        },
        {
          id: 'ch12.string.8',
          speaker: 'narrator',
          text: 'He thought of Ingrid, stretched past red so no eye could see her, but you could still feel her warmth.',
        },
      ],
    },
    {
      id: 'ch12.reunion',
      art: { props: [] },
      lines: [
        {
          id: 'ch12.reunion.1',
          speaker: 'narrator',
          text: 'At the end of the string, someone was waiting.',
        },
        { id: 'ch12.reunion.2', speaker: 'girl-tachyon', text: 'Hey you!!' },
        {
          id: 'ch12.reunion.3',
          speaker: 'tachyon',
          text: 'Oh, wow. I never thought I would see you again.',
        },
        {
          id: 'ch12.reunion.4',
          speaker: 'girl-tachyon',
          text: 'Me neither! Where have you been?',
        },
        {
          id: 'ch12.reunion.5',
          speaker: 'tachyon',
          text: 'Pretty much all over the universe. And you?',
        },
        {
          id: 'ch12.reunion.6',
          speaker: 'girl-tachyon',
          text: 'Around here, mostly. And the other side.',
        },
        {
          id: 'ch12.reunion.7',
          speaker: 'tachyon',
          text: 'The other side? Where are we?',
        },
        {
          id: 'ch12.reunion.8',
          speaker: 'girl-tachyon',
          text: 'We are where all the strings meet. The Big Bang happened here too. It happened everywhere!',
        },
        {
          id: 'ch12.reunion.9',
          speaker: 'narrator',
          text: 'She pointed at a swirling doorway of light, just a few metres away.',
        },
        {
          id: 'ch12.reunion.10',
          speaker: 'tachyon',
          text: 'Is that a black hole?',
        },
        {
          id: 'ch12.reunion.11',
          speaker: 'girl-tachyon',
          text: 'No, silly. It is a wormhole.',
        },
        { id: 'ch12.reunion.12', speaker: 'tachyon', text: 'Where does it lead?' },
        {
          id: 'ch12.reunion.13',
          speaker: 'girl-tachyon',
          text: 'To another universe, of course. Want to come with me?',
        },
        { id: 'ch12.reunion.14', speaker: 'tachyon', text: 'Yes ... YES!' },
        {
          id: 'ch12.reunion.15',
          speaker: 'girl-tachyon',
          text: 'Okay. Hold my hand, and try not to get lost this time.',
        },
        {
          id: 'ch12.reunion.16',
          speaker: 'narrator',
          text: 'Hand in hand, they stepped into the glow. Their voices drifted back, faint and happy.',
        },
        {
          id: 'ch12.reunion.17',
          speaker: 'tera',
          text: "By the way, my name is Tera. What's yours?",
        },
        { id: 'ch12.reunion.18', speaker: 'tachyon', text: "I don't have one ..." },
        {
          id: 'ch12.reunion.19',
          speaker: 'tera',
          text: 'How about I call you Terry from now on?',
        },
        { id: 'ch12.reunion.19b', speaker: 'tachyon', text: 'Terry ... I like it.' },
        {
          id: 'ch12.reunion.20',
          speaker: 'narrator',
          text: 'A little heart shape glowed over the wormhole, and a new story began.',
        },
      ],
    },
  ],
  facts: [
    {
      id: 'ch12.fact.phase',
      title: 'Phase transitions',
      body: 'When water freezes, it changes from liquid to ice. That is a phase transition. Some scientists think the early universe went through changes like this.',
      tag: 'best-idea',
    },
    {
      id: 'ch12.fact.phase-again',
      title: 'Could it happen again?',
      body: 'The universe changing again, far in the future, is only a what-if.',
      tag: 'what-if',
    },
    {
      id: 'ch12.fact.strings',
      title: 'Cosmic strings',
      body: 'Cosmic strings are thin lines of energy that some theories say could form during a phase transition. Nobody has found one yet.',
      tag: 'what-if',
    },
    {
      id: 'ch12.fact.wormhole',
      title: 'Wormholes',
      body: "A wormhole would be a shortcut through space. It is a solution that fits in the maths of Einstein's theory, but nobody has ever seen one. Whether other universes exist is an open question.",
      tag: 'what-if',
    },
    {
      id: 'ch12.fact.ending',
      title: 'This ending is a story',
      body: 'No one knows how the universe will end. The Big Freeze is a best idea, and the other endings in this game are what-ifs. This one is the happy what-if we chose for Tachyon.',
      tag: 'what-if',
    },
  ],
  miniGame: {
    id: 'ch12.game',
    family: 'follow-string',
    mission: 'Follow the string to whoever is answering.',
    howToPlay:
      'Follow the glowing string past every friend Tachyon met. Hold the up or down arrow key, or touch and drag.',
    intro:
      'A cosmic string would be a thread of energy, thinner than an atom but longer than a galaxy. It is still just an idea.',
    hint: 'Stay close to the glow. You can slow down, and you can try again as often as you like.',
    tip: {
      id: 'ch12.tip.cosmic-string',
      title: 'Cosmic strings',
      body: 'Some scientists wonder if thin cosmic strings exist. No one has ever seen one. Gravitational waves are tiny ripples in space itself. If cosmic strings are real, those ripples might help us find them.',
      tag: 'what-if',
    },
  },
  art: {
    backdrop: 'wormhole',
    props: [{ id: 'cosmic-string', slot: 'center' }],
    cast: ['tachyon', 'tera'],
  },
};
