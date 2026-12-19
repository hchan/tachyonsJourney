import { describe, expect, it, vi } from 'vitest';
import { FAILS_BEFORE_SKIP } from '../../core/contracts';
import type { MiniGameInit, MiniGameSpec } from '../../story/types';
import type { FakeEmitter } from './testing/sceneHarness';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());

const { createSceneHarness } = await import('./testing/sceneHarness');
const { MiniGameScene } = await import('./MiniGameScene');
const { MINIGAME_SCENES } = await import('../scenes/minigameMap');
const { LAZY_SCENE_LOADERS } = await import('../scenes/lazyScenes');

/**
 * Cross-game contract (extends noGameOver.test.ts, which covers the flow and Director):
 * for every mapped scene, one miss shows the hint and Try again (which closes the panel and reports nothing), two misses show Skip, Skip reports `skipped`, and start, shutdown, start again and a second `init` without shutdown leave
 * no key, pointer, window, scene-event or DOM leftovers.
 */

type SceneClass = new () => object;
interface Driven {
  missed(): void;
  input: FakeEmitter & { keyboard: FakeEmitter };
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

/**
 * True when a visible node of the snapshot carries the shared hint text. Relies on the snapshot line
 * format `tag|hidden-flag|attrs|className|text` (sceneHarness domSnapshot): field 1 is
 * 'hidden' or empty and the text is the last field.
 */
function hintShown(snapshot: string): boolean {
  return snapshot
    .split('\n')
    .some((l) => l.endsWith('|Shared hint') && l.split('|')[1] !== 'hidden');
}

/** True when document.activeElement is a node with no hidden ancestor (a browser drops focus from hidden ones). */
function focusIsLive(): boolean {
  type N = { hidden: boolean; parent?: N };
  const active = (globalThis as unknown as { document: { activeElement?: N } }).document
    .activeElement;
  if (active === undefined) return false;
  for (let n: N | undefined = active; n !== undefined; n = n.parent) if (n.hidden) return false;
  return true;
}

interface Live {
  window: number;
  pointer: number;
  key: number;
  scene: number;
  dom: number;
}

/** Live listener and DOM counts of a running scene. */
function liveCounts(h: ReturnType<typeof createSceneHarness>): Live {
  const driven = h.scene as unknown as Driven & { events: FakeEmitter };
  return {
    window: h.windowListeners(),
    pointer: driven.input.listenerCount(),
    key: driven.input.keyboard.listenerCount(),
    // The harness's own finish listener is removed by the first shutdown, so it is not counted.
    scene: h.sceneListeners() - driven.events.listenerCount('minigame-finish'),
    dom: h.liveDomNodes(),
  };
}

/** Returns every contract violation found (empty = the scene keeps the contract). */
function violations(Scene: SceneClass, id: string, reducedMotion: boolean): string[] {
  const bad: string[] = [];
  const h = createSceneHarness(Scene, { init: initFor(id, reducedMotion) });
  try {
    h.create();
    const driven = h.scene as unknown as Driven;
    const firstCounts = liveCounts(h);
    driven.missed();
    if (h.panelButton('Skip for now')?.hidden !== true) bad.push('skip shown after one miss');
    if (h.panelButton('Try again')?.hidden !== false) bad.push('no retry after one miss');
    if (!hintShown(h.domSnapshot())) bad.push('no hint after one miss');
    // Try again closes the panel and reports nothing; the miss still counts toward Skip.
    const retry = h.panelButton('Try again');
    if (retry === undefined) {
      bad.push('no Try again button');
      return bad;
    }
    h.click(retry);
    if (h.panelButton('Try again')?.hidden !== true) bad.push('Try again did not close the panel');
    if (h.results.length !== 0) bad.push('Try again reported a result');
    if (!focusIsLive()) bad.push('focus is not on a visible control after Try again');
    driven.missed();
    const skip = h.panelButton('Skip for now');
    if (skip === undefined || skip.hidden) {
      bad.push('no skip after two misses');
      return bad;
    }
    h.click(skip);
    if (h.results.length !== 1 || h.results[0]?.outcome !== 'skipped')
      bad.push('skip did not report skipped');
    if (h.results[0]?.failedAttempts !== FAILS_BEFORE_SKIP) bad.push('failedAttempts is not 2');
    h.shutdown();
    // Lifecycle: start again after shutdown, then init a second time with no shutdown between.
    // Two more starts must show the same live counts as the first (nothing accumulates while running).
    for (let start = 2; start <= 3; start++) {
      h.create();
      if (JSON.stringify(liveCounts(h)) !== JSON.stringify(firstCounts))
        bad.push('live counts differ on start ' + start);
      h.shutdown();
    }
    h.reinit();
    h.reinit();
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

/** Deliberately broken: misses show Skip, but it leaks a key, a pointer, a window listener and a node. */
class BrokenStub extends MiniGameScene {
  protected build(): void {
    const noop = (): void => {};
    this.input.keyboard?.on('keydown-SPACE', noop);
    this.input.on('pointerdown', noop);
    window.addEventListener('keydown', noop);
    document.body.append(document.createElement('div'));
  }
  protected resetAttempt(): void {}
}

/** Deliberately broken: adds the same key listener in init and again in create; the extra one is never removed. */
class DoubleKeyStub extends MiniGameScene {
  private static readonly shared = (): void => {};
  override init(data: Parameters<InstanceType<typeof MiniGameScene>['init']>[0]): void {
    super.init(data);
    this.input.keyboard?.on('keydown-SPACE', DoubleKeyStub.shared);
  }
  protected build(): void {
    this.input.keyboard?.on('keydown-SPACE', DoubleKeyStub.shared);
  }
  protected resetAttempt(): void {}
}

/** Deliberately broken: a timer and a tween started after the base class cleanup (its own shutdown hook runs last). */
class TimerLeakStub extends MiniGameScene {
  override init(data: Parameters<InstanceType<typeof MiniGameScene>['init']>[0]): void {
    super.init(data);
    this.events.once('shutdown', () => {
      this.time.addEvent({ delay: 100, loop: true, callback: () => {} });
      this.tweens.add({ targets: {}, alpha: 0, repeat: -1 });
    });
  }
  protected build(): void {}
  protected resetAttempt(): void {}
}

/** Clean: a tween started after the base cleanup, then removed with killTweensOf. */
class KillTweensOfStub extends MiniGameScene {
  override init(data: Parameters<InstanceType<typeof MiniGameScene>['init']>[0]): void {
    super.init(data);
    this.events.once('shutdown', () => {
      const target = {};
      this.tweens.add({ targets: target, alpha: 0, repeat: -1 });
      this.tweens.killTweensOf(target);
    });
  }
  protected build(): void {}
  protected resetAttempt(): void {}
}

/** Deliberately broken: a miss counts, but the hint node is hidden. */
class NoHintStub extends MiniGameScene {
  protected build(): void {}
  protected resetAttempt(): void {}
  protected override missed(): void {
    super.missed();
    const body = (
      globalThis as unknown as {
        document: { body: { all(): { hidden: boolean; textContent: string }[] } };
      }
    ).document.body;
    for (const n of body.all()) if (n.textContent === 'Shared hint') n.hidden = true;
  }
}

/** Deliberately broken in init: every init adds a window listener that shutdown never removes. */
class InitLeakStub extends MiniGameScene {
  override init(data: Parameters<InstanceType<typeof MiniGameScene>['init']>[0]): void {
    super.init(data);
    window.addEventListener('resize', () => {});
  }
  protected build(): void {}
  protected resetAttempt(): void {}
}

/** create, init again with no shutdown, then shutdown: returns what is left over. */
function reinitAfterCreateLeftovers(Scene: SceneClass, id: string): string[] {
  const bad: string[] = [];
  const h = createSceneHarness(Scene, { init: initFor(id, false) });
  try {
    h.create();
    h.reinit();
    h.shutdown();
    if (h.windowListeners() !== 0) bad.push('window listeners left');
    if (h.sceneListeners() !== 0) bad.push('scene event listeners left');
    if (h.liveDomNodes() !== 0) bad.push('DOM nodes left');
  } finally {
    h.restore();
  }
  return bad;
}

/** Returns every violation of the Try it easier contract (empty = kept). */
function easierViolations(Scene: SceneClass, id: string, reducedMotion: boolean): string[] {
  const bad: string[] = [];
  const h = createSceneHarness(Scene, { init: initFor(id, reducedMotion) });
  try {
    h.create();
    const driven = h.scene as unknown as Driven & { miniInit: { difficulty: string } };
    driven.missed();
    const easier = h.panelButton('Try it easier');
    if (easier === undefined || easier.hidden) {
      bad.push('no Try it easier after one miss');
      return bad;
    }
    h.click(easier);
    if (driven.miniInit.difficulty !== 'gentle') bad.push('Try it easier did not switch to gentle');
    if (h.results.length !== 0) bad.push('Try it easier reported a result');
    if (h.panelButton('Try it easier')?.hidden !== true) bad.push('Try it easier still shown');
    if (h.panelButton('Try again')?.hidden === false)
      bad.push('panel still open after Try it easier');
    driven.missed();
    const skip = h.panelButton('Skip for now');
    if (skip === undefined || skip.hidden) bad.push('no skip at the second miss after easier');
    if (h.panelButton('Try it easier')?.hidden !== true)
      bad.push('Try it easier shown again in gentle mode');
    h.click(skip);
    if (h.results[0]?.outcome !== 'skipped' || h.results[0]?.failedAttempts !== 2)
      bad.push('miss count did not carry over Try it easier');
    h.shutdown();
  } finally {
    h.restore();
  }
  return bad;
}

/** Deliberately broken: Try it easier forgets the misses so far. */
class EasierResetStub extends MiniGameScene {
  protected build(): void {}
  protected resetAttempt(): void {}
  protected override tryEasier(): void {
    super.tryEasier();
    (this as unknown as { flow: { fails: number } }).flow.fails = 0;
  }
}

/** Built mini-games with no chapter mapping yet. `id` is the class name (the file's base name). */
const UNMAPPED: readonly { id: string; load: () => Promise<SceneClass> }[] = [
  {
    id: 'ForceGame',
    load: async () => (await import('./force/ForceGame')).ForceGame as unknown as SceneClass,
  },
];

describe('every mini-game keeps the shared contract', () => {
  it('the checker catches a broken scene', () => {
    const bad = violations(BrokenStub as unknown as SceneClass, 'stub.game', false);
    expect(bad).toEqual(
      expect.arrayContaining([
        'window listeners left',
        'pointer listeners left',
        'key listeners left',
        'DOM nodes left',
      ]),
    );
  });

  it('the checker catches a scene that leaks from init on restart', () => {
    const bad = violations(InitLeakStub as unknown as SceneClass, 'stub.init', false);
    expect(bad).toContain('window listeners left');
  });

  it('the checker catches a scene whose hint is hidden after a miss', () => {
    const bad = violations(NoHintStub as unknown as SceneClass, 'stub.hint', false);
    expect(bad).toContain('no hint after one miss');
  });

  it('the checker catches a key listener added in both init and create', () => {
    const bad = violations(DoubleKeyStub as unknown as SceneClass, 'stub.double', false);
    expect(bad).toContain('live counts differ on start 2');
  });

  it('the checker catches a scene that leaks a timer and a tween', () => {
    const bad = violations(TimerLeakStub as unknown as SceneClass, 'stub.timer', false);
    expect(bad).toEqual(['timers left', 'tweens left']);
  });

  it('a tween cleaned up with killTweensOf is not reported', () => {
    const bad = violations(KillTweensOfStub as unknown as SceneClass, 'stub.kill', false);
    expect(bad).not.toContain('tweens left');
  });

  it('the checker catches an easier handler that resets the miss count', () => {
    const bad = easierViolations(EasierResetStub as unknown as SceneClass, 'stub.easier', false);
    expect(bad).toContain('no skip at the second miss after easier');
  });

  const entries = Object.entries(MINIGAME_SCENES);
  it('maps something to check', () => expect(entries.length).toBeGreaterThan(0));

  it('every built *Game.ts is mapped or listed in UNMAPPED', async () => {
    const mapped = new Set<string>();
    for (const key of new Set(Object.values(MINIGAME_SCENES))) {
      const load = LAZY_SCENE_LOADERS[key];
      if (load !== undefined) mapped.add(((await load()) as unknown as SceneClass).name);
    }
    const unmapped = new Set(UNMAPPED.map((u) => u.id));
    const files = Object.keys(import.meta.glob('./*/*Game.ts')).map(
      (f) => f.split('/').pop()?.replace(/\.ts$/, '') ?? f,
    );
    expect(files.length).toBeGreaterThan(0);
    expect(files.filter((f) => !mapped.has(f) && !unmapped.has(f))).toEqual([]);
  });

  for (const { id, load } of UNMAPPED) {
    for (const reducedMotion of [false, true]) {
      it(`${id} (unmapped, reducedMotion=${reducedMotion})`, async () => {
        const Scene = await load();
        expect(violations(Scene, id, reducedMotion)).toEqual([]);
        expect(easierViolations(Scene, id, reducedMotion)).toEqual([]);
        if (!reducedMotion) expect(reinitAfterCreateLeftovers(Scene, id)).toEqual([]);
      });
    }
  }

  for (const [id, key] of entries) {
    for (const reducedMotion of [false, true]) {
      it(`${id} (${key}, reducedMotion=${reducedMotion})`, async () => {
        const load = LAZY_SCENE_LOADERS[key];
        if (load === undefined) throw new Error(`no loader for ${key}`);
        const Scene = (await load()) as unknown as SceneClass;
        expect(violations(Scene, id, reducedMotion)).toEqual([]);
        expect(easierViolations(Scene, id, reducedMotion)).toEqual([]);
        if (!reducedMotion) expect(reinitAfterCreateLeftovers(Scene, id)).toEqual([]);
      });
    }
  }
});
