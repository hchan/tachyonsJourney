import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
// winSparkle has its own tests, and the harness has no textures.
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('./testing/sceneHarness');
const { MiniGameScene } = await import('./MiniGameScene');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { SceneKey } = await import('../scenes/keys');
const { linkedSpin } = await import('../../core/spinPair');
const { ELEMENT_IDS } = await import('../../core/spectralLines');
const { fuse, areNeighbours, GRID } = await import('../../core/fusionChain');
const { FOSSILS } = await import('../../core/fossilLayers');
const { leaderPos } = await import('../../core/dodge');
const { platformAt } = await import('../../core/platformer');
type Platform = import('../../core/platformer').Platform;

/**
 * Keyboard-only win contract (T-1343) for every scene in MINIGAME_SCENES. Each scene has a row
 * with a key script, and the script must make the game report `won` using key events alone: no
 * pointer event, no click on a node. (A key on a focused button is the browser's own click, which
 * the harness `press` copies, so it counts as a key.) Timed games get time steps between keys.
 *
 * The skip button is a safety net, not a win: a game that cannot be won by keyboard is exempt with
 * a reason and a ticket id, and a fix follow-up is filed. No scene is exempt today.
 *
 * The script is a bot that reads the scene's own state through a typed cast (the answer, the
 * focus) and the pure core rules, never the pointer. Held keys (steering) use `hold` and
 * `release`, because the harness `press` is a keydown then a keyup at once.
 */

type Any = Record<string, unknown>;
type SceneClass = new () => object;
type Harness = ReturnType<typeof createSceneHarness>;
type Listener = (e: unknown) => void;

interface FakeEl {
  focus(): void;
  all(): FakeEl[];
  attrs: Record<string, string>;
  children: FakeEl[];
}
type Doc = { activeElement?: FakeEl; body: FakeEl };
const doc = (): Doc => (globalThis as unknown as { document: Doc }).document;

interface Ctx {
  h: Harness;
  scene: Any;
  press(key: string): void;
  hold(key: string): void;
  release(key: string): void;
  /** Advances the scene clock by `ms`, in frames of at most `frame` ms. */
  run(ms: number, frame?: number, each?: () => void): void;
  /** Runs every recorded timer once, in creation order, repeating while new ones appear. */
  settleTimers(): void;
  /** Runs the onComplete of every live tween. */
  settleTweens(): void;
}

const PHASER_NAMES: Record<string, string> = {
  Enter: 'ENTER',
  ' ': 'SPACE',
  ArrowUp: 'UP',
  ArrowDown: 'DOWN',
  ArrowLeft: 'LEFT',
  ArrowRight: 'RIGHT',
};
const DIGITS = ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR'];
const phaserName = (key: string): string =>
  PHASER_NAMES[key] ?? DIGITS[Number(key)] ?? key.toUpperCase();

function makeCtx(Scene: SceneClass, init: MiniGameInit): { c: Ctx; h: Harness } {
  const h = createSceneHarness(Scene, { init });
  // Capture the scene's window key listeners (Zone binds there), for hold and release.
  const win = (
    globalThis as unknown as { window: { addEventListener(t: string, f: Listener): void } }
  ).window;
  const seen: Record<string, Listener[]> = { keydown: [], keyup: [] };
  const orig = win.addEventListener.bind(win);
  win.addEventListener = (t: string, f: Listener): void => {
    orig(t, f);
    (seen[t] ??= []).push(f);
  };
  const scene = h.scene as unknown as Any;
  const kb = (): { emit(ev: string, e: unknown): void } =>
    (scene.input as { keyboard: { emit(ev: string, e: unknown): void } }).keyboard;
  const send = (type: 'keydown' | 'keyup', key: string): void => {
    const e = {
      type,
      key,
      repeat: false,
      target: doc().activeElement ?? doc().body,
      preventDefault() {},
      stopPropagation() {},
    };
    for (const f of [...(seen[type] ?? [])]) f(e);
    kb().emit(`${type}-${phaserName(key)}`, e);
  };
  const c: Ctx = {
    h,
    scene,
    press: (key) => h.press(key),
    hold: (key) => send('keydown', key),
    release: (key) => send('keyup', key),
    run(ms, frame = 16, each) {
      for (let left = ms; left > 0; left -= frame) {
        h.update(Math.min(frame, left));
        each?.();
        if (h.results.length > 0) return;
      }
    },
    settleTimers() {
      for (let i = 0; i < 20; i++) {
        const before = h.timers.filter((t) => !t.removed).length;
        if (before === 0) return;
        h.fireAllTimers();
      }
    },
    settleTweens() {
      for (const t of h.tweens) {
        if (t.removed) continue;
        t.removed = true;
        (t.config as { onComplete?: () => void }).onComplete?.();
      }
    },
  };
  return { c, h };
}

