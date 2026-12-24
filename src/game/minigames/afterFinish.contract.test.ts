import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';
import type { FakeNode } from './testing/sceneHarness';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
// winSparkle has its own tests, and the harness has no textures.
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('./testing/sceneHarness');
const { MiniGameScene } = await import('./MiniGameScene');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { LAZY_SCENE_LOADERS } = await import('../scenes/lazyScenes');

/**
 * Cross-game contract: once a mini-game is finished (skipped after two misses), a late missed(),
 * retry() or tryEasier() does nothing: no panel or Hint shows, no extra sound cue fires, there is
 * still exactly one result, and the difficulty is unchanged. Focus is also never left on a hidden
 * element (or inside a hidden ancestor) after Skip.
 */

type SceneClass = new () => object;
interface Driven {
  missed(): void;
  retry(): void;
  tryEasier(): void;
  miniInit: { difficulty: string };
}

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

const FOCUS = 'focus rests on a hidden element after Skip';

function hintButton(): FakeNode | undefined {
  return (globalThis as unknown as { document: { body: { all(): FakeNode[] } } }).document.body
    .all()
    .find((n) => n.tag === 'button' && n.attrs['data-hint-button'] !== undefined);
}

/** Returns every contract violation found (empty = the scene keeps the contract). */
function violations(Scene: SceneClass, id: string, reducedMotion: boolean): string[] {
  const bad: string[] = [];
  const h = createSceneHarness(Scene, { init: initFor(id, reducedMotion) });
  try {
    h.create();
    const driven = h.scene as unknown as Driven;
    driven.missed();
    h.click(h.panelButton('Try again'));
    driven.missed();
    const skip = h.panelButton('Skip for now');
    if (skip === undefined || skip.hidden) return ['Skip not offered after two misses'];
    h.click(skip);
    if (h.results.length !== 1) return [`${h.results.length} results after Skip, not 1`];
    const active = (
      globalThis as unknown as { document: { activeElement: FakeNode | undefined } }
    ).document.activeElement;
    for (let n: FakeNode | undefined = active; n; n = n.parent)
      if (n.hidden) {
        bad.push(`${FOCUS} (<${active?.tag}>)`);
        break;
      }
    const cuesBefore = [...h.cues];
    driven.missed();
    driven.retry();
    driven.tryEasier();
    driven.missed();
    for (const label of ['Skip for now', 'Try again', 'Try it easier']) {
      const b = h.panelButton(label);
      if (b !== undefined && !b.hidden) bad.push(`${label} is visible after the game finished`);
    }
    const hint = hintButton();
    if (hint !== undefined && !hint.hidden) bad.push('Hint is visible after the game finished');
    if (h.cues.length !== cuesBefore.length)
      bad.push(`extra cues after finish: ${h.cues.slice(cuesBefore.length).join(',')}`);
    if (h.results.length !== 1) bad.push(`${h.results.length} results, not 1`);
    if (driven.miniInit.difficulty !== 'normal')
      bad.push(`difficulty changed to ${driven.miniInit.difficulty} after finish`);
    h.shutdown();
  } finally {
    h.restore();
  }
  return bad;
}

/** Deliberately broken: tryEasier ignores isFinished, so a late call switches to gentle. */
class LateEasierStub extends MiniGameScene {
  protected build(): void {}
  protected resetAttempt(): void {}
  protected override tryEasier(): void {
    this.miniInit = { ...this.miniInit, difficulty: 'gentle' };
    this.resetAttempt();
  }
}

class WinStub extends MiniGameScene {
  protected build(): void {}
  protected resetAttempt(): void {}
  finishNow(): void {
    this.win();
  }
  /** A finish that reports at once and mounts nothing, as a skip does. */
  giveUpNow(): void {
    this.unavailable();
  }
}

interface WinDriven {
  hintButton?: FakeNode | undefined;
  missionLine?: FakeNode;
  finishNow(): void;
  giveUpNow(): void;
}

/** A win lands on Keep going; a finish with no held win lands on the mission line. */
const FINISHES = [
  {
    name: 'a win',
    to: 'Keep going',
    finish: (s: WinDriven) => s.finishNow(),
    target: (): FakeNode | undefined =>
      (globalThis as unknown as { document: { body: { all(): FakeNode[] } } }).document.body
        .all()
        .find((n) => n.attrs['data-keep-going'] !== undefined),
  },
  {
    name: 'an unavailable() finish',
    to: 'the mission line',
    finish: (s: WinDriven) => s.giveUpNow(),
    target: (s: WinDriven): FakeNode | undefined => s.missionLine,
  },
];

describe('no mini-game does anything after it is finished', () => {
  for (const { name, to, finish, target } of FINISHES) {
    it(`${name} while the hint button has focus moves focus to ${to}`, () => {
      const h = createSceneHarness(WinStub as unknown as SceneClass, {
        init: initFor('stub.win', false),
        holdWin: true,
      });
      try {
        h.create();
        const scene = h.scene as unknown as WinDriven;
        const hint = hintButton();
        expect(hint).toBeDefined();
        hint?.focus();
        finish(scene);
        const doc = (globalThis as unknown as { document: { activeElement: FakeNode | undefined } })
          .document;
        expect(target(scene)).toBeDefined();
        expect(doc.activeElement).toBe(target(scene));
      } finally {
        h.restore();
      }
    });

    it(`${name} with no hint button still moves focus out of a hidden control to ${to}`, () => {
      const h = createSceneHarness(WinStub as unknown as SceneClass, {
        init: initFor('stub.win', false),
        holdWin: true,
      });
      try {
        h.create();
        const scene = h.scene as unknown as WinDriven;
        const doc = (
          globalThis as unknown as {
            document: {
              activeElement: FakeNode | undefined;
              body: FakeNode;
              createElement(t: string): FakeNode;
            };
          }
        ).document;
        scene.hintButton = undefined;
        const box = doc.createElement('div');
        const inner = doc.createElement('button');
        box.append(inner);
        doc.body.append(box);
        box.hidden = true;
        inner.focus();
        finish(scene);
        expect(target(scene)).toBeDefined();
        expect(doc.activeElement).toBe(target(scene));
      } finally {
        h.restore();
      }
    });
  }

  it('the checker catches a tryEasier that ignores isFinished', () => {
    const bad = violations(LateEasierStub as unknown as SceneClass, 'stub.easier', false);
    expect(bad).toContain('difficulty changed to gentle after finish');
  });

  const entries = Object.entries(MINIGAME_SCENES);
  it('maps something to check', () => expect(entries.length).toBeGreaterThan(0));

  for (const [id, key] of entries) {
    for (const reducedMotion of [false, true]) {
      it(`${id} (${key}, reducedMotion=${reducedMotion})`, async () => {
        const load = LAZY_SCENE_LOADERS[key];
        if (load === undefined) throw new Error(`no loader for ${key}`);
        const Scene = (await load()) as unknown as SceneClass;
        const bad = violations(Scene, id, reducedMotion);
        expect(bad.filter((v) => !v.startsWith(FOCUS))).toEqual([]);
      });
      it(`${id} keeps focus off hidden elements (reducedMotion=${reducedMotion})`, async () => {
        const load = LAZY_SCENE_LOADERS[key];
        if (load === undefined) throw new Error(`no loader for ${key}`);
        const Scene = (await load()) as unknown as SceneClass;
        expect(violations(Scene, id, reducedMotion).filter((v) => v.startsWith(FOCUS))).toEqual([]);
      });
    }
  }
});
