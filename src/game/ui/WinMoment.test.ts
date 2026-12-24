import { describe, expect, it } from 'vitest';
import { SOUND_CUE_EVENT } from '../../core/audio/cueEvents';
import { WIN_LINES } from '../../story/winLines';
import {
  clearSpot,
  createWinMoment,
  dismissWinLine,
  readScreen,
  WIN_FADE_MS,
  WIN_GAP_PX,
  WIN_HOLD_MS,
  WIN_KICK_MS,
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
  const w = createWinMoment({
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
  return { el, appended, listeners, timers, w, emit, dismiss, advance, setReduced };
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
  });

  it('covers greyed-out controls rather than text when nothing is clear', () => {
    const text = box(0, 0, 1280, 500);
    const greyed = { ...box(0, 500, 1280, 220), spare: true };
    const spot = at([text, greyed])!;
    expect(overlaps(spotBox(spot), text)).toBe(false);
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