function initFor(id: string, over: Partial<MiniGameInit> = {}): MiniGameInit {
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
    seed: 3,
    ...over,
  } as MiniGameInit;
}

/** Focus a node and press Enter on it (Tab then Enter for a button). */
function enterOn(c: Ctx, node: FakeEl | undefined): void {
  expect(node, 'a control to focus').toBeDefined();
  node?.focus();
  c.press('Enter');
}

const allNodes = (): FakeEl[] => doc().body.all();

interface Case {
  /** A representative MINIGAME_SCENES id (read as text by contractIds.test.ts). */
  miniGameId: string;
  init?: Partial<MiniGameInit>;
  script(c: Ctx): void;
}
interface Row {
  load: () => Promise<SceneClass>;
  cases?: Case[];
  /** Present: the row is exempt and runs no check. Say why, and name the ticket for a real gap. */
  exempt?: string;
}

const priv = <T>(c: Ctx): T => c.scene as unknown as T;

const ROWS: Readonly<Record<string, Row>> = {
  [SceneKey.Barcode]: {
    load: async () => (await import('./barcode/StarBarcodeGame')).StarBarcodeGame,
    cases: [
      {
        miniGameId: 'ch04.barcode',
        script: (c) => {
          for (let round = 0; round < 4 && c.h.results.length === 0; round++) {
            for (const e of priv<{ round: { elements: string[] } }>(c).round.elements)
              c.press(String(ELEMENT_IDS.indexOf(e as never) + 1));
            c.h.blur();
            c.press('Enter');
          }
        },
      },
    ],
  },
  [SceneKey.ColourPick]: {
    load: async () => (await import('./colourpick/ColourPickGame')).ColourPickGame,
    cases: [
      {
        miniGameId: 'ch04.game',
        script: (c) => {
          for (let round = 0; round < 3 && c.h.results.length === 0; round++) {
            const s = priv<{ round: { candidates: { shape: string }[] } }>(c);
            const idx = s.round.candidates.findIndex((p) => p.shape === 'star');
            const grid = allNodes().find((n) => n.attrs['aria-label'] === 'Particles');
            enterOn(c, grid?.children[idx]);
          }
        },
      },
    ],
  },
  [SceneKey.Dodge]: {
    load: async () => (await import('./dodge/DodgeGame')).DodgeGame,
    cases: [
      {
        miniGameId: 'ch01.game',
        script: (c) => dodgeFollow(c),
      },
      {
        miniGameId: 'ch11.game',
        script: (c) => dodgeFollow(c),
      },
    ],
  },
  [SceneKey.Fossils]: {
    load: async () => (await import('./fossils/FossilLayersGame')).FossilLayersGame,
    cases: [
      {
        miniGameId: 'ch08.fossils',
        script: (c) => {
          const s = priv<{
            deck: { id: string }[];
            cards: Map<string, FakeEl>;
            layerBtns: FakeEl[];
          }>(c);
          const n = s.deck.length;
          const answer = s.deck
            .map((f) => FOSSILS.find((x) => x.id === f.id)!)
            .sort((a, b) => b.mya - a.mya)
            .map((f) => f.id);
          // Arrow keys move focus within the cards (or the layers once a card is picked).
          const reach = (target: FakeEl | undefined): void => {
            for (let i = 0; i < 12 && doc().activeElement !== target; i++) c.press('ArrowRight');
            expect(doc().activeElement, 'arrows reach the control').toBe(target);
          };
          for (let slot = 0; slot < n; slot++) {
            const id = answer[slot]!;
            reach(s.cards.get(id));
            c.press('Enter');
            reach(s.layerBtns[n - 1 - slot]);
            c.press('Enter');
          }
          c.settleTimers();
          c.settleTweens();
        },
      },
    ],
  },
  [SceneKey.Force]: {
    load: async () => (await import('./force/ForceGame')).ForceGame,
    cases: [
      {
        miniGameId: 'ch09.force',
        script: (c) => {
          const dirs = ['up', 'down', 'left', 'right', 'into', 'out'];
          const s = priv<{ questions: { answer: string }[] }>(c);
          // The right push for each question, by its number key (1 to 6).
          for (const q of s.questions) {
            c.press(String(dirs.indexOf(q.answer) + 1));
            // A press during the wobble is not judged, so each wobble ends before the next key.
            c.settleTweens();
          }
        },
      },
    ],
  },
  [SceneKey.Fusion]: {
    load: async () => (await import('./fusion/FusionGame')).FusionGame,
    cases: [
      {
        miniGameId: 'ch02.game',
        script: (c) => {
          for (let i = 0; i < 4 && c.h.results.length === 0; i++) {
            c.press('h');
            c.h.update(500);
            c.press('l');
            c.settleTimers();
          }
        },
      },
    ],
  },
  [SceneKey.Kitchen]: {
    load: async () => (await import('./kitchen/StarKitchenGame')).StarKitchenGame,
    cases: [
      {
        miniGameId: 'ch02.kitchen',
        script: (c) => {
          const s = priv<{
            state: { tiles: never[]; status: string };
            focusAt: number;
            cells: FakeEl[];
          }>(c);
          /** Arrow keys from the focused tile to tile `i`, then Enter picks it. */
          const pickTile = (i: number): void => {
            while (s.focusAt % GRID < i % GRID) c.press('ArrowRight');
            while (s.focusAt % GRID > i % GRID) c.press('ArrowLeft');
            while (Math.floor(s.focusAt / GRID) < Math.floor(i / GRID)) c.press('ArrowDown');
            while (Math.floor(s.focusAt / GRID) > Math.floor(i / GRID)) c.press('ArrowUp');
            expect(doc().activeElement).toBe(s.cells[i]);
            c.press('Enter');
          };
          for (let guard = 0; guard < 60 && c.h.results.length === 0; guard++) {
            let done = false;
            for (let a = 0; a < GRID * GRID && !done; a++)
              for (let b = 0; b < GRID * GRID && !done; b++) {
                if (a === b || !areNeighbours(a, b)) continue;
                if (!fuse(s.state as never, a, b).ok) continue;
                pickTile(a);
                pickTile(b);
                c.settleTweens();
                done = true;
              }
            if (!done) break;
          }
        },
      },
    ],
  },
  [SceneKey.Platformer]: {
    load: async () => (await import('./platformer/PlatformerGame')).PlatformerGame,
    cases: [
      { miniGameId: 'ch03.game', script: (c) => platformerBot(c) },
      { miniGameId: 'ch08.game', script: (c) => platformerBot(c) },
    ],
  },
  [SceneKey.Ratio]: {
    load: async () => (await import('./ratio/RatioMixerGame')).RatioMixerGame,
    cases: [
      {
        miniGameId: 'ch09.game',
        script: (c) => {
          c.h.blur();
          for (const [m, e] of [
            [2, 5],
            [4, 10],
          ] as const) {
            for (let i = 0; i < m; i++) c.press('m');
            for (let i = 0; i < e; i++) c.press('e');
            c.press('Enter');
          }
        },
      },
    ],
  },
  [SceneKey.Redshift]: {
    load: async () => (await import('./redshift/RedshiftGame')).RedshiftGame,
    cases: [
      {
        miniGameId: 'ch10.game',
        script: (c) => {
          const s = priv<{ order: { distanceMpc: number }[] }>(c);
          const cards = (): FakeEl[] =>
            allNodes().filter((n) => n.attrs['data-card'] !== undefined);
          const dists = (): number[] => s.order.map((g) => g.distanceMpc);
          for (let round = 0; round < 2; round++) {
            for (let pass = 0; pass < 8; pass++)
              for (let i = 1; i < s.order.length; i++)
                if (dists()[i]! < dists()[i - 1]!) {
                  enterOn(c, cards()[i]);
                  c.press('ArrowLeft');
                }
            c.h.blur();
            c.press('Enter');
          }
        },
      },
    ],
  },
  [SceneKey.Spin]: {
    load: async () => (await import('./spinpair/SpinPairGame')).SpinPairGame,
    cases: [
      {
        miniGameId: 'ch01.spin',
        script: (c) => {
          const s = priv<{
            state: { phase: string; sequence: string[]; rule: string };
          }>(c);
          let fired = 0;
          const play = (): void => {
            while (fired < c.h.timers.length && s.state.phase !== 'input') {
              const t = c.h.timers[fired++]!;
              if (!t.removed) ((t.config as unknown[])[1] as () => void)();
            }
          };
          for (let round = 0; round < 3 && c.h.results.length === 0; round++) {
            play();
            c.h.blur();
            const seq = [...s.state.sequence];
            for (const spin of seq) {
              const want = linkedSpin(spin as never, s.state.rule as never) as string;
              c.press(`Arrow${want[0]!.toUpperCase()}${want.slice(1)}`);
            }
          }
        },
      },
    ],
  },
  [SceneKey.StringPath]: {
    load: async () => (await import('./string/StringGame')).StringGame,
    cases: [
      {
        miniGameId: 'ch12.game',
        script: (c) => {
          c.h.blur();
          for (let i = 0; i < 3; i++) c.press(' ');
          c.run(60_000, 100);
        },
      },
    ],
  },
  [SceneKey.Timing]: {
    load: async () => (await import('./timing/TimingRingGame')).TimingRingGame,
    cases: [
      {
        miniGameId: 'ch06.game',
        script: (c) => {
          c.h.blur();
          // Tachyon is at its far point 1500 ms into each 3000 ms orbit.
          c.run(1500, 100);
          c.press(' ');
          c.run(3000, 100);
          c.press(' ');
          c.run(3000, 100);
          c.press(' ');
        },
      },
    ],
  },
  [SceneKey.Zone]: {
    load: async () => (await import('./zone/ZoneBandGame')).ZoneBandGame,
    cases: [
      {
        miniGameId: 'ch05.game',
        script: (c) => {
          const s = priv<{ zone: { position: number } }>(c);
          let held = false;
          c.run(30_000, 50, () => {
            // Steer back toward the middle of the band while the planet drifts away.
            const wantLeft = s.zone.position >= 0.5;
            if (wantLeft && !held) c.hold('ArrowLeft');
            if (!wantLeft && held) c.release('ArrowLeft');
            held = wantLeft;
          });
        },
      },
      {
        miniGameId: 'ch07.game',
        script: (c) => {
          c.h.blur();
          for (let i = 0; i < 5; i++) c.press('ArrowUp'); // strength 5 to 10 tenths
          c.press('Enter');
          c.run(20_000, 50);
        },
      },
    ],
  },
};

