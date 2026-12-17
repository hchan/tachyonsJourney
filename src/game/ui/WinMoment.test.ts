import { describe, expect, it } from 'vitest';
import { SOUND_CUE_EVENT } from '../../core/audio/cueEvents';
import { WIN_LINES } from '../../story/winLines';
import { createWinMoment, WIN_FADE_MS, WIN_HOLD_MS, WIN_KICK_MS } from './WinMoment';

function setup(initial = false) {
  let reduced = initial;
  const el = {
    textContent: '' as string | null,
    className: '',
    style: { cssText: '', opacity: '', transform: '', transition: '' },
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
  const w = createWinMoment({
    doc: { createElement: () => el },
    parent: { append: (...n) => appended.push(...n) },
    events: {
      on: (e, fn) => void (listeners.get(e) ?? listeners.set(e, new Set()).get(e)!).add(fn),
      off: (e, fn) => void listeners.get(e)?.delete(fn),
    },
    reducedMotion: () => reduced,
    setTimer: (fn, ms) => {
      const id = nextId++;
      timers.set(id, { at: now + ms, fn });
      return id;
    },
    clearTimer: (h) => void timers.delete(h as number),
  });
  const emit = (p: unknown) => listeners.get(SOUND_CUE_EVENT)?.forEach((f) => f(p));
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
  return { el, appended, listeners, timers, w, emit, advance, setReduced };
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
    expect(s.el.style.opacity).toBe('1');
    expect(s.el.style.transform).toBe('');
    expect(s.el.style.transition).toBe('');
    expect(s.el.style.cssText).not.toContain('transform');
    expect(s.el.style.cssText).not.toContain('transition');
    s.advance(WIN_HOLD_MS);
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
