import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
// winSparkle has its own tests, and the harness has no textures.
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('./testing/sceneHarness');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { LAZY_SCENE_LOADERS } = await import('../scenes/lazyScenes');

/**
 * aria-keyshortcuts contract. A mini-game whose scene binds a key that also has an on-screen DOM
 * button must name that key on the button, and keep doing so after shutdown then create.
 *
 * Every id in MINIGAME_SCENES is on exactly one list: CHECKED (button label -> keys, exact value)
 * or EXEMPT (with a reason). A new game on neither list fails the test.
 * Limit: a new key-bound button added to an already-CHECKED game is not detected.
 */

type SceneClass = new () => object;

/** Button text or aria-label (a trailing * makes it a prefix) -> the exact aria-keyshortcuts value. */
const CHECKED: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  'ch02.game': { 'Launch Harry': 'H', 'Launch Helen': 'L' },
  'ch03.game': {
    'Move left': 'ArrowLeft A',
    'Move right': 'ArrowRight D',
    Jump: 'Space ArrowUp W',
  },
  'ch08.game': {
    'Move left': 'ArrowLeft A',
    'Move right': 'ArrowRight D',
    Jump: 'Space ArrowUp W',
  },
  // Zone has two modes: hold (steer) and push (strength and shoot).
  'ch05.game': {
    'Toward star': 'ArrowLeft Enter Space',
    'Away from star': 'ArrowRight Enter Space',
  },
  'ch07.game': {
    Weaker: 'ArrowLeft ArrowDown',
    Stronger: 'ArrowRight ArrowUp',
    Shoot: 'Enter Space',
  },
  'ch09.game': {
    '+ Dark matter': 'M',
    '- Dark matter': 'N',
    '+ Dark energy': 'E',
    '- Dark energy': 'R',
    'Mix it': 'Enter',
  },
  'ch10.game': { 'Move left': 'ArrowLeft', 'Move right': 'ArrowRight', Check: 'Enter' },
  'ch10.redshift': { 'Move left': 'ArrowLeft', 'Move right': 'ArrowRight', Check: 'Enter' },
  'ch12.game': { 'Skip the tugs': 'S' },
  'ch01.spin': {
    'Spin up': 'ArrowUp',
    'Spin down': 'ArrowDown',
    'Spin left': 'ArrowLeft',
    'Spin right': 'ArrowRight',
  },
  'ch09.force': {
    Up: '1',
    Down: '2',
    Left: '3',
    Right: '4',
    'Into the screen': '5',
    'Out of the screen': '6',
  },
  'ch04.game': {
    'Particle 1,*': '1',
    'Particle 2,*': '2',
    'Particle 3,*': '3',
    'Particle 4,*': '4',
  },
  'ch04.barcode': {
    '1 Hydrogen': '1',
    '2 Helium': '2',
    '3 Sodium': '3',
    '4 Calcium': '4',
    Check: 'Enter',
  },
};

/** Games not checked, each with the reason. */
const EXEMPT: Readonly<Record<string, string>> = {
  'ch01.game': 'arrow steering only; the scene has no on-screen button',
  'ch11.game': 'arrow steering only; the scene has no on-screen button',
  'ch02.kitchen': 'arrow keys move focus within the ingredient grid; buttons are cells, not keys',
  'ch08.fossils': 'arrow keys move focus within the layer list; buttons are cells, not keys',
  'ch06.game': 'Space taps the ring; the scene has no on-screen tap button',
};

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

interface Node {
  textContent: string;
  attrs: Record<string, string>;
}

describe('buttons that bind a key name it in aria-keyshortcuts', () => {
  it('every game is on exactly one list, and neither list has a stale id', () => {
    const ids = Object.keys(MINIGAME_SCENES);
    for (const id of ids) {
      const n = Number(id in CHECKED) + Number(id in EXEMPT);
      expect(n, `${id} must be in CHECKED or EXEMPT (exactly one)`).toBe(1);
    }
    for (const id of [...Object.keys(CHECKED), ...Object.keys(EXEMPT)])
      expect(ids, `${id} is not a mini-game id`).toContain(id);
    for (const reason of Object.values(EXEMPT)) expect(reason.length).toBeGreaterThan(10);
  });

  for (const [id, want] of Object.entries(CHECKED)) {
    it(`${id} names its keys, and again after shutdown then create`, async () => {
      const sceneKey = MINIGAME_SCENES[id];
      const load = sceneKey === undefined ? undefined : LAZY_SCENE_LOADERS[sceneKey];
      if (load === undefined) throw new Error(`no loader for ${id}`);
      const Scene = (await load()) as unknown as SceneClass;
      const h = createSceneHarness(Scene, { init: initFor(id), browserButtons: true });
      try {
        h.create();
        for (let round = 0; round < 3; round++) {
          const all = (document.body as unknown as { all(): Node[] }).all();
          for (const [label, keys] of Object.entries(want)) {
            // The visible number span is aria-hidden; the button is what names the key.
            const hits = all.filter(
              (n) =>
                n.attrs['aria-hidden'] !== 'true' &&
                (n.textContent === label ||
                  n.attrs['aria-label'] === label ||
                  // A trailing * is a prefix: the label ends with a shape that varies by seed.
                  (label.endsWith('*') && n.attrs['aria-label']?.startsWith(label.slice(0, -1)))),
            );
            expect(hits.length, `${id}: button "${label}" (round ${round})`).toBeGreaterThan(0);
            for (const b of hits)
              expect(b.attrs['aria-keyshortcuts'], `${id}: "${label}" (round ${round})`).toBe(keys);
          }
          h.shutdown();
          h.create();
        }
      } finally {
        h.shutdown();
        h.restore();
      }
    });
  }
});
