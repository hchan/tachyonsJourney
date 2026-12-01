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
    constructor(_s: unknown, _a: unknown, _b: unknown, _t: unknown, _m: unknown, _r: unknown, onTap: () => void) {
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
  spec: { id: 'fusion', family: 'tap-sync', mission: 'm', howToPlay: 'Tap both', hint: 'Harry first' },
  difficulty: 'normal',
  reducedMotion: false,
  seed: 1,
};

let h: ReturnType<typeof createSceneHarness<InstanceType<typeof FusionGame>>>;
let now = 0;

function start(): void {
  actorsMade.length = 0;
  now = 0;
  h = createSceneHarness(FusionGame, { init });
  const s = h.scene as unknown as { time: { now: number }; add: Record<string, unknown> };
  Object.defineProperty(s.time, 'now', { get: () => now });
  s.add.image = chainableImage;
  h.create();
}

function chainableImage(): unknown {
  const p: unknown = new Proxy(() => p, { get: (_t, k) => (k === 'then' ? undefined : () => p) });
  return p;
}

/** Taps both, then fires the reveal timer. Harry-first by `gap` ms; gap 500 fuses, 0 misses. */
function attempt(gap: number): void {
  const [harry, helen] = actorsMade as [Actor, Actor];
  const before = h.timers.length;
  now = 0;
  harry.tap();
  now = gap;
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
    expect(h.panelButton('Retry')).toBeDefined();
    expect(h.panelButton('Skip for now')?.hidden).toBe(true);
    h.click(h.panelButton('Retry'));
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
    h.click(h.panelButton('Retry'));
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
