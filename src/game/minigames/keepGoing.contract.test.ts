import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';
import type { FakeNode, SceneHarness } from './testing/sceneHarness';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
// winSparkle has its own tests, and the harness has no textures.
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('./testing/sceneHarness');
const { MiniGameScene } = await import('./MiniGameScene');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { LAZY_SCENE_LOADERS } = await import('../scenes/lazyScenes');

/**
 * Cross-game contract for a won mini-game: the win is held, the game stays on screen, and only a
 * "Keep going" press that starts at least 800 ms after the win reports it, once.
 */

type SceneClass = new () => object;
interface Driven {
  win(): void;
  missed(): void;
  keepGoing?(): void;
  readonly isFinished: boolean;
}

const WON_AT = 1000;
const GUARD = 800;
/** The test clock: `performance.now()`, which is also the clock of a real event's timeStamp. */
let now = WON_AT;

beforeEach(() => {
  now = WON_AT;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
});
afterEach(() => vi.restoreAllMocks());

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

const doc = (): { body: FakeNode; activeElement: FakeNode | undefined } =>
  (
    globalThis as unknown as {
      document: { body: FakeNode; activeElement: FakeNode | undefined };
    }
  ).document;
const all = (): FakeNode[] => doc().body.all();
const keepButton = (): FakeNode | undefined =>
  all().find((n) => n.tag === 'button' && n.attrs['data-keep-going'] !== undefined);
const politeLines = (): FakeNode[] => all().filter((n) => n.attrs['aria-live'] === 'polite');

/** Runs one kind of listener on the button with a hand-made event; true if it was prevented. */
function send(type: string, fields: Record<string, unknown> = {}): boolean {
  let prevented = false;
  const event = {
    repeat: false,
    ...fields,
    preventDefault: () => (prevented = true),
    stopPropagation: () => {},
  };
  const node = keepButton();
  if (!node) throw new Error('no Keep going button');
  for (const fn of node.listeners[type] ?? []) fn(event);
  return prevented;
}

class Stub extends MiniGameScene {
  protected build(): void {}
  protected resetAttempt(): void {}
}

async function load(key: keyof typeof LAZY_SCENE_LOADERS): Promise<SceneClass> {
  const loader = LAZY_SCENE_LOADERS[key];
  if (loader === undefined) throw new Error(`no loader for ${key}`);
  return (await loader()) as unknown as SceneClass;
}

/** Creates the scene, wins at WON_AT and hands the harness to `run`; `holdWin` is always on. */
function won(Scene: SceneClass, id: string, run: (h: SceneHarness<Driven>) => void): void {
  const h = createSceneHarness(Scene as unknown as new () => Driven, {
    init: initFor(id),
    holdWin: true,
  });
  try {
    h.create();
    now = WON_AT;
    h.scene.win();
    run(h);
    h.shutdown();
  } finally {
    h.restore();
  }
}

