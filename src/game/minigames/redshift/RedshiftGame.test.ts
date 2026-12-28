import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../../story/types';
import type { FakeEmitter, FakeNode } from '../testing/sceneHarness';
import { contrastRatio } from '../../../core/contrast';
import { HIT_CSS } from '../../../core/uiScale';

vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());
vi.mock('../winSparkle', () => ({ winSparkle: vi.fn() }));

const { createSceneHarness } = await import('../testing/sceneHarness');
const { RedshiftGame, moveCard, slotAtX } = await import('./RedshiftGame');
const { winSparkle } = await import('../winSparkle');
const { judgeOrder, makeRound } = await import('../../../core/redshift');
const { MISSION_CLEAR } = await import('../MiniGameScene');
const { spectrumColour } = await import('../spectrum');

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
    expect(
      all().find((n) => n.attrs['data-redshift-status'] !== undefined)?.textContent,
    ).not.toMatch(/^Not yet/);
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

  it('puts the win sparkle mid-world, not mid-buffer, on a 2560x1440 scale', () => {
    start();
    (h!.scene as unknown as { scale: unknown }).scale = { width: 2560, height: 1440 };
    solveAll();
    expect(vi.mocked(winSparkle).mock.calls[0]?.slice(1, 3)).toEqual([640, 360]);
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
    expect(['Move left', 'Move right', 'Check'].some((l) => disabled(byLabel(l)))).toBe(false);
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
    expect(card.style.cssText).not.toContain('#1e2859');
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
    expect(card.style.cssText).toContain('background:#1e2859;');
    expect(card.style.cssText).not.toContain('border:3px');
    expect(calls.some((c) => c.m === 'strokeRect')).toBe(false);
  });
});

