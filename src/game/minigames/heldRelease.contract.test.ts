import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('./testing/sceneHarness');
const { DodgeGame } = await import('./dodge/DodgeGame');
const { StringGame } = await import('./string/StringGame');
const { PlatformerGame } = await import('./platformer/PlatformerGame');
const { ZoneBandGame } = await import('./zone/ZoneBandGame');

/**
 * Phaser resets its own keys on blur, pause and sleep but fires no keyup, so a key held while the
 * tab is switched or the pause menu opens must not keep steering after resume. For each game that
 * keeps "key held" flags: hold a steering key, lose focus, step 500 ms; the position must match a
 * run where the key was never pressed. A run with the key held and no blur must differ, so the
 * check can tell the two apart.
 */

type SceneClass = new () => object;
interface Case {
  readonly name: string;
  readonly Scene: SceneClass;
  readonly id: string;
  readonly key: string;
  /** The scene field holding the position the key moves. */
  readonly field: string;
  /** Phaser key name pressed once first (and released), e.g. 'S' skips the String opening. */
  readonly setup?: string;
}

const CASES: readonly Case[] = [
  { name: 'DodgeGame', Scene: DodgeGame, id: 'ch01.game', key: 'ArrowRight', field: 'player' },
  {
    name: 'StringGame',
    Scene: StringGame,
    id: 'ch12.game',
    key: 'ArrowUp',
    field: 'state',
    setup: 'S',
  },
  {
    name: 'PlatformerGame',
    Scene: PlatformerGame,
    id: 'ch03.game',
    key: 'ArrowRight',
    field: 'player',
  },
  { name: 'ZoneBandGame', Scene: ZoneBandGame, id: 'ch05.game', key: 'ArrowRight', field: 'zone' },
];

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

type Release = 'none' | 'blur' | 'pause' | 'sleep' | 'hidden';

let live: { restore(): void } | undefined;
afterEach(() => {
  live?.restore();
  live = undefined;
});

/** Holds `c.key` (keydown only), applies `release`, steps 500 ms; returns the position field. */
function run(c: Case, press: boolean, release: Release): string {
  const h = createSceneHarness(c.Scene, { init: initFor(c.id) });
  live = h;
  // The fake document has no event target: give it one so visibilitychange can be driven.
  const doc = globalThis.document as unknown as {
    visibilityState?: string;
    addEventListener(t: string, f: () => void): void;
    removeEventListener(t: string, f: () => void): void;
  };
  const docListeners = new Set<() => void>();
  doc.addEventListener = (_t, f) => docListeners.add(f);
  doc.removeEventListener = (_t, f) => docListeners.delete(f);
  const winDown: ((e: object) => void)[] = [];
  const win = globalThis.window as unknown as {
    addEventListener(t: string, f: (e: object) => void): void;
  };
  const addWin = win.addEventListener.bind(win);
  win.addEventListener = (t, f) => {
    if (t === 'keydown') winDown.push(f);
    addWin(t, f);
  };
  h.create();
  const scene = h.scene as unknown as {
    game: { events: { emit(e: string): void } };
    events: { emit(e: string): void };
  };
  if (c.setup)
    (
      h.scene as unknown as { input: { keyboard: { emit(e: string, ev: object): void } } }
    ).input.keyboard.emit(`keydown-${c.setup}`, { key: c.setup, repeat: false });
  if (press) {
    // keydown only: the key is still physically down
    const kb = (
      h.scene as unknown as { input: { keyboard: { emit(e: string, ev: object): void } } }
    ).input.keyboard;
    const name = { ArrowRight: 'RIGHT', ArrowUp: 'UP' }[c.key];
    const ev = { key: c.key, repeat: false, target: undefined, preventDefault() {} };
    kb.emit(`keydown-${name}`, ev);
    // Zone listens on window, not through Phaser keys.
    for (const fn of winDown) fn(ev);
  }
  if (release === 'blur') scene.game.events.emit('blur');
  else if (release === 'pause') scene.events.emit('pause');
  else if (release === 'sleep') scene.events.emit('sleep');
  else if (release === 'hidden') {
    doc.visibilityState = 'visible';
    for (const fn of docListeners) fn();
    doc.visibilityState = 'hidden';
    for (const fn of docListeners) fn();
  }
  for (let i = 0; i < 10; i += 1) h.update(50);
  const field = (h.scene as unknown as Record<string, unknown>)[c.field];
  const out = JSON.stringify(field);
  h.shutdown();
  expect(docListeners.size).toBe(0);
  live = undefined;
  h.restore();
  return out;
}

describe.each(CASES)('$name releases held keys', (c) => {
  it('a held key moves it when nothing interrupts (the check can tell)', () => {
    expect(run(c, true, 'none')).not.toBe(run(c, false, 'none'));
  });

  for (const release of ['blur', 'pause', 'hidden'] as const)
    it(`game ${release} leaves the position as if the key was never pressed`, () => {
      expect(run(c, true, release)).toBe(run(c, false, 'none'));
    });
});

describe('every game removes its release listeners on shutdown', () => {
  it.each(CASES)('$name', (c) => {
    const h = createSceneHarness(c.Scene, { init: initFor(c.id) });
    live = h;
    h.create();
    h.shutdown();
    expect(h.sceneListeners()).toBe(0);
    const events = (h.scene as unknown as { game: { events: { listenerCount(): number } } }).game
      .events;
    expect(events.listenerCount()).toBe(0);
  });
});