/** Dodge: hold the arrows that close on the leader. */
function dodgeFollow(c: Ctx): void {
  const s = priv<{ player: { x: number; y: number }; elapsed: number }>(c);
  const held = new Set<string>();
  const set = (key: string, on: boolean): void => {
    if (on && !held.has(key)) {
      c.hold(key);
      held.add(key);
    } else if (!on && held.has(key)) {
      c.release(key);
      held.delete(key);
    }
  };
  c.run(120_000, 16, () => {
    const l = leaderPos(s.elapsed, false);
    set('ArrowUp', s.player.y > l.y + 20);
    set('ArrowDown', s.player.y < l.y - 20);
    set('ArrowLeft', s.player.x > l.x + 20);
    set('ArrowRight', s.player.x < l.x - 20);
  });
  for (const k of [...held]) set(k, false);
}

/** Platformer: walk (held) and jump (Space) from ledge to ledge toward the goal. */
function platformerBot(c: Ctx): void {
  const s = priv<{
    level: { platforms: Platform[]; goal: number };
    player: { x: number; y: number; grounded: boolean; platform: number; time: number };
  }>(c);
  let dir = 0;
  const walk = (d: number): void => {
    if (d === dir) return;
    if (dir !== 0) c.release(dir > 0 ? 'ArrowRight' : 'ArrowLeft');
    if (d !== 0) c.hold(d > 0 ? 'ArrowRight' : 'ArrowLeft');
    dir = d;
  };
  let cur = 0;
  c.run(180_000, 16, () => {
    const p = s.player;
    const plats = s.level.platforms;
    if (p.grounded && p.platform >= 0) cur = p.platform;
    const next = Math.min(plats.length - 1, cur + 1);
    const target = plats[next]!;
    // Aim where the target will be a moment from now, so a moving ledge is met, not chased.
    const t = platformAt(target, p.time + (p.grounded ? 0.4 : 0.2));
    const here = platformAt(plats[cur]!, p.time);
    const aim = t.x + target.width / 2;
    const d = Math.abs(aim - p.x) < 10 ? 0 : Math.sign(aim - p.x);
    walk(d);
    if (!p.grounded) return;
    const edge = d > 0 ? here.x + plats[cur]!.width : here.x;
    const atEdge = Math.abs(edge - p.x) < 20;
    const under = t.y > here.y + 5 && Math.abs(aim - p.x) < target.width / 2 - 15;
    if (atEdge || under) c.press(' ');
  });
  walk(0);
}

