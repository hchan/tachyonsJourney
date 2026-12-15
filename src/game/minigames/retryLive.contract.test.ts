import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
// winSparkle has its own tests, and the harness has no textures.
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('./testing/sceneHarness');
const { MiniGameScene } = await import('./MiniGameScene');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { LAZY_SCENE_LOADERS } = await import('../scenes/lazyScenes');

/**
 * Retry-live contract for every scene in MINIGAME_SCENES: after a miss and Try again, input must
 * still work. A key that changes the screen in a fresh scene must change it again after the
 * retry, and a second miss must still show Skip. Nothing is focused when the key is pressed, so
 * the focused Hint button cannot stand in for the game.
 */

type SceneClass = new () => object;
interface Driven {
  missed(): void;
}
type Harness = ReturnType<typeof createSceneHarness>;

/** Every key any mini-game binds, as KeyboardEvent.key values. */
const KEYS = [
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Enter',
  ' ',
  'a',
  'd',
  'w',
  's',
  'h',
  'l',
  'm',
  'n',
  'e',
  'r',
  '1',
  '2',
  '3',
  '4',
];

/**
 * Games whose keys only act inside update() (held steering): no key press changes a fresh scene
 * until time passes, so the key half cannot be probed this way. Only the Try again and Skip half runs.
 * The list is exact: a game that gains a probeable key must leave it, so coverage never shrinks quietly.
 */
const NO_KEY_PROBE: ReadonlySet<string> = new Set([
  'ch01.spin',
  'ch01.game',
  'ch02.game',
  'ch05.game',
  'ch11.game',
]);

function initFor(id: string): MiniGameInit {
  const spec: MiniGameSpec = {
    id,
    family: 'tap-sync',
    mission: 'm',
    howToPlay: 'h',
    hint: 'Shared hint',
  };
  return {
    chapterId: 'ch02-lost-and-alone',
    spec,
    difficulty: 'normal',
    reducedMotion: false,
    seed: 1,
  } as MiniGameInit;
}

/** The scene's own primitive fields (numbers, strings, booleans, flat arrays of them): its game state. */
function fields(scene: object): string {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(scene)) {
    const flat = (x: unknown): boolean => ['number', 'string', 'boolean'].includes(typeof x);
    if (flat(v) || (Array.isArray(v) && v.every(flat))) out[k] = v;
    else if (v !== null && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) {
      const inner = Object.fromEntries(Object.entries(v).filter(([, x]) => flat(x)));
      if (Object.keys(inner).length > 0) out[k] = inner;
    }
  }
  return JSON.stringify(out);
}

/** What a key press may change: the DOM, the reports and the scene's own plain fields (a typed-cast probe). */
function state(h: Harness): string {
  return h.domSnapshot() + '\n#' + h.results.length + '\n' + fields(h.scene as object);
}

type Doc = { activeElement?: { focus(): void }; body: { all(): { focus(): void }[] } };
const doc = (): Doc => (globalThis as unknown as { document: Doc }).document;

/** A way to aim a key: nothing focused, or the control the game focused when it started (by tree index). */
type Aim = { focusIndex: number | undefined };

/** The tree index of the focused node, or undefined when nothing is focused. */
function focusedIndex(): number | undefined {
  const i = doc()
    .body.all()
    .indexOf(doc().activeElement as never);
  return i < 0 ? undefined : i;
}

/** Aims the key (blur or refocus the same tree slot), presses it; true when the state changed. */
function keyActs(h: Harness, key: string, aim: Aim): boolean {
  h.blur();
  if (aim.focusIndex !== undefined) doc().body.all()[aim.focusIndex]?.focus();
  const before = state(h);
  h.press(key);
  return state(h) !== before;
}

