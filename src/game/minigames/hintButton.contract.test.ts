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
 * it is present, visible and named before any miss; Enter shows the hint, moves focus to Close
 * (described by the hint text) and reports nothing; Close or Escape hides the hint and puts focus
 * on the game's playFocus() element (connected, focusable, not disabled), or back on Hint when that
 * is null; pressing Hint again also hides it; no live region is added; Escape after a miss is left
 * to the pause menu; failedAttempts stays 0 throughout (checked through a later skip).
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

type Dom = { activeElement: FakeNode | undefined; body: FakeNode };
const dom = (): Dom => (globalThis as unknown as { document: Dom }).document;

/** The text `node`'s aria-describedby points at, if any. */
function describedText(node: FakeNode | undefined): string | undefined {
  const id = node?.attrs['aria-describedby'];
  if (id === undefined) return undefined;
  return dom()
    .body.all()
    .find((n) => n.attrs.id === id)?.textContent;
}

function liveRegions(): number {
  return dom()
    .body.all()
    .filter((n) => n.attrs['aria-live'] !== undefined || n.attrs.role === 'status').length;
}

/** Presses Escape; returns whether something on the way up prevented it (PauseMenu then skips it). */
function escapePrevented(press: (key: string) => void): boolean {
  const win = (globalThis as unknown as { window: Window }).window;
  let prevented = false;
  const spy = (e: Event): void => {
    prevented = e.defaultPrevented;
  };
  win.addEventListener('keydown', spy);
  press('Escape');
  win.removeEventListener('keydown', spy);
  return prevented;
}

/** Why focus() could not land on `node` in a browser, if it could not. */
function unfocusable(node: FakeNode): string | undefined {
  if (!dom().body.all().includes(node)) return 'not connected';
  const controls = ['button', 'input', 'select', 'textarea'];
  if (!controls.includes(node.tag) && node.attrs.tabindex === undefined) return 'not focusable';
  for (let n: FakeNode | undefined = node; n; n = n.parent) if (n.hidden) return 'hidden';
  const disabled = (node as { disabled?: boolean }).disabled === true;
  return disabled || node.attrs.disabled !== undefined ? 'disabled' : undefined;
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

    const expectShown = (shown: boolean, what: string): void => {
      if (hintShown(h.domSnapshot()) !== shown) bad.push(what);
    };
    const regions = liveRegions();
    const scene = h.scene as unknown as { playFocus(): FakeNode | null };
    /** After Close or Escape, focus is on playFocus(), or on Hint when the game has none. */
    const expectFocusBack = (what: 'Close' | 'Escape'): void => {
      const target = scene.playFocus();
      if (target === null) {
        if (dom().activeElement !== (hintBtn as unknown)) bad.push(`${what} did not refocus Hint`);
        return;
      }
      const why = unfocusable(target);
      if (why !== undefined) bad.push(`playFocus() after ${what} is ${why}`);
      if (dom().activeElement !== target) bad.push(`${what} did not focus playFocus()`);
    };

    hintBtn.focus();
    h.press('Enter');
    expectShown(true, 'Enter on Hint did not show the hint');
    if (h.results.length !== 0) bad.push('Hint reported a result');
    if (liveRegions() !== regions) bad.push('Hint added a live region');
    const close = h.panelButton('Close') as FakeNode | undefined;
    if (close === undefined || close.hidden) return [...bad, 'no Close button on an open hint'];
    if (dom().activeElement !== close) bad.push('Hint did not move focus to Close');
    if (describedText(close) !== 'Shared hint') bad.push('Close is not described by the hint');
    if (hintBtn.hidden) bad.push('Hint button hidden while the hint is open');

    // Close hides the hint and hands focus back; Hint re-opens it.
    close.focus();
    h.press('Enter');
    expectShown(false, 'Close did not hide the hint');
    expectFocusBack('Close');
    hintBtn.focus();
    h.press('Enter');
    expectShown(true, 'Hint did not re-open');

    // A fresh Escape on the open hint closes it and keeps the event from the pause menu.
    if (!escapePrevented(h.press)) bad.push('Escape on the open hint was not prevented');
    expectShown(false, 'Escape did not hide the hint');
    expectFocusBack('Escape');

    // Pressing Hint again also hides it.
    hintBtn.focus();
    h.press('Enter');
    expectShown(true, 'Hint did not open again');
    hintBtn.focus();
    h.press('Enter');
    expectShown(false, 'pressing Hint again did not hide the hint');
    if (h.results.length !== 0) bad.push('hint use reported a result');

    // failedAttempts stayed 0: two real misses are then needed before Skip, and it reports 2.
    const driven = h.scene as unknown as { missed(): void };
    driven.missed();
    if (h.panelButton('Skip for now')?.hidden !== true) bad.push('hint use counted as a miss');
    if (describedText(dom().activeElement) !== 'Shared hint')
      bad.push('the button focused after a miss is not described by the hint');
    if (escapePrevented(h.press)) bad.push('Escape after a miss was prevented');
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

/** Deliberately broken: playFocus() names an element that focus() could not land on. */
function badTargetStub(make: () => HTMLElement): SceneClass {
  return class extends MiniGameScene {
    private target: HTMLElement | null = null;
    protected build(): void {}
    protected resetAttempt(): void {}
    protected override playFocus(): HTMLElement | null {
      return (this.target ??= make());
    }
  } as unknown as SceneClass;
}

function attached(tag: string): HTMLElement {
  const node = document.createElement(tag);
  document.body.append(node);
  return node;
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

  it.each([
    ['not connected', (): HTMLElement => document.createElement('button')],
    ['not focusable', (): HTMLElement => attached('div')],
    [
      'disabled',
      (): HTMLElement => {
        const button = attached('button');
        button.setAttribute('disabled', '');
        return button;
      },
    ],
  ])('the checker catches a playFocus() element that is %s', (why, make) => {
    expect(violations(badTargetStub(make), 'stub.badtarget', false)).toEqual([
      `playFocus() after Close is ${why}`,
      `playFocus() after Escape is ${why}`,
    ]);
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
