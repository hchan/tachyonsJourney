import { describe, expect, it, vi } from 'vitest';
import { loadFeedback } from '../../core/feedback';
import { FEEDBACK_TEXT, openFeedbackPanel } from './FeedbackPanel';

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
    for (const f of [...(this.listeners.get(t) ?? [])]) f({ preventDefault() {}, ...e });
  }
  focus(): void {
    this.doc.activeElement = this;
  }
  contains(n: FakeEl): boolean {
    return this.all().includes(n);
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

function setup() {
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  const opener = doc.createElement('button');
  opener.focus();
  const mem = new Map<string, string>();
  const store = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  };
  const onClose = vi.fn();
  const h = openFeedbackPanel(doc as unknown as Document, host as unknown as HTMLElement, {
    store,
    chapterId: 'a',
    stepIndex: 3,
    chapterIds: ['a', 'b'],
    onClose,
  });
  const root = h.root as unknown as FakeEl;
  const btn = (t: string): FakeEl => {
    const b = root.all().find((e) => e.tag === 'button' && e.own === t);
    if (!b) throw new Error(t);
    return b;
  };
  return { doc, host, opener, store, onClose, h, root, btn };
}

describe('openFeedbackPanel', () => {
  it('does not refocus an opener that is no longer connected', () => {
    const { opener, h } = setup();
    opener.isConnected = false;
    const spy = vi.spyOn(opener, 'focus');
    expect(() => h.close()).not.toThrow();
    expect(spy).not.toHaveBeenCalled();
  });

  it('leaves focus alone on close when it moved to an outside element', () => {
    const { doc, opener, h } = setup();
    const other = doc.createElement('button');
    other.focus();
    const spy = vi.spyOn(opener, 'focus');
    h.close();
    expect(spy).not.toHaveBeenCalled();
    expect(doc.activeElement).toBe(other);
  });

  it('is a labelled dialog with three faces, a confusing button and the code', () => {
    const { root, btn, doc } = setup();
    expect(root.attrs.role).toBe('dialog');
    expect(root.attrs['aria-modal']).toBe('true');
    for (const f of FEEDBACK_TEXT.faces) expect(btn(f).tag).toBe('button');
    btn(FEEDBACK_TEXT.confusing);
    const out = root.all().find((e) => e.tag === 'output');
    expect(out?.own).toBe('F');
    expect(out?.attrs['aria-label']).toBeUndefined();
    expect(out?.attrs['aria-labelledby']).toBeTruthy();
    expect(doc.activeElement).toBe(btn(FEEDBACK_TEXT.faces[0]));
  });

  it('marks its status element as a polite live region', () => {
    const { root } = setup();
    const status = root.all().find((e) => e.attrs.role === 'status');
    expect(status?.attrs['aria-live']).toBe('polite');
  });

  it('a face records a rating and the code updates', () => {
    const { store, btn, root } = setup();
    btn('Fun').dispatch('click');
    expect(loadFeedback(store)).toEqual([{ kind: 'rating', chapterId: 'a', value: 3 }]);
    expect(btn('Fun').attrs['aria-pressed']).toBe('true');
    expect(root.textContent).toContain('F0' + (27).toString(36).toUpperCase());
  });

  it('opens with the saved rating pressed', () => {
    const first = setup();
    first.btn('Okay').dispatch('click');
    const doc = first.doc;
    const again = openFeedbackPanel(doc as unknown as Document, first.host as unknown as HTMLElement, {
      store: first.store,
      chapterId: 'a',
      stepIndex: 0,
      chapterIds: ['a', 'b'],
      onClose() {},
    }).root as unknown as FakeEl;
    const faces = again.all().filter((e) => e.tag === 'button' && FEEDBACK_TEXT.faces.includes(e.own as never));
    expect(faces.map((f) => f.attrs['aria-pressed'])).toEqual(['false', 'true', 'false']);
  });

  it('a second "confusing" press adds no note', () => {
    const { store, btn } = setup();
    btn(FEEDBACK_TEXT.confusing).dispatch('click');
    btn(FEEDBACK_TEXT.confusing).dispatch('click');
    expect(loadFeedback(store)).toHaveLength(1);
  });

  it('the confusing button gets aria-disabled only after one press', () => {
    const { btn } = setup();
    expect(btn(FEEDBACK_TEXT.confusing).attrs['aria-disabled']).toBeUndefined();
    btn(FEEDBACK_TEXT.confusing).dispatch('click');
    expect(btn(FEEDBACK_TEXT.confusing).attrs['aria-disabled']).toBe('true');
  });

  it('the pressed "confusing" button rests in its colours, not its opacity (T-1918)', () => {
    const { btn, doc } = setup();
    const b = btn(FEEDBACK_TEXT.confusing);
    expect(b.style).toEqual({ minHeight: expect.any(String), minWidth: expect.any(String) });
    b.focus();
    b.dispatch('click');
    // The button's own opacity would fade its focus ring too.
    expect(b.style.opacity).toBeUndefined();
    expect(b.style).toMatchObject({
      background: 'rgba(239,239,239,0.6)',
      border: '2px solid rgba(118,118,118,0.6)',
      cursor: 'default',
      // High contrast forces `color`; this greys whatever colour the words have.
      webkitTextFillColor: 'color-mix(in srgb, currentColor 60%, black)',
    });
    expect(doc.activeElement).toBe(b);
    expect(b.textContent).toBe(FEEDBACK_TEXT.confusing);
  });

  it('a reopened panel has a "confusing" button that looks and works as new', () => {
    const { store, btn, doc, host, h } = setup();
    btn(FEEDBACK_TEXT.confusing).dispatch('click');
    h.close();
    const again = openFeedbackPanel(doc as unknown as Document, host as unknown as HTMLElement, {
      store,
      chapterId: 'a',
      stepIndex: 4,
      chapterIds: ['a', 'b'],
      onClose() {},
    }).root as unknown as FakeEl;
    const b = again.all().find((e) => e.own === FEEDBACK_TEXT.confusing) as FakeEl;
    expect(b.attrs['aria-disabled']).toBeUndefined();
    expect(b.style).toEqual({ minHeight: expect.any(String), minWidth: expect.any(String) });
    b.dispatch('click');
    expect(loadFeedback(store)).toHaveLength(2);
  });

  it('"This was confusing" records the step', () => {
    const { store, btn } = setup();
    btn(FEEDBACK_TEXT.confusing).dispatch('click');
    expect(loadFeedback(store)).toEqual([{ kind: 'confusing', chapterId: 'a', value: 3 }]);
  });

  it('Escape closes once, removes the DOM and every listener, and returns focus', () => {
    const { doc, host, opener, onClose, root } = setup();
    expect(doc.count()).toBe(1);
    doc.dispatch('keydown', { key: 'Escape' });
    doc.dispatch('keydown', { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(host.kids).not.toContain(root);
    expect(doc.count()).toBe(0);
    expect(root.all().every((e) => e.count() === 0)).toBe(true);
    expect(doc.activeElement).toBe(opener);
  });

  it('Tab wraps inside the panel', () => {
    const { doc, btn } = setup();
    btn('Close').focus();
    doc.dispatch('keydown', { key: 'Tab' });
    expect(doc.activeElement).toBe(btn('Not fun'));
    doc.dispatch('keydown', { key: 'Tab', shiftKey: true });
    expect(doc.activeElement).toBe(btn('Close'));
  });
});
