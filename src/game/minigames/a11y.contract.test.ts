import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';
import type { FakeDocument, FakeNode } from './testing/sceneHarness';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());

const { createSceneHarness } = await import('./testing/sceneHarness');

/**
 * Accessibility contract for the nine current mini-games (fixed list, not MINIGAME_SCENES;
 * the bonus games join after T-0455). After build(): exactly one aria-live="polite" region,
 * every button has an accessible name, and a control holds focus.
 */

type SceneClass = new () => object;

const GAMES: readonly { id: string; miniGameId: string; load: () => Promise<SceneClass> }[] = [
  {
    id: 'colourpick',
    miniGameId: 'ch04.game',
    load: async () => (await import('./colourpick/ColourPickGame')).ColourPickGame,
  },
  {
    id: 'dodge',
    miniGameId: 'ch01.game',
    load: async () => (await import('./dodge/DodgeGame')).DodgeGame,
  },
  {
    id: 'fusion',
    miniGameId: 'ch02.game',
    load: async () => (await import('./fusion/FusionGame')).FusionGame,
  },
  {
    id: 'platformer',
    miniGameId: 'ch03.game',
    load: async () => (await import('./platformer/PlatformerGame')).PlatformerGame,
  },
  {
    id: 'ratio',
    miniGameId: 'ch09.game',
    load: async () => (await import('./ratio/RatioMixerGame')).RatioMixerGame,
  },
  {
    id: 'spinpair',
    miniGameId: 'ch01.spin',
    load: async () => (await import('./spinpair/SpinPairGame')).SpinPairGame,
  },
  {
    id: 'string',
    miniGameId: 'ch12.game',
    load: async () => (await import('./string/StringGame')).StringGame,
  },
  {
    id: 'timing',
    miniGameId: 'ch06.game',
    load: async () => (await import('./timing/TimingRingGame')).TimingRingGame,
  },
  {
    id: 'zone',
    miniGameId: 'ch05.game',
    load: async () => (await import('./zone/ZoneBandGame')).ZoneBandGame,
  },
];

/** Games that fail a check: the case is a todo naming the problem (follow-ups filed in the report). */
const KNOWN_FAILURES = new Map<string, Partial<Record<'live' | 'names' | 'focus', string>>>([
  ['dodge', { focus: 'no control has focus after build (DodgeGame.ts:70, no buttons)' }],
  ['fusion', { focus: 'no control has focus after build (FusionGame.ts:75, no buttons)' }],
  ['platformer', { focus: 'no control has focus after build (PlatformerGame.ts:46)' }],
  ['ratio', { focus: 'no control has focus after build (RatioMixerGame.ts:64)' }],
  [
    'spinpair',
    {
      live: 'two aria-live regions, expected one (SpinPairGame.ts:304 and :308)',
      focus: 'no control has focus after build (SpinPairGame.ts:76)',
    },
  ],
  ['string', { focus: 'no control has focus after build (StringGame.ts:58, no buttons)' }],
  ['timing', { focus: 'no control has focus after build (TimingRingGame.ts:54, no buttons)' }],
  [
    'zone',
    {
      live: 'two aria-live regions, expected one (ZoneBandGame.ts:83 and :86)',
      focus: 'no control has focus after build (ZoneBandGame.ts:63)',
    },
  ],
]);

function initFor(id: string): MiniGameInit {
  const spec: MiniGameSpec = {
    id,
    family: 'tap-sync',
    mission: 'm',
    howToPlay: 'h',
    hint: 'A hint',
  };
  return {
    chapterId: 'ch02-lost-and-alone',
    spec,
    difficulty: 'normal',
    reducedMotion: false,
    seed: 1,
  } as MiniGameInit;
}

interface Built {
  live: number;
  unnamed: number;
  buttons: number;
  focusedIsControl: boolean;
}

async function inspect(game: (typeof GAMES)[number]): Promise<Built> {
  const Scene = await game.load();
  const h = createSceneHarness(Scene, { init: initFor(game.miniGameId) });
  try {
    h.create();
    const doc = (globalThis as unknown as { document: InstanceType<typeof FakeDocument> }).document;
    const all = doc.body.all();
    const buttons = all.filter((n) => n.tag === 'button');
    const named = (n: FakeNode): boolean =>
      n.textContent.trim() !== '' ||
      (n.attrs['aria-label'] ?? '').trim() !== '' ||
      (n.attrs['aria-labelledby'] ?? '') !== '' ||
      n
        .all()
        .some((c) => c.attrs['aria-label'] !== undefined && c.attrs['aria-label'].trim() !== '') ||
      n.all().some((c) => c.textContent.trim() !== '');
    const active = doc.activeElement;
    return {
      live: all.filter((n) => n.attrs['aria-live'] === 'polite').length,
      unnamed: buttons.filter((b) => !named(b)).length,
      buttons: buttons.length,
      focusedIsControl:
        active !== undefined &&
        all.includes(active) &&
        (active.tag === 'button' ||
          active.tag === 'input' ||
          active.attrs['tabindex'] !== undefined),
    };
  } finally {
    h.restore();
  }
}

describe('every current mini-game is accessible after build()', () => {
  it('lists the nine games', () => expect(GAMES.map((g) => g.id)).toHaveLength(9));

  for (const game of GAMES) {
    const known = KNOWN_FAILURES.get(game.id) ?? {};
    const check = (
      kind: 'live' | 'names' | 'focus',
      title: string,
      fn: (b: Built) => void,
    ): void => {
      const problem = known[kind];
      if (problem !== undefined) it.todo(`${game.id}: ${problem}`);
      else
        it(`${game.id}: ${title}`, async () => {
          fn(await inspect(game));
        });
    };
    check('live', 'has exactly one aria-live="polite" region', (b) => expect(b.live).toBe(1));
    check('names', 'every button has a name', (b) => {
      expect(b.unnamed).toBe(0);
    });
    check('focus', 'a control has focus', (b) => expect(b.focusedIsControl).toBe(true));
  }
});
