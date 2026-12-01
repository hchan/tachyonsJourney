import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../../story/types';

vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());

const { createSceneHarness } = await import('../testing/sceneHarness');
const { ZoneBandGame } = await import('./ZoneBandGame');

const spec: MiniGameSpec = {
  id: 'ch04.game',
  family: 'tap-sync',
  mission: 'Mission text',
  howToPlay: 'How to play text',
  hint: 'Shared hint text',
};
const init = { chapterId: 'ch04-escape-into-the-vacuum', spec, difficulty: 'normal', reducedMotion: false, seed: 1 } as MiniGameInit;

type H = ReturnType<typeof createSceneHarness<InstanceType<typeof ZoneBandGame>>>;
function prepare(h: H): void {
  expect(h.scene).toBeDefined();
}
/** Holding nothing lets the planet drift out of the band until the attempt fails. */
function forceMiss(h: H): void {
  for (let i = 0; i < 5000 && h.panelButton('Try again')?.hidden !== false; i += 1) h.update(50);
}

let h: ReturnType<typeof createSceneHarness<InstanceType<typeof ZoneBandGame>>>;
afterEach(() => h?.restore());

describe('ZoneBandGame attempt panel', () => {
  it('shows the shared panel on a miss, Skip from the 2nd miss, and tears down', () => {
    h = createSceneHarness(ZoneBandGame, { init });
    prepare(h);
    h.create();
    expect(h.panelButton('Try again')?.hidden ?? true).toBe(true);

    forceMiss(h);
    expect(h.panelButton('Try again')?.hidden).toBe(false);
    expect(h.panelButton('Skip for now')?.hidden).toBe(true);
    expect(h.panelButton('Retry')).toBeUndefined();
    expect(h.panelButton('Skip')).toBeUndefined();

    h.click(h.panelButton('Try again'));
    expect(h.panelButton('Try again')?.hidden).toBe(true);

    forceMiss(h);
    expect(h.panelButton('Skip for now')?.hidden).toBe(false);
    expect(h.cues).toEqual(['fail', 'fail']);
    h.click(h.panelButton('Skip for now'));
    expect(h.results).toEqual([
      { chapterId: 'ch04-escape-into-the-vacuum', miniGameId: 'ch04.game', outcome: 'skipped', failedAttempts: 2 },
    ]);

    h.shutdown();
    expect(h.liveDomNodes()).toBe(0);
    expect(h.windowListeners()).toBe(0);
    expect(h.sceneListeners()).toBe(0);
    expect(h.timers.every((t) => t.removed)).toBe(true);
    expect(h.tweens.every((t) => t.removed)).toBe(true);
  });
});
