import { describe, expect, it } from 'vitest';
import { SOUND_CUE_EVENT } from '../../core/audio/cueEvents';
import { WIN_LINES } from '../../story/winLines';
import {
  askWinLineClear,
  clearSpot,
  createWinMoment,
  dismissWinLine,
  readScreen,
  WIN_FADE_MS,
  WIN_GAP_PX,
  WIN_HOLD_MS,
  WIN_KICK_MS,
  WIN_MIN_FONT_PX,
  WIN_SETTLE_MS,
  type Box,
  type WinScreen,
} from './WinMoment';

const box = (left: number, top: number, width: number, height: number): Box => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
});
const AREA = box(0, 0, 1280, 720);
/** 'You did it!' at home on a 1280x720 stage. */
const HOME = box(568, 230, 144, 42);
const overlaps = (a: Box, b: Box): boolean =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

function setup(initial = false, screen?: () => WinScreen | null) {
  let reduced = initial;
  const el = {
    textContent: '' as string | null,
    className: '',
    style: {
      cssText: '',
      opacity: '',
      transform: '',
      transition: '',
      left: '',
      right: '',
      top: '',
      margin: '',
      fontSize: '',
      padding: '',
      maxWidth: '',
      lineHeight: '',
    },
    attrs: {} as Record<string, string>,
    removed: false,
    setAttribute(k: string, v: string) {
      this.attrs[k] = v;
    },
    remove() {
      this.removed = true;
    },
  };
  const appended: unknown[] = [];
  const listeners = new Map<string, Set<(p: unknown) => void>>();
  let now = 0;
  let nextId = 1;
  const timers = new Map<number, { at: number; fn: () => void }>();
  const events = {
    on: (e: string, fn: (p: unknown) => void) =>
      void (listeners.get(e) ?? listeners.set(e, new Set()).get(e)!).add(fn),
    off: (e: string, fn: (p: unknown) => void) => void listeners.get(e)?.delete(fn),
  };
  const watching = new Set<() => void>();
  const view = {
    addEventListener: (_: 'resize', fn: () => void) => void watching.add(fn),
    removeEventListener: (_: 'resize', fn: () => void) => void watching.delete(fn),
  };
  const w = createWinMoment({
    view,
    doc: { createElement: () => el },
    parent: { append: (...n) => appended.push(...n) },
    events,
    reducedMotion: () => reduced,
    ...(screen ? { screen } : {}),
    setTimer: (fn, ms) => {
      const id = nextId++;
      timers.set(id, { at: now + ms, fn });
      return id;
    },
    clearTimer: (h) => void timers.delete(h as number),
  });
  const emit = (p: unknown) => listeners.get(SOUND_CUE_EVENT)?.forEach((f) => f(p));
  const dismiss = () => dismissWinLine(events);
  const advance = (ms: number) => {
    const end = now + ms;
    for (;;) {
      const due = [...timers.entries()]
        .filter(([, t]) => t.at <= end)
        .sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      timers.delete(due[0]);
      now = due[1].at;
      due[1].fn();
    }
    now = end;
  };
  const setReduced = (v: boolean): void => {
    reduced = v;
  };
  const resize = () => watching.forEach((f) => f());
  return {
    el,
    appended,
    listeners,
    timers,
    watching,
    w,
    emit,
    dismiss,
    advance,
    setReduced,
    resize,
  };
}

