import { describe, expect, it, vi } from 'vitest';
import { factBook } from '../../core/factBook';
import { HIT_CSS } from '../../core/uiScale';
import { CHAPTERS } from '../../story/chapters';
import { FACT_BOOK_TEXT, openFactBookPanel } from './FactBookPanel';

type Fn = (e: unknown) => void;

class FakeEl {
  attrs: Record<string, string> = {};
  style: Record<string, string> = {};
  kids: FakeEl[] = [];
  parent: FakeEl | null = null;
  listeners = new Map<string, Set<Fn>>();
  type = '';
  isConnected = true;
  own = '';
  constructor(
    public tag: string,
    public doc: FakeDoc,
  ) {}
  get textContent(): string {
    return this.own + this.kids.map((k) => k.textContent).join('');
  }
  set textContent(v: string) {
    this.own = v;
  }
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  appendChild(c: FakeEl): FakeEl {
    c.parent = this;
    this.kids.push(c);
    return c;
  }
  remove(): void {
    if (!this.parent) return;
    this.parent.kids = this.parent.kids.filter((k) => k !== this);
    this.parent = null;
  }
  addEventListener(t: string, f: Fn): void {
    if (!this.listeners.has(t)) this.listeners.set(t, new Set());
    this.listeners.get(t)?.add(f);
  }
  removeEventListener(t: string, f: Fn): void {
    this.listeners.get(t)?.delete(f);
  }
  dispatch(t: string, e: object = {}): void {
    for (const f of [...(this.listeners.get(t) ?? [])])
      f({ preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {}, ...e });
  }
  focus(): void {
    this.doc.activeElement = this;
  }
  all(): FakeEl[] {
    return [this, ...this.kids.flatMap((k) => k.all())];
  }
  count(): number {
    return [...this.listeners.values()].reduce((n, s) => n + s.size, 0);
  }
}

class FakeDoc extends FakeEl {
  activeElement: FakeEl | null = null;
  constructor() {
    super('#document', null as unknown as FakeDoc);
    this.doc = this;
  }
  createElement(tag: string): FakeEl {
    return new FakeEl(tag, this);
  }
}

function setup(completed: (typeof CHAPTERS)[number]['id'][], quizSeed = 1) {
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  const opener = doc.createElement('button');
  opener.focus();
  const onClose = vi.fn();
  const groups = factBook(CHAPTERS, { completedChapters: completed });
  const h = openFactBookPanel(doc as unknown as Document, host as unknown as HTMLElement, {
    groups,
    onClose,
    quizSeed,
  });
  const root = h.root as unknown as FakeEl;
  const button = root.all().find((e) => e.tag === 'button') as FakeEl;
  const scroller = root.all().find((e) => e.attrs.role === 'region') as FakeEl;
  return { doc, host, opener, onClose, h, root, button, scroller, groups };
}

