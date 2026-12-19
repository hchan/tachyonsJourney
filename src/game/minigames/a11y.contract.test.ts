import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';
import type { FakeDocument, FakeNode } from './testing/sceneHarness';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());

const { createSceneHarness } = await import('./testing/sceneHarness');

/**
 * Accessibility contract for the fourteen mini-games (fixed list, not MINIGAME_SCENES). After build(): exactly one aria-live="polite" region,
 * every button has an accessible name, and a control holds focus.
 */

type SceneClass = new () => object;

const GAMES: readonly { id: string; miniGameId: string; load: () => Promise<SceneClass> }[] = [
  {
    id: 'barcode',
    miniGameId: 'ch04.barcode',
    load: async () => (await import('./barcode/StarBarcodeGame')).StarBarcodeGame,
  },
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
    id: 'force',
    miniGameId: 'ch09.force',
    load: async () => (await import('./force/ForceGame')).ForceGame,
  },
  {
    id: 'fossils',
    miniGameId: 'ch08.fossils',
    load: async () => (await import('./fossils/FossilLayersGame')).FossilLayersGame,
  },
  {
    id: 'fusion',
    miniGameId: 'ch02.game',
    load: async () => (await import('./fusion/FusionGame')).FusionGame,
  },
  {
    id: 'kitchen',
    miniGameId: 'ch02.kitchen',
    load: async () => (await import('./kitchen/StarKitchenGame')).StarKitchenGame,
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
    id: 'redshift',
    miniGameId: 'ch10.redshift',
    load: async () => (await import('./redshift/RedshiftGame')).RedshiftGame,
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

/**
 * Game ids allowed to show a check as a todo instead of running it. Keep this EMPTY: a problem
 * must fail the suite, and a gap is added here only with a filed ticket named in a comment.
 */
const KNOWN_GAPS = new Map<string, Partial<Record<'live' | 'names' | 'focus', string>>>();

function initFor(id: string): MiniGameInit {
  const spec: MiniGameSpec = {
    id,
    family: 'tap-sync',
    mission: 'm',
    howToPlay: 'h',
    hint: 'A hint',
    // A tip joins the attempt panel after a miss; it must not add a live region.
    tip: { id: 'tip', title: 'A tip', body: 'Tip body', tag: 'best-idea' },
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
  it('lists the fourteen games', () => expect(GAMES.map((g) => g.id)).toHaveLength(14));

  it('KNOWN_GAPS is empty, so no problem hides as a todo', () => expect(KNOWN_GAPS.size).toBe(0));

  it('the checker fails a made-up game with an unnamed button', async () => {
    const { MiniGameScene } = await import('./MiniGameScene');
    class UnnamedButton extends MiniGameScene {
      protected build(): void {
        (globalThis as unknown as { document: Document }).document.body.appendChild(
          (globalThis as unknown as { document: Document }).document.createElement('button'),
        );
      }
      protected resetAttempt(): void {}
    }
    const b = await inspect({
      id: 'stub',
      miniGameId: GAMES[0]?.miniGameId ?? '',
      load: async () => UnnamedButton as unknown as SceneClass,
    });
    expect(b.unnamed).toBeGreaterThan(0);
  });

  for (const game of GAMES) {
    const known = KNOWN_GAPS.get(game.id) ?? {};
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
