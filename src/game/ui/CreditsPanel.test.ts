import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { parseLicences } from '../../core/licences';
import { HIT_CSS } from '../../core/uiScale';
import { openCreditsPanel } from './CreditsPanel';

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
      f({ preventDefault() {}, stopPropagation() {}, ...e });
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

// The real file has no UNKNOWN row now (T-0092), so one fixture row keeps that display path covered.
const rows = [
  ...parseLicences(
    readFileSync(join(import.meta.dirname, '../../../public/assets/LICENSES.md'), 'utf8'),
  ),
  {
    file: 'x/unknown.bin',
    source: 'fixture',
    author: 'nobody',
    licence: 'none',
    status: 'UNKNOWN',
  },
];

function setup() {
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  const opener = doc.createElement('button');
  opener.focus();
  const onClose = vi.fn();
  const h = openCreditsPanel(doc as unknown as Document, host as unknown as HTMLElement, {
    rows,
    onClose,
  });
  const root = h.root as unknown as FakeEl;
  return { doc, host, opener, onClose, h, root };
}

describe('openCreditsPanel', () => {
  it.each(['append', 'focus'] as const)(
    'takes its overlay and listeners back when the %s throws, without calling onClose (T-2102)',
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
        openCreditsPanel(doc as unknown as Document, host as unknown as HTMLElement, {
          rows,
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

  it('is a labelled dialog listing every row as DOM text, UNKNOWN shown', () => {
    const { root, host } = setup();
    expect(rows.length).toBeGreaterThan(0);
    expect(root.attrs.role).toBe('dialog');
    const h2 = root.all().find((e) => e.tag === 'h2');
    expect(root.attrs['aria-labelledby']).toBe(h2?.attrs.id);
    expect(host.kids).toContain(root);
    const items = root.all().filter((e) => e.tag === 'li');
    expect(items).toHaveLength(rows.length);
    expect(items[0]?.textContent).toContain(rows[0]?.file);
    expect(root.textContent).toContain('Status: UNKNOWN (Not cleared)');
  });

  it('closes on Escape, removes listeners, restores focus, reports once', () => {
    const { doc, host, opener, onClose, root } = setup();
    expect(doc.count()).toBeGreaterThan(0);
    doc.dispatch('keydown', { key: 'Escape' });
    expect(host.kids).not.toContain(root);
    expect(doc.count()).toBe(0);
    expect(root.all().every((e) => e.count() === 0)).toBe(true);
    expect(doc.activeElement).toBe(opener);
    doc.dispatch('keydown', { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows the kind intro and still flags every uncleared row', () => {
    const { root } = setup();
    expect(root.textContent).toContain(
      'Who made each picture, sound and font. A few say "Not cleared": we are still checking those.',
    );
    const uncleared = root.all().filter((e) => e.tag === 'li' && e.textContent.includes('UNKNOWN'));
    expect(uncleared.length).toBeGreaterThan(0);
    for (const li of uncleared) expect(li.textContent).toContain('(Not cleared)');
  });

  it('stops propagation of Escape and Tab so scene keys do not fire', () => {
    const { doc } = setup();
    const tab = vi.fn();
    doc.dispatch('keydown', { key: 'Tab', stopPropagation: tab });
    expect(tab).toHaveBeenCalledOnce();
    const esc = vi.fn();
    doc.dispatch('keydown', { key: 'Escape', stopPropagation: esc });
    expect(esc).toHaveBeenCalledOnce();
  });

  it('closes with the button and focuses it first', () => {
    const { doc, host, onClose, root } = setup();
    const button = root.all().find((e) => e.tag === 'button') as FakeEl;
    expect(doc.activeElement).toBe(button);
    button.dispatch('click');
    expect(host.kids).toHaveLength(0);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('returns focus to the opener after a Close-button click', () => {
    const { doc, opener, root } = setup();
    const button = root.all().find((e) => e.tag === 'button') as FakeEl;
    expect(doc.activeElement).toBe(button);
    button.dispatch('click');
    expect(doc.activeElement).toBe(opener);
  });

  it('sizes the Close button with HIT_CSS so it follows --ui-scale', () => {
    const { root } = setup();
    const button = root.all().find((e) => e.tag === 'button') as FakeEl;
    expect(button.style.minHeight).toBe(HIT_CSS);
    expect(button.style.minWidth).toBe(HIT_CSS);
  });
});
