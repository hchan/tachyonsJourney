import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../../story/types';
import type { FakeEmitter, FakeNode } from '../testing/sceneHarness';

vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());
vi.mock('../winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('../testing/sceneHarness');
const { RedshiftGame, moveCard, slotAtX } = await import('./RedshiftGame');
const { winSparkle } = await import('../winSparkle');
const { judgeOrder, makeRound } = await import('../../../core/redshift');
const { MISSION_CLEAR } = await import('../MiniGameScene');

const spec: MiniGameSpec = {
  id: 'ch10.redshift',
  family: 'redshift-sort',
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

/** Solves round 1 and moves on to round 2 (no win yet). */
function finishRound1(): void {
  solveByKeys();
  emit('keydown-ENTER');
}
/** Solves both rounds. */
function solveAll(): void {
  finishRound1();
  solveByKeys();
  emit('keydown-ENTER');
}

let h: ReturnType<typeof createSceneHarness<InstanceType<typeof RedshiftGame>>> | undefined;
afterEach(() => {
  vi.mocked(winSparkle).mockClear();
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

/** Fires a pointer event on a card. The fake row is 800 wide and 600 tall, at 0,0. */
function pointer(card: FakeNode | undefined, type: string, clientX = 0, clientY = 100): void {
  for (const fn of card?.listeners[type] ?? []) fn({ pointerId: 1, clientX, clientY });
}
/** clientX at the middle of a slot (4 cards: row starts at 70 of 1280, slots are 280 wide). */
const slotX = (slot: number): number => ((70 + 280 * slot + 140) / 1280) * 800;
const drag = (from: number, to: number, clientY = 100): void => {
  pointer(cards()[from], 'pointerdown', slotX(from));
  pointer(cards()[from], 'pointerup', slotX(to), clientY);
};
const ids = (): number[] => priv().order.map((g) => g.id);
const disabled = (n: FakeNode | undefined): boolean =>
  (n as unknown as { disabled?: boolean }).disabled === true;
const byLabel = (l: string): FakeNode | undefined => all().find((n) => n.attrs['aria-label'] === l);
const chosenCount = (): number => all().filter((n) => n.textContent.startsWith('Chosen')).length;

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

  it('the first miss is free: hint, no panel, no missed(); the second calls it', () => {
    start();
    const before = ids();
    emit('keydown-ENTER');
    expect(h!.cues.filter((c) => c === 'fail')).toHaveLength(0);
    expect(h!.results).toHaveLength(0);
    expect(h!.panelButton('Try again')?.hidden ?? true).toBe(true);
    expect(ids()).toEqual(before);
    expect(cards().some(disabled)).toBe(false);
    const status = all().find((n) => n.attrs['data-redshift-status'] !== undefined)!;
    expect(status.textContent).toMatch(/^Not yet, and that's fine! Try again when you're ready\./);
    emit('keydown-ENTER');
    expect(h!.cues.filter((c) => c === 'fail')).toHaveLength(1);
    expect(h!.panelButton('Try again')?.hidden).toBe(false);
  });

  it('Enter on a button that is not a card or control (Hint, Close) does not check', () => {
    h = createSceneHarness(RedshiftGame, { init: mk(), browserButtons: true });
    h.create();
    const other = all().find((n) => n.tag === 'button' && !cards().includes(n));
    expect(other).toBeDefined();
    priv().input.keyboard.emit('keydown-ENTER', { target: other });
    expect(h.cues.filter((c) => c === 'fail')).toHaveLength(0);
    expect(all().find((n) => n.attrs['data-redshift-status'] !== undefined)?.textContent).not.toMatch(
      /^Not yet/,
    );
    emit('keydown-ENTER'); // a plain Enter still checks
    expect(all().find((n) => n.attrs['data-redshift-status'] !== undefined)?.textContent).toMatch(
      /^Not yet/,
    );
  });

  it('after Retry the free try is back', () => {
    start();
    emit('keydown-ENTER');
    emit('keydown-ENTER');
    h!.click(h!.panelButton('Try again'));
    emit('keydown-ENTER');
    expect(h!.cues.filter((c) => c === 'fail')).toHaveLength(1);
    expect(cards().some(disabled)).toBe(false);
    emit('keydown-ENTER');
    expect(h!.cues.filter((c) => c === 'fail')).toHaveLength(2);
  });

  it('names each control key in aria-keyshortcuts, and keeps them after a restart', () => {
    const want: Record<string, string> = {
      'Move left': 'ArrowLeft',
      'Move right': 'ArrowRight',
      Check: 'Enter',
    };
    for (let run = 0; run < 2; run++) {
      start();
      for (const [label, keys] of Object.entries(want))
        expect(all().find((n) => n.attrs['aria-label'] === label)?.attrs['aria-keyshortcuts']).toBe(
          keys,
        );
      emit('keydown-ENTER');
      emit('keydown-ENTER');
      h!.click(h!.panelButton('Try again'));
      for (const [label, keys] of Object.entries(want))
        expect(all().find((n) => n.attrs['aria-label'] === label)?.attrs['aria-keyshortcuts']).toBe(
          keys,
        );
      h!.shutdown();
      h!.restore();
      h = undefined;
    }
  });

  it('a miss marks the two cards the hint names, and the next move or retry clears them', () => {
    start();
    const first = judgeOrder(priv().order as never).firstWrong;
    emit('keydown-ENTER');
    const marked = (): number[] =>
      cards().flatMap((c, i) => (c.style.border === '6px dashed #ffd23f' ? [i] : []));
    const labelled = (): number[] =>
      cards().flatMap((c, i) => (c.attrs['aria-label']?.endsWith(', look at this one') ? [i] : []));
    expect(marked()).toEqual([first, first + 1]);
    expect(labelled()).toEqual([first, first + 1]);
    emit('keydown-RIGHT'); // a free miss leaves the cards live; a move clears the marks
    expect(marked()).toEqual([]);
    emit('keydown-ENTER');
    emit('keydown-ENTER');
    expect(marked()).toHaveLength(2);
    h!.click(h!.panelButton('Try again'));
    expect(marked()).toEqual([]);
    expect(labelled()).toEqual([]);
  });

  it('the right order completes once, after round 2', () => {
    start();
    finishRound1();
    solveByKeys();
    expect(dists()).toEqual([...dists()].sort((a, b) => a - b));
    emit('keydown-ENTER');
    expect(winSparkle).toHaveBeenCalledTimes(1);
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

  it('card readings show whole nanometres', () => {
    start();
    const texts = all().flatMap((n) => [n.textContent, n.attrs['aria-label'] ?? '']);
    const readings = texts.flatMap((t) => [...t.matchAll(/(\d[\d.]*) (?:nm|nanometres)/g)]);
    expect(readings.length).toBeGreaterThan(0);
    for (const m of readings) expect(m[1]).toMatch(/^\d+$/);
  });

  it('shows the plain caption', () => {
    start();
    expect(all().some((n) => /a billionth of a metre/.test(n.textContent))).toBe(true);
  });

  it('round 1 solved does not win; round 2 shows one more card, then win once', () => {
    start();
    const roundLine = (): string =>
      all().find((n) => n.attrs['data-redshift-round'] !== undefined)!.textContent;
    expect(roundLine()).toBe('Round 1 of 2');
    finishRound1();
    expect(h!.results).toHaveLength(0);
    expect(winSparkle).not.toHaveBeenCalled();
    expect(cards()).toHaveLength(5);
    expect(roundLine()).toBe('Round 2 of 2');
    expect(judgeOrder(priv().order as never).ok).toBe(false);
    solveByKeys();
    emit('keydown-ENTER');
    expect(h!.results).toHaveLength(1);
    expect(h!.results[0]).toMatchObject({ outcome: 'won' });
  });

  it('round line sits below the mission line, scaled with the UI', () => {
    start();
    const line = all().find((n) => n.attrs['data-redshift-round'] !== undefined)!;
    expect(line.style.cssText).toContain(`top:${MISSION_CLEAR}`);
    expect(line.style.cssText).not.toContain('top:12px');
  });

  it('round 2 uses seed+1 and win sparkle gets the reduced-motion flag', () => {
    start(mk({ reducedMotion: true }));
    finishRound1();
    const ids2 = priv().order.map((g) => g.id);
    const round = makeRound(4, 5) as { id: number }[];
    const expected = judgeOrder(round as never).ok ? [...round].reverse() : round;
    expect(ids2).toEqual(expected.map((g) => g.id));
    solveByKeys();
    emit('keydown-ENTER');
    expect(winSparkle).toHaveBeenCalledWith(
      expect.anything(),
      expect.any(Number),
      expect.any(Number),
      true,
    );
  });

  it('gentle rounds have 3 then 4 cards', () => {
    start(mk({ difficulty: 'gentle' }));
    expect(cards()).toHaveLength(3);
    finishRound1();
    expect(cards()).toHaveLength(4);
  });

  it('retry and skip work in round 2; Try it easier rebuilds round 2 with 4 cards', () => {
    start();
    finishRound1();
    emit('keydown-ENTER');
    emit('keydown-ENTER');
    h!.click(h!.panelButton('Try again'));
    expect(cards()).toHaveLength(5);
    expect(cards().some(disabled)).toBe(false);
    emit('keydown-ENTER');
    emit('keydown-ENTER');
    h!.click(h!.panelButton('Try it easier'));
    expect(cards()).toHaveLength(4);
    expect(h!.results).toHaveLength(0);
    emit('keydown-ENTER');
    emit('keydown-ENTER');
    h!.click(h!.panelButton('Skip for now'));
    expect(h!.results[0]).toMatchObject({ outcome: 'skipped' });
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

  it('dragging a card to a slot reorders, and the click after it does not re-select the start card', () => {
    start();
    const before = ids();
    drag(0, 3);
    expect(ids()).toEqual([before[1], before[2], before[3], before[0]]);
    expect(priv().selected).toBe(3);
    h!.click(cards()[0]); // the click a touch drag still fires on the start card
    expect(priv().selected).toBe(3);
    h!.click(cards()[1]); // the next real click works
    expect(priv().selected).toBe(1);
  });

  it('a tap (press and release on one card) selects it', () => {
    start();
    const before = ids();
    drag(2, 2);
    h!.click(cards()[2]);
    expect(ids()).toEqual(before);
    expect(priv().selected).toBe(2);
  });

  it('pointercancel and a release outside the row clear the drag', () => {
    start();
    const before = ids();
    pointer(cards()[0], 'pointerdown', slotX(0));
    pointer(cards()[0], 'pointercancel');
    pointer(cards()[0], 'pointerup', slotX(3));
    expect(ids()).toEqual(before);
    drag(0, 3, -50); // released above the row
    expect(ids()).toEqual(before);
    // and the flag did not leak: a click right after still selects
    h!.click(cards()[1]);
    expect(priv().selected).toBe(1);
  });

  it('the chosen card has a text cue as well as the border', () => {
    start();
    expect(chosenCount()).toBe(1);
    h!.click(cards()[2]);
    expect(chosenCount()).toBe(1);
    expect(cards()[2]!.firstElementChild?.textContent.startsWith('Chosen')).toBe(true);
  });

  it('cards are disabled while the attempt panel shows; Retry restores the order and re-enables', () => {
    start();
    const before = ids();
    emit('keydown-RIGHT');
    expect(ids()).not.toEqual(before);
    emit('keydown-ENTER');
    emit('keydown-ENTER');
    expect(cards().every(disabled)).toBe(true);
    emit('keydown-RIGHT'); // ignored while the panel is up
    h!.click(h!.panelButton('Try again'));
    expect(ids()).toEqual(before);
    expect(priv().selected).toBe(0);
    expect(cards().some(disabled)).toBe(false);
    expect(['Move left', 'Move right', 'Check'].some((l) => disabled(byLabel(l)))).toBe(
      false,
    );
  });

  it('a held Enter answers once; held arrows still move', () => {
    start();
    const kb = priv().input.keyboard;
    kb.emit('keydown-RIGHT', { repeat: true });
    kb.emit('keydown-RIGHT', { repeat: true });
    expect(priv().selected).toBe(2);
    const check = vi.spyOn(h!.scene as unknown as { check(): void }, 'check');
    kb.emit('keydown-ENTER', { repeat: false });
    kb.emit('keydown-ENTER', { repeat: true });
    kb.emit('keydown-ENTER', { repeat: true });
    expect(check).toHaveBeenCalledTimes(1);
  });

  it('Skip reports skipped after 2 misses', () => {
    start();
    for (let i = 0; i < 2; i++) emit('keydown-ENTER');
    h!.click(h!.panelButton('Try again'));
    for (let i = 0; i < 2; i++) emit('keydown-ENTER');
    h!.click(h!.panelButton('Skip for now'));
    expect(h!.results).toHaveLength(1);
    expect(h!.results[0]).toMatchObject({ outcome: 'skipped', failedAttempts: 2 });
  });

  it('"Try it easier" rebuilds a 3-card round', () => {
    start();
    expect(cards()).toHaveLength(4);
    emit('keydown-ENTER');
    emit('keydown-ENTER');
    h!.click(h!.panelButton('Try it easier'));
    expect(priv().order).toHaveLength(3);
    expect(cards()).toHaveLength(3);
    expect(cards().some(disabled)).toBe(false);
    solveAll();
    expect(h!.results[0]).toMatchObject({ outcome: 'won' });
    h!.shutdown();
    expect(h!.liveDomNodes()).toBe(0);
  });

  it('the win line carries the established tag', () => {
    start();
    solveAll();
    const status = all().find((n) => n.attrs['data-redshift-status'] !== undefined)!;
    expect(status.textContent).toMatch(/usually means a galaxy further away/);
    expect(status.textContent).toMatch(/established science/);
  });

  it('reads its intro and win line from the spec, tag included', () => {
    start(
      mk({
        spec: {
          ...spec,
          howToPlay: 'Custom intro words',
          tip: { id: 't', title: 'T', body: 'Custom tip body', tag: 'best-idea' },
        },
      }),
    );
    const status = all().find((n) => n.attrs['data-redshift-status'] !== undefined)!;
    expect(status.textContent).toBe('Custom intro words');
    solveAll();
    expect(status.textContent).toMatch(/Custom tip body/);
    expect(status.textContent).toMatch(/best idea science/i);
    expect(status.textContent).not.toMatch(/established/);
  });
});

describe('RedshiftGame guide text', () => {
  it('shows the spec howToPlay (Ingrid line from data) and has no placeholder marker', async () => {
    const line = 'Ingrid says: space stretches light redder.';
    start(mk({ spec: { ...spec, howToPlay: line } }));
    const status = all().find((n) => n.attrs['data-redshift-status'] !== undefined);
    expect(status?.textContent).toBe(line);
    const { readFileSync } = await import('node:fs');
    const src = readFileSync(new URL('./RedshiftGame.ts', import.meta.url), 'utf8');
    expect(src).not.toMatch(/placeholder/i);
  });
});

describe('RedshiftGame restart and mid-drag shutdown', () => {
  it('shutting down after a pointerdown with no pointerup, then starting twice, leaks nothing', () => {
    start();
    const counts = (): number[] => [
      priv().input.keyboard.listenerCount(),
      h!.sceneListeners(),
      h!.windowListeners(),
      all().length,
      cards().length,
      all().filter((n) => n.attrs['data-redshift-row'] !== undefined).length,
    ];
    const first = counts();
    expect(first[5]).toBe(1);
    pointer(cards()[1], 'pointerdown', slotX(1)); // press, never release
    expect((priv() as unknown as { dragFrom: number }).dragFrom).toBe(1);
    h!.shutdown();
    expect(all().filter((n) => n.attrs['data-redshift-row'] !== undefined)).toHaveLength(0);
    expect(priv().input.keyboard.listenerCount()).toBe(0);
    expect(h!.sceneListeners()).toBe(0);
    expect(h!.windowListeners()).toBe(0);
    let prev: number[] | undefined;
    for (let run = 0; run < 2; run++) {
      h!.create();
      expect((priv() as unknown as { dragFrom: number }).dragFrom).toBe(-1);
      const now = counts();
      // Scene listener count is lower than on the very first start (harness-owned ones are not re-added).
      expect(now.filter((_, i) => i !== 1)).toEqual(first.filter((_, i) => i !== 1));
      if (prev) expect(now).toEqual(prev);
      prev = now;
      pointer(cards()[2], 'pointerdown', slotX(2));
      h!.shutdown();
      expect(h!.liveDomNodes()).toBe(0);
    }
  });
});

describe('RedshiftGame visible key hints', () => {
  it('shows an aria-hidden key span in each control and keeps the aria-label', () => {
    start();
    const want: Record<string, string> = {
      'Move left': '← Move left',
      'Move right': '→ Move right',
      Check: 'Enter Check',
    };
    for (const [label, visible] of Object.entries(want)) {
      const b = byLabel(label)!;
      expect(b.tag).toBe('button');
      const span = b.children[0]!;
      expect(span.attrs['aria-hidden']).toBe('true');
      expect(span.textContent).toBe(visible);
    }
  });
});

describe('RedshiftGame high contrast', () => {
  type Call = { m: string; a: unknown[] };
  function run(hc: boolean): { calls: Call[]; card: FakeNode } {
    const calls: Call[] = [];
    const proxy: unknown = new Proxy(() => proxy, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: unknown[]) => {
              calls.push({ m: String(m), a });
              return proxy;
            },
    });
    h = createSceneHarness(RedshiftGame, { init: mk() });
    // The harness's fake document has no <html>; give it one carrying the flag.
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    h.create();
    (h.scene as unknown as { gfx: unknown }).gfx = proxy;
    (h.scene as unknown as { draw(): void }).draw();
    return { calls, card: cards()[0]! };
  }

  it('uses black cards with a 3 px white border and a white strip outline', () => {
    const { calls, card } = run(true);
    expect(card.style.cssText).toContain('background:#000;border:3px solid #fff;');
    expect(card.style.cssText).not.toContain('#303030');
    const i = calls.findIndex((c) => c.m === 'strokeRect');
    expect(i).toBeGreaterThan(-1);
    const ls = calls
      .slice(0, i)
      .filter((c) => c.m === 'lineStyle')
      .at(-1)?.a;
    expect(ls).toEqual([3, 0xffffff, 1]);
  });

  it('leaves the look unchanged without the attribute', () => {
    const { calls, card } = run(false);
    expect(card.style.cssText).toContain('background:#303030;');
    expect(card.style.cssText).not.toContain('border:3px');
    expect(calls.some((c) => c.m === 'strokeRect')).toBe(false);
  });
});
