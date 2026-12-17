import { describe, expect, it } from 'vitest';
import { ENDINGS } from '../../story/endings';
import { ENDING_IDS } from '../../story/types';
import { ENDINGS_FOUND_TEXT, EndingsFoundList } from './EndingsFoundList';

// Minimal fake DOM: vitest runs in node here and jsdom is not a dependency.
type Fn = (e: unknown) => void;

class FakeEl {
  attrs: Record<string, string> = {};
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  kids: FakeEl[] = [];
  parent: FakeEl | null = null;
  listeners = new Map<string, Set<Fn>>();
  className = '';
  id = '';
  type = '';
  textContent = '';
  constructor(
    public tag: string,
    public ownerDocument: FakeDoc,
  ) {}
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  append(...n: FakeEl[]): void {
    for (const k of n) this.appendChild(k);
  }
  appendChild(c: FakeEl): FakeEl {
    c.parent = this;
    this.kids.push(c);
    return c;
  }
  remove(): void {
    if (this.parent) this.parent.kids = this.parent.kids.filter((k) => k !== this);
    this.parent = null;
  }
  addEventListener(t: string, f: Fn): void {
    if (!this.listeners.has(t)) this.listeners.set(t, new Set());
    this.listeners.get(t)?.add(f);
  }
  removeEventListener(t: string, f: Fn): void {
    this.listeners.get(t)?.delete(f);
  }
  click(): void {
    for (const f of [...(this.listeners.get('click') ?? [])]) f({});
  }
  focus(): void {
    this.ownerDocument.activeElement = this;
  }
  all(): FakeEl[] {
    return [this, ...this.kids.flatMap((k) => k.all())];
  }
  listenerCount(): number {
    return this.all().reduce(
      (n, e) => n + [...e.listeners.values()].reduce((m, s) => m + s.size, 0),
      0,
    );
  }
}
class FakeDoc {
  activeElement: FakeEl | null = null;
  createElement(tag: string): FakeEl {
    return new FakeEl(tag, this);
  }
}

function setup(found: Parameters<typeof EndingsFoundList.prototype.setFound>[0]) {
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  const list = new EndingsFoundList(host as unknown as HTMLElement, found);
  const root = host.kids[0] as FakeEl;
  const items = root.all().filter((e) => e.tag === 'li');
  return { host, list, root, items };
}

describe('EndingsFoundList', () => {
  it('lists all five endings; unfound ones say Not found yet', () => {
    const { items, root } = setup(['big-freeze']);
    expect(items).toHaveLength(ENDING_IDS.length);
    const texts = items.map((i) => i.textContent);
    expect(texts.filter((t) => t === ENDINGS_FOUND_TEXT.notFound)).toHaveLength(4);
    expect(texts).toContain(ENDINGS['big-freeze'].title);
    expect(texts).not.toContain(ENDINGS['big-rip'].title);
    expect(root.attrs.role).toBe('region');
    expect(root.all().some((e) => e.textContent === '1 of 5 endings found')).toBe(true);
  });

  it('counts a duplicate once and ignores an unknown id', () => {
    const { root } = setup(['big-rip', 'big-rip', 'x' as never]);
    expect(root.all().some((e) => e.textContent === '1 of 5 endings found')).toBe(true);
  });

  it('shows nothing found for an empty list and everything for a full one', () => {
    expect(setup([]).items.every((i) => i.textContent === 'Not found yet')).toBe(true);
    expect(setup([...ENDING_IDS]).items.map((i) => i.textContent)).toEqual(
      ENDING_IDS.map((id) => ENDINGS[id].title),
    );
  });

  it('gives two lists on one page different title ids', () => {
    const doc = new FakeDoc();
    const host = doc.createElement('div');
    const a = new EndingsFoundList(host as unknown as HTMLElement, []);
    const b = new EndingsFoundList(host as unknown as HTMLElement, []);
    const ra = a.element as unknown as FakeEl;
    const rb = b.element as unknown as FakeEl;
    expect(ra.attrs['aria-labelledby']).not.toBe(rb.attrs['aria-labelledby']);
    for (const r of [ra, rb])
      expect(r.all().find((e) => e.id === r.attrs['aria-labelledby'])?.textContent).toBe(
        ENDINGS_FOUND_TEXT.title,
      );
  });

  it('updates with setFound', () => {
    const { items, list } = setup([]);
    list.setFound(['no-end']);
    expect(items.some((i) => i.textContent === ENDINGS['no-end'].title)).toBe(true);
  });

  it('announces the found count politely through a status paragraph', () => {
    const { root } = setup(['big-freeze']);
    const summary = root.all().find((e) => e.tag === 'p') as FakeEl;
    expect(summary.attrs.role).toBe('status');
    expect(summary.attrs['aria-live']).toBe('polite');
  });

  it('removes its nodes on destroy', () => {
    const { host, list } = setup([]);
    list.destroy();
    expect(host.kids).toHaveLength(0);
  });
});
