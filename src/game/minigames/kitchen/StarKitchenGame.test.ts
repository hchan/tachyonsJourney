import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../../story/types';
import type { FakeNode } from '../testing/sceneHarness';

const sparkle = vi.hoisted(() => vi.fn());
vi.mock('../winSparkle', () => ({ winSparkle: sparkle }));
vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());

const { createSceneHarness, FakeEmitter } = await import('../testing/sceneHarness');
const { StarKitchenGame } = await import('./StarKitchenGame');
const { fuse, GRID, areNeighbours } = await import('../../../core/fusionChain');
type Tile = 'H' | 'D' | 'He3';
type State = { tiles: Tile[]; helium4: number; goal: number; status: string };

const spec: MiniGameSpec = {
  id: 'ch02.kitchen',
  family: 'placeholder',
  mission: 'Cook helium',
  howToPlay: 'Fuse neighbours',
  hint: 'Try hydrogen pairs',
};
const mk = (over: Partial<MiniGameInit> = {}): MiniGameInit =>
  ({
    chapterId: 'ch02-kitchen',
    spec,
    difficulty: 'gentle',
    reducedMotion: false,
    seed: 5,
    ...over,
  }) as MiniGameInit;

let h: ReturnType<typeof createSceneHarness<InstanceType<typeof StarKitchenGame>>> | undefined;
afterEach(() => {
  sparkle.mockClear();
  h?.restore();
  h = undefined;
});

type Priv = { state: State; selected: number | null; status: { textContent: string } };
const priv = (): Priv => h?.scene as unknown as Priv;
function start(over: Partial<MiniGameInit> = {}): NonNullable<typeof h> {
  h = createSceneHarness(StarKitchenGame, { init: mk(over) });
  h.create();
  return h;
}
const body = (): FakeNode =>
  (globalThis as unknown as { document: { body: FakeNode } }).document.body;
const tiles = (): FakeNode[] =>
  body()
    .all()
    .filter((n) => n.attrs['data-kitchen-tile'] !== undefined);
const grid = (): FakeNode =>
  body()
    .all()
    .find((n) => n.attrs['data-kitchen-grid'] !== undefined)!;
const press = (key: string): void => {
  for (const fn of grid().listeners['keydown'] ?? [])
    (fn as (e: unknown) => void)({ key, preventDefault() {} });
};
const pick = (i: number): void => h!.click(tiles()[i]);
/** Finds a pair that merges, from the live state. */
function goodPair(): [number, number] {
  const s = priv().state as never;
  for (let a = 0; a < GRID * GRID; a++)
    for (let b = 0; b < GRID * GRID; b++)
      if (areNeighbours(a, b) && fuse(s, a, b).ok) return [a, b];
  throw new Error('no move');
}
function playToWin(): void {
  for (let n = 0; n < 300 && priv().state.status !== 'won'; n++) {
    const [a, b] = goodPair();
    pick(a);
    pick(b);
  }
}

describe('StarKitchenGame held keys', () => {
  it.each(['Enter', ' '])('swallows a repeated %j keydown so a held key picks once', (key) => {
    start();
    let prevented = 0;
    for (const fn of grid().listeners['keydown'] ?? [])
      (fn as (e: unknown) => void)({ key, repeat: true, preventDefault: () => prevented++ });
    expect(prevented).toBe(1);
    prevented = 0;
    for (const fn of grid().listeners['keydown'] ?? [])
      (fn as (e: unknown) => void)({ key, repeat: false, preventDefault: () => prevented++ });
    expect(prevented).toBe(0);
  });
});

describe('StarKitchenGame message position', () => {
  it('starts the messages below the mission line and Hint button', async () => {
    start();
    const { MISSION_CLEAR } = await import('../MiniGameScene');
    const root = body()
      .all()
      .find((n) => n.attrs['data-kitchen-ui'] !== undefined)!;
    expect(root.style.cssText).toContain(`top:${MISSION_CLEAR}`);
    expect(root.style.cssText).not.toContain('top:12px');
  });
});

