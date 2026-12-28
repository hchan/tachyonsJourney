import { describe, expect, it, vi } from 'vitest';
import { FRIENDS_PANEL_TEXT, metText, openFriendsPanel } from './FriendsPanel';

type Fn = (e: unknown) => void;

class FakeEl {
  attrs: Record<string, string> = {};
  style: Record<string, string> = {};
  kids: FakeEl[] = [];
  parent: FakeEl | null = null;
  listeners = new Map<string, Set<Fn>>();
  type = '';
  value = '';
  htmlFor = '';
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
    this.kids = [];
  }
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  appendChild(c: FakeEl): FakeEl {
    c.parent = this;
    this.kids.push(c);
    return c;
  }
  replaceChildren(...c: FakeEl[]): void {
    this.kids = [];
    for (const k of c) this.appendChild(k);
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

function setup(entries: Parameters<typeof openFriendsPanel>[2]['entries']) {
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  const opener = doc.createElement('button');
  opener.focus();
  const onClose = vi.fn();
  const h = openFriendsPanel(doc as unknown as Document, host as unknown as HTMLElement, {
    entries,
    onClose,
  });
  const root = h.root as unknown as FakeEl;
  return { doc, host, opener, onClose, h, root };
}

const entries = [
  { id: 'tachyon', chapterNumber: 1, chapterTitle: 'Alpha' },
  { id: 'tera', chapterNumber: 2, chapterTitle: 'Beta' },
  { id: 'ingrid' },
];

describe('openFriendsPanel', () => {
  it.each(['append', 'focus'] as const)(
    'takes its overlay and listeners back when the %s throws, without calling onClose (T-2103)',
    (step) => {
      const doc = new FakeDoc();
      const host = doc.createElement('div');
      const onClose = vi.fn();
      const error = new Error('open failed');
      let overlay: FakeEl | undefined;
      let atThrow: number[] = [];
      const fail = (): never => {
        overlay = host.kids[0];
        atThrow = [host.kids.length, doc.count()];
        throw error;
      };
      const spy =
        step === 'append'
          ? vi.spyOn(host, 'appendChild').mockImplementation((c) => {
              // Attach first, so the test also proves a half-done append is taken back.
              c.parent = host;
              host.kids.push(c);
              return fail();
            })
          : vi.spyOn(FakeEl.prototype, 'focus').mockImplementation(fail);
      let caught: unknown;
      try {
        openFriendsPanel(doc as unknown as Document, host as unknown as HTMLElement, {
          entries,
          onClose,
        });
      } catch (e) {
        caught = e;
      } finally {
        spy.mockRestore();
      }
      expect(caught).toBe(error);
      expect(atThrow).toEqual([1, 1]); // the overlay and the key handler were in place
      expect(host.kids).toHaveLength(0);
      expect(doc.count()).toBe(0);
      expect(overlay?.all().every((e) => e.count() === 0)).toBe(true);
      expect(onClose).not.toHaveBeenCalled();
    },
  );

  it('is a labelled modal dialog with real text, names and where each was met', () => {
    const a = setup(entries);
    expect(a.root.attrs.role).toBe('dialog');
    expect(a.root.attrs['aria-modal']).toBe('true');
    const text = a.root.textContent;
    expect(text).toContain('Tachyon');
    expect(text).toContain('First met in Chapter 1: Alpha');
    expect(text).toContain('Tera');
    expect(text).toContain('Ingrid');
    expect(text).not.toContain('Chapter undefined');
    expect(a.doc.activeElement).not.toBe(a.opener);
  });

  it('shows the name only when the chapter is unknown', () => {
    expect(metText({ id: 'ingrid' })).toBe('');
    expect(metText({ id: 'x', chapterNumber: 3, chapterTitle: 'T' })).toBe(
      'First met in Chapter 3: T',
    );
  });

  it('shows a message when nobody is met yet', () => {
    expect(setup([]).root.textContent).toContain(FRIENDS_PANEL_TEXT.empty);
  });

  it('closes with Escape, returns focus and removes every listener', () => {
    const a = setup(entries);
    a.doc.dispatch('keydown', { key: 'Escape' });
    expect(a.onClose).toHaveBeenCalledOnce();
    expect(a.host.kids).not.toContain(a.root);
    expect(a.doc.activeElement).toBe(a.opener);
    expect(a.doc.count()).toBe(0);
    expect(a.root.all().reduce((n, e) => n + e.count(), 0)).toBe(0);
    a.h.close();
    expect(a.onClose).toHaveBeenCalledOnce();
  });

  it('closes from the Close button, which is at least 44 px', () => {
    const a = setup(entries);
    const btn = a.root.all().find((e) => e.tag === 'button') as FakeEl;
    expect(btn.textContent).toBe(FRIENDS_PANEL_TEXT.close);
    expect(btn.style.minHeight).toBeTruthy();
    btn.dispatch('click');
    expect(a.onClose).toHaveBeenCalledOnce();
    expect(a.doc.activeElement).toBe(a.opener);
  });

  it('Tab wraps inside the panel', () => {
    const a = setup(entries);
    a.doc.dispatch('keydown', { key: 'Tab' });
    expect(a.doc.activeElement?.tag).toBe('button');
    a.doc.dispatch('keydown', { key: 'Tab' });
    expect(a.doc.activeElement).toBe(a.root.all().find((e) => e.attrs.tabindex === '-1'));
  });

  it('Tab and Shift+Tab from outside the panel both enter at the first button', () => {
    const a = setup(entries);
    const first = a.root.all().find((e) => e.tag === 'button');
    for (const shiftKey of [false, true]) {
      a.opener.focus();
      a.doc.dispatch('keydown', { key: 'Tab', shiftKey });
      expect(a.doc.activeElement).toBe(first);
    }
  });
});
