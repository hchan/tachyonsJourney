import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../../story/types';
import type { FakeEmitter, FakeNode } from '../testing/sceneHarness';

vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());

const { createSceneHarness } = await import('../testing/sceneHarness');
const { RedshiftGame, moveCard, slotAtX } = await import('./RedshiftGame');
const { judgeOrder } = await import('../../../core/redshift');

const spec: MiniGameSpec = {
  id: 'ch10.redshift',
  family: 'tap-sync',
  mission: 'Order the galaxies',
  howToPlay: 'Move the cards',
  hint: 'Redder means further',
};
const mk = (over: Partial<MiniGameInit> = {}): MiniGameInit =>
  ({
    chapterId: 'ch10',
    spec,
    difficulty: 'normal',
    reducedMotion: false,
    seed: 3,
    ...over,
  }) as MiniGameInit;

let h: ReturnType<typeof createSceneHarness<InstanceType<typeof RedshiftGame>>> | undefined;
afterEach(() => {
  h?.restore();
  h = undefined;
});

interface Priv {
  order: { id: number; distanceMpc: number }[];
  selected: number;
  input: { keyboard: FakeEmitter };
}
const priv = (): Priv => h?.scene as unknown as Priv;
function start(init: MiniGameInit = mk()): NonNullable<typeof h> {
  h = createSceneHarness(RedshiftGame, { init });
  h.create();
  return h;
}
const emit = (ev: string): void => void priv().input.keyboard.emit(ev);
const all = (): FakeNode[] =>
  (globalThis as unknown as { document: { body: FakeNode } }).document.body.all();
const cards = (): FakeNode[] => all().filter((n) => n.attrs['data-card'] !== undefined);
const dists = (): number[] => priv().order.map((g) => g.distanceMpc);

/** Solves with the keys: pick any card that sits after a further one and move it left. */
function solveByKeys(): void {
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 1; i < priv().order.length; i++) {
      if (dists()[i]! < dists()[i - 1]!) {
        h!.click(cards()[i]);
        emit('keydown-LEFT');
      }
    }
  }
}

describe('RedshiftGame', () => {
  it('starts unsolved, with one card per galaxy', () => {
    start();
    expect(priv().order).toHaveLength(4);
    expect(judgeOrder(priv().order as never).ok).toBe(false);
  });

  it('arrow keys move the chosen card', () => {
    start();
    const first = priv().order[0]!.id;
    emit('keydown-RIGHT');
    expect(priv().order[1]!.id).toBe(first);
    expect(priv().selected).toBe(1);
    emit('keydown-LEFT');
    expect(priv().order[0]!.id).toBe(first);
    emit('keydown-LEFT'); // already first: no change
    expect(priv().order[0]!.id).toBe(first);
  });

  it('a wrong order calls missed() and offers Skip after 2 misses', () => {
    start();
    emit('keydown-ENTER');
    expect(h!.cues.filter((c) => c === 'fail')).toHaveLength(1);
    expect(h!.results).toHaveLength(0);
    expect(h!.panelButton('Try again')?.hidden).toBe(false);
    h!.click(h!.panelButton('Try again'));
    emit('keydown-ENTER');
    expect(h!.cues.filter((c) => c === 'fail')).toHaveLength(2);
    expect(h!.panelButton('Skip for now')?.hidden).toBe(false);
    const status = all().find((n) => n.attrs['data-redshift-status'] !== undefined)!;
    expect(status.textContent).toMatch(/not quite/i);
  });

  it('the right order completes once', () => {
    start();
    solveByKeys();
    expect(dists()).toEqual([...dists()].sort((a, b) => a - b));
    emit('keydown-ENTER');
    expect(h!.results).toHaveLength(1);
    expect(h!.results[0]).toMatchObject({ outcome: 'won', failedAttempts: 0 });
    emit('keydown-ENTER');
    expect(h!.results).toHaveLength(1);
  });

  it('cards carry a shape and a nanometre value as text, not only colour', () => {
    start();
    const texts = all().flatMap((n) => [n.textContent, n.attrs['aria-label'] ?? '']);
    expect(texts.some((t) => /nm/.test(t) && /circle|square|triangle|diamond/.test(t))).toBe(true);
  });

  it('moveCard and slotAtX are pure helpers', () => {
    expect(moveCard([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
    expect(moveCard([1, 2, 3], 0, 5)).toEqual([1, 2, 3]);
    expect(slotAtX(-50, 4)).toBe(0);
    expect(slotAtX(5000, 4)).toBe(3);
  });

  it('leaves no DOM, listeners, timers or tweens after shutdown', () => {
    start();
    emit('keydown-RIGHT');
    emit('keydown-ENTER');
    h!.shutdown();
    expect(h!.liveDomNodes()).toBe(0);
    expect(h!.sceneListeners()).toBe(0);
    expect(priv().input.keyboard.listenerCount()).toBe(0);
    expect(h!.windowListeners()).toBe(0);
    expect(h!.timers.every((t) => t.removed)).toBe(true);
    expect(h!.tweens.every((t) => t.removed)).toBe(true);
  });
});