describe('createWinMoment', () => {
  it('adds a polite status line, upper-middle, away from the top', () => {
    const s = setup();
    expect(s.appended).toEqual([s.el]);
    expect(s.el.attrs.role).toBe('status');
    expect(s.el.attrs['aria-live']).toBe('polite');
    expect(s.el.style.cssText).toContain('top:32%');
    expect(s.el.style.cssText).not.toMatch(/red|#f00|#ff0000/i);
  });

  it("'success' shows one line from the win lines", () => {
    const s = setup();
    s.emit('success');
    expect(WIN_LINES).toContain(s.el.textContent);
  });

  it("'fail' and 'skip' show nothing", () => {
    const s = setup();
    s.emit('fail');
    s.emit('skip');
    s.emit(undefined);
    expect(s.el.textContent).toBe('');
    expect(s.timers.size).toBe(0);
  });

  it('fades in, holds, fades out, then removes the text', () => {
    const s = setup();
    s.emit('success');
    expect(s.el.style.opacity).toBe('0');
    s.advance(WIN_KICK_MS);
    expect(s.el.style.opacity).toBe('1');
    expect(s.el.style.transition).toContain('opacity');
    s.advance(WIN_HOLD_MS);
    expect(s.el.style.opacity).toBe('0');
    expect(s.el.textContent).not.toBe('');
    s.advance(WIN_FADE_MS);
    expect(s.el.textContent).toBe('');
    expect(s.timers.size).toBe(0);
  });

  it('shows only one line at a time and restarts the hold on a second win', () => {
    const s = setup();
    s.emit('success');
    s.advance(WIN_KICK_MS);
    const first = s.el.textContent;
    s.advance(1000);
    s.emit('success');
    expect(s.appended).toHaveLength(1);
    expect(s.el.textContent).not.toBe(first);
    s.advance(WIN_KICK_MS + WIN_HOLD_MS + WIN_FADE_MS);
    expect(s.el.textContent).toBe('');
  });

  it('starts below and drops back to the rise offset as the fade-out starts', () => {
    const s = setup();
    s.emit('success');
    expect(s.el.style.transform).toBe('translateY(0.75rem)');
    s.advance(WIN_KICK_MS);
    expect(s.el.style.transform).toBe('translateY(0)');
    s.advance(WIN_HOLD_MS);
    expect(s.el.style.transform).toBe('translateY(0.75rem)');
  });

  it('with reduced motion has no transform or transition and hides after the hold', () => {
    const s = setup(true);
    s.emit('success');
    expect(s.el.textContent).not.toBe('');
    s.advance(WIN_KICK_MS);
    expect(s.el.style.opacity).toBe('1');
    expect(s.el.style.transform).toBe('');
    expect(s.el.style.transition).toBe('');
    expect(s.el.style.cssText).not.toContain('transform');
    expect(s.el.style.cssText).not.toContain('transition');
    s.advance(WIN_HOLD_MS - WIN_KICK_MS - 1);
    expect(s.el.textContent).not.toBe('');
    s.advance(1);
    expect(s.el.textContent).toBe('');
    expect(s.el.style.transform).toBe('');
  });

  it('follows a reduced-motion change between wins', () => {
    const s = setup(false);
    s.emit('success');
    s.advance(WIN_KICK_MS);
    expect(s.el.style.transition).toContain('opacity');
    expect(s.el.style.transform).toBe('translateY(0)');
    s.advance(WIN_HOLD_MS + WIN_FADE_MS);
    expect(s.el.textContent).toBe('');
    s.setReduced(true);
    s.emit('success');
    expect(s.el.textContent).not.toBe('');
    s.advance(WIN_KICK_MS);
    expect(s.el.style.opacity).toBe('1');
    expect(s.el.style.transition).toBe('');
    expect(s.el.style.transform).toBe('');
    s.advance(WIN_HOLD_MS);
    expect(s.el.textContent).toBe('');
    expect(s.el.style.transform).toBe('');
    expect(s.timers.size).toBe(0);
    s.emit('success');
    s.w.destroy();
    expect(s.timers.size).toBe(0);
  });

  it('returns listener counts to baseline after destroy, and destroy twice is safe', () => {
    const s = setup();
    const count = (): number => [...s.listeners.values()].reduce((n, set) => n + set.size, 0);
    expect(count()).toBe(1);
    s.w.destroy();
    expect(count()).toBe(0);
    expect(() => s.w.destroy()).not.toThrow();
    expect(count()).toBe(0);
  });

  it('destroy removes the node, the listener and the timer', () => {
    const s = setup();
    s.emit('success');
    s.w.destroy();
    expect(s.el.removed).toBe(true);
    expect(s.listeners.get(SOUND_CUE_EVENT)?.size).toBe(0);
    expect(s.timers.size).toBe(0);
    s.w.destroy();
  });
});

describe('leaving the won game', () => {
  it('only takes down the line on those events, and nothing after destroy', () => {
    const s = setup();
    const other = setup();
    s.emit('success');
    other.dismiss();
    expect(s.el.textContent).not.toBe('');
    s.w.destroy();
    s.el.textContent = 'left alone';
    s.dismiss();
    expect(s.el.textContent).toBe('left alone');
  });

  it('takes the line down at once, with no fade or slide, and the next win shows as usual', () => {
    for (const calm of [false, true]) {
      const s = setup(calm);
      for (const after of [0, WIN_KICK_MS, WIN_KICK_MS + WIN_HOLD_MS + 1]) {
        s.emit('success');
        s.advance(after);
        s.dismiss();
        expect(s.el.textContent).toBe('');
        expect(s.el.style.opacity).toBe('0');
        expect(s.el.style.transition).toBe('none');
        expect(s.el.style.transform).toBe('');
        expect(s.timers.size).toBe(0);
      }
      s.emit('success');
      s.advance(WIN_KICK_MS);
      expect(s.el.style.opacity).toBe('1');
      expect(s.el.style.transition === '').toBe(calm);
      s.dismiss();
      s.dismiss();
      expect(s.timers.size).toBe(0);
    }
  });
});

describe('the line stays off the win message', () => {
  // The win line sits right where home is, and is written after the cue.
  const winLine = box(400, 240, 480, 46);

  for (const calm of [false, true]) {
    it(`moves off text written after the cue, before it can be seen (reduced motion ${calm})`, () => {
      const busy: Box[] = [];
      const s = setup(calm, () => ({ home: HOME, area: AREA, busy }));
      s.emit('success');
      busy.push(winLine);
      expect(s.el.style.opacity).toBe('0');
      s.advance(WIN_KICK_MS);
      expect(s.el.style.opacity).toBe('1');
      const spot = box(parseFloat(s.el.style.left), parseFloat(s.el.style.top), 144, 42);
      expect(overlaps(spot, winLine)).toBe(false);
      expect(s.el.style.right).toBe('auto');
      expect(s.el.style.margin).toBe('0');
    });
  }

  it('slides only at home with room below, so the fade never dips onto text', () => {
    // Clear of the resting line, but inside the 12px it slides through.
    const under = box(400, HOME.bottom + 10, 480, 20);
    for (const [busy, top] of [
      [[under], '32%'],
      // Moved above the win line.
      [[winLine], `${winLine.top - WIN_GAP_PX - (HOME.bottom - HOME.top)}px`],
    ] as const) {
      const s = setup(false, () => ({ home: HOME, area: AREA, busy: [...busy] }));
      s.emit('success');
      s.advance(WIN_KICK_MS);
      expect(s.el.style.top).toBe(top);
      expect(s.el.style.transform).toBe('');
      expect(s.el.style.transition).toContain('opacity');
      expect(s.el.style.transition).not.toContain('transform');
      s.advance(WIN_HOLD_MS);
      expect(s.el.style.opacity).toBe('0');
      expect(s.el.style.transform).toBe('');
    }
  });

  it('goes back home for the next win once home is clear, over two restarts', () => {
    const busy = [winLine];
    let reads = 0;
    const s = setup(false, () => {
      reads++;
      return { home: HOME, area: AREA, busy };
    });
    s.emit('success');
    s.advance(WIN_KICK_MS);
    expect(s.el.style.top).toMatch(/px$/);
    for (let restart = 1; restart <= 2; restart++) {
      s.advance(WIN_HOLD_MS + WIN_FADE_MS);
      busy.length = 0;
      s.emit('success');
      s.advance(WIN_KICK_MS);
      expect([s.el.style.left, s.el.style.top, s.el.style.margin]).toEqual(['0', '32%', '0 auto']);
      expect(reads).toBe(1 + restart);
    }
    s.w.destroy();
    expect(s.timers.size).toBe(0);
  });

  it('never reads the page after destroy, over two restarts', () => {
    let reads = 0;
    for (let restart = 0; restart < 2; restart++) {
      for (const calm of [false, true]) {
        const s = setup(calm, () => {
          reads++;
          return null;
        });
        s.emit('success');
        s.w.destroy();
        s.advance(WIN_HOLD_MS + WIN_FADE_MS);
        expect(s.timers.size).toBe(0);
        expect(s.listeners.get(SOUND_CUE_EVENT)?.size).toBe(0);
      }
    }
    expect(reads).toBe(0);
  });
});

describe('the line gets smaller when the page is full', () => {
  /** The full line is 144x42; a smaller one is 100x28. */
  function full(busy: Box[]) {
    const s = setup(false, () => {
      const small = s.el.style.fontSize.startsWith('min(');
      const home = small ? box(590, HOME.top, 100, 28) : HOME;
      return { home, area: AREA, busy };
    });
    const placed = (): Box => {
      const small = s.el.style.fontSize.startsWith('min(');
      const [width, height] = small ? [100, 28] : [144, 42];
      const moved = s.el.style.right === 'auto';
      return box(
        moved ? parseFloat(s.el.style.left) : (1280 - width) / 2,
        moved ? parseFloat(s.el.style.top) : HOME.top,
        width,
        height,
      );
    };
    const win = (): void => {
      s.emit('success');
      s.advance(WIN_KICK_MS);
    };
    return { s, placed, win };
  }
  /** Words everywhere but a 120x50 hole at the left edge, too small for the full line. */
  const hole = [box(0, 0, 1280, 500), box(0, 550, 1280, 170), box(120, 500, 1160, 50)];

  it('fits a smaller line into a gap too small for the full one', () => {
    const { s, placed, win } = full(hole);
    win();
    expect(s.el.style.fontSize).toMatch(new RegExp(`^min\\(.*max\\(${WIN_MIN_FONT_PX}px, `));
    expect(s.el.style.opacity).toBe('1');
    for (const b of hole) expect(overlaps(placed(), b)).toBe(false);
  });

  it('is full size again for the next win once there is room', () => {
    const busy = [...hole];
    const { s, win } = full(busy);
    const first = s.el.style;
    win();
    expect(first.fontSize).toContain('max(');
    s.advance(WIN_HOLD_MS + WIN_FADE_MS);
    busy.length = 0;
    win();
    expect(s.el.style.fontSize).not.toContain('max(');
    expect(s.el.style.padding).toBe('0.5rem 1.25rem');
    expect(s.el.style.maxWidth).toBe('70%');
    expect(s.el.style.lineHeight).toBe('');
  });

  it('keeps the full size when only a greyed-out control is in the way', () => {
    const { s, win } = full([{ ...box(0, 0, 1280, 720), spare: true }]);
    win();
    expect(s.el.style.fontSize).not.toContain('max(');
  });

  it('takes the smallest, narrowest shape when nothing is clear at any size', () => {
    const { s, win } = full([box(0, 0, 1280, 720)]);
    win();
    expect(s.el.style.fontSize).toContain('0.75rem');
    expect(s.el.style.maxWidth).toBe('5em');
    expect(s.el.style.opacity).toBe('1');
  });
});

describe('the line is placed again after a resize or zoom', () => {
  /** Where `spot` puts the 144x42 line. */
  const lineAt = (style: { left: string; top: string; right: string }): Box =>
    box(
      style.right === 'auto' ? parseFloat(style.left) : HOME.left,
      style.right === 'auto' ? parseFloat(style.top) : HOME.top,
      144,
      42,
    );
  /** Words over the home spot. */
  const words = box(400, 220, 480, 60);

  function watched(calm = false, start: Box[] = []) {
    const page = { busy: start, reads: 0 };
    const s = setup(calm, () => {
      page.reads++;
      return { home: HOME, area: AREA, busy: page.busy };
    });
    const win = (): void => {
      s.emit('success');
      s.advance(WIN_KICK_MS);
    };
    return { s, page, win };
  }

  for (const calm of [false, true]) {
    it(`moves off text that moved under it, once layouts settle (reduced motion ${calm})`, () => {
      const { s, page, win } = watched(calm);
      win();
      const line = s.el.textContent;
      const transition = s.el.style.transition;
      let writes = 0;
      let text = line;
      Object.defineProperty(s.el, 'textContent', {
        get: () => text,
        set: (v: string) => {
          writes++;
          text = v;
        },
      });
      s.resize();
      // The game lays itself out after the resize event.
      page.busy = [words];
      expect(page.reads).toBe(1);
      s.advance(WIN_SETTLE_MS);
      expect(overlaps(lineAt(s.el.style), words)).toBe(false);
      expect(s.el.style.right).toBe('auto');
      // Same line, still shown: nothing fades in again and nothing is announced again.
      expect(writes).toBe(0);
      expect(s.el.textContent).toBe(line);
      expect(s.el.style.opacity).toBe('1');
      expect(s.el.style.transition).toBe(transition);
      expect(s.el.style.transform).toBe('');
      s.w.destroy();
    });
  }

  it('keeps the time it stays up', () => {
    const { s, win } = watched();
    win();
    s.advance(WIN_HOLD_MS - WIN_SETTLE_MS - 1);
    s.resize();
    s.advance(WIN_SETTLE_MS);
    expect(s.el.style.opacity).toBe('1');
    s.advance(1);
    expect(s.el.style.opacity).toBe('0');
    s.resize();
    s.advance(WIN_FADE_MS);
    expect(s.el.textContent).toBe('');
    expect(s.timers.size).toBe(0);
  });

  it('places once for a run of resizes, after the last one', () => {
    const { s, page, win } = watched();
    win();
    for (let i = 0; i < 5; i++) {
      s.resize();
      s.advance(WIN_SETTLE_MS - 1);
    }
    expect(page.reads).toBe(1);
    s.advance(1);
    expect(page.reads).toBe(2);
    s.w.destroy();
  });

  it('goes back home at full size once there is room again', () => {
    const { s, page, win } = watched(false, [box(0, 0, 1280, 720)]);
    win();
    expect(s.el.style.fontSize).toContain('max(');
    page.busy = [];
    s.resize();
    s.advance(WIN_SETTLE_MS);
    expect(s.el.style.fontSize).not.toContain('max(');
    expect([s.el.style.left, s.el.style.top, s.el.style.maxWidth]).toEqual(['0', '32%', '70%']);
    // It never slid, so it does not start to now.
    s.advance(WIN_HOLD_MS);
    expect(s.el.style.opacity).toBe('0');
    expect(s.el.style.transform).toBe('');
    s.w.destroy();
  });

  it('keeps sliding at home, and stops once it has to leave', () => {
    for (const [moved, after] of [
      [[], 'translateY(0.75rem)'],
      [[words], ''],
    ] as const) {
      const { s, page, win } = watched();
      win();
      page.busy = [...moved];
      s.resize();
      s.advance(WIN_SETTLE_MS);
      s.advance(WIN_HOLD_MS - WIN_SETTLE_MS);
      expect(s.el.style.opacity).toBe('0');
      expect(s.el.style.transform).toBe(after);
      s.w.destroy();
    }
  });

  it('listens only while the line is up, over two wins and every way it ends', () => {
    const ends = {
      hide: (s: ReturnType<typeof setup>) => s.advance(WIN_HOLD_MS + WIN_FADE_MS),
      dismiss: (s: ReturnType<typeof setup>) => s.dismiss(),
      destroy: (s: ReturnType<typeof setup>) => s.w.destroy(),
    };
    for (const calm of [false, true]) {
      for (const [name, end] of Object.entries(ends)) {
        const { s, page, win } = watched(calm);
        expect(s.watching.size).toBe(0);
        s.resize();
        expect(s.timers.size).toBe(0);
        win();
        win();
        expect(s.watching.size).toBe(1);
        // A resize still waiting when the line ends is dropped with it.
        if (name !== 'hide') s.resize();
        end(s);
        expect(s.watching.size, name).toBe(0);
        expect(s.timers.size, name).toBe(0);
        const reads = page.reads;
        s.resize();
        s.advance(WIN_SETTLE_MS);
        expect(page.reads, name).toBe(reads);
        expect(s.timers.size, name).toBe(0);
        if (name !== 'destroy') {
          win();
          expect(s.watching.size).toBe(1);
          s.w.destroy();
          expect(s.watching.size).toBe(0);
        }
      }
    }
  });
});

describe("the line keeps off a game's picture", () => {
  /** Art over the home spot: the page reads as clear there. */
  const flag = box(560, 220, 60, 60);
  /** Where the line ends up after a win on a page with these words and this art. */
  function placed(busy: Box[], art?: Box[]) {
    const s = setup(false, () => ({ home: HOME, area: AREA, busy, ...(art ? { art } : {}) }));
    s.emit('success');
    s.advance(WIN_KICK_MS);
    const { left, top, right, fontSize, maxWidth, transform } = s.el.style;
    s.w.destroy();
    // 'auto' once it has had to leave home.
    const line = right === 'auto' ? box(parseFloat(left), parseFloat(top), 144, 42) : HOME;
    return { line, fontSize, maxWidth, transform };
  }

  it('moves off the art when home would cover it', () => {
    expect(overlaps(placed([], [flag]).line, flag)).toBe(false);
    expect(placed([]).line).toEqual(HOME);
  });

  it('keeps off the words as well as the art', () => {
    const words = box(0, 280, 1280, 440);
    const { line } = placed([words], [flag]);
    expect(overlaps(line, flag)).toBe(false);
    expect(overlaps(line, words)).toBe(false);
  });

  it('never shrinks the line to get clear of the art', () => {
    // Only the smaller line would fit under this art.
    const art = box(0, 0, 1280, 720 - 28 - 2 * WIN_GAP_PX);
    const s = setup(false, () => {
      const small = s.el.style.fontSize.startsWith('min(');
      const home = small ? box(590, 230, 100, 28) : HOME;
      return { home, area: AREA, busy: [], art: [art] };
    });
    s.emit('success');
    s.advance(WIN_KICK_MS);
    expect(s.el.style.fontSize).not.toContain('max(');
    expect([s.el.style.left, s.el.style.top]).toEqual(['0', '32%']);
    s.w.destroy();
  });

  it('is placed as if no art had been named when none of the page is clear of it', () => {
    for (const busy of [[], [box(400, 220, 480, 60)]]) {
      expect(placed(busy, [AREA])).toEqual(placed(busy));
    }
  });
});

describe('clearSpot', () => {
  const at = (busy: Box[]) => clearSpot({ home: HOME, area: AREA, busy });
  const spotBox = (p: { left: number; top: number }): Box => box(p.left, p.top, 144, 42);

  it('stays home when nothing is in the way', () => {
    expect(at([])).toBeNull();
    expect(at([box(20, 240, 200, 40), box(500, 100, 280, 40)])).toBeNull();
  });

  it('takes the nearest clear height, with a gap', () => {
    expect(at([box(400, 220, 480, 30)])).toEqual({ left: HOME.left, top: 250 + WIN_GAP_PX });
    expect(at([box(400, 250, 480, 300)])).toEqual({ left: HOME.left, top: 250 - WIN_GAP_PX - 42 });
  });

  it('goes to a side when no centred spot is clear', () => {
    const column = box(600, 0, 640, 720);
    const spot = at([column])!;
    expect(spot).toEqual({ left: WIN_GAP_PX, top: HOME.top });
    expect(overlaps(spotBox(spot), column)).toBe(false);
  });

  it('takes the least covered spot when nothing is clear', () => {
    const spot = at([box(0, 0, 1280, 700)])!;
    expect(spot.top).toBe(720 - WIN_GAP_PX - 42);
    expect(spot.covers).toBe(true);
  });

  it('covers greyed-out controls rather than text when nothing is clear', () => {
    const text = box(0, 0, 1280, 500);
    const greyed = { ...box(0, 500, 1280, 220), spare: true };
    const spot = at([text, greyed])!;
    expect(overlaps(spotBox(spot), text)).toBe(false);
    expect(spot.covers).toBeUndefined();
  });
});

describe('readScreen', () => {
  interface Fake {
    parentElement: Fake | null;
    css: Record<string, string>;
    rect: Box & { width: number; height: number };
    getBoundingClientRect(): Fake['rect'];
    disabled?: boolean;
    closest(selector: string): Fake | null;
  }
  const fake = (parent: Fake | null, b: Box, css: Record<string, string> = {}): Fake => ({
    parentElement: parent,
    closest(selector) {
      return this.disabled ? this : (this.parentElement?.closest(selector) ?? null);
    },
    css: {
      display: 'block',
      visibility: 'visible',
      opacity: '1',
      overflowX: 'visible',
      overflowY: 'visible',
      ...css,
    },
    rect: { ...b, width: b.right - b.left, height: b.bottom - b.top },
    getBoundingClientRect() {
      return this.rect;
    },
  });

  it('returns nothing without a layout to read', () => {
    expect(readScreen({})).toBeNull();
  });

  it('reads the art the games name, from the root corner, until each takes its request back', () => {
    const body = fake(null, box(0, 0, 1024, 768));
    const root = fake(body, box(10, 96, 1024, 576));
    const el = {
      ownerDocument: {
        body,
        defaultView: { getComputedStyle: (e: Fake) => e.css },
        createTreeWalker: () => ({ nextNode: () => null }),
        createRange: () => ({}),
        querySelectorAll: () => [],
      },
      parentElement: root,
    };
    const art = (): Box[] | undefined => readScreen(el)!.art;
    expect(art()).toBeUndefined();
    let flag = box(110, 196, 30, 40);
    const first = askWinLineClear(() => [flag]);
    expect(art()).toEqual([box(100, 100, 30, 40)]);
    // Asked each time: the picture moves with the window.
    flag = box(60, 146, 30, 40);
    const second = askWinLineClear(() => [box(10, 96, 5, 5)]);
    expect(art()).toEqual([box(50, 50, 30, 40), box(0, 0, 5, 5)]);
    first();
    first();
    expect(art()).toEqual([box(0, 0, 5, 5)]);
    second();
    expect(art()).toBeUndefined();
  });

  it('collects the text and controls on screen, from the root corner', () => {
    const body = fake(null, box(0, 0, 1024, 768));
    const root = fake(body, box(0, 96, 1024, 576));
    const scroll = fake(root, box(0, 196, 1024, 200), { overflowY: 'auto' });
    const hidden = fake(root, box(0, 196, 1024, 200), { visibility: 'hidden' });
    const clipped = fake(root, box(0, 0, 1, 1), { overflowX: 'hidden', overflowY: 'hidden' });
    const toastText = fake(root, box(400, 300, 100, 40));
    const text = (host: Fake, b: Box, words = 'words') => ({
      parentElement: host,
      textContent: words,
      b,
    });
    const nodes = [
      text(scroll, box(100, 200, 300, 40)),
      text(scroll, box(100, 380, 300, 40)), // half scrolled out
      text(scroll, box(100, 500, 300, 40)), // scrolled out
      text(scroll, box(100, 240, 300, 40), '   '),
      text(hidden, box(100, 280, 300, 40)),
      text(clipped, box(0, 0, 300, 40)),
      text(toastText, box(400, 300, 100, 40)),
    ];
    const button = fake(root, box(900, 120, 80, 60));
    const greyed = fake(root, box(900, 500, 80, 60));
    greyed.disabled = true;
    let i = 0;
    let selected: (typeof nodes)[number] | undefined;
    const doc = {
      body,
      defaultView: { getComputedStyle: (e: Fake) => e.css },
      createTreeWalker: () => ({ nextNode: () => nodes[i++] ?? null }),
      createRange: () => ({
        selectNodeContents: (n: (typeof nodes)[number]) => void (selected = n),
        getClientRects: () => [selected!.b],
      }),
      querySelectorAll: () => [button, greyed],
    };
    const el = {
      ownerDocument: doc,
      parentElement: root,
      contains: (n: unknown) => n === toastText,
      offsetLeft: 440,
      offsetTop: 184,
      offsetWidth: 144,
      offsetHeight: 42,
    };
    expect(readScreen(el)).toEqual({
      home: box(440, 184, 144, 42),
      area: box(0, 0, 1024, 576),
      busy: [
        box(100, 104, 300, 40),
        box(100, 284, 300, 16),
        box(900, 24, 80, 60),
        { ...box(900, 404, 80, 60), spare: true },
      ],
    });
  });
});
