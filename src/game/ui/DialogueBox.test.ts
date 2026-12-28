import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { contrastRatio } from '../../core/contrast';
import { DialogueBox, PORTRAIT_SHEET_CSS, visibleChars } from './DialogueBox';
import { HIT_CSS } from '../../core/uiScale';
import type { StoryLine } from '../../story/types';

// Minimal fake DOM: vitest runs in node here and jsdom is not a dependency.
class FakeEl {
  static active: FakeEl | null = null;
  style: Record<string, string> = {};
  attrs: Record<string, string> = {};
  kids: FakeEl[] = [];
  parent: FakeEl | null = null;
  className = '';
  tabIndex = 0;
  textContent = '';
  scrollTop = 0;
  hidden = false;
  constructor(public ownerDocument: unknown) {}
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  append(...c: FakeEl[]): void {
    for (const k of c) {
      k.parent = this;
      this.kids.push(k);
    }
  }
  listeners: Record<string, ((e: unknown) => void)[]> = {};
  addEventListener(t: string, f: (e: unknown) => void): void {
    (this.listeners[t] ??= []).push(f);
  }
  removeEventListener(t: string, f: (e: unknown) => void): void {
    const l = this.listeners[t];
    const i = l ? l.indexOf(f) : -1;
    if (l && i >= 0) l.splice(i, 1);
  }
  focused = false;
  focus(): void {
    FakeEl.active = this;
    this.focused = true;
  }
  contains(n: FakeEl | null): boolean {
    return !!n && (n === this || this.kids.some((k) => k.contains(n)));
  }
  remove(): void {
    this.parent?.kids.splice(this.parent.kids.indexOf(this), 1);
    this.parent = null;
  }
}

class FakeDoc {
  body = new FakeEl(this as never);
  head = new FakeEl(this as never);
  modal = false;
  listeners: Record<string, ((e: unknown) => void)[]> = {};
  createElement(): FakeEl {
    return new FakeEl(this as never);
  }
  get activeElement(): FakeEl | null {
    return FakeEl.active;
  }
  querySelector(selector: string): object | null {
    return this.modal && selector === '[aria-modal="true"]' ? {} : null;
  }
  addEventListener(t: string, f: (e: unknown) => void): void {
    (this.listeners[t] ??= []).push(f);
  }
  removeEventListener(t: string, f: (e: unknown) => void): void {
    const l = this.listeners[t];
    const i = l ? l.indexOf(f) : -1;
    if (l && i >= 0) l.splice(i, 1);
  }
  key(key: string, repeat = false): boolean {
    let prevented = false;
    const ev = { key, repeat, preventDefault: () => (prevented = true) };
    // Bubble like a real keydown: the focused element and its ancestors first, then the document.
    for (let n: FakeEl | null = FakeEl.active; n; n = n.parent) {
      for (const f of [...(n.listeners.keydown ?? [])]) f(ev);
    }
    for (const f of [...(this.listeners.keydown ?? [])]) f(ev);
    return prevented;
  }
}
const makeDoc = (): FakeDoc => new FakeDoc();