/** The first key and aim that change a fresh scene, or undefined (pointer-only or timed game). */
function findKey(Scene: SceneClass, id: string): { key: string; aim: Aim } | undefined {
  for (const withFocus of [false, true]) {
    for (const key of KEYS) {
      const h = createSceneHarness(Scene, { init: initFor(id) });
      try {
        h.create();
        const index = focusedIndex();
        if (withFocus && index === undefined) continue;
        const aim: Aim = { focusIndex: withFocus ? index : undefined };
        if (keyActs(h, key, aim)) return { key, aim };
      } finally {
        h.restore();
      }
    }
  }
  return undefined;
}

/** Returns every violation (empty = input is live after Try again). */
function retryViolations(Scene: SceneClass, id: string, key: string, aim: Aim): string[] {
  const bad: string[] = [];
  const h = createSceneHarness(Scene, { init: initFor(id) });
  try {
    h.create();
    const driven = h.scene as unknown as Driven;
    driven.missed();
    const retry = h.panelButton('Try again');
    if (retry === undefined) return ['no Try again button'];
    h.click(retry);
    if (!keyActs(h, key, aim)) bad.push(`key ${JSON.stringify(key)} does nothing after Try again`);
    if (h.results.length === 0) {
      // The press may have ended the game; only check Skip while it is still running.
      driven.missed();
      if (h.panelButton('Skip for now')?.hidden !== false) bad.push('no Skip after a second miss');
    }
    h.shutdown();
  } finally {
    h.restore();
  }
  return bad;
}

/** Deliberately broken: Try again leaves input off. */
class DeadAfterRetryStub extends MiniGameScene {
  private on = true;
  private count = 0;
  private label: HTMLElement | undefined;
  protected build(): void {
    this.label = this.mountOverlay(document.createElement('p'));
    this.label.textContent = 'count 0';
    this.input.keyboard?.on('keydown-SPACE', () => {
      if (!this.on) return;
      this.count += 1;
      if (this.label) this.label.textContent = `count ${this.count}`;
    });
  }
  protected resetAttempt(): void {
    this.on = false;
  }
}

/** Clean: Try again re-arms input. */
class LiveAfterRetryStub extends DeadAfterRetryStub {
  protected override resetAttempt(): void {
    (this as unknown as { on: boolean }).on = true;
  }
}

describe('input stays live after Try again', () => {
  it('the checker catches a scene that leaves input off after retry', () => {
    const Scene = DeadAfterRetryStub as unknown as SceneClass;
    expect(findKey(Scene, 'stub.dead')?.key).toBe(' ');
    expect(retryViolations(Scene, 'stub.dead', ' ', { focusIndex: undefined })).toEqual([
      'key " " does nothing after Try again',
    ]);
  });

  it('a scene that re-arms input passes', () => {
    const Scene = LiveAfterRetryStub as unknown as SceneClass;
    expect(retryViolations(Scene, 'stub.live', ' ', { focusIndex: undefined })).toEqual([]);
  });

  const entries = Object.entries(MINIGAME_SCENES);
  it('maps something to check', () => expect(entries.length).toBeGreaterThan(0));

  for (const [id, key] of entries) {
    it(`${id} (${key}) still takes input after Try again`, async () => {
      const load = LAZY_SCENE_LOADERS[key];
      if (load === undefined) throw new Error(`no loader for ${key}`);
      const Scene = (await load()) as unknown as SceneClass;
      const found = findKey(Scene, id);
      expect(found === undefined).toBe(NO_KEY_PROBE.has(id));
      if (found === undefined) {
        const h = createSceneHarness(Scene, { init: initFor(id) });
        try {
          h.create();
          (h.scene as unknown as Driven).missed();
          const retry = h.panelButton('Try again');
          if (retry === undefined) throw new Error('no Try again button');
          h.click(retry);
          (h.scene as unknown as Driven).missed();
          expect(h.panelButton('Skip for now')?.hidden).toBe(false);
          h.shutdown();
        } finally {
          h.restore();
        }
        return;
      }
      expect(retryViolations(Scene, id, found.key, found.aim)).toEqual([]);
    });
  }
});
