import { describe, expect, it, vi } from 'vitest';
import { DISCOVERIES_TEXT, type DiscoveryEntry, openDiscoveriesPanel } from './DiscoveriesPanel';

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

const ENTRIES: DiscoveryEntry[] = [
  {
    id: 'b',
    year: 1929,
    who: 'Edwin Hubble',
    clue: 'Far galaxies move away.',
    learned: 'Space is expanding.',
    tag: 'established',
    linkedFacts: ['Expanding universe', 'Redshift'],
  },
  {
    id: 'a',
    year: 1800,
    who: 'William Herschel',
    clue: 'A warm thermometer.',
    learned: 'Hidden light exists.',
    tag: 'best-idea',
    linkedFacts: [],
  },
];

function setup(entries: readonly DiscoveryEntry[] = ENTRIES) {
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  const opener = doc.createElement('button');
  opener.focus();
  const onClose = vi.fn();
  const h = openDiscoveriesPanel(doc as unknown as Document, host as unknown as HTMLElement, {
    entries,
    onClose,
  });
  const root = h.root as unknown as FakeEl;
  const cards = () => root.all().filter((e) => e.tag === 'li');
  const buttons = () => root.all().filter((e) => e.tag === 'button');
  return { doc, host, opener, onClose, h, root, cards, buttons };
}

describe('openDiscoveriesPanel', () => {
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
        openDiscoveriesPanel(doc as unknown as Document, host as unknown as HTMLElement, { entries: ENTRIES, onClose });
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

  it('is a labelled modal dialog and moves focus to non-button content', () => {
    const { root, host, doc } = setup();
    expect(root.attrs.role).toBe('dialog');
    expect(root.attrs['aria-modal']).toBe('true');
    expect(host.kids).toContain(root);
    const title = root.all().find((e) => e.attrs.id === root.attrs['aria-labelledby']);
    expect(title?.textContent).toBe(DISCOVERIES_TEXT.title);
    const active = doc.activeElement as FakeEl;
    expect(active.tag).not.toBe('button');
    expect(active.attrs.tabindex).toBe('-1');
  });

  it('orders cards by year with headings, tag in words and linked facts', () => {
    const { cards } = setup();
    expect(cards()).toHaveLength(2);
    const [first, second] = cards();
    expect(first?.textContent).toContain('1800');
    expect(first?.textContent).toContain('Best idea. ');
    expect(first?.textContent).toContain(DISCOVERIES_TEXT.clueHeading);
    expect(first?.textContent).toContain(DISCOVERIES_TEXT.learnedHeading);
    expect(first?.textContent).toContain(DISCOVERIES_TEXT.noLinks);
    expect(second?.textContent).toContain('Established');
    expect(second?.textContent).toContain('Linked facts: Expanding universe, Redshift');
  });

  it('gives each card a unique heading id referenced by aria-labelledby', () => {
    const a = setup();
    const b = setup();
    const arts = (p: typeof a) => p.root.all().filter((e) => e.tag === 'article');
    const ids = [...arts(a), ...arts(b)].map((c) => c.attrs['aria-labelledby']);
    expect(new Set(ids).size).toBe(4);
    for (const c of arts(a)) {
      expect(a.root.all().some((e) => e.attrs.id === c.attrs['aria-labelledby'])).toBe(true);
    }
  });

  it('uses a real Close button and shows a message for no entries', () => {
    const { buttons } = setup();
    expect(buttons()).toHaveLength(1);
    expect(buttons()[0]?.type).toBe('button');
    expect(buttons()[0]?.textContent).toBe(DISCOVERIES_TEXT.close);
    const e = setup([]);
    expect(e.cards()).toHaveLength(0);
    expect(e.root.textContent).toContain(DISCOVERIES_TEXT.none);
  });

  it('traps Tab between content and Close', () => {
    const { doc, buttons } = setup();
    doc.dispatch('keydown', { key: 'Tab' });
    expect(doc.activeElement).toBe(buttons()[0]);
    doc.dispatch('keydown', { key: 'Tab' });
    expect(doc.activeElement).not.toBe(buttons()[0]);
  });

  it('Shift+Tab from Close wraps back to the content', () => {
    const { doc, buttons } = setup();
    doc.dispatch('keydown', { key: 'Tab' });
    expect(doc.activeElement).toBe(buttons()[0]);
    doc.dispatch('keydown', { key: 'Tab', shiftKey: true });
    const active = doc.activeElement as FakeEl;
    expect(active.attrs.tabindex).toBe('-1');
    expect(active).not.toBe(buttons()[0]);
  });

  it('Tab from outside the panel moves focus to Close', () => {
    const { doc, buttons, opener } = setup();
    opener.focus();
    doc.dispatch('keydown', { key: 'Tab' });
    expect(doc.activeElement).toBe(buttons()[0]);
  });

  it('closes on Escape or Close, tears down, restores focus, and a second close is safe', () => {
    const { doc, host, opener, onClose, root, h } = setup();
    expect(doc.count()).toBeGreaterThan(0);
    doc.dispatch('keydown', { key: 'Escape' });
    expect(host.kids).not.toContain(root);
    expect(doc.count()).toBe(0);
    expect(doc.activeElement).toBe(opener);
    h.close();
    doc.dispatch('keydown', { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    const s = setup();
    s.buttons()[0]?.dispatch('click');
    expect(s.host.kids).toHaveLength(0);
    expect(s.buttons()[0]?.count()).toBe(0);
  });
});
