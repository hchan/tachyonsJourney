import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit } from '../../../story/types';

vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());

interface Actor {
  tap: () => void;
  destroyed: boolean;
}
const actorsMade: Actor[] = [];
vi.mock('../../actors/Hydrogen', () => ({
  Hydrogen: class {
    destroyed = false;
    constructor(
      _s: unknown,
      _a: unknown,
      _b: unknown,
      _t: unknown,
      _m: unknown,
      _r: unknown,
      onTap: () => void,
    ) {
      actorsMade.push(Object.assign(this, { tap: onTap }));
    }
    launch(): void {}
    reset(): void {}
    setHidden(): void {}
    syncOrbit(): void {}
    destroy(): void {
      this.destroyed = true;
    }
  },
}));

const { MiniGameScene } = await import('../MiniGameScene');
const { createSceneHarness } = await import('../testing/sceneHarness');
const { FusionGame, FUSION_SCENE_KEY } = await import('./FusionGame');

const init: MiniGameInit = {
  chapterId: 'ch02-lost-and-alone',
  spec: {
    id: 'fusion',
    family: 'tap-sync',
    mission: 'm',
    howToPlay: 'Tap both',
    hint: 'Harry first',
  },
  difficulty: 'normal',
  reducedMotion: false,
  seed: 1,
};

let h: ReturnType<typeof createSceneHarness<InstanceType<typeof FusionGame>>>;
/** Sets the fake scene clock (the harness's plain `time.now`). */
function setNow(t: number): void {
  h.scene.time.now = t;
}

function start(): void {
  actorsMade.length = 0;
  h = createSceneHarness(FusionGame, { init });
  setNow(0);
  h.create();
}

/** Taps both, then fires the reveal timer. Harry-first by `gap` ms; gap 500 fuses, 0 misses. */
function attempt(gap: number): void {
  const [harry, helen] = actorsMade as [Actor, Actor];
  const before = h.timers.length;
  setNow(0);
  harry.tap();
  setNow(gap);
  helen.tap();
  const reveal = h.timers[before]?.config as [number, () => void];
  reveal?.[1]();
}

function message(): string | undefined {
  return (h.scene as unknown as { msg: { textContent: string } | null }).msg?.textContent;
}

afterEach(() => h.restore());

describe('FusionGame on MiniGameScene', () => {
  it('is a MiniGameScene and keeps its scene key', () => {
    start();
    expect(h.scene).toBeInstanceOf(MiniGameScene);
    expect(FUSION_SCENE_KEY).toBe('minigame-fusion');
  });

  it('a miss shows the hint and Retry, and Skip only after two misses', () => {
    start();
    attempt(0);
    expect(message()).toBe('Harry got there last. Tap him a little earlier!');
    expect(h.panelButton('Try again')).toBeDefined();
    expect(h.panelButton('Skip for now')?.hidden).toBe(true);
    h.click(h.panelButton('Try again'));
    attempt(0);
    expect(h.panelButton('Skip for now')?.hidden).toBe(false);
    h.click(h.panelButton('Skip for now'));
    expect(h.results).toEqual([
      { chapterId: init.chapterId, miniGameId: 'fusion', outcome: 'skipped', failedAttempts: 2 },
    ]);
  });

  it('a win reports once, with a success cue', () => {
    start();
    attempt(500);
    (h.timers[0]?.config as [number, () => void])[1](); // a stray second reveal
    h.click(h.panelButton('Try again'));
    expect(h.results).toHaveLength(1);
    expect(h.results[0]?.outcome).toBe('won');
    expect(h.finishEvents).toHaveLength(1);
    expect(h.cues).toEqual(['success']);
  });

  it('shutdown leaves no DOM, listeners, timers or tweens, and is safe to repeat', () => {
    for (let i = 0; i < 3; i++) {
      start();
      attempt(500);
      h.shutdown();
      expect(h.liveDomNodes()).toBe(0);
      expect(h.windowListeners()).toBe(0);
      expect(h.sceneListeners()).toBe(0);
      expect(h.timers.every((t) => t.removed)).toBe(true);
      expect(h.tweens.length).toBeGreaterThan(0);
      expect(h.tweens.every((t) => t.removed)).toBe(true);
      expect(actorsMade.every((a) => a.destroyed)).toBe(true);
      h.restore();
    }
  });
});

describe('FusionGame Try it easier', () => {
  it('widens the fuse window after the child chooses it', () => {
    start();
    attempt(0);
    const st = (): { difficulty: string } => (h.scene as unknown as { state: { difficulty: string } }).state;
    expect(st().difficulty).toBe('normal');
    h.click(h.panelButton('Try it easier'));
    expect(st().difficulty).toBe('gentle');
  });
});

describe('FusionGame live reduced motion', () => {
  it('snaps running sparks when reduced motion turns on, and OFF restarts nothing', async () => {
    const { FakeEmitter } = await import('../testing/sceneHarness');
    start();
    const bus = new FakeEmitter();
    (h.scene as unknown as { registry: Record<string, unknown> }).registry.events = bus;
    h.shutdown();
    h.create();
    const priv = h.scene as unknown as { burst(): void; sparks: unknown[] };
    priv.burst();
    const made = priv.sparks.length;
    expect(made).toBe(14);
    expect(h.tweens).toHaveLength(made);
    bus.emit('changedata-reducedMotion', undefined, true);
    expect(priv.sparks).toHaveLength(0);
    expect(h.killedTweenTargets).toHaveLength(made);
    bus.emit('changedata-reducedMotion', undefined, false);
    expect(h.tweens).toHaveLength(made);
    h.restore();
  });
});

describe('FusionGame reduced-motion listener across restart', () => {
  it('leaves exactly one registry listener after shutdown, init and create again', async () => {
    const { FakeEmitter } = await import('../testing/sceneHarness');
    h = createSceneHarness(FusionGame, { init });
    const bus = new FakeEmitter();
    (h.scene as unknown as { registry: Record<string, unknown> }).registry.events = bus;
    h.create();
    expect(bus.listenerCount()).toBe(1);
    h.shutdown();
    expect(bus.listenerCount()).toBe(0);
    h.create();
    expect(bus.listenerCount()).toBe(1);
  });
});
