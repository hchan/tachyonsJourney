import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('./testing/sceneHarness');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { LAZY_SCENE_LOADERS } = await import('../scenes/lazyScenes');

/**
 * Replay-state contract for every scene in MINIGAME_SCENES. Phaser reuses the scene object across
 * starts, and an input still held at shutdown sends no key-up or pointer-up. So: press every bound
 * key (keydown only) and put a pointer down, shut down without releasing, start again, step 500 ms
 * with no input. The screen and the scene's plain fields must match a control run that releases
 * every key and the pointer before shutdown, so one-shot effects of the presses (a round counter)
 * cancel out and only held state is left.
 * T-1718 fixed Dodge; this keeps the other games honest.
 */

type SceneClass = new () => object;
type Fn = (e: object) => void;
type Emitter = { emit(e: string, ...a: unknown[]): void };
type Inner = { input: Emitter & { keyboard: Emitter } };

/** Phaser key names every mini-game binds (see retryLive.contract.test.ts KEYS). */
const PHASER_KEYS: ReadonlyArray<readonly [string, string]> = [
  ['UP', 'ArrowUp'],
  ['DOWN', 'ArrowDown'],
  ['LEFT', 'ArrowLeft'],
  ['RIGHT', 'ArrowRight'],
  ['ENTER', 'Enter'],
  ['SPACE', ' '],
  ...['A', 'D', 'W', 'S', 'H', 'L', 'M', 'N', 'E', 'R'].map((k) => [k, k.toLowerCase()] as const),
  ['ONE', '1'],
  ['TWO', '2'],
  ['THREE', '3'],
  ['FOUR', '4'],
];

/**
 * Games that keep held input across a restart today. Do NOT fix them in this ticket: each entry
 * needs a comment and a followup ticket, and must still fail (the second test enforces it).
 */
const KNOWN: ReadonlySet<string> = new Set<string>([]);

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

/** The scene's own plain fields (numbers, strings, booleans, flat arrays), one level deep. */
function fields(scene: object): string {
  const flat = (x: unknown): boolean => ['number', 'string', 'boolean'].includes(typeof x);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(scene)) {
    if (flat(v) || (Array.isArray(v) && v.every(flat))) out[k] = v;
    else if (v !== null && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) {
      const inner = Object.fromEntries(Object.entries(v).filter(([, x]) => flat(x)));
      if (Object.keys(inner).length > 0) out[k] = inner;
    }
  }
  return JSON.stringify(out);
}

let live: { restore(): void } | undefined;
afterEach(() => {
  live?.restore();
  live = undefined;
});

/** Screen plus plain fields after a restart and 500 ms; `release` lets go of every input before shutdown. */
function signature(Scene: SceneClass, id: string, release: boolean): string {
  const h = createSceneHarness(Scene, { init: initFor(id) });
  const winDown: Fn[] = [];
  const winUp: Fn[] = [];
  const win = globalThis.window as unknown as {
    addEventListener(t: string, f: Fn): void;
  };
  const addWin = win.addEventListener.bind(win);
  win.addEventListener = (t, f) => {
    if (t === 'keydown') winDown.push(f);
    if (t === 'keyup') winUp.push(f);
    addWin(t, f);
  };
  live = {
    restore() {
      win.addEventListener = addWin;
      h.restore();
    },
  };
  h.create();
  {
    const s = h.scene as unknown as Inner;
    for (const [name, key] of PHASER_KEYS) {
      const ev = {
        key,
        repeat: false,
        target: undefined,
        preventDefault() {},
        stopPropagation() {},
      };
      s.input.keyboard.emit(`keydown-${name}`, ev);
      for (const fn of [...winDown]) fn(ev);
    }
    s.input.emit('pointerdown', { worldX: 600, worldY: 40, x: 600, y: 40 });
    if (release) {
      for (const [name, key] of PHASER_KEYS) {
        const ev = {
          key,
          repeat: false,
          target: undefined,
          preventDefault() {},
          stopPropagation() {},
        };
        s.input.keyboard.emit(`keyup-${name}`, ev);
        for (const fn of [...winUp]) fn(ev);
      }
      s.input.emit('pointerup', { worldX: 600, worldY: 40, x: 600, y: 40 });
    }
    h.shutdown();
    winDown.length = 0;
    winUp.length = 0;
    h.create();
  }
  for (let i = 0; i < 10; i += 1) h.update(50);
  const out = h.domSnapshot() + '\n' + fields(h.scene as object);
  h.shutdown();
  live.restore();
  live = undefined;
  return out;
}

const entries = Object.entries(MINIGAME_SCENES);

async function sceneFor(id: string): Promise<SceneClass> {
  const key = MINIGAME_SCENES[id];
  const load = key === undefined ? undefined : LAZY_SCENE_LOADERS[key];
  if (load === undefined) throw new Error(`no loader for ${id}`);
  return (await load()) as unknown as SceneClass;
}

describe('a replay starts with clean input', () => {
  it.each(entries)('%s', async (id) => {
    const Scene = await sceneFor(id);
    const control = signature(Scene, id, true);
    const replay = signature(Scene, id, false);
    if (KNOWN.has(id)) expect(replay).not.toBe(control);
    else expect(replay).toBe(control);
  });

  it('KNOWN names only mapped games', () => {
    for (const id of KNOWN) expect(MINIGAME_SCENES[id]).toBeDefined();
  });
});
