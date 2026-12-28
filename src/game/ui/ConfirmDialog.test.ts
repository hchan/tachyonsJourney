import { describe, expect, it, vi } from 'vitest';
import { openConfirm } from './ConfirmDialog';

// Minimal fake DOM: vitest runs in node here and jsdom is not a dependency.
type Fn = (e: unknown) => void;

class FakeEl {
  attrs: Record<string, string> = {};
  style: Record<string, string> = {};
  kids: FakeEl[] = [];
  parent: FakeEl | null = null;
  listeners = new Map<string, Set<Fn>>();
  type = '';
  hidden = false;
  isConnected = true;
  own = '';
  constructor(
    public tag: string,
    public doc: FakeDoc,
  ) {}
  get tagName(): string {
    return this.tag.toUpperCase();
  }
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
  contains(n: FakeEl): boolean {
    return this.all().includes(n);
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
  const onYes = vi.fn();
  const onNo = vi.fn();
  const h = openConfirm(doc as unknown as Document, host as unknown as HTMLElement, {
    title: 'Sure?',
    body: 'Really?',
    yesLabel: 'Yes',
    noLabel: 'No',
    onYes,
    onNo,
  });
  const root = h.root as unknown as FakeEl;
  const btn = (t: string): FakeEl => {
    const b = root.all().find((e) => e.tag === 'button' && e.own === t);
    if (!b) throw new Error(t);
    return b;
  };
  return { doc, host, opener, onYes, onNo, h, root, btn };
}

describe('openConfirm', () => {
  it('takes its overlay and key handler back when opening throws, without answering (T-2101)', () => {
    const doc = new FakeDoc();
    const host = doc.createElement('div');
    const onYes = vi.fn();
    const onNo = vi.fn();
    const error = new Error('open failed');
    let atThrow: number[] = [];
    const focus = vi.spyOn(FakeEl.prototype, 'focus').mockImplementation(() => {
      atThrow = [host.kids.length, doc.count()];
      throw error;
    });
    expect(() =>
      openConfirm(doc as unknown as Document, host as unknown as HTMLElement, {
        title: 'Sure?',
        body: 'Really?',
        yesLabel: 'Yes',
        noLabel: 'No',
        onYes,
        onNo,
      }),
    ).toThrow(error);
    focus.mockRestore();
    expect(atThrow).toEqual([1, 1]); // the overlay and the key handler were in place
    expect(host.kids).toHaveLength(0);
    expect(doc.count()).toBe(0);
    expect(onYes).not.toHaveBeenCalled();
    expect(onNo).not.toHaveBeenCalled();
  });

  it('is an alertdialog with focus on No', () => {
    const { root, doc, btn, host } = setup();
    expect(root.attrs.role).toBe('alertdialog');
    expect(root.attrs['aria-labelledby']).toBe(root.all().find((e) => e.tag === 'h2')?.attrs.id);
    expect(host.kids).toContain(root);
    expect(doc.activeElement).toBe(btn('No'));
  });

  it('scrolls inside a short frame', () => {
    const { root } = setup();
    expect(root.style.maxHeight ?? '').toBe('');
    expect(root.style.overflowY).toBe('auto');
  });

  it('Escape calls onNo once and closes, returning focus', () => {
    const { doc, onNo, onYes, host, opener } = setup();
    doc.dispatch('keydown', { key: 'Escape' });
    doc.dispatch('keydown', { key: 'Escape' });
    expect(onNo).toHaveBeenCalledTimes(1);
    expect(onYes).not.toHaveBeenCalled();
    expect(host.kids).toHaveLength(0);
    expect(doc.activeElement).toBe(opener);
  });

  it('Yes calls onYes once', () => {
    const { btn, onYes, onNo } = setup();
    btn('Yes').dispatch('click');
    btn('Yes').dispatch('click');
    expect(onYes).toHaveBeenCalledTimes(1);
    expect(onNo).not.toHaveBeenCalled();
  });

  it('traps Tab between No and Yes', () => {
    const { doc, btn } = setup();
    const e = { key: 'Tab', shiftKey: false };
    btn('Yes').focus();
    doc.dispatch('keydown', e);
    expect(doc.activeElement).toBe(btn('No'));
    doc.dispatch('keydown', { key: 'Tab', shiftKey: true });
    expect(doc.activeElement).toBe(btn('Yes'));
  });

  it('leaves no listener after close', () => {
    const { doc, btn, h } = setup();
    const yes = btn('Yes');
    const no = btn('No');
    h.close();
    expect(doc.count()).toBe(0);
    expect(yes.count()).toBe(0);
    expect(no.count()).toBe(0);
  });

  it('prevents default on repeat Enter and Space keydown', () => {
    const { doc, onNo } = setup();
    for (const key of ['Enter', ' ']) {
      const preventDefault = vi.fn();
      doc.dispatch('keydown', { key, repeat: true, preventDefault });
      expect(preventDefault).toHaveBeenCalledTimes(1);
    }
    const first = vi.fn();
    doc.dispatch('keydown', { key: 'Enter', repeat: false, preventDefault: first });
    expect(first).not.toHaveBeenCalled();
    expect(onNo).not.toHaveBeenCalled();
  });

  it('gives a detached opener no focus call', () => {
    const { opener, h } = setup();
    const focus = vi.spyOn(opener, 'focus');
    opener.isConnected = false;
    h.close();
    expect(focus).not.toHaveBeenCalled();
  });

  it('does not steal focus the user moved elsewhere', () => {
    const { doc, opener, h } = setup();
    const other = doc.createElement('input');
    other.focus();
    h.close();
    expect(doc.activeElement).toBe(other);
    expect(doc.activeElement).not.toBe(opener);
  });
});
