import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';
import type { FakeEmitter } from './testing/sceneHarness';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
// winSparkle has its own tests, and the harness has no textures.
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('./testing/sceneHarness');
const { MiniGameScene } = await import('./MiniGameScene');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { LAZY_SCENE_LOADERS } = await import('../scenes/lazyScenes');

/**
 * Mid-play teardown contract: for every scene in MINIGAME_SCENES, play a little (game keys, a
 * pointer press, some frames, live timers fired once), shut down while the game is running, and
 * check that no key, pointer, window or scene-event listener, DOM node, timer or tween is left.
 * allGames.contract.test.ts only shuts down after Skip; this covers a leave in the middle of play.
 */

type SceneClass = new () => object;
interface Driven {
  input: FakeEmitter & { keyboard: FakeEmitter };
}

/** Keys pressed one after another: confirm, move and pick keys cover every mini-game's bindings. */
const KEYS = [' ', 'Enter', 'ArrowRight', 'ArrowUp', 'a', 'm', '1'];

/** A pointer with the fields a handler might read. */
const POINTER = {
  x: 400,
  y: 300,
  worldX: 400,
  worldY: 300,
  isDown: true,
  downX: 400,
  downY: 300,
  event: { preventDefault() {} },
};

function initFor(id: string, reducedMotion: boolean): MiniGameInit {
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
    reducedMotion,
    seed: 1,
  } as MiniGameInit;
}

/** Returns every leftover found after a mid-play shutdown (empty = clean). */
function leftovers(Scene: SceneClass, id: string, reducedMotion: boolean): string[] {
  const bad: string[] = [];
  const h = createSceneHarness(Scene, { init: initFor(id, reducedMotion) });
  try {
    h.create();
    const driven = h.scene as unknown as Driven;
    h.update(200);
    for (const key of KEYS) {
      h.press(key);
      h.update(100);
    }
    driven.input.emit('pointerdown', POINTER);
    h.update(300);
    driven.input.emit('pointermove', POINTER);
    h.fireAllTimers();
    h.update(300);
    driven.input.emit('pointerup', POINTER);
    h.update(100);
    h.shutdown();
    if (h.windowListeners() !== 0) bad.push('window listeners left');
    if (driven.input.listenerCount() !== 0) bad.push('pointer listeners left');
    if (driven.input.keyboard.listenerCount() !== 0) bad.push('key listeners left');
    if (h.sceneListeners() !== 0) bad.push('scene event listeners left');
    if (h.liveDomNodes() !== 0) bad.push('DOM nodes left');
    if (h.timers.some((t) => !t.removed)) bad.push('timers left');
    if (h.tweens.some((t) => !t.removed)) bad.push('tweens left');
  } finally {
    h.restore();
  }
  return bad;
}

/** Deliberately broken: the first key press starts a timer that shutdown never removes. */
class KeyTimerLeakStub extends MiniGameScene {
  protected build(): void {
    const onSpace = (): void => {
      this.input.keyboard?.off('keydown-SPACE', onSpace);
      // Registered after the base class cleanup, so its shutdown hook runs last.
      this.events.once('shutdown', () => {
        this.time.addEvent({ delay: 100, loop: true, callback: () => {} });
      });
    };
    this.input.keyboard?.on('keydown-SPACE', onSpace);
  }
  protected resetAttempt(): void {}
}

describe('every mini-game shuts down cleanly in the middle of play', () => {
  it('the checker catches a timer started by a key press and never removed', () => {
    expect(leftovers(KeyTimerLeakStub as unknown as SceneClass, 'stub.keytimer', false)).toEqual([
      'timers left',
    ]);
  });

  const entries = Object.entries(MINIGAME_SCENES);
  it('maps something to check', () => expect(entries.length).toBeGreaterThan(0));

  for (const [id, key] of entries) {
    for (const reducedMotion of [false, true]) {
      it(`${id} (${key}, reducedMotion=${reducedMotion})`, async () => {
        const load = LAZY_SCENE_LOADERS[key];
        if (load === undefined) throw new Error(`no loader for ${key}`);
        const Scene = (await load()) as unknown as SceneClass;
        expect(leftovers(Scene, id, reducedMotion)).toEqual([]);
      });
    }
  }
});