/** A scene that wins only on a pointer event. */
class PointerOnlyStub extends MiniGameScene {
  protected build(): void {
    this.input.on('pointerdown', () => this.win());
  }
  protected resetAttempt(): void {}
}

/** A scene that wins on one key press. */
class KeyStub extends MiniGameScene {
  protected build(): void {
    this.input.keyboard?.on('keydown-ENTER', () => this.win());
  }
  protected resetAttempt(): void {}
}

function play(
  Scene: SceneClass,
  id: string,
  script: (c: Ctx) => void,
  over?: Partial<MiniGameInit>,
): { outcomes: string[] } {
  const { c, h } = makeCtx(Scene, initFor(id, over));
  try {
    h.create();
    script(c);
    return { outcomes: h.results.map((r) => r.outcome) };
  } finally {
    h.restore();
  }
}

const pressEverything: (c: Ctx) => void = (c) => {
  for (const k of [
    'Enter',
    ' ',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'h',
    'l',
    '1',
    'm',
    'e',
  ])
    c.press(k);
  c.run(500);
};

describe('every mini-game can be won with the keyboard alone', () => {
  it('every MINIGAME_SCENES scene has a row', () => {
    const missing = [...new Set(Object.values(MINIGAME_SCENES))].filter(
      (s) => ROWS[s] === undefined,
    );
    expect(missing).toEqual([]);
  });

  it('every row has a key script or a reasoned exemption with a ticket id', () => {
    for (const [key, row] of Object.entries(ROWS)) {
      const scripted = (row.cases?.length ?? 0) > 0 && row.exempt === undefined;
      const exempt =
        row.cases === undefined && /T-\d{4}/.test(row.exempt ?? '') && row.exempt!.length > 30;
      expect(scripted || exempt, key).toBe(true);
    }
  });

  it('the checker rejects a pointer-only stub and accepts a key stub', () => {
    expect(
      play(PointerOnlyStub as unknown as SceneClass, 'stub.game', pressEverything).outcomes,
    ).toEqual([]);
    expect(play(KeyStub as unknown as SceneClass, 'stub.game', pressEverything).outcomes).toEqual([
      'won',
    ]);
  });

  for (const [key, row] of Object.entries(ROWS)) {
    if (row.exempt !== undefined || row.cases === undefined) {
      it.todo(`${key}: exempt, ${row.exempt}`);
      continue;
    }
    for (const kase of row.cases) {
      it(`${key} (${kase.miniGameId}): the key script wins`, async () => {
        const Scene = await row.load();
        const r = play(Scene, kase.miniGameId, kase.script, kase.init);
        expect(r.outcomes).toEqual(['won']);
      });
    }
  }
});
