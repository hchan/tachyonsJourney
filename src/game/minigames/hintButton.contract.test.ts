import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';
import type { FakeNode } from './testing/sceneHarness';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());

const { createSceneHarness } = await import('./testing/sceneHarness');
const { MiniGameScene } = await import('./MiniGameScene');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { LAZY_SCENE_LOADERS } = await import('../scenes/lazyScenes');

/**
 * Cross-game contract for the Hint button, driven by keyboard only (Enter on the focused button):
 * it is present, visible and named before any miss; Enter shows the hint and reports nothing; Enter
 * on it again, or on Close, hides the hint and puts focus back on Hint (proved by one more Enter
 * re-opening the hint); failedAttempts stays 0 throughout (checked through a later skip).
 */

type SceneClass = new () => object;

function initFor(id: string, reducedMotion: boolean): MiniGameInit {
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
    reducedMotion,
    seed: 1,
  } as MiniGameInit;
}

/** Snapshot line format `tag|hidden-flag|attrs|className|text` (sceneHarness domSnapshot). */
function hintShown(snapshot: string): boolean {
  return snapshot
    .split('\n')
    .some((l) => l.endsWith('|Shared hint') && l.split('|')[1] !== 'hidden');
}

/** Returns every contract violation found (empty = the scene keeps the contract). */
function violations(Scene: SceneClass, id: string, reducedMotion: boolean): string[] {
  const bad: string[] = [];
  const h = createSceneHarness(Scene, {
    init: initFor(id, reducedMotion),
    browserButtons: true,
  });
  try {
    h.create();
    const hintBtn = h.panelButton('Hint');
    if (hintBtn === undefined) return ['no Hint button'];
    if (hintBtn.hidden) bad.push('Hint button hidden before any miss');
    if (hintBtn.textContent.trim() === '') bad.push('Hint button has no name');
    if (hintShown(h.domSnapshot())) bad.push('hint shown before it was asked for');

    const open = (): void => {
      h.panelButton('Hint')?.focus();
      h.press('Enter');
    };
    const expectShown = (shown: boolean, what: string): void => {
      if (hintShown(h.domSnapshot()) !== shown) bad.push(what);
    };

    open();
    expectShown(true, 'Enter on Hint did not show the hint');
    if (h.results.length !== 0) bad.push('Hint reported a result');

    // Pressing Hint again hides it and leaves focus on Hint: another Enter re-opens it.
    h.press('Enter');
    expectShown(false, 'second Enter on Hint did not hide the hint');
    h.press('Enter');
    expectShown(true, 'focus left Hint after toggling it closed');
    if (h.panelButton('Hint')?.hidden) bad.push('Hint button hidden while the hint is open');

    // Close hides the hint and refocuses Hint: the next Enter (no explicit focus) re-opens it.
    const close = h.panelButton('Close') as FakeNode | undefined;
    if (close === undefined || close.hidden) bad.push('no Close button while the hint is open');
    else {
      close.focus();
      h.press('Enter');
      expectShown(false, 'Close did not hide the hint');
      h.press('Enter');
      expectShown(true, 'Close did not refocus Hint');
      h.press('Enter');
      expectShown(false, 'Hint did not close again');
    }
    if (h.results.length !== 0) bad.push('hint use reported a result');

    // failedAttempts stayed 0: two real misses are then needed before Skip, and it reports 2.
    const driven = h.scene as unknown as { missed(): void };
    driven.missed();
    if (h.panelButton('Skip for now')?.hidden !== true) bad.push('hint use counted as a miss');
    h.click(h.panelButton('Try again'));
    driven.missed();
    h.click(h.panelButton('Skip for now'));
    if (h.results[0]?.failedAttempts !== 2) bad.push('failedAttempts is not 2');
    h.shutdown();
  } finally {
    h.restore();
  }
  return bad;
}

/** Deliberately broken: the Hint button is removed. */
class NoButtonStub extends MiniGameScene {
  protected build(): void {
    for (const n of (
      globalThis as unknown as { document: { body: { all(): FakeNode[] } } }
    ).document.body.all())
      if (n.tag === 'button' && n.textContent === 'Hint') n.remove();
  }
  protected resetAttempt(): void {}
}

/**
 * Deliberately broken: only Close's refocus is wrong. Hint behaves normally; once the panel is
 * built (on the first Hint click) Close's click is wrapped to leave focus on Close.
 */
class NoRefocusStub extends MiniGameScene {
  protected build(): void {
    const all = (): FakeNode[] =>
      (globalThis as unknown as { document: { body: { all(): FakeNode[] } } }).document.body.all();
    const hint = all().find((n) => n.tag === 'button' && n.textContent === 'Hint');
    if (hint === undefined) return;
    const wrapped = new WeakSet<FakeNode>();
    const clicks = hint.listeners.click ?? [];
    hint.listeners.click = clicks.map((fn) => (): void => {
      fn();
      const close = all().find((n) => n.tag === 'button' && n.textContent === 'Close');
      if (close === undefined || wrapped.has(close)) return;
      wrapped.add(close);
      close.listeners.click = (close.listeners.click ?? []).map((cf) => (): void => {
        cf();
        close.focus();
      });
    });
  }
  protected resetAttempt(): void {}
}

/**
 * Games that genuinely fail the contract today, tracked by a follow-up ticket. They run as
 * `it.fails`, so the test goes red the moment the game is fixed and the entry must be removed.
 */
const KNOWN_FAILING = new Set<string>();

describe('every mini-game keeps the Hint button contract', () => {
  it('the checker catches a scene with no Hint button', () => {
    expect(violations(NoButtonStub as unknown as SceneClass, 'stub.nobtn', false)).toContain(
      'no Hint button',
    );
  });

  it('the checker catches a Close that does not refocus Hint', () => {
    const bad = violations(NoRefocusStub as unknown as SceneClass, 'stub.norefocus', false);
    expect(bad).toContain('Close did not refocus Hint');
    // Only Close is broken: every earlier check passed.
    expect(bad).toEqual(['Close did not refocus Hint']);
  });

  const entries = Object.entries(MINIGAME_SCENES);
  it('maps something to check', () => expect(entries.length).toBeGreaterThan(0));

  for (const [id, key] of entries) {
    for (const reducedMotion of [false, true]) {
      const run = KNOWN_FAILING.has(key) ? it.fails : it;
      run(`${id} (${key}, reducedMotion=${reducedMotion})`, async () => {
        const load = LAZY_SCENE_LOADERS[key];
        if (load === undefined) throw new Error(`no loader for ${key}`);
        const Scene = (await load()) as unknown as SceneClass;
        expect(violations(Scene, id, reducedMotion)).toEqual([]);
      });
    }
  }
});
