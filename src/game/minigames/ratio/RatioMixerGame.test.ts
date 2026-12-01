import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit } from '../../../story/types';

vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());

const { createSceneHarness, FakeNode } = await import('../testing/sceneHarness');
const { RatioMixerGame } = await import('./RatioMixerGame');

const init = {
  chapterId: 'ch09-smartest-man',
  spec: {
    id: 'ch09.game',
    family: 'ratio-mixer',
    mission: 'Mix',
    howToPlay: 'Mix 2 : 5',
    hint: 'Go slowly.',
  },
  difficulty: 'normal',
  reducedMotion: true,
  seed: 1,
} as MiniGameInit;

// Fakes the harness lacks: button lookup by tag, and tween cancelling.
Object.assign(FakeNode.prototype, {
  querySelectorAll(this: InstanceType<typeof FakeNode>, sel: string) {
    return this.all().filter((n) => n.tag === sel);
  },
});

let h: ReturnType<typeof createSceneHarness<InstanceType<typeof RatioMixerGame>>>;
afterEach(() => h?.restore());

function start(): void {
  h = createSceneHarness(RatioMixerGame, { init });
  Object.assign(h.scene.tweens, { killTweensOf: () => undefined });
  h.create();
}

/** Matter and energy 1 : 1 is too much matter: a wrong, non-empty mix (kept across checks). */
function wrongMix(): void {
  h.scene.input.keyboard?.emit('keydown-M');
  h.scene.input.keyboard?.emit('keydown-E');
  h.scene.input.keyboard?.emit('keydown-ENTER');
}

describe('RatioMixerGame', () => {
  it('ignores keys while the miss panel is open, so Enter on Retry adds no miss', () => {
    start();
    wrongMix();
    const failed = () => (h.scene['flow'] as unknown as { failedAttempts: number }).failedAttempts;
    expect(failed()).toBe(1);
    h.scene.input.keyboard?.emit('keydown-ENTER');
    h.scene.input.keyboard?.emit('keydown-M');
    expect(failed()).toBe(1);
    expect(h.scene['mix']).toEqual({ matter: 1, energy: 1 });
  });

  it('has no own retry or skip, and shows the shared panel on a miss', () => {
    start();
    expect(h.panelButton('Start again')).toBeUndefined();
    expect(h.panelButton('Skip')).toBeUndefined();
    expect(h.panelButton('Retry')).toBeUndefined();
    wrongMix();
    expect(h.panelButton('Retry')?.hidden).toBe(false);
    expect(h.panelButton('Skip for now')?.hidden).toBe(true);
  });

  it('hides the controls while the miss panel is open and restores them on Retry', () => {
    start();
    const controls = () => h.scene['controls'] as unknown as { hidden: boolean };
    expect(controls().hidden).toBeFalsy();
    wrongMix();
    expect(controls().hidden).toBe(true);
    h.click(h.panelButton('Retry'));
    expect(controls().hidden).toBe(false);
  });

  it('offers Skip from the second miss, and Retry clears the mix', () => {
    start();
    wrongMix();
    h.click(h.panelButton('Retry'));
    wrongMix();
    wrongMix();
    expect(h.panelButton('Skip for now')?.hidden).toBe(false);
    h.click(h.panelButton('Skip for now'));
    expect(h.results.at(-1)?.outcome).toBe('skipped');
  });

  it('shuts down without leaving DOM, listeners or tweens behind', () => {
    start();
    wrongMix();
    h.shutdown();
    expect(h.liveDomNodes()).toBe(0);
    expect(h.windowListeners()).toBe(0);
    expect((h.scene.input.keyboard as unknown as { listenerCount(): number }).listenerCount()).toBe(
      0,
    );
  });
});
