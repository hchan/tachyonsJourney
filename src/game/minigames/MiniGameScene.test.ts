import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameResult, MiniGameSpec } from '../../story/types';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));

const { MiniGameFlow } = await import('./MiniGameScene');
const { buildPlaceholderDom } = await import('./PlaceholderMiniGame');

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

describe('buildPlaceholderDom', () => {
  it('shows mission and how-to-play text and a Done button that calls back', () => {
    const made: { tag: string; textContent: string; kids: unknown[]; click?: () => void }[] = [];
    const doc = {
      createElement: (tag: string) => {
        const el = {
          tag, textContent: '', kids: [] as unknown[], style: {} as Record<string, string>,
          setAttribute() {},
          appendChild(c: unknown) { el.kids.push(c); },
          addEventListener(_: string, f: () => void) { (el as { click?: () => void }).click = f; },
        };
        made.push(el);
        return el;
      },
    } as unknown as Document;
    const onDone = vi.fn();
    const { done } = buildPlaceholderDom(doc, spec, onDone);
    const texts = made.map((m) => m.textContent);
    expect(texts).toContain('Mission: Do the thing');
    expect(texts).toContain('How to play: Tap it');
    expect(texts).toContain('Done');
    (done as unknown as { click: () => void }).click();
    expect(onDone).toHaveBeenCalledOnce();
  });
});
