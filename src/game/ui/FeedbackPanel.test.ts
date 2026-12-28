import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { contrastRatio } from '../../core/contrast';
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
  it('takes its overlay and key handler back when opening throws, without calling onClose (T-2101)', () => {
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
      openFeedbackPanel(doc as unknown as Document, host as unknown as HTMLElement, {
        store: { getItem: () => null, setItem() {}, removeItem() {} },
        chapterId: 'a',
        stepIndex: 0,
        chapterIds: ['a'],
        onClose,
      }),
    ).toThrow(error);
    focus.mockRestore();
    expect(atThrow).toEqual([1, 1]); // the overlay and the key handler were in place
    expect(host.kids).toHaveLength(0);
    expect(doc.count()).toBe(0);
    expect(onClose).not.toHaveBeenCalled();
  });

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
    // The faded fill and edge come from the page's aria-disabled rule; no light grey of its own.
    expect(b.style).toEqual({
      minHeight: expect.any(String),
      minWidth: expect.any(String),
      // High contrast forces `color`; this greys whatever colour the words have.
      webkitTextFillColor: 'color-mix(in srgb, currentColor 70%, black)',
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

describe('the shared button look in index.html (T-1934)', () => {
  const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const PAGE = '#0B0E2A';
  const rules = [...html.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    selector: (m[1] ?? '').trim().replace(/\s+/g, ' '),
    body: (m[2] ?? '').replace(/\s+/g, ' ').trim(),
  }));
  const body = (selector: string): string => rules.find((r) => r.selector === selector)?.body ?? '';
  const hex = (selector: string, prop: string): string =>
    new RegExp(`(?<![-\\w])${prop}: (#[0-9a-fA-F]{6})`).exec(body(selector))?.[1] ?? '';
  const BASE = ':where(button)';
  const OFF = ':where(button:disabled, button[aria-disabled="true"])';

  it('has no specificity, so inline styles and dialog sizes still win', () => {
    const shared = rules.filter((r) => /(?<!-)button/.test(r.selector) && r.selector.startsWith(':where('));
    expect(shared.map((r) => r.selector)).toEqual([
      BASE,
      ':where(button:hover)',
      ':where(button:active)',
      ':where(button[aria-pressed="true"])',
      OFF,
      ':where(button[aria-pressed="true"]:disabled)',
    ]);
  });

  it('never changes a button box: no size, padding, font or border width', () => {
    for (const r of rules.filter((x) => x.selector.startsWith(':where('))) {
      const props = r.body.split(';').map((d) => d.split(':')[0]?.trim()).filter(Boolean);
      for (const p of props) {
        expect(p, r.selector).toMatch(/^(background|color|border-style|border-color|border-radius|box-shadow|transition|cursor)$/);
      }
    }
    expect(body(BASE)).toContain('border-style: solid');
    expect(body(BASE)).toContain('border-radius: 12px');
  });

  it('text reads at 4.5:1 in every state, and the edge stands 3:1 off the page', () => {
    const states: Array<[string, string]> = [
      [BASE, BASE],
      [':where(button:hover)', BASE],
      [':where(button:active)', BASE],
      [':where(button[aria-pressed="true"])', BASE],
      [OFF, OFF],
    ];
    for (const [fill, text] of states) {
      expect(contrastRatio(hex(text, 'color'), hex(fill, 'background')), fill).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrastRatio(hex(BASE, 'border-color'), PAGE)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(hex(OFF, 'border-color'), PAGE)).toBeGreaterThanOrEqual(3);
  });

  it('a disabled button differs from a ready one and stays readable with its words greyed', () => {
    for (const p of ['background', 'color', 'border-color']) expect(hex(OFF, p), p).not.toBe(hex(BASE, p));
    expect(body(OFF)).toContain('box-shadow: none');
    // The resting buttons also mix 70% of the text colour with black (their inline text fill).
    const grey = `#${[1, 3, 5]
      .map((i) => Math.round(parseInt(hex(OFF, 'color').slice(i, i + 2), 16) * 0.7).toString(16).padStart(2, '0'))
      .join('')}`;
    expect(contrastRatio(grey, hex(OFF, 'background'))).toBeGreaterThanOrEqual(4.5);
  });

  it('a switched-on button has a ring, not only a colour', () => {
    expect(body(':where(button[aria-pressed="true"])')).toContain('box-shadow: inset 0 0 0 3px');
  });

  it('high contrast keeps black, white and the white edge, and drops the shadows', () => {
    expect(body('html[data-high-contrast="true"] button')).toBe('border: 2px solid #ffffff !important;');
    expect(body('html[data-high-contrast="true"] button:not([aria-pressed="true"])')).toBe(
      'box-shadow: none !important;',
    );
  });
});
