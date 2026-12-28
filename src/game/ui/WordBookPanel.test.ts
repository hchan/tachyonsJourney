import { describe, expect, it, vi } from 'vitest';
import { GLOSSARY } from '../../story/glossary';
import { WORD_BOOK_TEXT, openWordBookPanel } from './WordBookPanel';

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
      f({ preventDefault() {}, stopPropagation() {}, ...e });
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
  const onClose = vi.fn();
  const h = openWordBookPanel(doc as unknown as Document, host as unknown as HTMLElement, {
    onClose,
  });
  const root = h.root as unknown as FakeEl;
  const input = root.all().find((e) => e.tag === 'input') as FakeEl;
  const label = root.all().find((e) => e.tag === 'label') as FakeEl;
  const live = root.all().find((e) => e.attrs['aria-live'] !== undefined) as FakeEl;
  const items = () => root.all().filter((e) => e.tag === 'li');
  const button = root
    .all()
    .filter((e) => e.tag === 'button')
    .pop() as FakeEl;
  return { doc, host, opener, onClose, h, root, input, label, live, items, button };
}

describe('openWordBookPanel', () => {
  it.each(['append', 'focus'] as const)(
    'takes its overlay and listeners back when the %s throws, without calling onClose (T-2104)',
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
        openWordBookPanel(doc as unknown as Document, host as unknown as HTMLElement, { onClose });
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

  it('is a labelled dialog listing every word A to Z with chapter and tag in words', () => {
    const { root, items, host } = setup();
    expect(root.attrs.role).toBe('dialog');
    expect(root.attrs['aria-modal']).toBe('true');
    expect(host.kids).toContain(root);
    expect(items()).toHaveLength(GLOSSARY.length);
    const names = items().map((li) => li.kids[0]?.textContent ?? '');
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'en')));
    const tachyon = items().find((li) => li.kids[0]?.textContent === 'Tachyon');
    expect(tachyon?.textContent).toContain('What if');
    expect(tachyon?.textContent).toContain('All chapters');
    const bang = items().find((li) => li.kids[0]?.textContent === 'Big Bang');
    expect(bang?.textContent).toContain('Chapter 1');
    expect(bang?.textContent).toContain('Established');
  });

  it('has a real label tied to the filter input', () => {
    const { input, label } = setup();
    expect(label.textContent).toBe(WORD_BOOK_TEXT.filterLabel);
    expect(input.attrs.id).toBeTruthy();
    expect(label.htmlFor).toBe(input.attrs.id);
  });

  it('filters on input and announces the count in a polite live region', () => {
    const { input, live, items } = setup();
    expect(live.attrs['aria-live']).toBe('polite');
    expect(live.textContent).toBe(`${GLOSSARY.length} words`);
    input.value = 'black hole';
    input.dispatch('input');
    expect(items().length).toBeGreaterThan(0);
    expect(items().length).toBeLessThan(GLOSSARY.length);
    expect(live.textContent).toBe(items().length === 1 ? '1 word' : `${items().length} words`);
    input.value = 'zzzzqq';
    input.dispatch('input');
    expect(items()).toHaveLength(0);
    expect(live.textContent).toBe(WORD_BOOK_TEXT.none);
    input.value = '';
    input.dispatch('input');
    expect(items()).toHaveLength(GLOSSARY.length);
  });

  it('closes on Escape or Close, removes DOM and listeners, restores focus, reports once', () => {
    const { doc, host, opener, onClose, root } = setup();
    expect(doc.count()).toBeGreaterThan(0);
    doc.dispatch('keydown', { key: 'Escape' });
    expect(host.kids).not.toContain(root);
    expect(doc.count()).toBe(0);
    expect(doc.activeElement).toBe(opener);
    doc.dispatch('keydown', { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    const s = setup();
    expect(s.button.textContent).toBe(WORD_BOOK_TEXT.close);
    s.button.dispatch('click');
    expect(s.host.kids).toHaveLength(0);
    expect(s.input.count()).toBe(0);
  });
  it('traps Tab and Shift+Tab through filter, list and Close', () => {
    const { doc, root, input, button } = setup();
    const scroller = root.all().find((e) => e.attrs.role === 'region') as FakeEl;
    const tab = (shiftKey: boolean) => doc.dispatch('keydown', { key: 'Tab', shiftKey });
    expect(doc.activeElement).toBe(input);
    tab(false);
    expect(doc.activeElement).toBe(scroller);
    tab(false);
    expect(doc.activeElement).toBe(button);
    tab(false);
    expect(doc.activeElement).toBe(input);
    tab(true);
    expect(doc.activeElement).toBe(button);
    tab(true);
    expect(doc.activeElement).toBe(scroller);
    tab(true);
    expect(doc.activeElement).toBe(input);
  });

  it('with no match shows an empty list and the no-matches text, and Tab still cycles', () => {
    const { doc, root, input, live, items, button } = setup();
    input.value = 'zzzzqq';
    input.dispatch('input');
    const list = root.all().find((e) => e.tag === 'ul') as FakeEl;
    expect(list.kids).toHaveLength(0);
    expect(items()).toHaveLength(0);
    expect(live.textContent).toBe(WORD_BOOK_TEXT.none);
    doc.dispatch('keydown', { key: 'Tab', shiftKey: false });
    doc.dispatch('keydown', { key: 'Tab', shiftKey: false });
    expect(doc.activeElement).toBe(button);
  });
});