// Scrolled down to the tiles at large text, the message above them must still be readable.
describe('StarKitchenGame message stays in view', () => {
  const find = (attr: string): FakeNode =>
    body()
      .all()
      .find((n) => n.attrs[attr] !== undefined)!;
  /** Gives the fake nodes a size; the largest text size at 1280x720 by default. */
  function sized(message = 140, space = 464): void {
    start();
    Object.assign(find('data-kitchen-status'), { offsetHeight: message });
    Object.assign(find('data-kitchen-ui'), { clientHeight: space });
    for (const t of tiles()) Object.assign(t, { offsetHeight: 88 });
  }

  it('pins the message to the top of the scrolling area, over the tiles passing under it', () => {
    start();
    const css = `;${find('data-kitchen-status').style['cssText']}`;
    expect(css).toContain(';position:sticky;top:0;');
    expect(css).toContain(';z-index:1;');
    expect(css).toContain(';background:#000;');
  });

  // The miss and hint panel has no z-index: the message's must not reach past the game area.
  it('keeps the pinned message under the miss and hint panel', () => {
    start();
    expect(`;${find('data-kitchen-ui').style.cssText}`).toContain(';isolation:isolate;');
  });

  it('keeps a focused tile and its ring below the message, set before the tile is focused', () => {
    sized();
    const scroll = vi.fn();
    Object.assign(tiles()[1]!, { scrollIntoView: scroll });
    let atFocus: string | undefined;
    Object.assign(tiles()[1]!, {
      focus: () => (atFocus = find('data-kitchen-ui').style['scrollPaddingTop']),
    });
    press('ArrowRight');
    expect(atFocus).toBe('148px');
    // The browser's own focus scroll leaves a half-covered tile where it is.
    expect(scroll.mock.calls).toEqual([[{ block: 'nearest' }]]);
    expect(find('data-kitchen-status').style['position']).toBe('sticky');
  });

  it('brings the picked tile out from under a new, taller message', () => {
    sized();
    const scroll = vi.fn();
    Object.assign(tiles()[3]!, { scrollIntoView: scroll });
    pick(3);
    expect(scroll.mock.calls).toEqual([[{ block: 'nearest' }]]);
    expect(find('data-kitchen-ui').style['scrollPaddingTop']).toBe('148px');
  });

  it('lets a message too tall to leave a tile showing scroll away with the rest', () => {
    sized(140, 168);
    pick(3);
    expect(find('data-kitchen-status').style['position']).toBe('static');
    expect(find('data-kitchen-ui').style['scrollPaddingTop']).toBe('0px');
  });
});

// At the largest text size the tiles are taller than the window: the game area has to scroll.
describe('StarKitchenGame large text', () => {
  const root = (): FakeNode =>
    body()
      .all()
      .find((n) => n.attrs['data-kitchen-ui'] !== undefined)!;

  it('ends the game area at the foot of the window and lets the player scroll it', () => {
    start();
    const css = `;${root().style.cssText}`;
    expect(css).toContain(';bottom:0;');
    expect(css).toContain(';overflow:auto;');
    // Wheel and finger scrolling over the text needs the pointer.
    expect(css).toContain(';pointer-events:auto;');
    expect(css).not.toContain('pointer-events:none');
  });

  it('leaves room to scroll the last line above the Privacy link', () => {
    start();
    const css = root().style.cssText;
    expect(css).toContain('padding-bottom:max(52px, calc(1.25rem * var(--ui-scale,1) + 8px));');
    expect(css).toContain('box-sizing:border-box;');
  });

  it('opens at the top of the text: focusing the first tile does not scroll', () => {
    h = createSceneHarness(StarKitchenGame, { init: mk() });
    const doc = (globalThis as unknown as { document: { createElement(t: string): FakeNode } })
      .document;
    const spy = vi.spyOn(Object.getPrototypeOf(doc.createElement('button')) as FakeNode, 'focus');
    h.create();
    expect(spy.mock.calls).toEqual([[{ preventScroll: true }]]);
    expect(spy.mock.contexts).toEqual([tiles()[0]]);
    spy.mockClear();
    // Once playing, a moved focus must scroll its tile into view.
    press('ArrowDown');
    expect(spy.mock.calls).toEqual([[]]);
    spy.mockRestore();
  });
});