describe('RedshiftGame at a large text size', () => {
  type Box = { left: number; top: number; width: number; height: number };
  const box = (top: number, height: number, left = 0, width = 800): Box => ({
    left,
    top,
    width,
    height,
  });
  const by = (attr: string): FakeNode => all().find((n) => n.attrs[attr] !== undefined)!;
  const place = (n: FakeNode, b: Box): void => {
    n.getBoundingClientRect = () => b;
  };
  const resize = (): void => {
    (h!.scene as unknown as { game: { scale: FakeEmitter } }).game.scale.emit('resize');
  };
  const parts = () => {
    const status = by('data-redshift-status');
    return {
      scroll: by('data-redshift-scroll'),
      row: by('data-redshift-row'),
      round: by('data-redshift-round'),
      caption: all().find((n) => n.tag === 'p' && /a billionth of a metre/.test(n.textContent))!,
      status,
      controls: status.parent!,
      bar: byLabel('Check')!.parent!,
    };
  };
  /** The normal layout with everything clear of everything else. */
  function clearLayout(): void {
    const p = parts();
    place(p.round, box(100, 40));
    place(p.row, box(250, 100));
    place(p.caption, box(406, 40));
    place(p.controls, box(500, 100));
    for (const c of cards()) {
      place(c, box(250, 100));
      place(c.firstElementChild!, box(260, 80));
    }
  }
  const collisions: Record<string, () => void> = {
    'the round line runs into the cards': () => place(parts().round, box(256, 40)),
    'a card text spills out of its card': () =>
      place(cards()[1]!.firstElementChild!, box(260, 150)),
    'the explanation runs into the bottom block': () => place(parts().controls, box(420, 180)),
  };
  function textSize(size: string | null): void {
    // The harness's fake document has no <html>; give it one carrying the setting.
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-text-size' ? size : null),
    };
  }
  const isStacked = (): boolean => parts().scroll.style.cssText!.includes('flex-direction:column');

  it.each(Object.keys(collisions))('stacks in one column when %s', (name) => {
    start();
    textSize('max');
    const css = (): string[] => {
      const p = parts();
      return [p.row, p.round, p.caption, p.status, p.controls].map((n) => n.style.cssText!);
    };
    clearLayout();
    resize();
    expect(isStacked()).toBe(false);
    const before = css();
    collisions[name]!();
    resize();
    expect(isStacked()).toBe(true);
    const p = parts();
    expect(p.scroll.style.cssText).toContain(`top:${MISSION_CLEAR}`);
    expect(p.scroll.style.cssText).toContain('overflow:hidden auto');
    // What the child reads, top to bottom; the buttons stay at the foot.
    const order = [p.round, p.row, p.status, p.caption].map((n) =>
      Number(/order:(\d)/.exec(n.style.cssText!)![1]),
    );
    expect(order).toEqual([1, 2, 3, 5]);
    expect(p.bar.style.cssText).toContain('position:sticky;bottom:0');
    for (const c of cards()) {
      expect(c.style.position).toBe('static');
      expect(c.style.height).toBe('auto');
      expect(c.children[1]!.style.display).toBe('block');
    }
    clearLayout();
    resize();
    expect(isStacked()).toBe(false);
    expect(css()).toEqual(before);
    for (const c of cards()) {
      expect(c.style.position).toBe('absolute');
      expect(c.style.height).toBe('100%');
      expect(c.children[1]!.style.display).toBe('none');
    }
  });

  it('at the normal text size, stacks only for words that do not fit their card', () => {
    start();
    textSize('normal');
    clearLayout();
    collisions['the round line runs into the cards']!();
    collisions['the explanation runs into the bottom block']!();
    resize();
    expect(isStacked()).toBe(false);
    expect(parts().scroll.style.cssText).toBe('display:contents;');
    collisions['a card text spills out of its card']!();
    resize();
    expect(isStacked()).toBe(true);
    clearLayout();
    resize();
    expect(isStacked()).toBe(false);
  });

  it('judges the fit with every card chosen and marked, so play never switches the layout', () => {
    start();
    textSize('normal');
    clearLayout();
    // Words that only run past their card when it is both chosen and marked.
    const tight = (): void => {
      for (const c of cards()) {
        const text = c.firstElementChild!;
        text.getBoundingClientRect = () => {
          const worst =
            text.textContent.startsWith('Chosen') && !!c.style.border?.includes('dashed');
          return box(260, worst ? 150 : 80);
        };
      }
    };
    tight();
    resize();
    expect(isStacked()).toBe(true);
    // Measuring leaves no trace on the cards.
    expect(chosenCount()).toBe(1);
    expect(cards().map((c) => c.style.border)).toEqual([
      '4px solid #fff',
      '2px solid #888',
      '2px solid #888',
      '2px solid #888',
    ]);
    const steps: Record<string, () => void> = {
      'choosing a card': () => h!.click(cards()[2]),
      'moving it': () => emit('keydown-LEFT'),
      'a miss': () => emit('keydown-ENTER'),
    };
    for (const [name, step] of Object.entries(steps)) {
      step();
      expect(isStacked(), name).toBe(true);
    }
    expect(cards().filter((c) => c.style.border === '6px dashed #ffd23f')).toHaveLength(2);
  });

  it('draws each strip in its card, not on the canvas under the text', () => {
    start();
    textSize('max');
    const fills: unknown[] = [];
    const proxy: unknown = new Proxy(() => proxy, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: unknown[]) => {
              if (m === 'fillRect') fills.push(a);
              return proxy;
            },
    });
    (h!.scene as unknown as { gfx: unknown }).gfx = proxy;
    clearLayout();
    resize();
    expect(fills.length).toBeGreaterThan(0);
    fills.length = 0;
    collisions['the round line runs into the cards']!();
    resize();
    expect(fills).toEqual([]);
    const order = priv().order as unknown as { observedNm: number }[];
    const ticks = cards().map((c) => Number.parseFloat(c.children[1]!.children[0]!.style.left!));
    // Redder reads further right.
    const rank = (xs: number[]): number[] =>
      xs.map((x) => [...xs].sort((a, b) => a - b).indexOf(x));
    expect(rank(ticks)).toEqual(rank(order.map((g) => g.observedNm)));
  });

  it('keeps the buttons clear of the Privacy link', () => {
    start();
    textSize('max');
    (document as unknown as { getElementById: unknown }).getElementById = (id: string) =>
      id === 'privacy-link' ? { getBoundingClientRect: () => box(560, 44, 700, 90) } : null;
    clearLayout();
    collisions['the round line runs into the cards']!();
    place(parts().scroll, box(100, 500));
    place(byLabel('Check')!, box(540, 44, 650, 100));
    resize();
    expect(parts().scroll.style.bottom).toBe('44px');
  });

  it.each([
    { rowTop: 200, want: 60 },
    { rowTop: 130, want: 30 },
  ])('scrolls to the feedback but keeps the cards, top $rowTop', ({ rowTop, want }) => {
    start();
    textSize('max');
    clearLayout();
    const p = parts();
    place(p.round, box(rowTop + 6, 40));
    place(p.row, box(rowTop, 100));
    place(p.scroll, box(100, 500));
    place(p.bar, box(500, 60));
    place(p.status, box(400, 160));
    emit('keydown-ENTER');
    expect((p.scroll as unknown as { scrollTop: number }).scrollTop).toBe(want);
    expect(p.scroll.style.scrollPaddingBottom).toBe('60px');
  });

  it('lets the buttons scroll too when they would fill most of a short screen', () => {
    start();
    textSize('max');
    clearLayout();
    const p = parts();
    place(p.round, box(206, 40));
    place(p.row, box(200, 100));
    place(p.scroll, box(100, 110));
    place(p.bar, box(500, 60));
    place(p.status, box(230, 60));
    emit('keydown-ENTER');
    expect(p.bar.style.position).toBe('static');
    expect((p.scroll as unknown as { scrollTop: number }).scrollTop).toBe(80);
    expect(p.scroll.style.scrollPaddingBottom).toBe('0px');
  });

  type Scroller = FakeNode & { scrollTop: number };
  /** A stacked column that, as in a browser, forgets its position when it loses its box. */
  function stackedColumn(size = 'max'): Scroller {
    start();
    textSize(size);
    clearLayout();
    // At the normal text size only a card's own words stack the layout.
    collisions[
      size === 'normal'
        ? 'a card text spills out of its card'
        : 'the round line runs into the cards'
    ]!();
    const scroll = parts().scroll as Scroller;
    let css = scroll.style.cssText!;
    Object.defineProperty(scroll.style, 'cssText', {
      get: () => css,
      set: (value: string) => {
        css = value;
        if (!value.includes('flex-direction:column')) scroll.scrollTop = 0;
      },
    });
    resize();
    expect(isStacked()).toBe(true);
    return scroll;
  }

  it.each(['normal', 'max'])('keeps the place of a player who scrolled, at %s text', (size) => {
    const scroll = stackedColumn(size);
    const steps: Record<string, () => void> = {
      'a resize': resize,
      'choosing the last card': () => h!.click(cards().at(-1)),
      'the Move left button': () => h!.click(byLabel('Move left')),
      'the right arrow key': () => emit('keydown-RIGHT'),
      'dragging a card': () => drag(0, 3),
    };
    for (const [name, step] of Object.entries(steps)) {
      scroll.scrollTop = 37;
      step();
      expect(scroll.scrollTop, name).toBe(37);
    }
  });

  it('scrolls a new message into view from wherever the player is', () => {
    const scroll = stackedColumn();
    const p = parts();
    place(p.round, box(206, 40));
    place(p.row, box(200, 100));
    place(p.scroll, box(100, 500));
    place(p.bar, box(500, 60));
    place(p.status, box(400, 160));
    scroll.scrollTop = 5;
    emit('keydown-ENTER');
    expect(p.status.textContent).toMatch(/^Not yet/);
    expect(scroll.scrollTop).toBe(60);
  });

  it('measures a new message after the cards it sits under are drawn', () => {
    stackedColumn();
    let drawn = false;
    parts().status.getBoundingClientRect = () => {
      // The row's own buttons: a card not yet drawn has no data-card to find it by.
      drawn = parts().row.children.every((c) => c.firstElementChild!.textContent !== '');
      return box(400, 40);
    };
    finishRound1(); // round 2 builds new cards and says so
    expect(cards()).toHaveLength(5);
    expect(drawn).toBe(true);
  });

  it('brings a card moved with the keys fully into view, only in the column', () => {
    start();
    const seen: [number, unknown][] = [];
    cards().forEach((c, i) => {
      (c as unknown as { scrollIntoView(o: unknown): void }).scrollIntoView = (o) =>
        void seen.push([i, o]);
    });
    emit('keydown-RIGHT'); // the normal layout: nothing to scroll
    expect(seen).toEqual([]);
    textSize('max');
    clearLayout();
    collisions['the round line runs into the cards']!();
    resize();
    h!.click(cards()[1]); // choosing a card moves nothing
    expect(seen).toEqual([]);
    emit('keydown-RIGHT');
    expect(seen).toEqual([[2, { block: 'nearest' }]]);
  });

  describe('in a window too short to show a card whole', () => {
    /** 640x360: the column has 112 px (192 to 304), the mission line ends at 162. */
    function shortWindow(cardHeight = 190): ReturnType<typeof parts> {
      start();
      textSize('max');
      const doc = document as unknown as {
        querySelector: (s: string) => unknown;
        getElementById: (id: string) => unknown;
      };
      doc.querySelector = (s) =>
        s === '[data-mission]' ? { getBoundingClientRect: () => box(72, 90) } : null;
      doc.getElementById = (id) =>
        id === 'privacy-link' ? { getBoundingClientRect: () => box(308, 44, 549, 83) } : null;
      clearLayout();
      collisions['the round line runs into the cards']!();
      const p = parts();
      // As in a browser, the column is taller once it runs to the foot of the window.
      p.scroll.getBoundingClientRect = () =>
        box(192, p.scroll.style.bottom === '0px' ? 168 : 112, 0, 640);
      place(p.row, box(192, cardHeight, 0, 625));
      place(p.bar, box(500, 79));
      for (const c of cards()) place(c, box(192, cardHeight));
      resize();
      return p;
    }

    it('stretches the column, keeps the cards beside the Privacy link and lets the buttons scroll', () => {
      const p = shortWindow();
      // 28 px up: from 192 to just under the mission line.
      expect(p.scroll.style.top).toBe(`calc(${MISSION_CLEAR} - 28px)`);
      expect(p.scroll.style.bottom).toBe('0px');
      // Row right 625, link left 549: the whole column stays left of the link.
      expect(p.scroll.style.paddingRight).toBe('80px');
      expect(p.bar.style.position).toBe('static');
      for (const c of cards()) {
        expect(c.style.flex).toBe('1 1 0');
        expect(c.style.padding).toBe('0');
        // A card never gets narrower than its longest word.
        expect(c.style.minWidth).toBe('min-content');
      }
    });

    it('leaves a column that holds a whole card as it was', () => {
      const p = shortWindow(100);
      expect(p.scroll.style.top ?? '').not.toContain('calc(');
      expect(p.scroll.style.paddingRight).toBeFalsy();
      for (const c of cards()) expect(c.style.flex).toBeFalsy();
    });

    it('undoes it all when the window grows again', () => {
      const p = shortWindow();
      clearLayout();
      resize();
      expect(isStacked()).toBe(false);
      expect(p.scroll.style.cssText).toBe('display:contents;');
      for (const c of cards()) {
        expect(c.style.flex).toBe('');
        expect(c.style.minWidth).toBe(HIT_CSS);
        expect(c.style.position).toBe('absolute');
      }
    });

    const columns = (): string =>
      (parts().row.style as unknown as Record<string, string>).gridTemplateColumns!;
    /** Gives each card a width, its own when chosen, in a row with `room` px across. */
    function across(room: number, width: number, chosen = width): void {
      place(parts().row, box(192, 190, 0, room));
      for (const c of cards())
        c.getBoundingClientRect = () =>
          box(192, 190, 0, c.firstElementChild!.textContent.startsWith('Chosen') ? chosen : width);
      resize();
    }

    it.each([
      { name: 'all fit on one line', width: 80, chosen: 80, round1: 4, round2: 5 },
      // Five cards: four at 80 and one "Chosen" at 100 are 436 across with the gaps; all chosen, 516.
      { name: 'only the chosen card is wide', width: 80, chosen: 100, round1: 4, round2: 5 },
      { name: 'they do not fit', width: 110, chosen: 120, round1: 2, round2: 3 },
    ])('lays the cards on as many lines as they need: $name', ({ width, chosen, ...want }) => {
      shortWindow();
      across(440, width, chosen);
      expect(columns()).toBe(`repeat(${want.round1},minmax(min-content,1fr))`);
      for (const c of cards()) expect(c.style.width).toBe('auto');
      finishRound1();
      across(440, width, chosen);
      expect(columns()).toBe(`repeat(${want.round2},minmax(min-content,1fr))`);
      clearLayout();
      resize();
      expect(parts().row.style.cssText).not.toContain('grid');
      for (const c of cards()) {
        expect(c.style.width).toBe(`${(232 / 1280) * 100}%`);
        expect(c.style.margin).toBe('0');
      }
    });

    /** What each card takes beside its words: the room around or inside its border, and the border. */
    const taken = (side: 'margin' | 'padding', hc: boolean): number[] =>
      cards().map((c) => {
        const border = Number.parseInt(c.style.border!);
        // The page's high-contrast rule draws every unmarked card's border 2px.
        const shown = hc && !c.style.border!.includes('dashed') ? 2 : border;
        return Number.parseInt(c.style[side]!) + shown;
      });

    it.each([
      { side: 'margin', hc: false, short: true },
      { side: 'margin', hc: true, short: true },
      { side: 'padding', hc: false, short: false },
      { side: 'padding', hc: true, short: false },
    ] as const)(
      'a mark takes no more room than any other border (short: $short, high contrast: $hc)',
      ({ side, hc, short }) => {
        // A 100px card fits the 112px column, a 190px one does not.
        shortWindow(short ? 190 : 100);
        if (hc)
          (h!.scene as unknown as { onHighContrastChange(on: boolean): void }).onHighContrastChange(
            true,
          );
        // A short window: 6px for all. The column: 4px of padding inside the unmarked border.
        const room = (chosen: number): number[] =>
          cards().map((_, i) => (short ? 6 : 4 + (i === chosen && !hc ? 4 : 2)));
        expect(taken(side, hc)).toEqual(room(0));
        emit('keydown-ENTER');
        expect(cards().filter((c) => c.style.border!.includes('dashed'))).toHaveLength(2);
        expect(taken(side, hc)).toEqual(room(0));
        h!.click(cards()[2]);
        expect(taken(side, hc)).toEqual(room(2));
      },
    );

    it('drops a dragged card on the card under the pointer, on either line', () => {
      shortWindow();
      // Three on the first line, one under them.
      cards().forEach((c, i) =>
        place(c, i < 3 ? box(192, 190, i * 130, 126) : box(386, 190, 0, 126)),
      );
      // The fake row has no height of its own: give it both lines.
      place(parts().row, box(192, 384, 0, 390));
      const first = ids()[0];
      pointer(cards()[0], 'pointerdown', 60, 200);
      pointer(cards()[0], 'pointerup', 60, 400); // under the first card: the second line
      expect(ids()[3]).toBe(first);
      pointer(cards()[3], 'pointerdown', 60, 400);
      pointer(cards()[3], 'pointerup', 300, 200); // back to the third card
      expect(ids()[2]).toBe(first);
    });

    it.each([
      { name: 'the first card chosen', hc: false, selected: 0, marked: [] },
      { name: 'a middle card chosen', hc: false, selected: 1, marked: [] },
      { name: 'a card on the second line chosen', hc: false, selected: 3, marked: [] },
      { name: 'marked cards in high contrast', hc: true, selected: 0, marked: [1, 3] },
    ])('tells the lines apart when tops differ: $name', ({ hc, selected, marked }) => {
      shortWindow();
      finishRound1();
      if (hc)
        (h!.scene as unknown as { onHighContrastChange(on: boolean): void }).onHighContrastChange(
          true,
        );
      // Round 2 as the grid draws it, three cards over two: cells of 126 by 190 px with 4 px
      // between, each card inside its cell by its own margin.
      cards().forEach((c, i) => {
        c.getBoundingClientRect = () => {
          const m = Number.parseInt(c.style.margin!);
          const top = 192 + Math.floor(i / 3) * 194;
          return box(top + m, 190 - 2 * m, (i % 3) * 130 + m, 126 - 2 * m);
        };
      });
      place(parts().row, box(192, 384, 0, 390));
      const start = [...priv().order];
      /** Puts the cards back, drags one to a point and returns where its galaxy ended up. */
      const dragTo = (from: number, x: number, y: number): number => {
        Object.assign(priv(), { order: [...start], selected, marked: [...marked] });
        resize();
        pointer(cards()[from], 'pointerdown', (from % 3) * 130 + 63, from < 3 ? 287 : 481);
        pointer(cards()[from], 'pointerup', x, y);
        return ids().indexOf(start[from]!.id);
      };
      const slots = [0, 1, 2, 3, 4];
      // The middle of every cell, from every card: a tap (the same cell) moves nothing.
      for (const from of slots)
        expect(
          slots.map((to) => dragTo(from, (to % 3) * 130 + 63, to < 3 ? 287 : 481)),
          `from ${from}`,
        ).toEqual(slots);
      expect(dragTo(0, 128, 287)).toBe(1); // between two cards: the next one
      expect(dragTo(0, 63, 384)).toBe(3); // between the lines: the lower one
      expect(dragTo(0, 193, 384)).toBe(4);
      expect(dragTo(0, 389, 287)).toBe(2); // past the last card of the first line
      expect(dragTo(0, 323, 481)).toBe(4); // and of the second
    });

    it('drops a dragged card on the card under the pointer', () => {
      shortWindow();
      cards().forEach((c, i) => place(c, box(192, 190, i * 130, 126)));
      const first = ids()[0];
      pointer(cards()[0], 'pointerdown', 60, 200);
      pointer(cards()[0], 'pointerup', 300, 200); // the third card: 260 to 386
      expect(ids()[2]).toBe(first);
      pointer(cards()[2], 'pointerdown', 300, 200);
      pointer(cards()[2], 'pointerup', 600, 200); // past the last card
      expect(ids()[3]).toBe(first);
    });
  });

  it('does not pin buttons that would hide part of a card', () => {
    start();
    textSize('max');
    clearLayout();
    collisions['the round line runs into the cards']!();
    const p = parts();
    place(p.scroll, box(100, 200));
    place(p.bar, box(500, 79));
    for (const c of cards()) place(c, box(100, 160));
    resize();
    expect(p.bar.style.position).toBe('static');
  });

  it('drops its observer, pending frame and resize listener, over two restarts', () => {
    const pending = new Set<number>();
    const observers: { fire(): void; seen: unknown[]; disconnected: boolean }[] = [];
    let frames = 0;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        seen: unknown[] = [];
        disconnected = false;
        constructor(private readonly cb: () => void) {
          observers.push(this);
        }
        observe(n: unknown): void {
          this.seen.push(n);
        }
        disconnect(): void {
          this.disconnected = true;
        }
        fire(): void {
          this.cb();
        }
      },
    );
    vi.stubGlobal('requestAnimationFrame', () => {
      pending.add(++frames);
      return frames;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => pending.delete(id));
    try {
      start();
      const scale = (h!.scene as unknown as { game: { scale: FakeEmitter } }).game.scale;
      // The first start, then two restarts.
      for (let run = 0; run < 3; run++) {
        if (run > 0) h!.create();
        expect(observers).toHaveLength(run + 1);
        const watch = observers[run]!;
        expect(watch.seen).toContain(by('data-redshift-ui'));
        expect(watch.seen).toContain(by('data-redshift-round'));
        // The stage frame's and the game's own; neither piles up.
        expect(scale.listenerCount('resize')).toBe(2);
        watch.fire();
        watch.fire();
        expect(pending.size).toBe(1);
        h!.shutdown();
        expect(watch.disconnected).toBe(true);
        expect(pending.size).toBe(0);
        expect(scale.listenerCount('resize')).toBe(0);
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('RedshiftGame pictures', () => {
  type Call = { m: string; a: unknown[] };
  /** The game with every call on a Graphics recorded, the baked pictures' included. */
  function paint(hc = false): Call[] {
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
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    (h.scene as unknown as { add: { graphics: () => unknown } }).add.graphics = () => proxy;
    h.create();
    return calls;
  }
  const galaxyOf = (card: FakeNode): FakeNode => card.children[2]!;
  const shape = (n: FakeNode): unknown => [n.tag, n.attrs, n.children.map(shape)];
  const by = (attr: string): FakeNode => all().find((n) => n.attrs[attr] !== undefined)!;
  const at = (n: FakeNode, top: number, height: number): void => {
    n.getBoundingClientRect = () => ({ left: 0, top, width: 640, height });
  };
  /** Large text in a column `view` px high, with 50 px of buttons and cards `card` px tall. */
  function column(view: number, card: number): void {
    start();
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-text-size' ? 'max' : null),
    };
    const status = by('data-redshift-status');
    const caption = all().find((n) => /a billionth of a metre/.test(n.textContent))!;
    at(by('data-redshift-round'), 100, 40);
    at(by('data-redshift-row'), 130, card);
    at(caption, 406, 40);
    at(status.parent!, 500, 100);
    at(by('data-redshift-scroll'), 100, view);
    at(byLabel('Check')!.parent!, 400, 50);
    for (const c of cards()) at(c, 130, card);
    (h!.scene as unknown as { game: { scale: FakeEmitter } }).game.scale.emit('resize');
    expect(by('data-redshift-scroll').style.cssText).toContain('flex-direction:column');
  }

  it('draws the same small galaxy on every card, hidden from screen readers and the pointer', () => {
    start();
    const galaxies = cards().map(galaxyOf);
    for (const galaxy of galaxies) {
      expect(galaxy.tag).toBe('svg');
      expect(galaxy.attrs['data-redshift-galaxy']).toBeDefined();
      expect(galaxy.attrs['aria-hidden']).toBe('true');
      expect(galaxy.style.cssText).toContain('pointer-events:none;');
      // Nothing that could hint at the distance, and no ids to clash.
      expect(shape(galaxy)).toEqual(shape(galaxies[0]!));
      expect(JSON.stringify(shape(galaxy))).not.toContain('"id"');
    }
  });

  it('paints each strip from violet to red under the tick', () => {
    const calls = paint();
    const fills = calls.flatMap((c) => (c.m === 'fillStyle' ? [c.a[0]] : []));
    expect(fills).toContain(spectrumColour(380));
    expect(fills).toContain(spectrumColour(700));
    // The stacked layout's strips carry the same run of colours, and the tick has a dark edge.
    for (const card of cards()) {
      const strip = card.children[1]!;
      expect(strip.style.cssText).toMatch(/linear-gradient\(90deg,#9c82d8 0%,.*#d87a78 100%\)/);
      expect(strip.children[0]!.style.cssText).toContain('box-shadow:0 0 0 2px #15101f;');
    }
  });

  it('takes no height from a card in the column, so the words stay where they were', () => {
    column(300, 100);
    for (const card of cards()) {
      const css = galaxyOf(card).style.cssText;
      expect(css).toContain('order:-1;');
      expect(css).toMatch(/width:(clamp\(.*?em\));margin:0 0 calc\(\1 \* -0\.68\) 3px;/);
      expect(card.firstElementChild!.style.marginBottom).toBe('auto');
    }
  });

  it.each([
    [false, '#0b0e2a'],
    [true, '#000'],
  ])('backs the pinned buttons in the page colour, black in high contrast (%s)', (hc, colour) => {
    paint(hc);
    expect(by('data-redshift-ui').style.cssText).toContain(`--redshift-backing:${colour};`);
    h!.restore();
    column(300, 100);
    expect(by('data-redshift-scroll').style.cssText).toContain(
      'scrollbar-color:#888 var(--redshift-backing);',
    );
    expect(byLabel('Check')!.parent!.style.cssText).toContain(
      'background:var(--redshift-backing);',
    );
  });
});

describe('RedshiftGame start line', () => {
  type Rect = { x: number; y: number; w: number; h: number };
  const stripPct = (nm: number): number => ((nm - 380) / 320) * 100;
  const galaxies = (): { restNm: number; observedNm: number }[] =>
    priv().order as unknown as { restNm: number; observedNm: number }[];
  /** Where the design puts the strips: the left edge of the first, their pitch and width. */
  const strips: Record<number, { x: number; step: number; w: number }> = {
    4: { x: 100, step: 280, w: 240 },
    5: { x: 30, step: 252, w: 212 },
  };

  it.each([false, true])(
    'dashes where the line began on every strip, past the marker (high contrast %s)',
    (hc) => {
      const rects: Rect[] = [];
      const proxy: unknown = new Proxy(() => proxy, {
        get: (_t, m) =>
          m === 'then'
            ? undefined
            : (x: number, y: number, w: number, h: number) => {
                if (m === 'fillRect') rects.push({ x, y, w, h });
                return proxy;
              },
      });
      h = createSceneHarness(RedshiftGame, { init: mk() });
      (document as unknown as { documentElement: unknown }).documentElement = {
        getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
      };
      h.create();
      (h.scene as unknown as { gfx: unknown }).gfx = proxy;
      for (const count of [4, 5]) {
        if (count === 5) finishRound1();
        rects.length = 0;
        (h.scene as unknown as { draw(): void }).draw();
        const at = strips[count]!;
        galaxies().forEach((gal, i) => {
          const left = at.x + i * at.step;
          const onStrip = rects.filter((r) => r.x >= left - 8 && r.x < left + at.w + 8);
          const centredOn = (nm: number, r: Rect): boolean =>
            Math.abs(r.x + r.w / 2 - (left + (stripPct(nm) / 100) * at.w)) < 0.001;
          const marker = onStrip.filter((r) => r.w >= 4 && r.h > 20);
          expect(marker.every((r) => centredOn(gal.observedNm, r))).toBe(true);
          expect(marker).toHaveLength(2);
          const dashes = onStrip.filter((r) => r.w === 2);
          expect(dashes.every((r) => centredOn(gal.restNm, r))).toBe(true);
          // Broken into separate dashes, so it is not told from the marker by colour.
          expect(dashes.length).toBeGreaterThan(2);
          dashes
            .slice(1)
            .forEach((d, n) => expect(d.y).toBeGreaterThan(dashes[n]!.y + dashes[n]!.h));
          // Seen above and below even when it sits right under the marker.
          const top = Math.min(...marker.map((r) => r.y));
          const bottom = Math.max(...marker.map((r) => r.y + r.h));
          expect(dashes[0]!.y + dashes[0]!.h).toBeLessThan(top);
          expect(dashes.at(-1)!.y + dashes.at(-1)!.h).toBeGreaterThan(bottom + 4);
          // Under the marker, not over it.
          expect(rects.indexOf(dashes.at(-1)!)).toBeLessThan(rects.indexOf(marker[0]!));
        });
      }
    },
  );

  it("draws the same dashed line on each card's own strip, under its marker, in both rounds", () => {
    start();
    const check = (): void => {
      cards().forEach((card, i) => {
        const strip = card.children[1]!;
        const [tick, rest] = strip.children as [FakeNode, FakeNode];
        const gal = galaxies()[i]!;
        expect(strip.attrs['aria-hidden']).toBe('true');
        expect(Number.parseFloat(rest.style.left!)).toBeCloseTo(stripPct(gal.restNm), 6);
        expect(Number.parseFloat(tick.style.left!)).toBeCloseTo(stripPct(gal.observedNm), 6);
        expect(rest.style.cssText).toContain('repeating-linear-gradient');
        // The dashes run past both edges of the strip; the marker stops short of them.
        expect(rest.style.cssText).toMatch(/top:-\d+px;bottom:-\d+px;/);
        expect(tick.style.cssText).toMatch(/top:calc\(\d+px[^;]*;bottom:calc\(\d+px/);
        expect(tick.style.cssText).toContain('z-index:1;');
      });
    };
    check();
    finishRound1();
    expect(cards()).toHaveLength(5);
    check();
  });

  it('says what the dashes are, in DOM text with the established tag', () => {
    start();
    const caption = all().find(
      (n) => n.tag === 'p' && /a billionth of a metre/.test(n.textContent),
    )!;
    expect(caption.textContent).toContain(
      ' Dashes show where the line was before space stretched its light. (established science)',
    );
  });
});

describe('RedshiftGame high contrast switched mid-game', () => {
  interface Img {
    key: string;
    visible: boolean;
    destroyed: boolean;
  }
  let images: Img[] = [];
  /** What is painted on each live texture: the calls made on the Graphics that baked it. */
  let textures = new Map<string, string>();
  /** The calls on each Graphics since its last clear(). */
  let drawn: unknown[][] = [];
  let hcAttr = false;
  let sizeAttr: string | null = null;

  function startIn(hc: boolean, size: string | null = null): void {
    images = [];
    textures = new Map();
    drawn = [];
    hcAttr = hc;
    sizeAttr = size;
    h = createSceneHarness(RedshiftGame, { init: mk() });
    const scene = h.scene as unknown as { add: Record<string, unknown>; textures: unknown };
    scene.textures = {
      exists: (k: string) => textures.has(k),
      remove: (k: string) => textures.delete(k),
    };
    scene.add.graphics = () => {
      const calls: unknown[] = [];
      const g: unknown = new Proxy(() => g, {
        get: (_t, m) =>
          m === 'then'
            ? undefined
            : (...a: unknown[]) => {
                if (m === 'generateTexture') textures.set(a[0] as string, JSON.stringify(calls));
                else if (m === 'clear') calls.length = 0;
                else if (m !== 'destroy') calls.push([m, a]);
                return g;
              },
      });
      drawn.push(calls);
      return g;
    };
    scene.add.image = (_x: number, _y: number, key: string) => {
      const img = { key, visible: true, destroyed: false };
      const image = Object.assign(img, {
        setVisible: (visible: boolean) => Object.assign(img, { visible }),
        setDisplayOrigin: () => img,
        setTexture: () => img,
        destroy: () => Object.assign(img, { destroyed: true }),
      });
      images.push(image);
      return image;
    };
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => {
        if (k === 'data-high-contrast') return hcAttr ? 'true' : null;
        return k === 'data-text-size' ? sizeAttr : null;
      },
    };
    const make = document.createElement.bind(document);
    (document as unknown as { createElement: (tag: string) => unknown }).createElement = (tag) => {
      const node = make(tag) as unknown as FakeNode;
      // The fake style is a plain record: give it the one method a custom property needs.
      Object.defineProperty(node.style, 'setProperty', {
        configurable: true,
        value: (name: string, value: string) => void (node.style[name] = value),
      });
      return node;
    };
    h.create();
  }

  const switchTo = (on: boolean): void => {
    hcAttr = on;
    (h!.scene as unknown as { onHighContrastChange(on: boolean): void }).onHighContrastChange(on);
  };

  /** A node's style as a browser would hold it: cssText, then the properties written after. */
  function styleOf(node: FakeNode): Record<string, string> {
    const out: Record<string, string> = {};
    for (const line of (node.style.cssText ?? '').split(';')) {
      const at = line.indexOf(':');
      if (at > 0) out[line.slice(0, at).trim()] = line.slice(at + 1).trim();
    }
    for (const [name, value] of Object.entries(node.style)) {
      if (name === 'cssText') continue;
      const key = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
      if (value === '') delete out[key];
      else out[key] = value;
    }
    return out;
  }
  const tree = (n: FakeNode): unknown => [
    n.tag,
    n.attrs,
    n.textContent,
    n.hidden,
    disabled(n),
    styleOf(n),
    n.children.map(tree),
  ];
  const ui = (): FakeNode => all().find((n) => n.attrs['data-redshift-ui'] !== undefined)!;
  const live = (): Img[] => images.filter((i) => !i.destroyed);
  /** Everything that shows: the DOM, the canvas drawing and the baked strips. */
  const look = () => ({
    // The high contrast galaxy has fewer shapes, so the node count differs by mode.
    nodes: h!.liveDomNodes(),
    dom: tree(ui()),
    // The Graphics that only baked a picture are left out: the textures say what they painted.
    drawn: JSON.stringify(drawn.filter((calls) => !JSON.stringify(calls).includes('translateC'))),
    strips: live().map((i) => ({ visible: i.visible, paint: textures.get(i.key) })),
  });
  /** What a switch must leave alone. */
  const kept = () => {
    const scene = h!.scene as unknown as Record<string, unknown>;
    return {
      order: ids(),
      selected: priv().selected,
      round: scene.round,
      marked: [...(scene.marked as number[])],
      freeMissUsed: scene.freeMissUsed,
      awaitingRetry: scene.awaitingRetry,
      dragFrom: scene.dragFrom,
      cards: cards(),
      focus: (document as unknown as { activeElement: unknown }).activeElement,
      results: h!.results.length,
      cues: [...h!.cues],
      tweens: h!.tweens.length,
      listeners: [
        h!.sceneListeners(),
        h!.windowListeners(),
        priv().input.keyboard.listenerCount(),
        ...cards().map((c) => Object.values(c.listeners).flat().length),
      ],
      pictures: live().length,
      textures: textures.size,
    };
  };

  const miss = (): void => {
    // The reversed answer is wrong however far play has got.
    const order = (h!.scene as unknown as Priv).order;
    order.sort((a, b) => b.distanceMpc - a.distanceMpc);
    emit('keydown-ENTER');
  };
  const STATES: [string, () => void][] = [
    ['before the first input', () => undefined],
    [
      'with a card moved and the free miss marked',
      () => {
        emit('keydown-RIGHT');
        miss();
      },
    ],
    [
      'with the miss panel open',
      () => {
        miss();
        miss();
      },
    ],
    ['with the hint open', () => h!.click(h!.panelButton('Hint'))],
    ['in round 2', finishRound1],
    ['after a win', solveAll],
  ];

  it.each(STATES)('%s: on and off match a game started in that mode', (_name, play) => {
    for (const from of [false, true]) {
      // Each mode's fresh build at the same progress.
      const fresh = [false, true].map((hc) => {
        startIn(hc);
        play();
        const seen = look();
        h!.shutdown();
        h!.restore();
        return seen;
      });
      startIn(from);
      play();
      const before = kept();
      for (const on of [!from, from]) {
        switchTo(on);
        expect(look()).toEqual(fresh[Number(on)]);
        expect(kept()).toEqual(before);
      }
      h!.shutdown();
      h!.restore();
      h = undefined;
    }
  });

  it('tells the two modes apart', () => {
    startIn(false);
    const normal = look();
    switchTo(true);
    const plain = look();
    expect(plain.dom).not.toEqual(normal.dom);
    expect(plain.drawn).not.toEqual(normal.drawn);
    expect(plain.strips).not.toEqual(normal.strips);
    expect(styleOf(ui())['--redshift-backing']).toBe('#000');
  });

  it('a card dragged across a switch still drops', () => {
    startIn(false);
    const before = ids();
    const first = cards()[0]!;
    pointer(first, 'pointerdown', slotX(0));
    switchTo(true);
    expect(cards()[0]).toBe(first);
    pointer(first, 'pointerup', slotX(3));
    expect(ids()).toEqual([before[1], before[2], before[3], before[0]]);
  });

  it('cards built after a switch take the new look', () => {
    startIn(false);
    switchTo(true);
    finishRound1();
    const switched = look();
    h!.shutdown();
    h!.restore();
    startIn(true);
    finishRound1();
    expect(switched).toEqual(look());
  });

  it('keeps the stacked column and its scroll position', () => {
    startIn(false, 'max');
    const place = (n: FakeNode, top: number, height: number): void => {
      n.getBoundingClientRect = () => ({ left: 0, top, width: 800, height });
    };
    const scroll = all().find((n) => n.attrs['data-redshift-scroll'] !== undefined)!;
    // A card's words run past it, so the column stacks.
    for (const c of cards()) {
      place(c, 250, 100);
      place(c.firstElementChild!, 260, 150);
    }
    (h!.scene as unknown as { game: { scale: FakeEmitter } }).game.scale.emit('resize');
    (scroll as unknown as { scrollTop: number }).scrollTop = 37;
    for (const on of [true, false]) {
      switchTo(on);
      expect(scroll.style.cssText).toContain('flex-direction:column');
      expect((scroll as unknown as { scrollTop: number }).scrollTop).toBe(37);
      expect(live().map((i) => i.visible)).toEqual([false]);
      for (const c of cards()) {
        expect(c.style.position).toBe('static');
        expect(c.children[1]!.style.display).toBe('block');
        expect(c.children[2]!.style.cssText).toContain('order:-1;');
      }
    }
  });

  it('many switches after a win leave nothing extra, and shutdown removes everything', () => {
    startIn(false);
    solveAll();
    const before = kept();
    const seen = look();
    for (let i = 0; i < 6; i++) switchTo(i % 2 === 0);
    expect(kept()).toEqual(before);
    expect(look()).toEqual(seen);
    expect(cards().map((c) => c.children.length)).toEqual([3, 3, 3, 3, 3]);
    h!.shutdown();
    expect(h!.liveDomNodes()).toBe(0);
    expect(live()).toHaveLength(0);
    expect(textures.size).toBe(0);
    expect(h!.sceneListeners()).toBe(0);
    expect(h!.windowListeners()).toBe(0);
    expect(priv().input.keyboard.listenerCount()).toBe(0);
  });

  /**
   * The fake style is a plain record: give a card's border the priority a browser keeps with it, so
   * that any later plain write drops it again. Returns a reader of that priority.
   */
  function withPriority(card: FakeNode): () => string {
    let border = card.style.border;
    let priority = '';
    Object.defineProperties(card.style, {
      border: {
        enumerable: true,
        get: () => border,
        set: (value: string) => {
          border = value;
          priority = '';
        },
      },
      setProperty: {
        value: (_name: string, value: string, important = '') => {
          border = value;
          priority = important;
        },
      },
    });
    return () => priority;
  }

  it.each([false, true])(
    'a miss marks two cards past the high contrast button border (started in it: %s)',
    (from) => {
      startIn(from);
      const priorities = cards().map(withPriority);
      /** In high contrast, the page gives every button its own border over a plain inline one. */
      const dashed = (): number[] =>
        cards().flatMap((c, i) => {
          const beaten = hcAttr && priorities[i]!() !== 'important';
          return !beaten && c.style.border?.includes('dashed') ? [i] : [];
        });
      const first = judgeOrder(priv().order as never).firstWrong;
      emit('keydown-ENTER');
      for (const on of [from, !from, from]) {
        switchTo(on);
        expect(dashed()).toEqual([first, first + 1]);
      }
      emit('keydown-RIGHT'); // a move clears the marks, and their hold on the border with them
      expect(dashed()).toEqual([]);
      expect(priorities.map((p) => p())).toEqual(['', '', '', '']);
    },
  );

  it('measures each card with its mark as it will show, and leaves no hold behind', () => {
    startIn(true);
    const priorities = cards().map(withPriority);
    const measured = new Set<string>();
    cards().forEach((c, i) => {
      c.firstElementChild!.getBoundingClientRect = () => {
        measured.add(`${c.style.border} ${priorities[i]!()}`);
        return { left: 0, top: 0, width: 0, height: 0 };
      };
    });
    (h!.scene as unknown as { game: { scale: FakeEmitter } }).game.scale.emit('resize');
    expect([...measured]).toEqual(['6px dashed #ffd23f important']);
    expect(priorities.map((p) => p())).toEqual(['', '', '', '']);
  });

  it('points the strips picture at the new paint on each switch', () => {
    startIn(false);
    const strips = live()[0]! as Img & { setTexture: (key: string) => unknown };
    let shown = textures.get(strips.key);
    strips.setTexture = (key) => {
      shown = textures.get(key);
      return strips;
    };
    for (const on of [true, false]) {
      const before = shown;
      switchTo(on);
      expect(shown).toBeDefined();
      expect(shown).not.toBe(before);
      expect(shown).toBe(textures.get(strips.key));
    }
  });

  it('after a shutdown and restart, switches leave one picture and one texture', () => {
    startIn(false);
    switchTo(true);
    h!.shutdown();
    expect([live().length, textures.size]).toEqual([0, 0]);
    hcAttr = false;
    h!.create();
    for (const on of [true, false, true]) {
      switchTo(on);
      expect([live().length, textures.size]).toEqual([1, 1]);
    }
    h!.shutdown();
    expect([live().length, textures.size]).toEqual([0, 0]);
  });
});

describe('RedshiftGame strip picture', () => {
  /** A painted strip picture: its width, and the left edge and width of every strip in it. */
  type Picture = { width: number; strips: [x: number, w: number][] };
  let textures = new Map<string, Picture>();
  let images: { shown: Picture | undefined; destroyed: boolean }[] = [];

  function startRecorded(): void {
    textures = new Map();
    images = [];
    h = createSceneHarness(RedshiftGame, { init: mk() });
    const scene = h.scene as unknown as { add: Record<string, unknown>; textures: unknown };
    scene.textures = {
      exists: (k: string) => textures.has(k),
      remove: (k: string) => textures.delete(k),
    };
    scene.add.graphics = () => {
      const strips: Picture['strips'] = [];
      const g: unknown = new Proxy(() => g, {
        get: (_t, m) =>
          m === 'then'
            ? undefined
            : (...a: unknown[]) => {
                // Only a strip's shadow is a rounded rect with its top at 374.
                if (m === 'fillRoundedRect' && a[1] === 374)
                  strips.push([a[0] as number, a[2] as number]);
                if (m === 'generateTexture')
                  textures.set(a[0] as string, { width: a[1] as number, strips: [...strips] });
                return g;
              },
      });
      return g;
    };
    scene.add.image = (_x: number, _y: number, key: string) => {
      const image = {
        shown: textures.get(key),
        destroyed: false,
        setVisible: () => image,
        setDisplayOrigin: () => image,
        setTexture: (next: string) => ((image.shown = textures.get(next)), image),
        destroy: () => (image.destroyed = true),
      };
      images.push(image);
      return image;
    };
    h.create();
  }

  const picture = (width: number, n: number, x: number, step: number, w: number): Picture => ({
    width,
    strips: Array.from({ length: n }, (_, i) => [x + step * i, w]),
  });
  const round1 = picture(1080, 4, 100, 280, 240);
  const round2 = picture(1220, 5, 30, 252, 212);
  /** The textures now held, and what each Image not destroyed shows. */
  const held = () => ({
    textures: [...textures.values()],
    images: images.filter((i) => !i.destroyed).map((i) => i.shown),
  });
  const only = (p: Picture) => ({ textures: [p], images: [p] });

  it('is repainted in round 2 with one more strip, in place of the first', () => {
    startRecorded();
    expect(held()).toEqual(only(round1));
    finishRound1();
    expect(held()).toEqual(only(round2));
  });

  it('is removed on shutdown, and painted and removed again over two restarts', () => {
    startRecorded();
    for (let run = 0; run < 3; run++) {
      if (run) h!.create();
      expect(held()).toEqual(only(round1));
      finishRound1();
      h!.shutdown();
      expect(held()).toEqual({ textures: [], images: [] });
    }
  });
});

describe('RedshiftGame card contrast', () => {
  it.each([false, true])(
    'card text is 4.5:1 or more on the fill, and every border 3:1 (high contrast %s)',
    (hc) => {
      h = createSceneHarness(RedshiftGame, { init: mk() });
      (document as unknown as { documentElement: unknown }).documentElement = {
        getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
      };
      h.create();
      const colour = (card: FakeNode, prop: string): string =>
        new RegExp(`(?:^|;)${prop}:(#[0-9a-f]+);`).exec(card.style.cssText!)![1]!;
      const borders = new Set<string>();
      const check = (): void => {
        for (const card of cards()) {
          const fill = colour(card, 'background');
          const border = card.style.border!;
          borders.add(border);
          expect(contrastRatio(colour(card, 'color'), fill)).toBeGreaterThanOrEqual(4.5);
          // The words take the card's colour.
          expect(card.firstElementChild!.style.cssText).not.toContain('color:');
          expect(contrastRatio(border.split(' ').at(-1)!, fill)).toBeGreaterThanOrEqual(3);
        }
      };
      check();
      emit('keydown-ENTER'); // a miss marks two cards
      check();
      // All three borders were seen: unchosen, chosen and marked.
      expect([...borders].sort()).toEqual([
        '2px solid #888',
        '4px solid #fff',
        '6px dashed #ffd23f',
      ]);
    },
  );
});
