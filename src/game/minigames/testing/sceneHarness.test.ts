import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../../story/types';

vi.mock('phaser', async () => (await import('./sceneHarness')).phaserMock());

const { MiniGameScene } = await import('../MiniGameScene');
const { createSceneHarness } = await import('./sceneHarness');

const spec: MiniGameSpec = {
  id: 'tiny',
  family: 'tap-sync',
  mission: 'Tap',
  howToPlay: 'Tap it',
  hint: 'Gently',
};
const init = { chapterId: 'ch02-lost-and-alone', spec, difficulty: 'normal', reducedMotion: false, seed: 1 } as MiniGameInit;

class Tiny extends MiniGameScene {
  elapsed = 0;
  resets = 0;
  protected build(): void {
    this.onTeardown(() => {});
    this.time.addEvent({ delay: 1000 });
    this.tweens.add({ targets: {}, duration: 500 });
  }
  protected resetAttempt(): void {
    this.resets += 1;
  }
  update(_time: number, delta: number): void {
    this.elapsed += delta;
  }
  get reduced(): boolean {
    return this.miniInit.reducedMotion;
  }
  miss(): void {
    this.missed();
  }
  succeed(): void {
    this.win();
  }
}

let h: ReturnType<typeof createSceneHarness<Tiny>>;
afterEach(() => h?.restore());

describe('scene harness', () => {
  it('runs miss, Retry, Skip and shutdown without leaving DOM behind', () => {
    h = createSceneHarness(Tiny, { init });
    h.create();
    h.update(16);
    h.update(16);
    expect(h.scene.elapsed).toBe(32);

    h.scene.miss();
    expect(h.panelButton('Retry')?.hidden).toBe(false);
    expect(h.panelButton('Skip for now')?.hidden).toBe(true);
    h.click(h.panelButton('Retry'));
    expect(h.scene.resets).toBe(1);

    h.scene.miss();
    expect(h.panelButton('Skip for now')?.hidden).toBe(false);
    expect(h.liveDomNodes()).toBeGreaterThan(0);
    expect(h.windowListeners()).toBe(1);
    h.click(h.panelButton('Skip for now'));

    expect(h.results).toEqual([
      { chapterId: 'ch02-lost-and-alone', miniGameId: 'tiny', outcome: 'skipped', failedAttempts: 2 },
    ]);
    expect(h.finishEvents).toEqual(h.results);
    expect(h.cues).toEqual(['fail', 'fail', 'skip']);

    h.shutdown();
    expect(h.liveDomNodes()).toBe(0);
    expect(h.windowListeners()).toBe(0);
    expect(h.sceneListeners()).toBe(0);
    expect(h.timers.every((t) => t.removed)).toBe(true);
    expect(h.tweens.every((t) => t.removed)).toBe(true);
  });

  it('passes registry values to the scene', () => {
    h = createSceneHarness(Tiny, { init, registry: { reducedMotion: true } });
    h.create();
    expect(h.scene.reduced).toBe(true);
    h.shutdown();
  });

  it('reports a win once', () => {
    h = createSceneHarness(Tiny, { init });
    h.create();
    h.scene.succeed();
    h.scene.succeed();
    expect(h.results.map((r) => r.outcome)).toEqual(['won']);
    h.shutdown();
  });
});