describe('openFactBookPanel', () => {
  it('takes its overlay and key handler back when opening throws, without calling onClose (T-2099)', () => {
    const doc = new FakeDoc();
    const host = doc.createElement('div');
    const onClose = vi.fn();
    const error = new Error('open failed');
    let atThrow: number[] = [];
    const focus = vi.spyOn(FakeEl.prototype, 'focus').mockImplementation(() => {
      atThrow = [host.kids.length, doc.count()];
      throw error;
    });
    expect(() =>
      openFactBookPanel(doc as unknown as Document, host as unknown as HTMLElement, {
        groups: [],
        onClose,
      }),
    ).toThrow(error);
    focus.mockRestore();
    expect(atThrow).toEqual([1, 1]); // the overlay and the key handler were in place
    expect(host.kids).toHaveLength(0);
    expect(doc.count()).toBe(0);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('is a labelled dialog with a kind line when nothing is finished', () => {
    const { root, host } = setup([]);
    expect(root.attrs.role).toBe('dialog');
    expect(root.attrs['aria-modal']).toBe('true');
    const h2 = root.all().find((e) => e.tag === 'h2');
    expect(root.attrs['aria-labelledby']).toBe(h2?.attrs.id);
    expect(host.kids).toContain(root);
    expect(root.textContent).toContain('Finish a chapter to start filling your Fact book!');
    expect(root.all().some((e) => e.tag === 'li')).toBe(false);
  });

  it('lists finished chapter cards with the tag in words', () => {
    const ch01 = CHAPTERS[0];
    const { root, groups } = setup([ch01?.id as never]);
    const items = root.all().filter((e) => e.tag === 'li');
    expect(items).toHaveLength(ch01?.facts.length ?? -1);
    expect(root.textContent).toContain(`Chapter 1: ${ch01?.title}`);
    expect(groups).toHaveLength(1);
    for (const li of items) expect(li.textContent).toMatch(/Established|Best idea|What if/);
  });

  it('shows only the tag label on a card, and the legend once under the intro', () => {
    const { root } = setup([CHAPTERS[0]?.id as never]);
    const items = root.all().filter((e) => e.tag === 'li');
    for (const li of items) {
      expect(li.textContent).not.toMatch(/tested many times|best guess|fun question/);
      const tagLine = li.kids[1]?.textContent ?? '';
      expect(['Established', 'Best idea', 'What if']).toContain(tagLine);
    }
    const all = root.textContent;
    expect(all.split(FACT_BOOK_TEXT.legend)).toHaveLength(2);
    expect(FACT_BOOK_TEXT.legend).toBe(
      'Established: tested many times. Best idea: our best guess so far. What if: a fun question, not a known fact.',
    );
    expect(FACT_BOOK_TEXT.intro).toBe('Every fact you have found, chapter by chapter.');
    expect(FACT_BOOK_TEXT.listLabel).toBe('Your facts');
  });

  it('lists the game tip of a reached chapter only', () => {
    const tipped = CHAPTERS.filter((c) => c.miniGame.tip);
    const [a, b] = [tipped[0], tipped[1]];
    if (!a || !b) throw new Error('need two chapters with a tip');
    const { root } = setup([a.id as never]);
    const at = a.miniGame.tip;
    expect(root.textContent).toContain(at?.title);
    expect(root.textContent).toContain(at?.body);
    expect(root.textContent).not.toContain(b.miniGame.tip?.title);
  });

  it('labels the game tip "Game tip" and no fact card', () => {
    const a = CHAPTERS.find((c) => c.miniGame.tip);
    if (!a) throw new Error('need a chapter with a tip');
    const { root } = setup([a.id as never]);
    const items = root.all().filter((e) => e.tag === 'li');
    const tipTitle = a.miniGame.tip?.title ?? '';
    const tipItems = items.filter((li) => li.textContent.includes(tipTitle));
    expect(tipItems).toHaveLength(1);
    expect(tipItems[0]?.textContent).toContain('Game tip');
    for (const li of items.filter((i) => !tipItems.includes(i))) {
      expect(li.textContent).not.toContain('Game tip');
    }
  });

  it('does not refocus an opener that is no longer connected', () => {
    const { doc, opener, button } = setup([]);
    opener.isConnected = false;
    button.dispatch('click');
    expect(doc.activeElement).not.toBe(opener);
  });

  it('traps focus between the scroll region and Close', () => {
    const { doc, button, scroller } = setup([]);
    expect(doc.activeElement).toBe(button);
    doc.dispatch('keydown', { key: 'Tab' });
    expect(doc.activeElement).toBe(scroller);
    doc.dispatch('keydown', { key: 'Tab' });
    expect(doc.activeElement).toBe(button);
    doc.dispatch('keydown', { key: 'Tab', shiftKey: true });
    expect(doc.activeElement).toBe(scroller);
    const stop = vi.fn();
    doc.dispatch('keydown', { key: 'Tab', stopPropagation: stop });
    expect(stop).toHaveBeenCalledOnce();
  });

  it('closes on Escape, removes the DOM and listeners, restores focus, reports once', () => {
    const { doc, host, opener, onClose, root } = setup([]);
    expect(doc.count()).toBeGreaterThan(0);
    doc.dispatch('keydown', { key: 'Escape' });
    expect(host.kids).not.toContain(root);
    expect(doc.count()).toBe(0);
    expect(doc.activeElement).toBe(opener);
    doc.dispatch('keydown', { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes with the Close button and sizes it with HIT_CSS', () => {
    const { host, onClose, button } = setup([]);
    expect(button.textContent).toBe(FACT_BOOK_TEXT.close);
    expect(button.style.minHeight).toBe(HIT_CSS);
    button.dispatch('click');
    expect(host.kids).toHaveLength(0);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('scrolls the list and scales fonts with the UI scale', () => {
    const { scroller, root } = setup([]);
    expect(scroller.style.overflowY).toBe('auto');
    expect(scroller.attrs.tabindex).toBe('0');
    expect(root.style.fontSize).toContain('--ui-scale');
  });

  it('offers the quiz only with at least 3 facts, and returns focus to the Fact book', async () => {
    const none = setup([]);
    expect(none.root.all().some((e) => e.textContent === FACT_BOOK_TEXT.quiz)).toBe(false);
    const all = CHAPTERS.map((c) => c.id);
    const s = setup(all as never);
    const quizBtn = s.root.all().find((e) => e.textContent === FACT_BOOK_TEXT.quiz) as FakeEl;
    expect(quizBtn).toBeDefined();
    quizBtn.focus();
    quizBtn.dispatch('click');
    quizBtn.dispatch('click'); // a double click opens one quiz
    await vi.waitFor(() =>
      expect(s.root.all().some((e) => e.attrs.role === 'dialog' && e !== s.root)).toBe(true),
    );
    const dialogs = s.root.all().filter((e) => e.attrs.role === 'dialog');
    expect(dialogs).toHaveLength(2);
    // Escape closes only the quiz; the Fact book stays and focus returns to its button.
    s.doc.dispatch('keydown', { key: 'Escape' });
    expect(s.root.all().filter((e) => e.attrs.role === 'dialog')).toHaveLength(1);
    expect(s.host.kids).toContain(s.root);
    expect(s.onClose).not.toHaveBeenCalled();
    expect(s.doc.activeElement).toBe(quizBtn);
    // Closing the Fact book with the quiz open tears everything down.
    quizBtn.dispatch('click');
    await vi.waitFor(() =>
      expect(s.root.all().filter((e) => e.attrs.role === 'dialog')).toHaveLength(2),
    );
    s.h.close();
    expect(s.doc.count()).toBe(0);
    expect(s.host.kids).toHaveLength(0);
    expect(s.doc.activeElement).toBe(s.opener);
  });

  it('does not open the quiz if the Fact book closed while it loaded', async () => {
    const s = setup(CHAPTERS.map((c) => c.id) as never);
    const quizBtn = s.root.all().find((e) => e.textContent === FACT_BOOK_TEXT.quiz) as FakeEl;
    quizBtn.dispatch('click');
    s.h.close();
    await import('./TagQuizPanel');
    await new Promise((r) => setTimeout(r, 0));
    expect(s.doc.count()).toBe(0);
    expect(s.host.kids).toHaveLength(0);
  });
});