describe('DialogueBox', () => {
  beforeEach(() => {
    FakeEl.active = null;
  });

  it('show with lines moves keyboard focus to the dialogue element; an empty run does not', () => {
    const doc = makeDoc();
    const parent = new FakeEl(doc);
    const onDone = vi.fn();
    const box = new DialogueBox(parent as unknown as HTMLElement, { reducedMotion: true, onDone });
    const el = box.element as unknown as FakeEl;
    FakeEl.active = null;
    box.show([]);
    expect(FakeEl.active).toBeNull();
    expect(onDone).toHaveBeenCalledOnce();
    box.show([{ speaker: 'Tachyon', text: 'Hi' }] as never);
    expect(FakeEl.active).toBe(el);
    box.destroy();
  });

  it('calls onLine with each line as it starts', () => {
    const onLine = vi.fn();
    const { doc, box } = setup({ reducedMotion: true, onLine });
    const a = { speaker: 'tera', text: 'One' };
    const b = { speaker: 'narrator', text: 'Two' };
    box.show([a, b] as never);
    expect(onLine).toHaveBeenCalledTimes(1);
    expect(onLine).toHaveBeenLastCalledWith(a);
    doc.key('Enter');
    expect(onLine).toHaveBeenCalledTimes(2);
    expect(onLine).toHaveBeenLastCalledWith(b);
    box.destroy();
  });

  it('show leaves focus alone while a modal is open', () => {
    const { doc, box } = setup({ reducedMotion: true });
    doc.modal = true;
    FakeEl.active = null;
    box.show([{ speaker: 'Tachyon', text: 'Hi' }] as never);
    expect(FakeEl.active).toBeNull();
    box.destroy();
  });

  it('sets an explicit minHeight of the hit size on the role=button element', () => {
    const doc = makeDoc();
    const parent = new FakeEl(doc);
    const box = new DialogueBox(parent as unknown as HTMLElement, { reducedMotion: true, onDone: vi.fn() });
    expect((box.element as unknown as FakeEl).style.minHeight).toBe(HIT_CSS);
    box.destroy();
  });

  it('is a bottom overlay above the canvas and is removed on destroy', () => {
    const doc = makeDoc();
    const parent = new FakeEl(doc);
    const box = new DialogueBox(parent as unknown as HTMLElement, { reducedMotion: true, onDone: () => {} });
    const st = (box.element as unknown as FakeEl).style;
    expect(st.position).toBe('absolute');
    expect(st.pointerEvents).toBe('auto');
    expect(st.bottom).toBeDefined();
    expect(Number(st.zIndex)).toBeGreaterThanOrEqual(2);
    expect(parent.kids.length).toBeGreaterThanOrEqual(1);
    box.destroy();
    expect(parent.kids).toHaveLength(0);
  });

  it('sits above the fixed privacy link (bottom 8px + min height 44px)', () => {
    const doc = makeDoc();
    const parent = new FakeEl(doc);
    const box = new DialogueBox(parent as unknown as HTMLElement, { reducedMotion: true, onDone: () => {} });
    const bottom = parseFloat((box.element as unknown as FakeEl).style.bottom ?? '');
    const LINK_BOTTOM_PX = 8; // index.html #privacy-link bottom
    const LINK_MIN_HEIGHT_PX = 44; // index.html #privacy-link min-height
    expect(bottom).toBeGreaterThanOrEqual(LINK_BOTTOM_PX + LINK_MIN_HEIGHT_PX);
    box.destroy();
  });

  it('shows display names and hides the narrator label', () => {
    const mk = (speaker: string, text: string) => {
      const doc = makeDoc();
      const parent = new FakeEl(doc);
      const box = new DialogueBox(parent as unknown as HTMLElement, { reducedMotion: true, onDone: () => {} });
      vi.useFakeTimers();
      box.show([{ speaker, text }] as never);
      vi.advanceTimersByTime(0);
      vi.useRealTimers();
      const live = parent.kids.find((k) => k.className === 'dialogue-box__live') as FakeEl;
      const label = (box.element as unknown as FakeEl).kids[0] as FakeEl;
      return [label, live] as [FakeEl, FakeEl];
    };
    const [girlLabel, girlLive] = mk('girl-tachyon', 'Hey you!!');
    expect(girlLabel.textContent).toBe('Girl Tachyon');
    expect(girlLive.textContent).toBe('Girl Tachyon: Hey you!!');
    const [narLabel, narLive] = mk('narrator', 'Once upon a time.');
    expect(narLabel.textContent).toBe('');
    expect(narLabel.style.display).toBe('none');
    expect(narLive.textContent).toBe('Once upon a time.');
  });

  it('show after destroy starts no timer, no onDone and no live text', () => {
    vi.useFakeTimers();
    const doc = makeDoc();
    const parent = new FakeEl(doc);
    const onDone = vi.fn();
    const box = new DialogueBox(parent as unknown as HTMLElement, { reducedMotion: false, onDone });
    const live = parent.kids.find((k) => k.className === 'dialogue-box__live') as FakeEl;
    box.destroy();
    box.show([{ speaker: 'narrator', text: 'Late line.' }] as never);
    box.show([]);
    vi.advanceTimersByTime(1000);
    expect(vi.getTimerCount()).toBe(0);
    expect(onDone).not.toHaveBeenCalled();
    expect(live.textContent).toBe('');
    vi.useRealTimers();
  });

  it('visibleChars survives a non-finite speed or elapsed time', () => {
    expect(visibleChars(10, 0, Infinity, false)).toBe(10);
    expect(visibleChars(10, 500, NaN, false)).toBe(10);
    expect(Number.isFinite(visibleChars(10, NaN, 40, false))).toBe(true);
    expect(visibleChars(10, NaN, 40, false)).toBe(0);
  });

  const setup = (opts: { reducedMotion: boolean; onLine?: (line: StoryLine) => void }) => {
    const doc = makeDoc();
    const parent = new FakeEl(doc);
    const box = new DialogueBox(parent as unknown as HTMLElement, { ...opts, onDone: () => {} });
    return { doc, parent, box, el: box.element as unknown as FakeEl };
  };
  const within = (root: FakeEl, n: FakeEl): boolean => root.kids.some((k) => k === n || within(k, n));

  it('keeps the live region outside the role=button element and gives it the full line', () => {
    const { parent, box, el } = setup({ reducedMotion: false });
    vi.useFakeTimers();
    box.show([{ speaker: 'narrator', text: 'A long line of text.' }] as never);
    const live = parent.kids.find((k) => k.className === 'dialogue-box__live') as FakeEl;
    expect(live).toBeDefined();
    expect(within(el, live)).toBe(false);
    expect(live.parent).toBe(parent);
    // Filled one tick after it is added, so screen readers announce the first line.
    expect(live.textContent).toBe('');
    vi.advanceTimersByTime(0);
    expect(live.textContent).toBe('A long line of text.');
    box.destroy();
    vi.useRealTimers();
  });

  it('aria-describedby ids resolve to text holding the current line, then the hint', () => {
    vi.useFakeTimers();
    const { parent, box, el } = setup({ reducedMotion: true });
    box.show([
      { id: 'a', speaker: 'girl-tachyon', text: 'First line.' },
      { id: 'b', speaker: 'narrator', text: 'Second line.' },
    ] as never);
    const described = (): string =>
      (el.attrs['aria-describedby'] ?? '')
        .split(' ')
        .map((id) => (parent.kids.find((k) => k.attrs.id === id) as FakeEl | undefined)?.textContent ?? 'MISSING')
        .join(' | ');
    expect(described()).toBe('Girl Tachyon: First line. | Press Enter or Space, or tap, to continue.');
    (box as unknown as { onAdvance: () => void }).onAdvance();
    expect(described()).toBe('Second line. | Press Enter or Space, or tap, to continue.');
    box.destroy();
    vi.useRealTimers();
  });

  it('uses a short label and describes the instruction through a hidden element', () => {
    const { parent, box, el } = setup({ reducedMotion: true });
    expect(el.attrs['aria-label']).toBe('Dialogue');
    const id = (el.attrs['aria-describedby'] ?? '').split(' ').pop();
    expect(id).toBeTruthy();
    const hint = parent.kids.find((k) => k.attrs.id === id) as FakeEl;
    expect(hint.textContent).toBe('Press Enter or Space, or tap, to continue.');
    expect(within(el, hint)).toBe(false);
    box.destroy();
  });

  it('setReducedMotion(true) mid-line finishes the line and stops the timer', () => {
    const { box, el } = setup({ reducedMotion: false });
    box.show([{ speaker: 'narrator', text: 'Hello there, traveller.' }, { speaker: 'narrator', text: 'Second line.' }] as never);
    const visual = el.kids.find((k) => k.className === 'dialogue-box__text') as FakeEl;
    expect(visual.textContent).toBe('');
    box.setReducedMotion(true);
    expect(visual.textContent).toBe('Hello there, traveller.');
    expect((box as unknown as { timer: unknown }).timer).toBeUndefined();
    (box as unknown as { onAdvance: () => void }).onAdvance();
    expect(visual.textContent).toBe('Second line.');
    box.destroy();
  });

  it('destroy leaves no nodes behind in the parent', () => {
    const { parent, box } = setup({ reducedMotion: true });
    box.show([{ speaker: 'narrator', text: 'Hi.' }] as never);
    expect(parent.kids.length).toBeGreaterThan(1);
    box.destroy();
    expect(parent.kids).toHaveLength(0);
  });

  it('reads `spoken` in the live region and leaves the visible text alone', () => {
    vi.useFakeTimers();
    const doc = makeDoc();
    const parent = new FakeEl(doc);
    const box = new DialogueBox(parent as unknown as HTMLElement, { reducedMotion: true, onDone: () => {} });
    box.show([
      { id: 'a', speaker: 'narrator', text: 'E = mc²', spoken: 'E equals m c squared' },
      { id: 'b', speaker: 'narrator', text: 'Plain.' },
    ]);
    vi.advanceTimersByTime(0);
    const live = parent.kids.find((k) => k.className === 'dialogue-box__live') as FakeEl;
    const visual = (box.element as unknown as FakeEl).kids[1] as FakeEl;
    expect(live.textContent).toBe('E equals m c squared');
    expect(visual.textContent).toBe('E = mc²');
    box.destroy();
    const parent2 = new FakeEl(doc);
    const box2 = new DialogueBox(parent2 as unknown as HTMLElement, { reducedMotion: true, onDone: () => {} });
    box2.show([{ id: 'b', speaker: 'narrator', text: 'Plain.' }]);
    vi.advanceTimersByTime(0);
    vi.useRealTimers();
    const live2 = parent2.kids.find((k) => k.className === 'dialogue-box__live') as FakeEl;
    expect(live2.textContent).toBe('Plain.');
  });

  it('a held key (repeat keydowns) advances exactly one line', () => {
    const doc = makeDoc();
    FakeEl.active = null;
    const parent = new FakeEl(doc);
    const box = new DialogueBox(parent as unknown as HTMLElement, { reducedMotion: true, onDone: () => {} });
    box.show([
      { id: 'a', speaker: 'narrator', text: 'One.' },
      { id: 'b', speaker: 'narrator', text: 'Two.' },
      { id: 'c', speaker: 'narrator', text: 'Three.' },
      { id: 'd', speaker: 'narrator', text: 'Four.' },
    ]);
    const el = box.element as unknown as FakeEl;
    const press = (repeat: boolean) => doc.key('Enter', repeat);
    expect(press(false)).toBe(true);
    expect(press(true)).toBe(true);
    expect(press(true)).toBe(true);
    expect(press(true)).toBe(true);
    const visual = el.kids[1] as FakeEl;
    expect(visual.textContent).toBe('Two.');
  });

  describe('destroy and timers', () => {
    afterEach(() => {
      vi.useRealTimers();
    });
    const lines = [
      { id: 'a', speaker: 'narrator', text: 'A fairly long line to type out slowly.' },
      { id: 'b', speaker: 'narrator', text: 'Second.' },
    ] as never;
    const count = (el: FakeEl) =>
      (el.listeners.click?.length ?? 0) + ((el.ownerDocument as FakeDoc).listeners.keydown?.length ?? 0);

    it('destroy mid-typing clears the typing timer and removes the listeners', () => {
      vi.useFakeTimers();
      const { box, el } = setup({ reducedMotion: false });
      box.show(lines);
      expect(vi.getTimerCount()).toBe(2); // typing + live-region fill
      expect(count(el)).toBe(2);
      box.destroy();
      expect(vi.getTimerCount()).toBe(0);
      expect(count(el)).toBe(0);
    });

    it('destroy with an auto-advance pending clears it and never advances', () => {
      vi.useFakeTimers();
      const doc = makeDoc();
      const parent = new FakeEl(doc);
      const onDone = vi.fn();
      const box = new DialogueBox(parent as unknown as HTMLElement, { reducedMotion: true, autoAdvanceMs: 1000, onDone });
      box.show(lines);
      expect(vi.getTimerCount()).toBe(2); // auto-advance + live-region fill
      box.destroy();
      expect(vi.getTimerCount()).toBe(0);
      expect(count(box.element as unknown as FakeEl)).toBe(0);
      vi.advanceTimersByTime(5000);
      expect(onDone).not.toHaveBeenCalled();
    });
  });

  describe('full motion and auto-advance', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] });
    });
    afterEach(() => {
      vi.useRealTimers();
    });
    const three = [
      { id: 'a', speaker: 'narrator', text: 'A fairly long line to type out slowly.' },
      { id: 'b', speaker: 'narrator', text: 'Two.' },
      { id: 'c', speaker: 'narrator', text: 'Three.' },
    ] as never;
    const text = (el: FakeEl) => (el.kids[1] as FakeEl).textContent;

    it('Enter while a line is typing finishes it and stays on it; the next Enter advances', () => {
      const { doc, box, el } = setup({ reducedMotion: false });
      box.show(three);
      vi.advanceTimersByTime(100);
      expect(text(el)).not.toBe('A fairly long line to type out slowly.');
      doc.key('Enter');
      expect(text(el)).toBe('A fairly long line to type out slowly.');
      doc.key('Enter');
      vi.advanceTimersByTime(1000); // line two types out in full
      expect(text(el)).toBe('Two.');
      box.destroy();
    });

    it('auto-advance moves to the next line after the delay', () => {
      const doc = makeDoc();
      const parent = new FakeEl(doc);
      const box = new DialogueBox(parent as unknown as HTMLElement, { reducedMotion: true, autoAdvanceMs: 1000, onDone: () => {} });
      const el = box.element as unknown as FakeEl;
      box.show(three);
      vi.advanceTimersByTime(999);
      expect(text(el)).toBe('A fairly long line to type out slowly.');
      vi.advanceTimersByTime(1);
      expect(text(el)).toBe('Two.');
      box.destroy();
    });

    it('a manual advance cancels the pending auto-advance timer', () => {
      const doc = makeDoc();
      const parent = new FakeEl(doc);
      const box = new DialogueBox(parent as unknown as HTMLElement, { reducedMotion: true, autoAdvanceMs: 1000, onDone: () => {} });
      const el = box.element as unknown as FakeEl;
      box.show(three);
      vi.advanceTimersByTime(500);
      doc.key('Enter');
      expect(text(el)).toBe('Two.');
      vi.advanceTimersByTime(500); // the old timer would fire here and skip to Three.
      expect(text(el)).toBe('Two.');
      vi.advanceTimersByTime(500);
      expect(text(el)).toBe('Three.');
      box.destroy();
    });
  });

  describe('each line opens at its first word (the box scrolls at large text)', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] });
    });
    afterEach(() => {
      vi.useRealTimers();
    });
    const two = [
      { id: 'a', speaker: 'narrator', text: 'A fairly long line to type out slowly.' },
      { id: 'b', speaker: 'narrator', text: 'Two.' },
    ] as never;
    const text = (el: FakeEl) => (el.kids[1] as FakeEl).textContent;

    it.each([true, false])('advancing scrolls back to the top (reduced motion %s)', (reducedMotion) => {
      const { doc, box, el } = setup({ reducedMotion });
      box.show(two);
      vi.advanceTimersByTime(5000); // the whole line is on screen
      el.scrollTop = 40;
      doc.key('Enter');
      vi.advanceTimersByTime(5000);
      expect(text(el)).toBe('Two.');
      expect(el.scrollTop).toBe(0);
      box.destroy();
    });

    it('typing on, and finishing a line that is still typing, leave the scroll alone', () => {
      const { doc, box, el } = setup({ reducedMotion: false });
      box.show(two);
      vi.advanceTimersByTime(100);
      el.scrollTop = 40;
      vi.advanceTimersByTime(100);
      expect(el.scrollTop).toBe(40);
      doc.key('Enter');
      expect(text(el)).toBe('A fairly long line to type out slowly.');
      expect(el.scrollTop).toBe(40);
      box.destroy();
    });

    it('a line shown again after an interruption starts at the top', () => {
      const { box, el } = setup({ reducedMotion: false });
      box.show(two);
      vi.advanceTimersByTime(100);
      el.scrollTop = 40;
      box.show(two);
      expect(el.scrollTop).toBe(0);
      box.destroy();
    });
  });

  describe('keys on the document', () => {
    const two = [
      { id: 'a', speaker: 'narrator', text: 'One.' },
      { id: 'b', speaker: 'narrator', text: 'Two.' },
      { id: 'c', speaker: 'narrator', text: 'Three.' },
    ] as never;
    const text = (el: FakeEl) => (el.kids[1] as FakeEl).textContent;

    it('Enter with focus on the body (after a canvas click) advances one line', () => {
      const { doc, box, el } = setup({ reducedMotion: true });
      box.show(two);
      FakeEl.active = doc.body;
      expect(doc.key('Enter')).toBe(true);
      expect(text(el)).toBe('Two.');
      box.destroy();
    });

    it('with the box focused one key moves one line only', () => {
      const { doc, box, el } = setup({ reducedMotion: true });
      box.show(two);
      expect(FakeEl.active).toBe(el);
      doc.key(' ');
      expect(text(el)).toBe('Two.');
      box.destroy();
    });

    it('does nothing while another dialog is open', () => {
      const { doc, box, el } = setup({ reducedMotion: true });
      box.show(two);
      FakeEl.active = doc.body;
      doc.modal = true;
      expect(doc.key('Enter')).toBe(false);
      expect(text(el)).toBe('One.');
      box.destroy();
    });

    it('does nothing while focus is in some other element', () => {
      const { doc, box, el } = setup({ reducedMotion: true });
      box.show(two);
      FakeEl.active = new FakeEl(doc);
      doc.key('Enter');
      expect(text(el)).toBe('One.');
      box.destroy();
    });

    it('Enter after the last line is not captured', () => {
      const { doc, box } = setup({ reducedMotion: true });
      box.show([{ id: 'a', speaker: 'narrator', text: 'Only.' }] as never);
      expect(doc.key('Enter')).toBe(true);
      expect(doc.key('Enter')).toBe(false);
      expect(doc.key(' ')).toBe(false);
      box.destroy();
    });

    it('a key pressed with the box focused advances one line (document listener only)', () => {
      const { doc, box, el } = setup({ reducedMotion: true });
      box.show(two);
      expect(FakeEl.active).toBe(el);
      doc.key('Enter');
      expect(text(el)).toBe('Two.');
      box.destroy();
    });

    it('destroy removes the document listener', () => {
      const { doc, box } = setup({ reducedMotion: true });
      box.destroy();
      expect(doc.listeners.keydown ?? []).toHaveLength(0);
    });
  });

  it('adds one portrait bottom-sheet style rule and removes it with the last box', () => {
    const doc = makeDoc();
    const parent = new FakeEl(doc);
    const a = new DialogueBox(parent as unknown as HTMLElement, { reducedMotion: true, onDone: () => {} });
    const b = new DialogueBox(parent as unknown as HTMLElement, { reducedMotion: true, onDone: () => {} });
    expect(doc.head.kids).toHaveLength(1);
    expect(doc.head.kids[0]!.textContent).toBe(PORTRAIT_SHEET_CSS);
    expect(PORTRAIT_SHEET_CSS).toContain("html[data-portrait='true'] .dialogue-box");
    expect(PORTRAIT_SHEET_CSS).toContain('position:fixed');
    expect(PORTRAIT_SHEET_CSS).toContain('bottom:0');
    expect(PORTRAIT_SHEET_CSS).toContain('env(safe-area-inset-bottom)');
    a.destroy();
    expect(doc.head.kids).toHaveLength(1);
    b.destroy();
    b.destroy();
    expect(doc.head.kids).toHaveLength(0);
  });

  it('sets the speaker font through displayFontCss so the Plain toggle applies live', () => {
    const doc = makeDoc();
    const parent = new FakeEl(doc);
    const box = new DialogueBox(parent as unknown as HTMLElement, { reducedMotion: true, onDone: vi.fn() });
    const speaker = (box.element as unknown as FakeEl).kids.find(
      (k) => k.className === 'dialogue-box__speaker',
    );
    expect(speaker?.style.fontFamily).toMatch(/^var\(--tj-display-font/);
    box.destroy();
  });
});

