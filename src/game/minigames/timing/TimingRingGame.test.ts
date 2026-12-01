import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../../story/types';

vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());

const { createSceneHarness } = await import('../testing/sceneHarness');
const { TimingRingGame } = await import('./TimingRingGame');

const spec: MiniGameSpec = {
  id: 'ch09.game',
  family: 'tap-sync',
  mission: 'Mission text',
  howToPlay: 'How to play text',
  hint: 'Shared hint text',
};
const init = { chapterId: 'ch09-smartest-man', spec, difficulty: 'normal', reducedMotion: false, seed: 1 } as MiniGameInit;

type H = ReturnType<typeof createSceneHarness<InstanceType<typeof TimingRingGame>>>;
interface FakeTime { now: number }
function prepare(h: H): void {
  const s = h.scene as unknown as { time: FakeTime; add: object };
  s.time.now = 0;
  const chain: unknown = new Proxy(() => chain, { get: (_t, k) => (k === "then" ? undefined : () => chain) });
  Object.assign(s.add, { circle: () => chain, zone: () => chain });
}
/** Tapping at time 0 is far from the furthest point: a miss. */
function forceMiss(h: H): void {
  (h.scene as unknown as { onTap(): void }).onTap();
}

let h: ReturnType<typeof createSceneHarness<InstanceType<typeof TimingRingGame>>>;
afterEach(() => h?.restore());

describe('TimingRingGame attempt panel', () => {
  it('shows the shared panel on a miss, Skip from the 2nd miss, and tears down', () => {
    h = createSceneHarness(TimingRingGame, { init });
    prepare(h);
    h.create();
    expect(h.panelButton('Retry')?.hidden ?? true).toBe(true);

    forceMiss(h);
    expect(h.panelButton('Retry')?.hidden).toBe(false);
    expect(h.panelButton('Skip for now')?.hidden).toBe(true);
    expect(h.panelButton('Try again')).toBeUndefined();
    expect(h.panelButton('Skip')).toBeUndefined();

    h.click(h.panelButton('Retry'));
    expect(h.panelButton('Retry')?.hidden).toBe(true);

    forceMiss(h);
    expect(h.panelButton('Skip for now')?.hidden).toBe(false);
    expect(h.cues).toEqual(['fail', 'fail']);
    h.click(h.panelButton('Skip for now'));
    expect(h.results).toEqual([
      { chapterId: 'ch09-smartest-man', miniGameId: 'ch09.game', outcome: 'skipped', failedAttempts: 2 },
    ]);

    h.shutdown();
    expect(h.liveDomNodes()).toBe(0);
    expect(h.windowListeners()).toBe(0);
    expect(h.sceneListeners()).toBe(0);
    expect(h.timers.every((t) => t.removed)).toBe(true);
    expect(h.tweens.every((t) => t.removed)).toBe(true);
  });

  it('ignores taps while the panel is open, and counts again after Retry', () => {
    h = createSceneHarness(TimingRingGame, { init });
    prepare(h);
    h.create();
    forceMiss(h);
    forceMiss(h);
    forceMiss(h);
    expect(h.cues).toEqual(['fail']);
    h.click(h.panelButton('Retry'));
    forceMiss(h);
    expect(h.cues).toEqual(['fail', 'fail']);
  });
});
