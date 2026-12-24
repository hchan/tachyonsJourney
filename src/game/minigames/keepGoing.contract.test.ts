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
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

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

/** The harness document has no querySelector: this one reports a modal dialog while `open`. */
function fakeDialog(): { open: boolean } {
  const dialog = { open: false };
  const d = doc() as unknown as { querySelector?: (s: string) => object | null };
  d.querySelector = (s) => (dialog.open && s === '[aria-modal="true"]' ? {} : null);
  return dialog;
}

/** Stands in for MutationObserver: `size` counts observers still watching, `mutate` calls them. */
function fakeMutationObserver(): { readonly size: number; mutate(): void } {
  const live = new Set<Fake>();
  class Fake {
    constructor(readonly callback: () => void) {}
    observe(): void {
      live.add(this);
    }
    disconnect(): void {
      live.delete(this);
    }
  }
  vi.stubGlobal('MutationObserver', Fake);
  return {
    get size() {
      return live.size;
    },
    mutate: () => {
      for (const o of [...live]) o.callback();
    },
  };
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

  it('ignores a press while a dialog is open over the won game (T-1865)', () => {
    won(Stub as unknown as SceneClass, 'stub', (h) => {
      const dialog = fakeDialog();
      dialog.open = true;
      now = WON_AT + GUARD;
      h.click(keepButton());
      h.press('Enter');
      h.press(' ');
      expect(h.results).toHaveLength(0);
      dialog.open = false;
      h.click(keepButton());
      expect(h.results).toHaveLength(1);
    });
  });

  it('leaves focus in the dialog when a mouse press on it is ignored (T-1878)', () => {
    won(Stub as unknown as SceneClass, 'stub', (h) => {
      const dialog = fakeDialog();
      // A mouse press as a browser does it: it focuses the button unless pointerdown is cancelled.
      const mousePress = (): void => {
        if (!send('pointerdown', { timeStamp: now })) keepButton()?.focus();
        send('click', { timeStamp: now, detail: 1 });
      };
      const inDialog = (
        globalThis as unknown as { document: { createElement(t: string): FakeNode } }
      ).document.createElement('button');
      doc().body.append(inDialog);
      inDialog.focus();
      dialog.open = true;
      // Early and late alike: a press behind a dialog is never one for the game.
      for (const at of [WON_AT + 100, WON_AT + GUARD]) {
        now = at;
        mousePress();
        expect(doc().activeElement).toBe(inDialog);
      }
      expect(h.results).toHaveLength(0);
      // No dialog: the press is left to the browser, and counts.
      dialog.open = false;
      expect(send('pointerdown', { timeStamp: now })).toBe(false);
      mousePress();
      expect(doc().activeElement).toBe(keepButton());
      expect(h.results).toHaveLength(1);
      inDialog.remove();
    });
  });

  it('takes focus once the dialog that covered the win closes, over two restarts (T-1865)', () => {
    const watching = fakeMutationObserver();
    const h = createSceneHarness(Stub as unknown as new () => Driven, {
      init: initFor('stub'),
      holdWin: true,
    });
    try {
      const dialog = fakeDialog();
      const outside = (): FakeNode => {
        const node = (
          globalThis as unknown as { document: { createElement(t: string): FakeNode } }
        ).document.createElement('button');
        doc().body.append(node);
        node.focus();
        return node;
      };
      const winBehindDialog = (): FakeNode => {
        h.create();
        dialog.open = true;
        now = WON_AT;
        const inDialog = outside();
        h.scene.win();
        expect(doc().activeElement).toBe(inDialog);
        return inDialog;
      };
      for (const run of ['first', 'restart 1', 'restart 2']) {
        const inDialog = winBehindDialog();
        expect(watching.size, run).toBe(1);
        // Other changes while the dialog stays open move nothing.
        watching.mutate();
        expect(doc().activeElement, run).toBe(inDialog);
        // It closes, long after the win, and hands focus back to its opener.
        now = WON_AT + GUARD * 10;
        dialog.open = false;
        const opener = outside();
        watching.mutate();
        expect(doc().activeElement, run).toBe(keepButton());
        expect(watching.size, run).toBe(0);
        // Only once: focus moved away afterwards stays away.
        opener.focus();
        watching.mutate();
        expect(doc().activeElement, run).toBe(opener);
        // A second Enter right after closing the dialog must not skip the win just shown.
        keepButton()?.focus();
        h.press('Enter');
        expect(h.results, run).toHaveLength(0);
        now += GUARD;
        h.press('Enter');
        expect(h.results.splice(0), run).toHaveLength(1);
        h.shutdown();
        inDialog.remove();
        opener.remove();
      }
      // Leaving (or restarting in place) with the dialog still open removes the watcher.
      for (const leave of ['quit', 'quit', 're-init', 're-init']) {
        const inDialog = winBehindDialog();
        expect(watching.size, leave).toBe(1);
        if (leave === 'quit') h.shutdown();
        else h.reinit();
        expect(watching.size, leave).toBe(0);
        inDialog.remove();
        dialog.open = false;
      }
      h.shutdown();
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
