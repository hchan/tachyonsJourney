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
    expect(css).toContain(';background:#141a45;');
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
    // Only the ring's room is left at the top: arrowing up would otherwise cut it off.
    expect(find('data-kitchen-ui').style['scrollPaddingTop']).toBe('8px');
  });
});

// A smaller window or larger text moves everything; nothing else would set the scrolling up again.
describe('StarKitchenGame after a resize or Try again', () => {
  const find = (attr: string): FakeNode =>
    body()
      .all()
      .find((n) => n.attrs[attr] !== undefined)!;
  const scale = (): InstanceType<typeof FakeEmitter> =>
    (h!.scene as unknown as { game: { scale: InstanceType<typeof FakeEmitter> } }).game.scale;

  /** A ResizeObserver the test fires, and frames that wait until the test runs them. */
  function watched() {
    const observers: { fire: () => void; seen: unknown[]; disconnect: () => void }[] = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        readonly seen: unknown[] = [];
        readonly disconnect = vi.fn();
        constructor(readonly fire: () => void) {
          observers.push(this);
        }
        observe(n: unknown): void {
          this.seen.push(n);
        }
      },
    );
    const frames = new Map<number, () => void>();
    let id = 0;
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
      frames.set(++id, fn);
      return id;
    });
    vi.stubGlobal('cancelAnimationFrame', (n: number) => void frames.delete(n));
    return {
      observers,
      frames,
      /** The observer reports, then the next frame runs. */
      resize(): void {
        observers.at(-1)!.fire();
        this.frame();
      },
      frame(): void {
        const due = [...frames.values()];
        frames.clear();
        for (const fn of due) fn();
      },
    };
  }
  afterEach(() => vi.unstubAllGlobals());

  /** Sizes at the largest text in a 1280x720 window, and one spy for every tile's scrolling. */
  function sized() {
    Object.assign(find('data-kitchen-status'), { offsetHeight: 140 });
    Object.assign(find('data-kitchen-ui'), { clientHeight: 464 });
    const scrolled: FakeNode[] = [];
    for (const t of tiles())
      Object.assign(t, { offsetHeight: 88, scrollIntoView: () => scrolled.push(t) });
    return {
      scrolled,
      shrinkTo(space: number): void {
        Object.assign(find('data-kitchen-ui'), { clientHeight: space });
      },
    };
  }
  const pad = (): string | undefined => find('data-kitchen-ui').style['scrollPaddingTop'];
  const pinned = (): string | undefined => find('data-kitchen-status').style['position'];

  it('watches the scrolling area and the message', () => {
    const w = watched();
    start();
    expect(w.observers).toHaveLength(1);
    expect(w.observers[0]!.seen).toEqual([find('data-kitchen-ui'), find('data-kitchen-status')]);
  });

  it('unpins a message that no longer fits, and pads for a new message height', () => {
    const w = watched();
    start();
    const game = sized();
    w.resize();
    expect(pad()).toBe('148px');
    game.shrinkTo(168);
    w.resize();
    expect(pinned()).toBe('static');
    expect(pad()).toBe('8px');
    game.shrinkTo(464);
    Object.assign(find('data-kitchen-status'), { offsetHeight: 60 });
    w.resize();
    expect(pinned()).toBe('sticky');
    expect(pad()).toBe('68px');
  });

  it('keeps the focused tile in view once the player is among the tiles', () => {
    const w = watched();
    start();
    const game = sized();
    press('ArrowDown');
    w.resize();
    game.scrolled.length = 0;
    game.shrinkTo(300);
    w.resize();
    expect(game.scrolled).toEqual([tiles()[GRID]]);
  });

  it('stays at the top of the words when nothing has been moved or picked', () => {
    const w = watched();
    start();
    const game = sized();
    w.resize();
    game.shrinkTo(300);
    w.resize();
    scale().emit('resize');
    w.frame();
    expect(game.scrolled).toEqual([]);
  });

  // The text size is changed from a dialog, which holds the focus until it closes.
  it('keeps that tile in view while focus is in a dialog over the game', () => {
    const w = watched();
    start();
    const game = sized();
    press('ArrowDown');
    w.resize();
    game.scrolled.length = 0;
    body().focus();
    Object.assign(find('data-kitchen-status'), { offsetHeight: 180 });
    w.resize();
    expect(game.scrolled).toEqual([tiles()[GRID]]);
  });

  // Its own scrolling and pinning change no size, so a repeat report must be the end of it.
  it('does nothing when the observer reports the same sizes again', () => {
    const w = watched();
    start();
    const game = sized();
    pick(3);
    w.resize();
    game.scrolled.length = 0;
    find('data-kitchen-ui').style['scrollPaddingTop'] = 'untouched';
    w.resize();
    w.resize();
    expect(game.scrolled).toEqual([]);
    expect(pad()).toBe('untouched');
    expect(w.frames.size).toBe(0);
  });

  // The window can move the game without changing any size, which the observer does not see.
  it('looks again on a scale resize even when the sizes are the same', () => {
    const w = watched();
    start();
    const game = sized();
    pick(3);
    w.resize();
    game.scrolled.length = 0;
    scale().emit('resize');
    w.frame();
    expect(game.scrolled).toEqual([tiles()[3]]);
  });

  it('follows the scale manager where there is no ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    start();
    const game = sized();
    pick(3);
    game.shrinkTo(168);
    scale().emit('resize');
    expect(pinned()).toBe('static');
  });

  it('asks for one frame for a burst of reports', () => {
    const w = watched();
    start();
    w.observers[0]!.fire();
    scale().emit('resize');
    w.observers[0]!.fire();
    expect(w.frames.size).toBe(1);
  });

  it('stops watching on shutdown, over two restarts', () => {
    const w = watched();
    start();
    for (let run = 0; run < 3; run++) {
      if (run > 0) h!.create();
      expect(w.observers).toHaveLength(run + 1);
      // The stage frame's own listener and the game's.
      expect(scale().listenerCount('resize')).toBe(2);
      w.observers[run]!.fire();
      expect(w.frames.size).toBe(1);
      h!.shutdown();
      expect(w.observers[run]!.disconnect).toHaveBeenCalledTimes(1);
      expect(scale().listenerCount('resize')).toBe(0);
      expect(w.frames.size).toBe(0);
    }
  });

  it.each(['Try again', 'Try it easier'])('%s brings the focused tile into view', (label) => {
    start();
    const game = sized();
    priv().state = {
      ...priv().state,
      tiles: priv().state.tiles.map((_, i) => (i === 0 ? 'He3' : 'H')),
    };
    pick(0);
    pick(1);
    pick(0);
    pick(1);
    game.scrolled.length = 0;
    const order: string[] = [];
    Object.assign(tiles()[1]!, {
      focus: () => order.push('focus'),
      scrollIntoView: () => order.push('scroll'),
    });
    h!.click(h!.panelButton(label));
    // focus() alone leaves a partly covered tile where it is.
    expect(order).toEqual(['focus', 'scroll']);
  });

  // A small zoomed window at large text: the won line is too tall to stay pinned.
  describe('once won, with the message not pinned', () => {
    const view = (): { scrollTop: number } =>
      find('data-kitchen-ui') as unknown as { scrollTop: number };
    /** Where a scrolled-to tile leaves the view: below the message. */
    const AT_TILE = 900;

    /** The message starts 260px down. Showing a tile, by scrolling or focus, moves past it. */
    function small(space = 168): void {
      Object.assign(find('data-kitchen-ui'), { clientHeight: space, scrollTop: 0 });
      Object.assign(find('data-kitchen-status'), { offsetHeight: 420, offsetTop: 260 });
      for (const t of tiles()) {
        const focus = t.focus.bind(t);
        const toTile = (): void => void (view().scrollTop = AT_TILE);
        Object.assign(t, {
          offsetHeight: 88,
          scrollIntoView: toTile,
          focus: () => {
            toTile();
            focus();
          },
        });
      }
    }
    function win(): void {
      playToWin();
      if (h!.tweens.length > 0)
        (h!.tweens.at(-1)!.config as { onComplete: () => void }).onComplete();
    }
    /** An event on the scrolling area, as the player's own hand makes. */
    function onView(type: string, held: { ctrlKey?: boolean; metaKey?: boolean } = {}): void {
      for (const fn of find('data-kitchen-ui').listeners[type] ?? [])
        (fn as (e: unknown) => void)(held);
    }
    /** Larger text: the message grows and starts further down. */
    function grow(): void {
      Object.assign(find('data-kitchen-status'), { offsetHeight: 500, offsetTop: 310 });
    }

    it.each([false, true])('brings the line into view (reduced motion %s)', (reducedMotion) => {
      start({ reducedMotion });
      small();
      win();
      expect(pinned()).toBe('static');
      expect(view().scrollTop).toBe(260);
    });

    it('brings the line into view on a win from Try it easier', () => {
      start({ difficulty: 'normal' });
      priv().state = {
        ...priv().state,
        helium4: 1,
        tiles: priv().state.tiles.map((_, i) => (i === 0 ? 'He3' : 'H')),
      };
      small();
      pick(0);
      pick(1);
      pick(0);
      pick(1);
      h!.click(h!.panelButton('Try it easier'));
      expect(priv().state.status).toBe('won');
      expect(view().scrollTop).toBe(260);
    });

    it('leaves a pinned message and its tile as they were', () => {
      start({ reducedMotion: true });
      small(900);
      win();
      expect(pinned()).toBe('sticky');
      expect(view().scrollTop).toBe(AT_TILE);
    });

    it('brings the line back after a change of text size or window', () => {
      const w = watched();
      start({ reducedMotion: true });
      small();
      win();
      w.resize();
      view().scrollTop = 0;
      grow();
      w.resize();
      expect(view().scrollTop).toBe(310);
      view().scrollTop = 0;
      scale().emit('resize');
      w.frame();
      expect(view().scrollTop).toBe(310);
    });

    it.each(['wheel', 'pointerdown', 'keydown'])(
      'leaves the view alone once the player has used it (%s)',
      (type) => {
        const w = watched();
        start({ reducedMotion: true });
        small();
        win();
        w.resize();
        onView(type);
        view().scrollTop = 40;
        grow();
        w.resize();
        scale().emit('resize');
        w.frame();
        expect(view().scrollTop).toBe(40);
      },
    );

    it.each([{ ctrlKey: true }, { metaKey: true }, { repeat: true }])(
      'does not take zooming, or a held key’s repeats, for scrolling (%o)',
      (held) => {
        const w = watched();
        start({ reducedMotion: true });
        small();
        win();
        w.resize();
        onView('keydown', held);
        onView('wheel', held);
        grow();
        w.resize();
        expect(view().scrollTop).toBe(310);
      },
    );

    it('forgets the last game’s scrolling, over two restarts', () => {
      start({ reducedMotion: true });
      const scene = h!.scene as unknown as { init(d: unknown): void; create(): void };
      for (let run = 0; run < 3; run++) {
        if (run > 0) {
          h!.shutdown();
          scene.init({ init: mk({ reducedMotion: true }), onFinish: () => {} });
          scene.create();
        }
        small();
        onView('wheel');
        win();
        expect(view().scrollTop, `run ${run}`).toBe(260);
        onView('wheel');
      }
    });
  });

  // The browser scrolls a tile flush with the edge, which cuts the lower part of its ring.
  it('gives every tile room for its focus ring below when scrolled into view', () => {
    start();
    for (const t of tiles()) expect(t.style['cssText']).toContain('scroll-margin-bottom:8px;');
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

  // The grid is the last thing: flush with that room, its bottom ring would go under the link.
  it('keeps room for a focus ring under the grid', () => {
    start();
    expect(root().children.at(-1)).toBe(grid());
    expect(grid().style['cssText']).toContain('margin-bottom:8px;');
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

  it('puts the win sparkle mid-world, not mid-buffer, on a 2560x1440 scale', () => {
    start({ reducedMotion: true });
    (h!.scene as unknown as { scale: unknown }).scale = { width: 2560, height: 1440 };
    playToWin();
    expect(sparkle.mock.calls[0]?.slice(1, 3)).toEqual([640, 360]);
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

  it('shows the win line once, in the live message that describes Keep going, over a restart', () => {
    start({ reducedMotion: true });
    const shown = (): FakeNode[] =>
      body()
        .all()
        .filter((n) => !n.hidden && n.textContent.includes('You made enough helium-4!'));
    const scene = h!.scene as unknown as { init(d: unknown): void; create(): void };
    for (const run of ['first', 'restarted']) {
      expect(shown(), run).toHaveLength(0);
      playToWin();
      expect(shown(), run).toHaveLength(1);
      const [line] = shown();
      expect(line!.attrs['aria-live'], run).toBe('polite');
      const keep = body()
        .all()
        .find((n) => n.attrs['data-keep-going'] !== undefined)!;
      expect(keep.attrs['aria-describedby'], run).toBe(line!.attrs['id']);
      h!.shutdown();
      scene.init({ init: mk({ reducedMotion: true }), onFinish: () => {} });
      scene.create();
    }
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

// The sparkle is drawn on the canvas, under the DOM board: it must be placed where that shows.
describe('StarKitchenGame win sparkle beside the board', () => {
  type Rect = [left: number, top: number, width: number, height: number];
  interface Screen {
    canvas: Rect;
    words: Rect;
    board: Rect;
  }
  const rect =
    ([left, top, width, height]: Rect) =>
    () => ({ left, top, width, height });
  const find = (attr: string): FakeNode =>
    body()
      .all()
      .find((n) => n.attrs[attr] !== undefined)!;

  /** Wins with the rects measured in the browser, and returns where the sparkle went. */
  function sparkleAt(screen: Screen, rm = true): [number, number] {
    start({ reducedMotion: rm });
    const { canvas } = (h!.scene as unknown as { game: { canvas: FakeNode } }).game;
    canvas.getBoundingClientRect = rect(screen.canvas);
    find('data-kitchen-status').getBoundingClientRect = rect(screen.words);
    find('data-kitchen-grid').getBoundingClientRect = rect(screen.board);
    playToWin();
    if (!rm) (h!.tweens[h!.tweens.length - 1]!.config as { onComplete(): void }).onComplete();
    expect(sparkle).toHaveBeenCalledTimes(1);
    return sparkle.mock.calls[0]!.slice(1, 3) as [number, number];
  }

  /**
   * The point in screen px, and how far from it a spark is still seen: beyond 118 world px it is
   * less than a tenth opaque.
   */
  function onScreen([x, y]: [number, number], [left, top, width]: Rect) {
    const k = width / 1280;
    return { x: left + x * k, y: top + y * k, reach: 118 * k };
  }
  const clearOf = (p: { x: number; y: number; reach: number }, [l, t, w, hgt]: Rect): boolean =>
    p.x + p.reach <= l || p.x - p.reach >= l + w || p.y + p.reach <= t || p.y - p.reach >= t + hgt;

  const WIDE: Screen = {
    canvas: [0, 0, 1280, 720],
    words: [280, 241, 720, 46],
    board: [416, 293, 448, 254],
  };
  const BARS: Screen = {
    canvas: [0, 96, 1024, 576],
    words: [152, 279, 720, 36],
    board: [322, 321, 380, 244],
  };
  const HALF: Screen = {
    canvas: [0, 0, 640, 360],
    words: [0, 135, 625, 34],
    board: [131, 175, 363, 244],
  };
  const LARGE_TEXT: Screen = {
    canvas: [0, 0, 1280, 720],
    words: [273, 388, 720, 230],
    board: [236, 624, 793, 464],
  };

  it.each([
    ['a 1280x720 window', WIDE, false],
    ['a 1280x720 window, reduced motion', WIDE, true],
    ['a canvas below a letterbox bar', BARS, false],
    ['a 640x360 window', HALF, false],
    ['the largest text', LARGE_TEXT, false],
  ])('keeps the whole burst off the board and the words: %s', (_, screen, rm) => {
    const p = onScreen(sparkleAt(screen, rm), screen.canvas);
    expect(clearOf(p, screen.board), 'board').toBe(true);
    expect(clearOf(p, screen.words), 'words').toBe(true);
    const [left, top, width, height] = screen.canvas;
    expect(p.x - p.reach).toBeGreaterThanOrEqual(left);
    expect(p.x + p.reach).toBeLessThanOrEqual(left + width);
    expect(p.y - p.reach).toBeGreaterThanOrEqual(top);
    expect(p.y + p.reach).toBeLessThanOrEqual(top + height);
  });

  it('puts it level with the middle of the board, left of it', () => {
    expect(sparkleAt(WIDE)).toEqual([208, 420]);
  });

  it('centres it in the narrow strip left of the board at 480x270', () => {
    const screen: Screen = {
      canvas: [0, 0, 480, 270],
      words: [0, 96, 465, 51],
      board: [51, 21, 363, 244],
    };
    const p = onScreen(sparkleAt(screen), screen.canvas);
    expect(p.x).toBeCloseTo(25.5, 0);
    expect(p.y - p.reach).toBeGreaterThanOrEqual(147 - 0.5);
    expect(p.y + p.reach).toBeLessThanOrEqual(270 + 0.5);
  });

  it.each<[string, Screen]>([
    [
      'the board fills the width',
      { canvas: [0, 0, 640, 360], words: [0, 140, 625, 34], board: [8, 180, 609, 354] },
    ],
    [
      'the words leave nothing under them',
      { canvas: [0, 0, 640, 360], words: [0, 140, 625, 140], board: [131, 286, 363, 244] },
    ],
  ])('stays mid-world with no room: %s', (_, screen) => {
    expect(sparkleAt(screen)).toEqual([640, 360]);
  });

  it('scrolls to the winning line before it measures, where the message is not pinned', () => {
    let scrolledAt: number | undefined;
    start({ reducedMotion: true });
    const view = find('data-kitchen-ui') as unknown as { scrollTop: number };
    Object.assign(find('data-kitchen-ui'), { clientHeight: 100 });
    Object.assign(find('data-kitchen-status'), { offsetHeight: 90, offsetTop: 70 });
    for (const t of tiles()) Object.assign(t, { offsetHeight: 60 });
    sparkle.mockImplementationOnce(() => (scrolledAt = view.scrollTop));
    playToWin();
    expect(scrolledAt).toBe(70);
  });
});

// With the largest text in a small window the board and the words fill the width: the sky is left.
describe('StarKitchenGame win sparkle above the words', () => {
  type Rect = [left: number, top: number, width: number, height: number];
  interface Screen {
    canvas: Rect;
    view: Rect;
    words: Rect;
    board: Rect;
    line: Rect;
    keep: Rect;
    menu: Rect;
    /** The mission line has gone into the scrolling view, where it may be scrolled out of sight. */
    lineInView: boolean;
  }
  /** As measured in the browser, after a win with the largest text. */
  const LOW: Screen = {
    canvas: [0, 0, 640, 360],
    view: [0, 140, 640, 168],
    words: [0, 140, 625, 140],
    board: [8, 286, 609, 354],
    line: [0, 72, 640, 60],
    keep: [16, 16, 107, 66],
    menu: [548, 16, 76, 66],
    lineInView: false,
  };
  const SHORT: Screen = {
    canvas: [0, 0, 480, 270],
    view: [0, 87, 480, 131],
    words: [0, 87, 465, 175],
    board: [5, 268, 455, 504],
    line: [0, -228, 465, 60],
    keep: [16, 16, 107, 66],
    menu: [388, 16, 76, 66],
    lineInView: true,
  };
  const rect =
    ([left, top, width, height]: Rect) =>
    () => ({ left, top, width, height });
  const find = (attr: string): FakeNode =>
    body()
      .all()
      .find((n) => n.attrs[attr] !== undefined)!;

  /** Wins on that screen, and returns what the sparkle was given after the scene. */
  function sparkleArgs(screen: Screen, rm = false): [number, number, boolean, number?] {
    start({ reducedMotion: rm });
    const { canvas } = (h!.scene as unknown as { game: { canvas: FakeNode } }).game;
    canvas.getBoundingClientRect = rect(screen.canvas);
    const view = find('data-kitchen-ui');
    const line = find('data-mission');
    view.getBoundingClientRect = rect(screen.view);
    line.getBoundingClientRect = rect(screen.line);
    find('data-kitchen-status').getBoundingClientRect = rect(screen.words);
    find('data-kitchen-grid').getBoundingClientRect = rect(screen.board);
    const home = view.parentElement!;
    Object.assign((globalThis as unknown as { document: object }).document, {
      getElementById: (id: string) =>
        id === 'privacy-link'
          ? { getBoundingClientRect: () => ({ left: 389, right: 472, top: 218 }) }
          : null,
      querySelectorAll: () =>
        [screen.keep, screen.menu].map((r) => ({ getBoundingClientRect: rect(r) })),
    });
    if (screen.lineInView) {
      // What makes the game move the mission line into its view: no room left for a tile.
      Object.assign(home, { getBoundingClientRect: rect(screen.canvas), insertBefore() {} });
      Object.defineProperty(home, 'clientHeight', { value: screen.canvas[3] });
      Object.assign(view, { prepend: (n: FakeNode) => view.append(n) });
      Object.defineProperty(line, 'offsetTop', { value: 72 });
      Object.defineProperty(line, 'offsetHeight', { value: 90 });
      for (const t of tiles()) Object.defineProperty(t, 'offsetHeight', { value: 96 });
      press('ArrowRight');
      expect(line.parentElement).toBe(view);
    }
    playToWin();
    if (!rm) (h!.tweens[h!.tweens.length - 1]!.config as { onComplete(): void }).onComplete();
    expect(sparkle).toHaveBeenCalledTimes(1);
    return sparkle.mock.calls[0]!.slice(1) as [number, number, boolean, number?];
  }

  /** How far the sparks go from their middle, in screen px: the drift, or one still spark. */
  function box(screen: Screen, [x, y, rm, spread = 120]: [number, number, boolean, number?]): Rect {
    const [left, top, width] = screen.canvas;
    const k = width / 1280;
    const reach = (rm ? 48 : spread + 10) * k;
    return [left + x * k - reach, top + y * k - reach, 2 * reach, 2 * reach];
  }
  const meet = ([al, at, aw, ah]: Rect, [bl, bt, bw, bh]: Rect): boolean =>
    al < bl + bw && al + aw > bl && at < bt + bh && at + ah > bt;

  it.each<[string, Screen, boolean]>([
    ['640x360', LOW, false],
    ['640x360, reduced motion', LOW, true],
    ['480x270', SHORT, false],
    ['480x270, reduced motion', SHORT, true],
  ])('keeps the sparks clear of the words and the buttons at %s', (_, screen, rm) => {
    const args = sparkleArgs(screen, rm);
    const sparks = box(screen, args);
    const [left, top, width, height] = sparks;
    for (const name of ['view', 'keep', 'menu'] as const) {
      expect(meet(sparks, screen[name]), name).toBe(false);
    }
    if (!screen.lineInView) expect(meet(sparks, screen.line), 'mission line').toBe(false);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(top).toBeGreaterThanOrEqual(0);
    expect(left + width).toBeLessThanOrEqual(screen.canvas[2]);
    expect(top + height).toBeLessThanOrEqual(screen.canvas[3]);
    // Still a burst, not a dot, and in the middle of the window.
    expect(args[3]).toBeGreaterThanOrEqual(50);
    expect(args[3]).toBeLessThan(120);
    expect(args[0]).toBe(640);
  });

  it("keeps the shared sparkle's own spread where the sky is tall enough", () => {
    const tall: Screen = { ...LOW, view: [0, 200, 640, 108], line: [0, 140, 640, 60] };
    expect(sparkleArgs(tall)).toEqual([640, 140, false]);
  });

  it('stays mid-world where the sky is too thin to show it', () => {
    const thin: Screen = { ...LOW, line: [0, 40, 640, 60] };
    expect(sparkleArgs(thin)).toEqual([640, 360, false]);
  });
});

describe('StarKitchenGame art', () => {
  const find = (attr: string): FakeNode | undefined =>
    body()
      .all()
      .find((n) => n.attrs[attr] !== undefined);
  const merge = (): FakeNode | undefined => find('data-kitchen-merge');
  type Doc = { head?: FakeNode; createElement(t: string): FakeNode };
  const doc = (): Doc => (globalThis as unknown as { document: Doc }).document;
  /** A start with a `head` on the fake page, so the high contrast rules have somewhere to go. */
  function startWithHead(): FakeNode {
    h = createSceneHarness(StarKitchenGame, { init: mk() });
    const head = doc().createElement('head');
    doc().head = head;
    h.create();
    return head;
  }
  /** Gives the fake buttons `animate`, and records each call. */
  function animated() {
    const calls: { node: FakeNode; frames: Keyframe[]; cancel: () => void; end(): void }[] = [];
    const proto = Object.getPrototypeOf(doc().createElement('span')) as {
      animate?: (frames: Keyframe[]) => unknown;
    };
    proto.animate = function (this: FakeNode, frames: Keyframe[]) {
      const anim = { onfinish: null as (() => void) | null, cancel: vi.fn() };
      calls.push({ node: this, frames, cancel: anim.cancel, end: () => anim.onfinish?.() });
      return anim;
    };
    return { calls, restore: () => delete proto.animate };
  }
  const picture = (tile: FakeNode): string =>
    decodeURIComponent(/url\("data:image\/svg\+xml,([^"]+)"\)/.exec(tile.style.background!)![1]!);

  it('draws each tile as an atom centre with as many balls as it has bits', () => {
    start();
    priv().state = {
      ...priv().state,
      tiles: priv().state.tiles.map((_, i) => (i === 0 ? 'He3' : i === 1 ? 'D' : 'H')),
    };
    // Any key that renders.
    press('ArrowRight');
    const balls = tiles().map((t) => picture(t).split("class='ball'").length - 1);
    expect(balls.slice(0, 3)).toEqual([3, 2, 1]);
  });

  it('sets the tiles on a warm star, and takes it away again in high contrast', () => {
    const head = startWithHead();
    expect(grid().style['cssText']).toContain('radial-gradient(');
    const rules = head
      .all()
      .map((n) => n.textContent)
      .join('');
    expect(rules).toContain(
      'html[data-high-contrast="true"] [data-kitchen-grid]{background:none !important;box-shadow:none !important}',
    );
    // The pinned message must stay a solid cover for the tiles, black here.
    expect(rules).toContain(
      'html[data-high-contrast="true"] [data-kitchen-status]{background:#000 !important;box-shadow:none !important}',
    );
    expect(rules).toContain(
      'html[data-high-contrast="true"] [data-kitchen-merge]{display:none !important}',
    );
    h!.shutdown();
    expect(head.children).toHaveLength(0);
  });

  it('shows a soft merge that follows the fade, then removes it', () => {
    start();
    const [a, b] = goodPair();
    pick(a);
    Object.assign(tiles()[a]!, { offsetLeft: 0, offsetTop: 0, offsetWidth: 48, offsetHeight: 44 });
    Object.assign(tiles()[b]!, { offsetLeft: 54, offsetTop: 0, offsetWidth: 48, offsetHeight: 44 });
    pick(b);
    const node = merge()!;
    expect(node.attrs['aria-hidden']).toBe('true');
    expect(node.style['cssText']).toContain('pointer-events:none;');
    // It starts over both tiles and draws in to the one that keeps the new atom.
    expect(node.style.width).toBe('102px');
    const tween = h!.tweens.at(-1)!.config as {
      targets: { a: number };
      onUpdate(): void;
      onComplete(): void;
    };
    tween.targets.a = 0.9;
    tween.onUpdate();
    // By the end it is over the first tile alone: half as wide, and moved onto it.
    const [, dx, sx] = /translate\((-?[\d.]+)px,0px\) scale\(([\d.]+),1\)/.exec(
      node.style.transform!,
    )!;
    expect(Number(dx)).toBeLessThan(-20);
    expect(Number(sx)).toBeLessThan(0.7);
    tween.onComplete();
    expect(merge()).toBeUndefined();
  });

  it('only fades the merge under reduced motion, with no tween', () => {
    start({ reducedMotion: true });
    const fake = animated();
    try {
      const [a, b] = goodPair();
      pick(a);
      pick(b);
      expect(h!.tweens).toHaveLength(0);
      expect(fake.calls).toHaveLength(1);
      expect(fake.calls[0]!.node).toBe(merge());
      for (const frame of fake.calls[0]!.frames) expect(Object.keys(frame)).toEqual(['opacity']);
      fake.calls[0]!.end();
      expect(merge()).toBeUndefined();
      const [c, d] = goodPair();
      pick(c);
      pick(d);
      h!.shutdown();
      expect(fake.calls[1]!.cancel).toHaveBeenCalled();
      expect(merge()).toBeUndefined();
    } finally {
      fake.restore();
    }
  });

  it.each(['shutdown', 'reduced motion'])('drops a merge cut short by %s', (by) => {
    h = createSceneHarness(StarKitchenGame, { init: mk() });
    const events = new FakeEmitter();
    Object.assign(h.scene as object, { registry: { get: () => undefined, events } });
    h.create();
    const [a, b] = goodPair();
    pick(a);
    pick(b);
    expect(merge()).toBeDefined();
    if (by === 'shutdown') h.shutdown();
    else events.emit('changedata-reducedMotion', null, true);
    expect(merge()).toBeUndefined();
  });
});

describe('StarKitchenGame tiles keep their place and stay bright', () => {
  type Doc = { head?: FakeNode; createElement(t: string): FakeNode };
  const veil = (i: number): FakeNode | undefined =>
    tiles()[i]!.children.find((c) => c.attrs['data-kitchen-veil'] !== undefined);
  /** The tiles that are themselves faded: that would dim their focus ring too. */
  const faint = (): number[] =>
    tiles().flatMap((t, i) => ((t.style.opacity ?? '1') === '1' ? [] : [i]));
  const veiled = (): number[] => tiles().flatMap((_, i) => (veil(i) ? [i] : []));
  type Tween = { targets: { a: number }; onUpdate(): void; onComplete(): void };
  const tween = (): Tween => h!.tweens.at(-1)!.config as Tween;
  /** A board of hydrogen only, so any two neighbours fuse and none of them wins. */
  function hydrogen(): void {
    priv().state = { ...priv().state, tiles: priv().state.tiles.map(() => 'H') };
  }
  const fuseAt = (a: number, b: number): void => {
    pick(a);
    pick(b);
  };
  function startWithHead(): string {
    h = createSceneHarness(StarKitchenGame, { init: mk() });
    const doc = (globalThis as unknown as { document: Doc }).document;
    const head = doc.createElement('head');
    doc.head = head;
    h.create();
    return head
      .all()
      .map((n) => n.textContent)
      .join('');
  }

  // A column is as wide as its widest tile and a row as tall as its tallest, so every tile holds
  // the room of the longest label, laid over its own.
  it('sizes every tile as a helium-3 one, with that label unseen under its own', () => {
    const rules = startWithHead();
    const rule = /\[data-kitchen-tile\]::after\{([^}]*)\}/.exec(rules)?.[1] ?? '';
    expect(rule).toContain("content:'▲ He-3';");
    expect(rule).toContain('grid-area:1/1;');
    expect(rule).toContain('visibility:hidden;');
    hydrogen();
    pick(3);
    for (const t of tiles()) {
      expect(t.style['cssText']).toContain('display:grid;');
      const label = t.children.find((c) => c.attrs['aria-hidden'] === undefined);
      expect(label?.style['cssText']).toContain('grid-area:1/1;');
      // The unseen label is no part of what a tile says.
      expect(label?.textContent).toBe('● H');
    }
  });

  it('clears the pictures of the two fusing tiles, never the tiles or their rings', () => {
    start();
    hydrogen();
    fuseAt(0, 1);
    expect(faint()).toEqual([]);
    expect(veiled()).toEqual([0, 1]);
    expect(veil(0)!.attrs['aria-hidden']).toBe('true');
    // Under the words and inside the border; the picked edge shows through it.
    expect(veil(0)!.style['cssText']).toContain('z-index:-1;');
    expect(veil(0)!.style['cssText']).toContain('box-shadow:inherit;');
    expect(veil(0)!.style['cssText']).toContain('pointer-events:none;');
    expect(tiles()[0]!.style['cssText']).toContain('isolation:isolate;');
    expect(veil(0)!.style.opacity).toBe('1');
    tween().targets.a = 0.75;
    tween().onUpdate();
    expect(veil(1)!.style.opacity).toBe('0.25');
    expect(faint()).toEqual([]);
    tween().onComplete();
    expect(veiled()).toEqual([]);
  });

  it('keeps a picture clearing when a key redraws the board mid-fuse', () => {
    start();
    hydrogen();
    fuseAt(0, 1);
    press('ArrowRight');
    pick(1);
    expect(veiled()).toEqual([0, 1]);
    expect(tiles()[1]!.textContent).toContain('H');
  });

  it('leaves every tile bright after a second fuse cuts the first one short', () => {
    start();
    hydrogen();
    fuseAt(0, 1);
    fuseAt(10, 11);
    expect(faint()).toEqual([]);
    // The first pair is back at once; only the new pair is still clearing.
    expect(veiled()).toEqual([10, 11]);
    tween().onComplete();
    expect(faint()).toEqual([]);
    expect(veiled()).toEqual([]);
  });

  it('takes the covers off when reduced motion is turned on mid-fuse', () => {
    h = createSceneHarness(StarKitchenGame, { init: mk() });
    const events = new FakeEmitter();
    Object.assign(h.scene as object, { registry: { get: () => undefined, events } });
    h.create();
    hydrogen();
    fuseAt(0, 1);
    events.emit('changedata-reducedMotion', null, true);
    expect(veiled()).toEqual([]);
    expect(faint()).toEqual([]);
  });

  it('puts no cover on a tile in high contrast, where there is no picture', () => {
    expect(startWithHead()).toContain(
      'html[data-high-contrast="true"] [data-kitchen-veil]{display:none !important}',
    );
  });
});

// At 480x270 with the largest text the usual top left 78px, and a tile is 96.
describe('StarKitchenGame in a window too short for a tile', () => {
  const find = (attr: string): FakeNode =>
    body()
      .all()
      .find((n) => n.attrs[attr] !== undefined)!;
  /** The mission line's and a tile's measured sizes there, in a board view of the given height. */
  function sized(space: number): void {
    start();
    Object.assign(find('data-mission'), { offsetTop: 72, offsetHeight: 90 });
    Object.assign(find('data-kitchen-status'), { offsetHeight: 140 });
    Object.assign(find('data-kitchen-ui'), { clientHeight: space });
    for (const t of tiles()) Object.assign(t, { offsetHeight: 96 });
    press('ArrowRight');
  }
  const margins = (): (string | undefined)[] => [
    ...new Set(tiles().map((t) => t.style['scrollMarginBottom'])),
  ];

  it('starts higher only by what a tile and its ring need, never over the mission line', async () => {
    sized(78);
    const { MISSION_CLEAR } = await import('../MiniGameScene');
    expect(find('data-kitchen-ui').style['top']).toBe(
      `min(${MISSION_CLEAR}, max(162px, calc(100% - 106px)))`,
    );
  });

  it.each([
    [106, '5px'],
    [108, '6px'],
    [168, '8px'],
  ])('in a %ipx view keeps %s of scroll room each side of a 96px tile', (space, room) => {
    sized(space);
    expect(find('data-kitchen-ui').style['scrollPaddingTop']).toBe(room);
    expect(margins()).toEqual([room]);
  });
});

// A grid with less than the ring's 5px at its sides had the focus ring cut off at its end columns.
describe('StarKitchenGame grid with no room for the ring at its sides', () => {
  const find = (attr: string): FakeNode =>
    body()
      .all()
      .find((n) => n.attrs[attr] !== undefined)!;
  function sized(grid: number): void {
    start();
    Object.assign(find('data-kitchen-ui'), { clientWidth: 465 });
    Object.assign(find('data-kitchen-grid'), { offsetWidth: grid });
    press('ArrowRight');
  }
  const close = (): boolean => find('data-kitchen-grid').attrs['data-kitchen-close'] === 'true';

  it('brings the columns closer, and lets them out again when there is room', () => {
    sized(465);
    expect(close()).toBe(true);
    Object.assign(find('data-kitchen-grid'), { offsetWidth: 362 });
    press('ArrowRight');
    expect(close()).toBe(false);
  });

  it('leaves a narrower grid as it is', () => {
    sized(362);
    expect(close()).toBe(false);
  });

  // At 640x360 with the largest text a 621px grid left 2px each side, and the ring takes 5.
  it.each([
    [621, true],
    [616, true],
    [615, false],
  ])('closes up a %ipx grid in a 625px view only when the ring has no room: %s', (grid, closed) => {
    start();
    Object.assign(find('data-kitchen-ui'), { clientWidth: 625 });
    Object.assign(find('data-kitchen-grid'), { offsetWidth: grid });
    press('ArrowRight');
    expect(close()).toBe(closed);
  });

  it('keeps 5px at each side then, with the focused ring over the tile beside it', () => {
    const added: FakeNode[] = [];
    h = createSceneHarness(StarKitchenGame, { init: mk() });
    Object.assign((globalThis as unknown as { document: object }).document, {
      head: { append: (n: FakeNode) => added.push(n) },
    });
    h.create();
    const css = added[0]!.textContent;
    expect(css).toContain(
      '[data-kitchen-close="true"]{column-gap:3px !important;margin-inline:5px !important;isolation:isolate}',
    );
    expect(css).toContain('[data-kitchen-close="true"] [data-kitchen-tile]:focus{z-index:1}');
  });
});

// The link is fixed at the window's bottom right, over the game.
describe('StarKitchenGame and the Privacy link', () => {
  const find = (attr: string): FakeNode =>
    body()
      .all()
      .find((n) => n.attrs[attr] !== undefined)!;
  const doc = (): { activeElement: FakeNode | undefined } =>
    (globalThis as unknown as { document: { activeElement: FakeNode | undefined } }).document;

  /** A window as measured in the browser at that size, with its text size. */
  interface Sizes {
    height: number;
    mission: number;
    tile: number;
    grid: [left: number, width: number];
    link: { left: number; right: number; top: number };
  }
  const SHORT: Sizes = {
    height: 270,
    mission: 90,
    tile: 96,
    grid: [5, 455],
    link: { left: 389.4, right: 472, top: 218 },
  };
  const LOW: Sizes = {
    height: 360,
    mission: 60,
    tile: 66,
    grid: [8.1, 608.8],
    link: { left: 549.4, right: 632, top: 308 },
  };
  const WIDE: Sizes = {
    height: 720,
    mission: 21,
    tile: 46,
    grid: [415.7, 448.6],
    link: { left: 1208.9, right: 1272, top: 668 },
  };

  const rect = (left: number, top: number, width: number, height: number) => () => ({
    left,
    top,
    width,
    height,
  });

  let now: Sizes;
  let line: FakeNode;
  let view: FakeNode;
  let home: FakeNode;

  /** Gives the running game the sizes of `now`, and the two ways of moving a node it needs. */
  function measure(): void {
    line = find('data-mission');
    view = find('data-kitchen-ui');
    home = view.parentElement!;
    // As in a browser: a moved node drops the focus, and the view's scroll can be clamped.
    const moveTo = (to: FakeNode, n: FakeNode, at: number): void => {
      if (doc().activeElement === n) doc().activeElement = undefined;
      to.append(n);
      to.children.splice(at, 0, ...to.children.splice(to.children.indexOf(n), 1));
      (view as unknown as { scrollTop: number }).scrollTop = 0;
    };
    Object.assign(view, { prepend: (n: FakeNode) => moveTo(view, n, 0) });
    Object.assign(home, {
      getBoundingClientRect: () => rect(0, 0, 800, now.height)(),
      insertBefore: (n: FakeNode, ref: FakeNode | null) => {
        n.remove();
        moveTo(home, n, ref ? home.children.indexOf(ref) : home.children.length);
      },
    });
    Object.defineProperty(home, 'clientHeight', { configurable: true, get: () => now.height });
    const next = home.children[home.children.indexOf(line) + 1];
    Object.defineProperty(line, 'nextSibling', { configurable: true, get: () => next });
    Object.defineProperty(next!, 'parentNode', { configurable: true, get: () => next!.parent });
    Object.defineProperty(line, 'offsetTop', { configurable: true, get: () => 72 });
    Object.defineProperty(line, 'offsetHeight', { configurable: true, get: () => now.mission });
    Object.assign(line, { focus: () => (doc().activeElement = line) });
    find('data-kitchen-grid').getBoundingClientRect = () =>
      rect(now.grid[0], 0, now.grid[1], 500)();
    for (const t of tiles()) {
      Object.defineProperty(t, 'offsetHeight', { configurable: true, get: () => now.tile });
    }
  }

  function open(sizes: Sizes): void {
    now = sizes;
    start();
    Object.assign((globalThis as unknown as { document: object }).document, {
      getElementById: (id: string) =>
        id === 'privacy-link' ? { getBoundingClientRect: () => now.link } : null,
      // The Menu button, level with Hint in a small window.
      querySelectorAll: () => [{ getBoundingClientRect: rect(16, 16, 76, 66) }],
    });
    measure();
    press('ArrowRight');
  }

  const inView = (): boolean => line.parentElement === view;

  it('ends the view at the link, and lets the mission line scroll where no tile would fit', () => {
    open(SHORT);
    expect(view.style['bottom']).toBe('52px');
    expect(view.style['paddingBottom']).toBe('0');
    expect(inView()).toBe(true);
    expect(view.children[0]).toBe(line);
    // Under the corner buttons and their ring: 87 to 218 holds a 96px tile and its ring.
    expect(view.style['top']).toBe('87px');
    expect(line.style['cssText']).toContain('position:static;');
  });

  it('gives the same answer each time, with the line in the view only once', () => {
    open(SHORT);
    press('ArrowRight');
    press('ArrowDown');
    expect(view.children.filter((n) => n === line)).toHaveLength(1);
    expect(view.children[0]).toBe(line);
    expect(view.style['bottom']).toBe('52px');
    expect(view.style['top']).toBe('87px');
  });

  it('keeps the mission line where it is while it leaves room above the link', async () => {
    open(LOW);
    const { MISSION_CLEAR } = await import('../MiniGameScene');
    expect(view.style['bottom']).toBe('52px');
    expect(inView()).toBe(false);
    expect(view.style['top']).toBe(
      `max(132px, min(calc(${MISSION_CLEAR} - 52px), calc(100% - 128px)))`,
    );
  });

  // At 480x270 with normal text the last column ends 5.5px short of the link: room for its ring.
  it.each([
    ['a wide window', WIDE, 93, 56],
    [
      'columns just short of the link',
      {
        ...SHORT,
        grid: [51.3, 362.4] as [number, number],
        link: { left: 419.2, right: 472, top: 218 },
      },
      162,
      106,
    ],
  ])('leaves %s as it was', async (_, sizes, end, need) => {
    open(sizes);
    const { MISSION_CLEAR } = await import('../MiniGameScene');
    expect(view.style['bottom']).toBe('0');
    expect(view.style['paddingBottom']).toContain('max(52px');
    expect(view.style['top']).toBe(`min(${MISSION_CLEAR}, max(${end}px, calc(100% - ${need}px)))`);
    expect(inView()).toBe(false);
  });

  it('puts the mission line back as it was when the window grows', () => {
    open(SHORT);
    const before = [...home.children];
    now = WIDE;
    press('ArrowRight');
    expect(inView()).toBe(false);
    expect(home.children.indexOf(line)).toBe(0);
    expect(home.children.length).toBe(before.length + 1);
    expect(line.style['cssText']).not.toContain('position:static');
    expect(view.style['bottom']).toBe('0');
  });

  it('loses neither the scroll nor the focus on the mission line when it lays out again', () => {
    open(SHORT);
    doc().activeElement = line;
    (view as unknown as { scrollTop: number }).scrollTop = 300;
    // A pick says something and lays out again, without moving the focus itself.
    h!.click(tiles()[0]);
    expect((view as unknown as { scrollTop: number }).scrollTop).toBe(300);
    expect(doc().activeElement).toBe(line);
  });

  it('keeps one mission line, in the view, over two restarts', () => {
    open(SHORT);
    for (let i = 0; i < 2; i++) {
      h!.shutdown();
      expect(line.parentElement).toBeNull();
      h!.create();
      measure();
      press('ArrowRight');
      expect(
        body()
          .all()
          .filter((n) => n.attrs['data-mission'] !== undefined),
      ).toHaveLength(1);
      expect(view.children[0]).toBe(line);
      expect(view.style['top']).toBe('87px');
    }
  });
});
