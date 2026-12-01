import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameResult, MiniGameSpec } from '../../story/types';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));

vi.mock('../ui/stageFrame', () => ({
  createStageFrame: () => ({ el: { append: () => {} }, destroy: () => {} }),
}));

const { MiniGameFlow, MiniGameScene } = await import('./MiniGameScene');

const spec: MiniGameSpec = {
  id: 'demo',
  family: 'tap-sync',
  mission: 'Do the thing',
  howToPlay: 'Tap it',
  hint: 'Gently',
};
const init = { chapterId: 'ch02-lost-and-alone', spec, difficulty: 'normal', reducedMotion: false, seed: 1 } as MiniGameInit;

function make() {
  const results: MiniGameResult[] = [];
  return { results, flow: new MiniGameFlow(init, (r) => results.push(r)) };
}

describe('MiniGameFlow', () => {
  it('finishes exactly once', () => {
    const { flow, results } = make();
    expect(flow.win()).toBe(true);
    expect(flow.win()).toBe(false);
    flow.fail();
    flow.fail();
    expect(flow.skip()).toBe(false);
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ outcome: 'won', miniGameId: 'demo', failedAttempts: 0 });
  });

  it('offers skip only after 2 fails and refuses it earlier', () => {
    const { flow, results } = make();
    flow.fail();
    expect(flow.skipAvailable).toBe(false);
    expect(flow.skip()).toBe(false);
    flow.fail();
    expect(flow.skipAvailable).toBe(true);
    expect(flow.skip()).toBe(true);
    expect(results).toEqual([
      { chapterId: 'ch02-lost-and-alone', miniGameId: 'demo', outcome: 'skipped', failedAttempts: 2 },
    ]);
  });

  it('has no losing outcome: many fails still allow a win', () => {
    const { flow, results } = make();
    for (let i = 0; i < 10; i++) flow.fail();
    expect(flow.finished).toBe(false);
    flow.win();
    expect(results[0]?.outcome).toBe('won');
  });
});

describe('mountOverlay pointer-events', () => {
  class Probe extends (MiniGameScene as unknown as new () => Record<string, unknown>) {
    mount(node: unknown): unknown {
      return (this as unknown as { mountOverlay(n: unknown): unknown }).mountOverlay(node);
    }
  }
  it('leaves pointer-events as the caller set it', () => {
    const probe = Object.assign(new Probe(), {
      game: { canvas: {}, scale: {} },
      domNodes: [],
    });
    vi.stubGlobal('document', {});
    vi.stubGlobal('window', {});
    for (const value of ['', 'none', 'auto']) {
      const node = { style: { pointerEvents: value } };
      probe.mount(node);
      expect(node.style.pointerEvents).toBe(value);
    }
    vi.unstubAllGlobals();
  });

  it('full-canvas and strip roots are none; panel buttons are auto', () => {
    const read = (f: string): string => readFileSync(new URL(f, import.meta.url), 'utf8');
    expect(read('./zone/ZoneBandGame.ts')).toMatch(/inset:0;pointer-events:none/);
    expect(read('./dodge/DodgeGame.ts')).toMatch(/bottom:12px;[^']*pointer-events:none/);
    expect(read('./timing/TimingRingGame.ts')).not.toMatch(/style\.pointerEvents/);
    expect(read('./ratio/RatioMixerGame.ts')).not.toMatch(/style\.pointerEvents/);
    const panel = read('./attemptPanel.ts');
    expect(panel.match(/padding:8px 20px;pointer-events:auto/g)).toHaveLength(2);
    expect(panel).toMatch(/overflow:auto/);
    expect(panel).toMatch(/box-sizing:border-box/);
  });
});

describe('sound cue events', () => {
  function cued() {
    const cues: string[] = [];
    const flow = new MiniGameFlow(init, () => {}, (id) => cues.push(id));
    return { cues, flow };
  }

  it('emits one cue per outcome and none once finished', () => {
    const a = cued();
    a.flow.fail();
    a.flow.fail();
    a.flow.skip();
    a.flow.skip();
    a.flow.fail();
    a.flow.win();
    expect(a.cues).toEqual(['fail', 'fail', 'skip']);

    const b = cued();
    b.flow.win();
    b.flow.win();
    b.flow.fail();
    expect(b.cues).toEqual(['success']);
  });

  it('is silent for a refused skip and for unavailable()', () => {
    const a = cued();
    a.flow.skip();
    a.flow.fail();
    a.flow.skip();
    expect(a.cues).toEqual(['fail']);
    const b = cued();
    b.flow.unavailable();
    expect(b.cues).toEqual([]);
  });

  it('the scene emits SOUND_CUE_EVENT on game.events', async () => {
    const { SOUND_CUE_EVENT } = await import('../../core/audio/cueEvents');
    const emitted: unknown[][] = [];
    class Probe extends (MiniGameScene as unknown as new () => Record<string, unknown>) {}
    const scene = Object.assign(new Probe(), {
      game: { events: { emit: (...a: unknown[]) => emitted.push(a) } },
      events: { once: () => {}, emit: () => {} },
    }) as unknown as { init(d: unknown): void; win(): void; fail(): boolean };
    scene.init({ init });
    scene.fail();
    scene.win();
    scene.win();
    expect(emitted).toEqual([[SOUND_CUE_EVENT, 'fail'], [SOUND_CUE_EVENT, 'success']]);
  });
});
