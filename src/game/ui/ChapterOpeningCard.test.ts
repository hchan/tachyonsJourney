import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChapterOpeningCard, OPENING_TEXT } from './ChapterOpeningCard';
import type { ChapterOpening } from '../../core/chapterOpening';

// Minimal fake DOM: vitest runs in node here and jsdom is not a dependency.
class FakeEl {
  attrs: Record<string, string> = {};
  style: Record<string, string> = {};
  kids: FakeEl[] = [];
  parent: FakeEl | null = null;
  listeners: Record<string, ((e: unknown) => void)[]> = {};
  className = '';
  id = '';
  type = '';
  tabIndex = 0;
  textContent = '';
  focused = false;
  constructor(
    public tag: string,
    public ownerDocument: FakeDoc,
  ) {}
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
    if (k === 'aria-modal' && v === 'true') this.ownerDocument.modals.push(this);
  }
  addEventListener(t: string, f: (e: unknown) => void): void {
    (this.listeners[t] ??= []).push(f);
  }
  removeEventListener(t: string, f: (e: unknown) => void): void {
    this.listeners[t] = (this.listeners[t] ?? []).filter((x) => x !== f);
  }
  fire(t: string, e: unknown = {}): void {
    (this.listeners[t] ?? []).forEach((f) => f(e));
  }
  focus(): void {
    this.focused = true;
  }
  append(...n: FakeEl[]): void {
    for (const k of n) {
      k.remove();
      k.parent = this;
      this.kids.push(k);
    }
  }
  remove(): void {
    if (this.parent) this.parent.kids = this.parent.kids.filter((k) => k !== this);
    this.parent = null;
  }
  contains(n: FakeEl | null): boolean {
    return n !== null && this.all().includes(n);
  }
  all(): FakeEl[] {
    return [this, ...this.kids.flatMap((k) => k.all())];
  }
}
class FakeDoc {
  listeners: Record<string, ((e: unknown) => void)[]> = {};
  body = new FakeEl('body', this);
  activeElement: FakeEl | null = this.body;
  otherModal: FakeEl | null = null;
  /** Every element that set aria-modal="true", like the page's own dialogs. */
  modals: FakeEl[] = [];
  querySelector(sel: string): FakeEl | null {
    if (!sel.includes('aria-modal')) return null;
    const skipCard = sel.includes(':not(.chapter-opening)');
    const found = this.modals.find((m) => !(skipCard && m.className === 'chapter-opening'));
    return found ?? this.otherModal;
  }
  addEventListener(t: string, f: (e: unknown) => void): void {
    (this.listeners[t] ??= []).push(f);
  }
  removeEventListener(t: string, f: (e: unknown) => void): void {
    this.listeners[t] = (this.listeners[t] ?? []).filter((x) => x !== f);
  }
  fire(t: string, e: unknown = {}): void {
    (this.listeners[t] ?? []).forEach((f) => f(e));
  }
  frames: (() => void)[] = [];
  defaultView = {
    requestAnimationFrame: (f: () => void) => this.frames.push(f),
    cancelAnimationFrame: vi.fn(),
  };
  createElement(tag: string): FakeEl {
    return new FakeEl(tag, this);
  }
}

const opening: ChapterOpening = {
  number: 5,
  title: 'Goldilocks Zone',
  era: 'About 4.6 billion years ago',
  quote: 'Not too hot, not too cold: just right.',
  calendar: '2 September',
};

function mount(o: ChapterOpening = opening, reducedMotion = true, otherModalOpen = false) {
  const doc = new FakeDoc();
  if (otherModalOpen) doc.otherModal = doc.createElement('section');
  vi.stubGlobal('document', doc);
  const parent = doc.createElement('div');
  const onContinue = vi.fn();
  const card = new ChapterOpeningCard(parent as unknown as HTMLElement, o, {
    reducedMotion,
    onContinue,
  });
  const el = card.element as unknown as FakeEl;
  return { doc, parent, card, el, onContinue };
}