describe('StarKitchenGame', () => {
  it('shows the howToPlay line as visible text', () => {
    start();
    expect(h!.screenText()).toContain('Fuse neighbours');
  });

  it.each([false, true])('a picked tile shows a check and ", picked" (high contrast %s)', (hc) => {
    start();
    if (hc) body().setAttribute('data-high-contrast', 'true');
    const hasCheck = (n: FakeNode): boolean =>
      n.children.some((c) => c.attrs['aria-hidden'] === 'true' && c.textContent.includes('✓'));
    expect(hasCheck(tiles()[3]!)).toBe(false);
    expect(tiles()[3]!.attrs['aria-label']).not.toMatch(/picked$/);
    pick(3);
    expect(hasCheck(tiles()[3]!)).toBe(true);
    expect(tiles()[3]!.attrs['aria-label']).toMatch(/, picked$/);
    // A double edge inside the tile's own border: a shape cue that takes no room.
    expect(tiles()[3]!.style.boxShadow).toMatch(/^inset [^,]+, inset [^,]+$/);
    pick(3);
    expect(hasCheck(tiles()[3]!)).toBe(false);
    expect(tiles()[3]!.attrs['aria-label']).not.toMatch(/picked/);
    expect(tiles()[3]!.style.boxShadow).toBe('none');
  });

  // An inline outline beats the page's :focus-visible ring (index.html).
  it('never sets outline inline on a tile, picked or not', () => {
    start();
    const noOutline = (): void => {
      for (const n of tiles()) {
        expect(Object.keys(n.style).filter((k) => k.startsWith('outline'))).toEqual([]);
        expect(n.style['cssText']).not.toContain('outline');
      }
    };
    noOutline();
    pick(3);
    noOutline();
    press('ArrowRight');
    pick(20);
    noOutline();
    press('Escape');
    noOutline();
  });

  it('draws the tick out of the flow, so picking does not resize or shift a tile', () => {
    start();
    pick(3);
    const tick = tiles()[3]!.children.find((c) => c.attrs['data-kitchen-check'] !== undefined)!;
    expect(tick.style['cssText']).toContain('position:absolute;');
    expect(tiles()[3]!.style['cssText']).toContain('position:relative;');
  });

  it('draws 25 labelled tile buttons with a letter and a shape, one in the tab order', () => {
    start();
    const t = tiles();
    expect(t).toHaveLength(25);
    for (const n of t) {
      expect(n.tag).toBe('button');
      expect(n.textContent).toMatch(/[●■▲]/);
      expect(n.textContent).toMatch(/H|D|He-3/);
      expect(n.attrs['aria-label']).toBeTruthy();
    }
    expect(t.filter((n) => n.attrs['tabindex'] === '0')).toHaveLength(1);
  });

  it('arrows move the roving focus, clamped to the grid', () => {
    start();
    const doc = (globalThis as unknown as { document: { activeElement?: FakeNode } }).document;
    press('ArrowRight');
    expect(doc.activeElement).toBe(tiles()[1]);
    press('ArrowDown');
    expect(doc.activeElement).toBe(tiles()[1 + GRID]);
    press('ArrowLeft');
    press('ArrowLeft');
    expect(doc.activeElement).toBe(tiles()[GRID]);
    press('ArrowUp');
    press('ArrowUp');
    expect(doc.activeElement).toBe(tiles()[0]);
    expect(tiles().filter((n) => n.attrs['tabindex'] === '0')).toEqual([tiles()[0]]);
  });

  it('a pick selects, Escape cancels, picking again deselects', () => {
    start();
    pick(3);
    expect(priv().selected).toBe(3);
    expect(tiles()[3]!.attrs['aria-pressed']).toBe('true');
    press('Escape');
    expect(priv().selected).toBeNull();
    expect(tiles()[3]!.attrs['aria-pressed']).toBe('false');
    pick(3);
    pick(3);
    expect(priv().selected).toBeNull();
  });

  it('a good pair merges, announces it and never records a miss', () => {
    start();
    const before = [...priv().state.tiles];
    const [a, b] = goodPair();
    pick(a);
    pick(b);
    expect(priv().status.textContent.length).toBeGreaterThan(0);
    expect(h!.results).toHaveLength(0);
    expect(priv().state.tiles).not.toEqual(before);
  });

  it('a touching pair that does not fit calls missed() and shows the kind panel', () => {
    start();
    priv().state = {
      ...priv().state,
      tiles: priv().state.tiles.map((_, i) => (i === 0 ? 'He3' : 'H')),
    };
    pick(0);
    pick(1);
    pick(0);
    pick(1);
    expect(h!.panelButton('Try again')?.hidden).toBe(false);
    expect(priv().status.textContent).toMatch(/helium-3/i);
    expect(h!.cues).toContain('fail');
    expect(h!.results).toHaveLength(0);
    h!.click(h!.panelButton('Try again'));
    expect(priv().selected).toBeNull();
  });

  it('the first miss shows the hint and keeps going; the second calls missed(); retry restores it', () => {
    start();
    priv().state = {
      ...priv().state,
      tiles: priv().state.tiles.map((_, i) => (i === 0 ? 'He3' : 'H')),
    };
    pick(0);
    pick(1);
    expect(priv().status.textContent).toMatch(/helium-3/i);
    expect(h!.panelButton('Try again')).toBeUndefined();
    expect(h!.cues).not.toContain('fail');
    expect(priv().state.tiles[0]).toBe('He3');
    pick(0);
    pick(1);
    expect(h!.panelButton('Try again')?.hidden).toBe(false);
    expect(h!.cues).toContain('fail');
    h!.click(h!.panelButton('Try again'));
    pick(0);
    pick(1);
    expect(h!.panelButton('Try again')?.hidden).not.toBe(false);
  });

  it('two tiles that do not touch only move the selection', () => {
    start();
    pick(0);
    pick(24);
    expect(h!.cues).not.toContain('fail');
    expect(priv().selected).toBe(24);
  });

  it('wins once with a fade when motion is on', () => {
    start({ reducedMotion: false });
    playToWin();
    expect(priv().state.status).toBe('won');
    expect(h!.tweens.length).toBeGreaterThan(0);
    expect(h!.results).toHaveLength(0);
    const last = h!.tweens[h!.tweens.length - 1]!;
    (last.config as { onComplete: () => void }).onComplete();
    expect(h!.results).toHaveLength(1);
    expect(h!.results[0]).toMatchObject({ outcome: 'won', failedAttempts: 0 });
  });

  it('uses no tween and wins at once with reduced motion', () => {
    start({ reducedMotion: true });
    playToWin();
    expect(h!.tweens).toHaveLength(0);
    expect(h!.results).toHaveLength(1);
    expect(h!.results[0]).toMatchObject({ outcome: 'won' });
  });

  it('reads reduced motion live through the registry: turning it on stops the fade', () => {
    h = createSceneHarness(StarKitchenGame, { init: mk({ reducedMotion: false }) });
    const values: Record<string, unknown> = {};
    const events = new FakeEmitter();
    Object.assign(h.scene as object, {
      registry: { get: (k: string) => values[k], events },
    });
    h.create();
    const [a, b] = goodPair();
    pick(a);
    pick(b);
    const before = h.tweens.length;
    expect(before).toBeGreaterThan(0);
    values['reducedMotion'] = true;
    events.emit('changedata-reducedMotion', null, true);
    expect(h.killedTweenTargets).toContain((h.scene as unknown as { fade: object }).fade);
    const [c, d] = goodPair();
    pick(c);
    pick(d);
    expect(h.tweens.length).toBe(before);
  });

  it('Try it easier wins straight from resetAttempt when enough helium-4 is made', () => {
    start({ difficulty: 'normal' });
    expect(priv().state.goal).toBe(2);
    priv().state = { ...priv().state, helium4: 1 };
    priv().state.tiles = priv().state.tiles.map((_, i) => (i === 0 ? 'He3' : 'H'));
    pick(0);
    pick(1);
    pick(0);
    pick(1);
    expect(h!.panelButton('Try it easier')).toBeDefined();
    h!.click(h!.panelButton('Try it easier'));
    expect(priv().state.status).toBe('won');
    // motion is on, so the win waits for the (recorded) fade only if one was started; here none was
    expect(h!.results).toHaveLength(1);
    expect(h!.results[0]).toMatchObject({ outcome: 'won', failedAttempts: 1 });
  });

  it('the win line ends with the tag and has no Established prefix', () => {
    start({ reducedMotion: true });
    playToWin();
    expect(priv().status.textContent).toMatch(
      /^You made enough helium-4! .* \(established science\)$/,
    );
  });

  it('uses no px font sizes', () => {
    start();
    for (const n of body().all()) {
      const css = `${n.style['cssText'] ?? ''}`;
      for (const m of css.matchAll(/font(?:-size)?:[^;]*/g)) expect(m[0]).not.toMatch(/\d\s*px/);
    }
  });

  it('leaves no DOM, listeners or live timers after shutdown, and restarts cleanly', () => {
    start();
    const first = [h!.sceneListeners(), h!.liveDomNodes()];
    h!.shutdown();
    expect(h!.liveDomNodes()).toBe(0);
    expect(h!.sceneListeners()).toBe(0);
    expect(h!.timers.every((t) => t.removed)).toBe(true);
    expect(h!.tweens.every((t) => t.removed)).toBe(true);
    const scene = h!.scene as unknown as { init(d: unknown): void; create(): void };
    scene.init({ init: mk(), onFinish: () => {} });
    scene.create();
    expect(h!.sceneListeners()).toBeLessThanOrEqual(first[0]!);
    expect(h!.liveDomNodes()).toBe(first[1]);
    expect(priv().selected).toBeNull();
    h!.shutdown();
    expect(h!.liveDomNodes()).toBe(0);
  });
});