describe('the deep-blue panels (T-1934)', () => {
  const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const body = (selector: string): string => {
    for (const m of html.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const sels = (m[1] ?? '').split(',').map((x) => x.trim().replace(/\s+/g, ' '));
      if (sels.includes(selector)) return (m[2] ?? '').replace(/\s+/g, ' ');
    }
    return '';
  };

  it('the box is rounded, deep blue, and edged inside so its text does not move', () => {
    FakeEl.active = null;
    const doc = makeDoc();
    const box = new DialogueBox(new FakeEl(doc) as unknown as HTMLElement, { reducedMotion: true, onDone: () => {} });
    const st = (box.element as unknown as FakeEl).style;
    expect(st.background).toBe('rgba(27, 37, 64, 0.94)');
    expect(st.borderRadius).toBe('16px');
    expect(st.boxShadow).toContain('inset 0 0 0 2px #7f9cf0');
    expect(st.border).toBeUndefined();
    box.destroy();
  });

  it('dialogs match: rounded, deep blue, with a soft edge of the same width as before', () => {
    const r = body('[role="dialog"]');
    expect(r).toContain('background: #1b2540');
    expect(r).toContain('color: #e8eefc');
    expect(r).toContain('border: 2px solid #7f9cf0');
    expect(r).toContain('border-radius: 16px');
    expect(r).toContain('scrollbar-color: #7f9cf0 transparent');
  });

  it('the page behind the game is deep blue-black', () => {
    expect(body('body')).toContain('background: #0B0E2A');
    // The corner link's backing is the same colour, so it is no dark square on the page.
    expect(body('#privacy-link')).toContain('background: rgba(11, 14, 42, 0.85)');
  });

  it('the speaker name is a tag apart from the line, with no extra height', () => {
    const r = body('.dialogue-box__speaker');
    expect(r).toContain('width: fit-content');
    expect(r).toContain('padding: 0 0.5em');
    const fg = /(?<![-\w])color: (#[0-9a-f]{6})/.exec(r)?.[1] ?? '';
    const bg = /background: (#[0-9a-f]{6})/.exec(r)?.[1] ?? '';
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it('high contrast is black and white, with a white edge on the panels and no soft shadow', () => {
    const all = (sel: string): string =>
      [...html.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .filter((m) => (m[1] ?? '').split(',').some((x) => x.trim() === `html[data-high-contrast="true"] ${sel}`))
        .map((m) => m[2])
        .join(' ');
    for (const sel of ['.dialogue-box', '[role="dialog"]', '[role="alertdialog"]']) {
      expect(all(sel), sel).toContain('background: #000000 !important');
    }
    for (const sel of ['[role="dialog"]', '[role="alertdialog"]']) {
      expect(all(sel), sel).toContain('border-color: #ffffff !important');
      expect(all(sel), sel).toContain('box-shadow: none !important');
    }
    // The dialogue box has no border, so its edge is drawn inside, as in the usual look.
    expect(all('.dialogue-box')).toContain('box-shadow: inset 0 0 0 2px #ffffff !important');
    const name = all('.dialogue-box__speaker');
    expect(name).toContain('background: #ffffff !important');
    expect(name).toContain('color: #000000 !important');
  });
});

describe('words below the fold of the box (T-2025)', () => {
  beforeEach(() => {
    FakeEl.active = null;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const LINE = 35;
  const PAD = 24;
  const BOX_TOP = 100;
  /** Heights measured in Chrome with the largest text: at 640 x 360 and at 480 x 270. */
  const VIEW_640 = 126;
  const VIEW_480 = 95;
  const two = [
    { id: 'a', speaker: 'narrator', text: 'A very long line that wraps in a small window.' },
    { id: 'b', speaker: 'narrator', text: 'Two.' },
  ] as never;

  /** A box `view` px high holding `lines` wrapped lines of text between its paddings, scrolled as Chrome would. */
  const setup = (view: number, lines: number, opts: { reducedMotion?: boolean; autoAdvanceMs?: number } = {}) => {
    const doc = makeDoc();
    const box = new DialogueBox(new FakeEl(doc) as unknown as HTMLElement, { reducedMotion: true, ...opts, onDone: () => {} });
    const el = box.element as unknown as FakeEl;
    const height = PAD + lines * LINE + PAD;
    const max = Math.max(0, height - view);
    let scroll = 0;
    Object.defineProperty(el, 'scrollTop', {
      get: () => scroll,
      set: (v: number) => {
        scroll = Math.min(max, Math.max(0, v));
      },
    });
    Object.assign(el, { clientHeight: Math.min(view, height), clientTop: 0, getBoundingClientRect: () => ({ top: BOX_TOP }) });
    const rects = () =>
      Array.from({ length: lines }, (_, i) => {
        const top = BOX_TOP + PAD + i * LINE - scroll;
        return { top, bottom: top + LINE, height: LINE };
      });
    Object.assign(doc, { createRange: () => ({ selectNodeContents: () => {}, getClientRects: rects }) });
    /** Line numbers whose letters are wholly in view (the bottom 3 px of a line are only descender tails). */
    const inView = () => rects().flatMap((r, i) => (r.top >= BOX_TOP && r.bottom <= BOX_TOP + view + 3 ? [i] : []));
    const text = () => (el.kids[1] as FakeEl).textContent;
    return { doc, box, el, inView, text, max };
  };

  it('a line that fits advances with one press', () => {
    const { doc, box, text } = setup(VIEW_640, 2);
    box.show(two);
    doc.key('Enter');
    expect(text()).toBe('Two.');
    box.destroy();
  });

  it.each([
    ['only padding', PAD + 3 * LINE + 1],
    ['padding and the 3 px of descender tails that three lines leave at 640 x 360', VIEW_640],
  ])('%s out of view costs no press', (_what, view) => {
    const { doc, box, el, text, max } = setup(view, 3);
    expect(max).toBeGreaterThan(0);
    box.show(two);
    doc.key('Enter');
    expect(text()).toBe('Two.');
    expect(el.scrollTop).toBe(0);
    box.destroy();
  });

  it.each(['Enter', ' ', 'click'])('a hidden line is shown before the next one opens at its top (%j)', (how) => {
    const { doc, box, el, inView, text } = setup(VIEW_640, 4);
    const press = () => (how === 'click' ? el.listeners.click![0]!({}) : doc.key(how));
    box.show(two);
    expect(inView()).toEqual([0, 1, 2]);
    press();
    expect(text()).toBe('A very long line that wraps in a small window.');
    // The last line already read stays in view, with the one that was hidden.
    expect(inView()).toEqual(expect.arrayContaining([2, 3]));
    press();
    expect(text()).toBe('Two.');
    expect(el.scrollTop).toBe(0);
    box.destroy();
  });

  it.each([true, false])('a very long line takes several presses and skips none (reduced motion %s)', (reducedMotion) => {
    const { doc, box, inView, text } = setup(VIEW_480, 6, { reducedMotion });
    box.show(two);
    vi.advanceTimersByTime(5000);
    const parts = [inView()];
    for (let i = 0; i < 10 && text() !== ''; i += 1) {
      doc.key('Enter'); // no time passes: presses in quick succession
      if (inView().join() === parts.at(-1)!.join()) break;
      if (text() !== 'A very long line that wraps in a small window.') break;
      parts.push(inView());
    }
    expect(parts).toEqual([
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
    ]);
    box.destroy();
  });

  it('after the last part the next press advances', () => {
    const { doc, box, text } = setup(VIEW_480, 4);
    box.show(two);
    doc.key('Enter');
    doc.key('Enter');
    expect(text()).not.toBe('Two.');
    doc.key('Enter');
    expect(text()).toBe('Two.');
    box.destroy();
  });

  it('a box too short for two lines still moves one line a press', () => {
    const { doc, box, inView, text } = setup(LINE + 10, 3);
    box.show(two);
    const parts: number[][] = [];
    for (let i = 0; i < 3; i += 1) {
      doc.key('Enter');
      parts.push(inView());
    }
    expect(parts).toEqual([[0], [1], [2]]);
    doc.key('Enter');
    expect(text()).toBe('Two.');
    box.destroy();
  });

  it('a player who scrolled to the end by hand advances with one press', () => {
    const { doc, box, el, text } = setup(VIEW_480, 6);
    box.show(two);
    el.scrollTop = 10_000;
    doc.key('Enter');
    expect(text()).toBe('Two.');
    box.destroy();
  });

  it('a player who scrolled part of the way is taken on from there, not back', () => {
    const { doc, box, el, inView } = setup(VIEW_480, 6);
    box.show(two);
    el.scrollTop = PAD + 2 * LINE; // lines 2 and 3 in view
    doc.key('Enter');
    expect(inView()).toEqual([3, 4]);
    box.destroy();
  });

  it('the first press on a typing line finishes it without scrolling', () => {
    const { doc, box, el, text } = setup(VIEW_640, 4, { reducedMotion: false });
    box.show(two);
    vi.advanceTimersByTime(100);
    doc.key('Enter');
    expect(text()).toBe('A very long line that wraps in a small window.');
    expect(el.scrollTop).toBe(0);
    doc.key('Enter');
    expect(el.scrollTop).toBeGreaterThan(0);
    expect(text()).toBe('A very long line that wraps in a small window.');
    box.destroy();
  });

  it('a line that advances by itself keeps its timing, pressed or not', () => {
    for (const pressed of [false, true]) {
      const { doc, box, text } = setup(VIEW_640, 4, { autoAdvanceMs: 1000 });
      box.show(two);
      vi.advanceTimersByTime(600);
      if (pressed) doc.key('Enter');
      vi.advanceTimersByTime(399);
      expect(text()).not.toBe('Two.');
      vi.advanceTimersByTime(1);
      expect(text()).toBe('Two.');
      box.destroy();
    }
  });

  it('never traps the player: a box that cannot scroll advances', () => {
    const { doc, box, el, text } = setup(VIEW_640, 4);
    Object.defineProperty(el, 'scrollTop', { get: () => 0, set: () => {} });
    box.show(two);
    doc.key('Enter');
    expect(text()).toBe('Two.');
    box.destroy();
  });

  it('a box with no layout advances with one press', () => {
    const { doc, box, el, text } = setup(VIEW_640, 4);
    Object.assign(el, { clientHeight: 0 });
    box.show(two);
    doc.key('Enter');
    expect(text()).toBe('Two.');
    box.destroy();
  });
});

describe('the cue for more words, and the box in short windows (T-2026)', () => {
  beforeEach(() => {
    FakeEl.active = null;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const LINE = 35;
  const PAD = 24;
  const BOX_TOP = 100;
  const two = [
    { id: 'a', speaker: 'narrator', text: 'A very long line that wraps in a small window.' },
    { id: 'b', speaker: 'narrator', text: 'Two.' },
  ] as never;

  /** A window with a ResizeObserver, animation frames and computed styles that the test drives by hand. */
  const makeWindow = () => {
    const frames = new Map<number, () => void>();
    const observers: { seen: unknown[]; fire: () => void }[] = [];
    let id = 0;
    const style = { fontSize: '30px' };
    class Observer {
      seen: unknown[] = [];
      constructor(readonly fire: () => void) {
        observers.push(this);
      }
      observe(el: unknown): void {
        this.seen.push(el);
      }
      disconnect(): void {
        this.seen = [];
      }
    }
    const win = {
      ResizeObserver: Observer,
      requestAnimationFrame: (f: () => void) => {
        frames.set((id += 1), f);
        return id;
      },
      cancelAnimationFrame: (n: number) => frames.delete(n),
      getComputedStyle: () => style,
    };
    const resize = () => observers.filter((o) => o.seen.length).forEach((o) => o.fire());
    const frame = () => {
      const due = [...frames.values()];
      frames.clear();
      due.forEach((f) => f());
    };
    return { win, style, frames, observers, resize, frame };
  };

  /** A box `view` px high holding `lines` wrapped lines; `reach` caps how far it can scroll. */
  const setup = (view: number, lines: number, opts: { reducedMotion?: boolean; reach?: number; doc?: FakeDoc; win?: ReturnType<typeof makeWindow>; onDone?: () => void } = {}) => {
    const doc = opts.doc ?? makeDoc();
    const win = opts.win ?? makeWindow();
    Object.assign(doc, { defaultView: win.win });
    const parent = new FakeEl(doc);
    const box = new DialogueBox(parent as unknown as HTMLElement, { reducedMotion: opts.reducedMotion ?? true, onDone: opts.onDone ?? (() => {}) });
    const el = box.element as unknown as FakeEl;
    const max = opts.reach ?? Math.max(0, PAD + lines * LINE + PAD - view);
    let scroll = 0;
    Object.defineProperty(el, 'scrollTop', {
      get: () => scroll,
      set: (v: number) => {
        scroll = Math.min(max, Math.max(0, v));
      },
    });
    Object.assign(el, { clientHeight: view, clientTop: 0, getBoundingClientRect: () => ({ top: BOX_TOP }) });
    const visual = el.kids[1] as FakeEl & { clientWidth: number };
    visual.clientWidth = 400;
    const rects = () =>
      Array.from({ length: visual.textContent ? lines : 0 }, (_, i) => {
        const top = BOX_TOP + PAD + i * LINE - scroll;
        return { top, bottom: top + LINE, height: LINE };
      });
    Object.assign(doc, { createRange: () => ({ selectNodeContents: () => {}, getClientRects: rects }) });
    const cue = parent.kids.find((k) => k.className === 'dialogue-box__more') as FakeEl;
    const scrolled = () => el.listeners.scroll?.forEach((f) => f({}));
    return { doc, win, parent, box, el, visual, cue, scrolled, text: () => visual.textContent };
  };

  it('is a shape hidden from screen readers, outside the button, that takes a click', () => {
    const { box, el, cue } = setup(126, 4);
    expect(cue.attrs['aria-hidden']).toBe('true');
    expect(cue.style.pointerEvents).toBe('auto');
    expect(el.contains(cue)).toBe(false);
    expect(cue.kids).toHaveLength(1); // the chevron: the sign is a shape, not only a colour
    expect(cue.textContent).toBe('');
    box.destroy();
  });

  it('sits under the box, clear of its words and its focus ring', () => {
    const { box, el, cue } = setup(126, 4);
    const [, gap, height] = /^calc\((\d+)px - (.+)\)$/.exec(cue.style.bottom ?? '') ?? [];
    expect(height).toBe(cue.style.height);
    // 2px offset and 3px outline, in index.html.
    expect(parseFloat(el.style.bottom!) - Number(gap)).toBeGreaterThanOrEqual(5);
    box.destroy();
  });

  it('waits for the line to finish typing, shows while words are below and goes with the last part', () => {
    const { doc, box, cue } = setup(126, 4, { reducedMotion: false });
    box.show(two);
    vi.advanceTimersByTime(500);
    expect(cue.hidden).toBe(true);
    vi.advanceTimersByTime(5000);
    expect(cue.hidden).toBe(false);
    doc.key('Enter');
    expect(cue.hidden).toBe(true);
    box.destroy();
  });

  it('is not shown for a line that fits, or one with only the tails of letters below', () => {
    for (const lines of [2, 3]) {
      const { box, cue } = setup(126, lines);
      box.show(two);
      expect(cue.hidden).toBe(true);
      box.destroy();
    }
  });

  it('goes and comes back with scrolling by hand', () => {
    const { box, el, cue, scrolled } = setup(95, 6);
    box.show(two);
    expect(cue.hidden).toBe(false);
    el.scrollTop = 10_000;
    scrolled();
    expect(cue.hidden).toBe(true);
    el.scrollTop = 0;
    scrolled();
    expect(cue.hidden).toBe(false);
    box.destroy();
  });

  it('a press after a small hand scroll moves at least half a line', () => {
    const { doc, box, el, text } = setup(70, 5);
    box.show(two);
    el.scrollTop = PAD - 10; // the first line, already read, is 10px under the top
    doc.key('Enter');
    expect(text()).not.toBe('Two.');
    expect(el.scrollTop - (PAD - 10)).toBeGreaterThanOrEqual(LINE / 2);
    box.destroy();
  });

  it('a press that could only nudge the box goes on', () => {
    const { doc, box, text } = setup(95, 6, { reach: 5 });
    box.show(two);
    doc.key('Enter');
    expect(text()).toBe('Two.');
    box.destroy();
  });

  it.each(['window width', 'text size'])('a change of %s goes back to the first word, one frame later', (what) => {
    const { doc, box, el, visual, cue, win } = setup(95, 6);
    box.show(two);
    doc.key('Enter');
    const at = el.scrollTop;
    expect(at).toBeGreaterThan(0);
    win.resize(); // same wrapping (a height change): the player keeps the place
    win.frame();
    expect(el.scrollTop).toBe(at);
    if (what === 'text size') win.style.fontSize = '22px';
    else visual.clientWidth = 300;
    win.resize();
    win.resize();
    expect(el.scrollTop).toBe(at);
    expect(win.frames.size).toBe(1);
    win.frame();
    expect(el.scrollTop).toBe(0);
    expect(cue.hidden).toBe(false);
    box.destroy();
  });

  it('a resize updates the cue', () => {
    const { box, el, cue, win } = setup(95, 4);
    box.show(two);
    expect(cue.hidden).toBe(false);
    Object.assign(el, { clientHeight: 300 });
    win.resize();
    win.frame();
    expect(cue.hidden).toBe(true);
    box.destroy();
  });

  it('leaves no observer, frame, listener or node behind, over two restarts', () => {
    const doc = makeDoc();
    const win = makeWindow();
    for (let start = 0; start < 3; start += 1) {
      const { box, el, parent } = setup(95, 6, { doc, win });
      box.show(two);
      expect(win.observers.filter((o) => o.seen.length)).toHaveLength(1);
      win.resize(); // a frame is waiting when the scene shuts down
      expect(win.frames.size).toBe(1);
      box.destroy();
      expect(win.observers.filter((o) => o.seen.length)).toHaveLength(0);
      expect(win.frames.size).toBe(0);
      expect(el.listeners.scroll).toHaveLength(0);
      expect(el.listeners.click).toHaveLength(0);
      expect(parent.kids).toHaveLength(0);
    }
    expect(doc.listeners.keydown).toHaveLength(0);
  });

  describe('a click on the arrow (T-2032, T-2035)', () => {
    /** A click that bubbles from `target` to the document. `detail` counts quick clicks in one spot. */
    const click = (doc: FakeDoc, target: FakeEl, detail = 1) => {
      const path: { listeners: FakeEl['listeners'] }[] = [];
      for (let n: FakeEl | null = target; n; n = n.parent) path.push(n);
      for (const n of [...path, doc]) for (const f of [...(n.listeners.click ?? [])]) f({ target, detail });
    };
    /** The middle of the arrow is its chevron, so that is what a real click hits. */
    const chevron = (cue: FakeEl) => cue.kids[0] as FakeEl;

    it('does what a click on the box does, once', () => {
      const run = (on: 'box' | 'arrow') => {
        const { doc, box, el, cue, text } = setup(95, 6);
        box.show(two);
        const seen: [number, string][] = [];
        for (let n = 0; n < 6 && text() !== 'Two.'; n += 1) {
          click(doc, on === 'box' || cue.hidden ? el : chevron(cue));
          seen.push([el.scrollTop, text()]);
        }
        box.destroy();
        return seen;
      };
      const onBox = run('box');
      expect(onBox.length).toBeGreaterThan(1);
      expect(run('arrow')).toEqual(onBox);
    });

    it('has the pointer of the box, stays out of the Tab order and takes no mouse-only listener', () => {
      const { box, el, cue } = setup(95, 6);
      expect(cue.style.cursor).toBe(el.style.cursor);
      expect(cue.attrs.tabindex).toBeUndefined();
      expect(Object.keys(cue.listeners).sort()).toEqual(['click', 'pointerdown']);
      box.destroy();
    });

    it('gives the box the focus, without scrolling the page, before it moves the story on', () => {
      const { doc, box, el, cue } = setup(95, 6);
      box.show(two);
      const menu = new FakeEl(doc);
      menu.focus();
      const seen: number[] = [];
      const focus = vi.spyOn(el, 'focus').mockImplementation(() => {
        seen.push(el.scrollTop);
        FakeEl.active = el;
      });
      click(doc, chevron(cue));
      expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
      expect(seen).toEqual([0]);
      expect(el.scrollTop).toBeGreaterThan(0);
      expect(FakeEl.active).toBe(el);
      box.destroy();
    });

    it('a double click that ends behind the arrow leaves the focus on the box', () => {
      const { doc, box, el, cue, text } = setup(126, 4);
      box.show(two);
      click(doc, chevron(cue));
      // The press that lands behind the arrow takes the focus to the page.
      doc.body.focus();
      click(doc, doc.body, 2);
      expect(text()).toBe('Two.');
      expect(FakeEl.active).toBe(el);
      box.destroy();
    });

    it('on the last line, leaves the focus with whatever comes next', () => {
      const order: string[] = [];
      const doc = makeDoc();
      const next = new FakeEl(doc);
      // A box that cannot scroll: the arrow stays up and a press on it ends the run.
      const { box, el, cue } = setup(95, 6, {
        doc,
        reach: 0,
        onDone: () => {
          order.push(FakeEl.active === el ? 'done with the box focused' : 'done');
          next.focus();
        },
      });
      box.show([{ id: 'b', speaker: 'narrator', text: 'The end.' }] as never);
      doc.body.focus();
      click(doc, chevron(cue));
      expect(order).toEqual(['done with the box focused']);
      expect(FakeEl.active).toBe(next);
      // The box is still there until the scene stops: later clicks must not pull the focus back.
      click(doc, chevron(cue));
      click(doc, doc.body, 2);
      click(doc, el);
      expect(FakeEl.active).toBe(next);
      expect(order).toHaveLength(1);
      box.destroy();
    });

    it.each(['box', 'arrow', 'chevron'])('with a dialog open a click on the %s does nothing', (on) => {
      const { doc, box, el, cue, text } = setup(95, 6);
      box.show(two);
      const spot = on === 'box' ? el : on === 'arrow' ? cue : chevron(cue);
      const inDialog = new FakeEl(doc);
      inDialog.focus();
      doc.modal = true;
      click(doc, spot);
      click(doc, spot, 2);
      click(doc, doc.body, 2);
      expect(el.scrollTop).toBe(0);
      expect(text()).toBe(two[0]!['text']);
      expect(FakeEl.active).toBe(inDialog);
      doc.modal = false;
      click(doc, spot);
      expect(el.scrollTop).toBeGreaterThan(0);
      box.destroy();
    });

    it.each(['box', 'arrow'])('a press on the %s is cancelled only while a dialog is open, so the dialog keeps the focus', (on) => {
      const { doc, box, el, cue } = setup(95, 6);
      box.show(two);
      const spot = on === 'box' ? el : cue;
      const press = () => {
        const preventDefault = vi.fn();
        spot.listeners.pointerdown?.forEach((f) => f({ preventDefault }));
        return preventDefault.mock.calls.length;
      };
      expect(press()).toBe(0);
      doc.modal = true;
      expect(press()).toBe(1);
      box.destroy();
    });

    it('a dialog opened between the two clicks of a double click stops the second', () => {
      const { doc, box, cue, text } = setup(126, 4);
      box.show(two);
      click(doc, chevron(cue));
      const inDialog = new FakeEl(doc);
      inDialog.focus();
      doc.modal = true;
      click(doc, doc.body, 2);
      expect(text()).not.toBe('Two.');
      expect(FakeEl.active).toBe(inDialog);
      box.destroy();
    });

    it.each(['box', 'arrow'])('a quick double click on the %s shows the rest and goes on', (on) => {
      const { doc, box, el, cue, text } = setup(126, 4);
      box.show(two);
      const spot = on === 'box' ? el : chevron(cue);
      click(doc, spot);
      expect(text()).not.toBe('Two.');
      expect(cue.hidden).toBe(true);
      // The arrow has gone, so the second click falls through to the picture.
      click(doc, on === 'box' ? el : doc.body, 2);
      expect(text()).toBe('Two.');
      box.destroy();
    });

    it('a double click that goes from the arrow to the box moves on only once for each click', () => {
      const run = (first: 'box' | 'arrow') => {
        const { doc, box, el, cue, text } = setup(95, 6);
        box.show(two);
        click(doc, first === 'box' ? el : chevron(cue));
        click(doc, el, 2);
        const after = [el.scrollTop, text()];
        box.destroy();
        return after;
      };
      expect(run('arrow')).toEqual(run('box'));
    });

    it('a click elsewhere, or a double click that began elsewhere, does nothing', () => {
      const { doc, box, el, text } = setup(95, 4);
      box.show(two);
      const first = text();
      click(doc, doc.body);
      click(doc, doc.body, 2);
      expect(el.scrollTop).toBe(0);
      expect(text()).toBe(first);
      box.destroy();
    });

    it('destroy() removes its listeners', () => {
      const { doc, box, cue } = setup(95, 6);
      box.destroy();
      expect(cue.listeners.click).toHaveLength(0);
      expect(cue.listeners.pointerdown).toHaveLength(0);
      expect(doc.listeners.click).toHaveLength(0);
    });
  });

  describe('index.html', () => {
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = [...html.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
      sels: (m[1] ?? '').split(',').map((x) => x.trim().replace(/\s+/g, ' ')),
      body: (m[2] ?? '').replace(/\s+/g, ' ').trim(),
    }));

    it('a short window with the largest text has less room above the line, unless it only holds two lines', () => {
      expect(html).toMatch(
        /@media \(max-height: 500px\) and \(min-height: 340px\) \{\s*html\[data-text-size="max"\] \.dialogue-box \{\s*padding-top: 0\.5rem !important;\s*\}\s*\}/,
      );
      expect(rules.filter((r) => r.body.includes('padding-top: 0.5rem !important'))).toHaveLength(1);
    });

    it('the cue is black with a white edge in high contrast', () => {
      const r = rules.find((x) => x.sels.includes('html[data-high-contrast="true"] .dialogue-box__more'));
      expect(r?.body).toContain('background: #000000 !important');
      expect(r?.body).toContain('box-shadow: inset 0 0 0 2px #ffffff !important');
    });
  });
});