describe('ChapterOpeningCard', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows the chapter line, the era and the calendar line', () => {
    const { el } = mount();
    const text = el.all().map((n) => n.textContent);
    expect(text).toContain('Chapter 5: Goldilocks Zone');
    expect(text).toContain('About 4.6 billion years ago');
    expect(text).toContain('On the cosmic calendar: 2 September');
    expect(OPENING_TEXT.continue).toBe('Continue');
  });

  it('shows the quote as a blockquote, none without a quote, and teardown removes it', () => {
    const { el, parent, card } = mount();
    const bq = el.all().filter((n) => n.tag === 'blockquote');
    expect(bq).toHaveLength(1);
    expect(bq[0]!.textContent).toBe('Not too hot, not too cold: just right.');
    card.destroy();
    expect(parent.all().some((n) => n.tag === 'blockquote')).toBe(false);
    const bare = mount({ ...opening, quote: null });
    expect(bare.el.all().some((n) => n.tag === 'blockquote')).toBe(false);
  });

  it('leaves the calendar line out when there is no date', () => {
    const { el } = mount({ ...opening, calendar: null });
    expect(el.all().some((n) => n.className === 'chapter-opening__calendar')).toBe(false);
  });

  it('adds the calendar line later, and removes it again', () => {
    const { card, el } = mount({ ...opening, calendar: null });
    const line = () => el.all().find((n) => n.className === 'chapter-opening__calendar');
    expect(line()).toBeUndefined();
    card.setCalendar('1 January');
    expect(line()?.textContent).toBe('On the cosmic calendar: 1 January');
    expect(el.kids.at(-1)!.all().at(-1)!.tag).toBe('button');
    card.setCalendar('2 September');
    expect(el.all().filter((n) => n.className === 'chapter-opening__calendar')).toHaveLength(1);
    card.setCalendar(null);
    expect(line()).toBeUndefined();
  });

  // No layout here: this pins what keeps Continue on screen when the words are taller than the card.
  it('pins Continue to the bottom of the card, under the words, also after a late date', () => {
    const { card, el } = mount({ ...opening, calendar: null });
    card.setCalendar('1 January');
    const footer = el.kids.at(-1)!;
    expect(footer.className).toBe('chapter-opening__actions');
    expect(footer.kids.map((k) => k.tag)).toEqual(['button']);
    expect(footer.style['position']).toBe('sticky');
    expect(footer.style['bottom']).toBe('0');
    // Opaque, so scrolling words do not show through, in high contrast too.
    expect(footer.style['background']).toBe('inherit');
    // The room under the button belongs to the footer, or words would show below it.
    expect(el.style['paddingBottom']).toBe('0');
    expect(footer.style['paddingBottom']).toBe(el.style['paddingTop']);
  });

  it('puts a late calendar line inside a polite live region', () => {
    const { card, el } = mount({ ...opening, calendar: null });
    card.setCalendar('1 January');
    const line = el.all().find((n) => n.className === 'chapter-opening__calendar')!;
    let n: FakeEl | null = line;
    while (n && n.attrs['aria-live'] !== 'polite') n = n.parent;
    expect(n).not.toBeNull();
    expect(el.contains(n)).toBe(true);
  });

  it('continues once on click, Enter or Space, and ignores other keys', () => {
    const a = mount();
    a.doc.fire('keydown', { key: 'a', preventDefault: vi.fn() });
    expect(a.onContinue).not.toHaveBeenCalled();
    a.doc.fire('keydown', { key: 'Enter', preventDefault: vi.fn() });
    a.doc.fire('keydown', { key: ' ', preventDefault: vi.fn() });
    expect(a.onContinue).toHaveBeenCalledOnce();
    const b = mount();
    b.el
      .all()
      .find((n) => n.tag === 'button')!
      .fire('click');
    expect(b.onContinue).toHaveBeenCalledOnce();
    const c = mount();
    c.doc.fire('keydown', { key: ' ', preventDefault: vi.fn() });
    expect(c.onContinue).toHaveBeenCalledOnce();
  });

  it('ignores key repeat (still preventing default), then continues on a fresh Enter', () => {
    const { doc, onContinue } = mount();
    const preventDefault = vi.fn();
    doc.fire('keydown', { key: 'Enter', repeat: true, preventDefault });
    doc.fire('keydown', { key: ' ', repeat: true, preventDefault });
    expect(onContinue).not.toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalledTimes(2);
    doc.fire('keydown', { key: 'Enter', repeat: false, preventDefault });
    expect(onContinue).toHaveBeenCalledOnce();
  });

  it('restores focus to the prior element on destroy if still connected', () => {
    const doc = new FakeDoc();
    vi.stubGlobal('document', doc);
    const prev = { isConnected: true, focus: vi.fn() };
    doc.activeElement = prev as unknown as FakeEl;
    const mk = () =>
      new ChapterOpeningCard(doc.createElement('div') as unknown as HTMLElement, opening, {
        reducedMotion: true,
        onContinue: vi.fn(),
      });
    const a = mk();
    doc.activeElement = doc.body; // focus is on the page body (or the card) when it closes
    a.destroy();
    a.destroy();
    expect(prev.focus).toHaveBeenCalledOnce();
    prev.isConnected = false;
    prev.focus.mockClear();
    mk().destroy();
    expect(prev.focus).not.toHaveBeenCalled();
  });

  it('leaves focus alone on destroy when it has moved to an element outside the card', () => {
    const doc = new FakeDoc();
    vi.stubGlobal('document', doc);
    const prev = { isConnected: true, focus: vi.fn() };
    doc.activeElement = prev as unknown as FakeEl;
    const card = new ChapterOpeningCard(doc.createElement('div') as unknown as HTMLElement, opening, {
      reducedMotion: true,
      onContinue: vi.fn(),
    });
    doc.activeElement = doc.createElement('input'); // a successor took focus
    card.destroy();
    expect(prev.focus).not.toHaveBeenCalled();
  });

  it('keeps Tab and Shift+Tab focus on the Continue button', () => {
    const { doc, el, onContinue } = mount();
    const button = el.all().find((n) => n.tag === 'button')!;
    for (const shiftKey of [false, true]) {
      button.focused = false;
      const preventDefault = vi.fn();
      doc.fire('keydown', { key: 'Tab', shiftKey, preventDefault });
      expect(preventDefault).toHaveBeenCalledOnce();
      expect(button.focused).toBe(true);
    }
    expect(onContinue).not.toHaveBeenCalled();
  });

  it('continues on Enter with focus on body, and ignores keys while focus is in another dialog', () => {
    const a = mount();
    a.doc.activeElement = a.doc.body;
    a.doc.fire('keydown', { key: 'Enter', preventDefault: vi.fn() });
    expect(a.onContinue).toHaveBeenCalledOnce();
    const b = mount();
    const other = b.doc.createElement('section');
    b.doc.activeElement = other;
    const preventDefault = vi.fn();
    b.doc.fire('keydown', { key: 'Enter', preventDefault });
    b.doc.fire('keydown', { key: 'Tab', preventDefault });
    expect(b.onContinue).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
    b.doc.activeElement = b.el.kids[0]!;
    b.doc.fire('keydown', { key: ' ', preventDefault: vi.fn() });
    expect(b.onContinue).toHaveBeenCalledOnce();
  });

  it('ignores Enter, Space and Tab with focus on body while another modal is open', () => {
    const a = mount();
    a.doc.otherModal = a.doc.createElement('section');
    a.doc.activeElement = a.doc.body;
    const preventDefault = vi.fn();
    for (const key of ['Enter', ' ', 'Tab']) a.doc.fire('keydown', { key, preventDefault });
    expect(a.onContinue).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
    a.doc.otherModal = null;
    a.doc.fire('keydown', { key: 'Enter', preventDefault });
    expect(a.onContinue).toHaveBeenCalledOnce();
  });

  it('focuses Continue on mount only when no other dialog is open', () => {
    const free = mount();
    expect((free.card as unknown as { button: FakeEl }).button.focused).toBe(true);
    const blocked = mount(opening, true, true);
    expect((blocked.card as unknown as { button: FakeEl }).button.focused).toBe(false);
  });

  it('does not match its own aria-modal card as another dialog', () => {
    const { doc, card, el } = mount();
    expect(doc.modals).toContain(el);
    expect(doc.querySelector('[aria-modal="true"]:not(.chapter-opening)')).toBeNull();
    expect((card as unknown as { button: FakeEl }).button.focused).toBe(true);
  });

  it('fades in only without reduced motion', () => {
    const calm = mount(opening, true);
    expect(calm.el.style['transition']).toBeUndefined();
    expect(calm.doc.frames).toHaveLength(0);
    const fade = mount(opening, false);
    expect(fade.el.style['opacity']).toBe('0');
    fade.doc.frames[0]!();
    expect(fade.el.style['opacity']).toBe('1');
  });

  it('removes itself, drops its listener and can be destroyed twice', () => {
    const { doc, parent, card, onContinue } = mount(opening, false);
    card.destroy();
    expect(parent.kids).toHaveLength(0);
    expect(doc.listeners['keydown']).toHaveLength(0);
    expect(() => card.destroy()).not.toThrow();
    doc.fire('keydown', { key: 'Enter', preventDefault: vi.fn() });
    expect(onContinue).not.toHaveBeenCalled();
  });

  it('cancels a pending fade frame on destroy, once', () => {
    const { doc, card } = mount(opening, false);
    // The fake rAF returns frames.push(f), so the first frame's handle is 1.
    expect(doc.frames).toHaveLength(1);
    card.destroy();
    expect(doc.defaultView.cancelAnimationFrame).toHaveBeenCalledOnce();
    expect(doc.defaultView.cancelAnimationFrame).toHaveBeenCalledWith(1);
    card.destroy();
    expect(doc.defaultView.cancelAnimationFrame).toHaveBeenCalledOnce();
  });

  it('sets the heading font through displayFontCss so the Plain toggle applies live', () => {
    const { el } = mount();
    const h2 = el.all().find((n) => n.tag === 'h2');
    expect(h2?.style.fontFamily).toMatch(/^var\(--tj-display-font/);
  });
});