describe('StarKitchenGame grid key handler teardown', () => {
  it('ignores keys on the old grid after shutdown and removes the grid from the page', () => {
    start();
    const old = grid();
    const focus = (): number => (priv() as unknown as { focusAt: number }).focusAt;
    for (const fn of old.listeners['keydown'] ?? [])
      (fn as (e: unknown) => void)({ key: 'ArrowRight', preventDefault() {} });
    expect(focus()).toBe(1);
    h!.shutdown();
    for (const fn of old.listeners['keydown'] ?? [])
      (fn as (e: unknown) => void)({ key: 'ArrowRight', preventDefault() {} });
    expect(focus()).toBe(1);
    expect(tiles()).toHaveLength(0);
  });
});

describe('StarKitchenGame win sparkle', () => {
  it.each([false, true])('sparkles once at the centre on a win (reduced motion %s)', (rm) => {
    start({ reducedMotion: rm });
    playToWin();
    if (!rm) {
      expect(sparkle).not.toHaveBeenCalled();
      const last = h!.tweens[h!.tweens.length - 1]!;
      (last.config as { onComplete: () => void }).onComplete();
    }
    expect(sparkle).toHaveBeenCalledTimes(1);
    expect(sparkle.mock.calls[0]?.slice(1)).toEqual([640, 360, rm]);
  });

  it('does not sparkle on a miss', () => {
    start();
    priv().state = {
      ...priv().state,
      tiles: priv().state.tiles.map((_, i) => (i === 0 ? 'He3' : 'H')),
    };
    pick(0);
    pick(1);
    pick(0);
    pick(1);
    expect(h!.panelButton('Try again')?.hidden).toBe(false);
    expect(sparkle).not.toHaveBeenCalled();
  });
});