describe('a won mini-game waits for Keep going', () => {
  const entries = Object.entries(MINIGAME_SCENES);
  it('maps something to check', () => expect(entries.length).toBeGreaterThan(0));

  for (const [id, key] of entries) {
    it(`${id} (${key}) holds the win until a proper press, then reports it once`, async () => {
      won(await load(key), id, (h) => {
        expect(h.results).toHaveLength(0);
        expect(h.finishEvents).toHaveLength(0);
        expect(h.cues).toEqual(['success']);
        expect(h.scene.isFinished).toBe(true);
        const hint = all().find((n) => n.attrs['data-hint-button'] !== undefined);
        expect(hint?.hidden).toBe(true);
        const button = keepButton();
        expect(button?.textContent).toBe('Keep going');
        expect(button?.hidden).toBe(false);
        expect(doc().activeElement).toBe(button);
        expect(politeLines()).toHaveLength(1);
        const described = button?.attrs['aria-describedby'];
        expect(described).toBeTruthy();
        expect(politeLines()[0]?.attrs['id']).toBe(described);

        now = WON_AT + GUARD;
        h.press('Enter');
        expect(h.results.map((r) => r.outcome)).toEqual(['won']);
        h.press('Enter');
        h.click(keepButton());
        h.scene.keepGoing?.();
        expect(h.results).toHaveLength(1);
        expect(h.finishEvents).toHaveLength(1);
        expect(h.cues).toEqual(['success']);
      });
    });

    it(`${id} (${key}) ignores a winning key that is held or mashed`, async () => {
      won(await load(key), id, (h) => {
        for (const key of ['Enter', ' ']) {
          // Held from play: only auto-repeats reach the button, then the keyup.
          now = WON_AT + 100;
          for (let i = 0; i < 30; i++) send('keydown', { key, repeat: true });
          now = WON_AT + GUARD * 4;
          expect(send('keydown', { key, repeat: true }), `late repeat of "${key}"`).toBe(true);
          // Mashed straight after the win.
          now = WON_AT + 100;
          for (let i = 0; i < 5; i++) h.press(key, 3);
          now = WON_AT + GUARD - 1;
          h.press(key);
          expect(h.results, `"${key}"`).toHaveLength(0);
        }
        // Enter again, late and held: one result from the first keydown, none from its repeats.
        now = WON_AT + GUARD;
        h.press('Enter', 10);
        expect(h.results).toHaveLength(1);
      });
    });

    it(`${id} (${key}) never moves on by itself`, async () => {
      won(await load(key), id, (h) => {
        for (let i = 0; i < 20; i++) {
          now += 60_000;
          h.update(60_000);
          h.fireAllTimers();
        }
        expect(h.results).toHaveLength(0);
      });
    });
  }

  it('a Space keyup counts only after a good keydown on the button', () => {
    won(Stub as unknown as SceneClass, 'stub', (h) => {
      // Keydown before the win or on another element: the button only ever sees the keyup.
      now = WON_AT + GUARD * 2;
      expect(send('keyup', { key: ' ' })).toBe(true);
      // Keydown too soon, keyup late.
      now = WON_AT + 100;
      expect(send('keydown', { key: ' ' })).toBe(true);
      now = WON_AT + GUARD * 2;
      expect(send('keyup', { key: ' ' })).toBe(true);
      // Keydown on the button, then focus leaves before the keyup.
      send('keydown', { key: ' ' });
      send('blur');
      expect(send('keyup', { key: ' ' })).toBe(true);
      expect(h.results).toHaveLength(0);
      // A good press, held long enough to repeat, is left to click.
      expect(send('keydown', { key: ' ' })).toBe(false);
      send('keydown', { key: ' ', repeat: true });
      expect(send('keyup', { key: ' ' })).toBe(false);
      h.press(' ');
      expect(h.results).toHaveLength(1);
    });
  });

  it('counts a click only if its press started late enough, by the event times', () => {
    won(Stub as unknown as SceneClass, 'stub', (h) => {
      // Too soon by the click's own time, whatever the clock says now.
      now = WON_AT + GUARD * 5;
      send('click', { timeStamp: WON_AT + GUARD - 1, detail: 0 });
      // Pointer down too soon, released late.
      send('pointerdown', { timeStamp: WON_AT + 100 });
      send('click', { timeStamp: WON_AT + GUARD * 2, detail: 1 });
      // Assistive technology: a click with no press event, too soon.
      now = WON_AT + 100;
      h.click(keepButton());
      expect(h.results).toHaveLength(0);
      send('pointerdown', { timeStamp: WON_AT + GUARD });
      send('click', { timeStamp: WON_AT + GUARD + 50, detail: 1 });
      expect(h.results).toHaveLength(1);
    });
  });

  it('counts a click with no press event after the wait, even after an early pointer press', () => {
    won(Stub as unknown as SceneClass, 'stub', (h) => {
      // An early pointer press that never clicked (dragged off) must not block a later AT click.
      send('pointerdown', { timeStamp: WON_AT + 100 });
      now = WON_AT + GUARD;
      h.click(keepButton());
      expect(h.results).toHaveLength(1);
    });
  });

  it('does not take focus from an open dialog', () => {
    const h = createSceneHarness(Stub as unknown as new () => Driven, {
      init: initFor('stub'),
      holdWin: true,
    });
    try {
      h.create();
      const d = doc() as unknown as { querySelector?: (s: string) => object | null };
      d.querySelector = () => ({});
      const inDialog = (
        globalThis as unknown as { document: { createElement(t: string): FakeNode } }
      ).document.createElement('button');
      doc().body.append(inDialog);
      inDialog.focus();
      h.scene.win();
      expect(keepButton()).toBeDefined();
      expect(doc().activeElement).toBe(inDialog);
    } finally {
      h.restore();
    }
  });

  it('keeps focus when a retry wins at once and the game then focuses its own control', () => {
    class WinsOnRetry extends MiniGameScene {
      protected build(): void {}
      protected resetAttempt(): void {
        this.win();
        const own = document.createElement('button');
        this.mountOverlay(own);
        own.focus();
      }
    }
    const h = createSceneHarness(WinsOnRetry as unknown as new () => Driven, {
      init: initFor('stub'),
      holdWin: true,
    });
    try {
      h.create();
      h.scene.missed();
      h.click(h.panelButton('Try again'));
      expect(keepButton()).toBeDefined();
      expect(doc().activeElement).toBe(keepButton());
    } finally {
      h.restore();
    }
  });

  it('a second win() adds no second button and restarts no wait', () => {
    won(Stub as unknown as SceneClass, 'stub', (h) => {
      now = WON_AT + GUARD;
      h.scene.win();
      expect(all().filter((n) => n.attrs['data-keep-going'] !== undefined)).toHaveLength(1);
      h.press('Enter');
      expect(h.results).toHaveLength(1);
      expect(h.cues).toEqual(['success']);
    });
  });

  it('quit and re-init drop the held win and leave no node or listener, over two restarts', () => {
    const h = createSceneHarness(Stub as unknown as new () => Driven, {
      init: initFor('stub'),
      holdWin: true,
    });
    try {
      // Safe before init: the harness calls it on every results read.
      expect(() => h.scene.keepGoing?.()).not.toThrow();
      expect(h.scene.keepGoing).toBeDefined();
      for (const restart of ['quit', 'quit', 're-init', 're-init'] as const) {
        h.create();
        h.scene.keepGoing?.();
        h.scene.win();
        expect(keepButton(), restart).toBeDefined();
        if (restart === 'quit') h.shutdown();
        else h.reinit();
        h.scene.keepGoing?.();
        expect(h.results, restart).toHaveLength(0);
        expect(h.finishEvents, restart).toHaveLength(0);
        expect(keepButton(), restart).toBeUndefined();
        expect(h.liveDomNodes(), restart).toBe(0);
        expect(h.windowListeners(), restart).toBe(0);
        if (restart === 'quit') expect(h.sceneListeners()).toBe(0);
      }
      h.shutdown();
    } finally {
      h.restore();
    }
  });

  it('skip still reports at once, with no Keep going button', () => {
    const h = createSceneHarness(Stub as unknown as new () => Driven, {
      init: initFor('stub'),
      holdWin: true,
    });
    try {
      h.create();
      h.scene.missed();
      h.click(h.panelButton('Try again'));
      h.scene.missed();
      h.click(h.panelButton('Skip for now'));
      expect(h.results.map((r) => r.outcome)).toEqual(['skipped']);
      expect(keepButton()).toBeUndefined();
    } finally {
      h.restore();
    }
  });
});
