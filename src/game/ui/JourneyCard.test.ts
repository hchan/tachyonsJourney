import { describe, expect, it } from 'vitest';
import type { JourneyRow } from '../../core/journeySummary';
import { JOURNEY_CARD_TEXT, JourneyCard } from './JourneyCard';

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
}
class FakeDoc {
  activeElement: FakeEl | null = null;
  modal = false;
  listeners = new Map<string, Set<Fn>>();
  addEventListener(t: string, f: Fn): void {
    if (!this.listeners.has(t)) this.listeners.set(t, new Set());
    this.listeners.get(t)?.add(f);
  }
  removeEventListener(t: string, f: Fn): void {
    this.listeners.get(t)?.delete(f);
  }
  querySelector(): unknown {
    return this.modal ? {} : null;
  }
  press(key: string): void {
    for (const f of [...(this.listeners.get('keydown') ?? [])]) f({ key, preventDefault() {} });
  }
  createElement(tag: string): FakeEl {
    return new FakeEl(tag, this);
  }
}

const rows: JourneyRow[] = [
  { chapterId: 'a', number: 1, title: 'Alpha', calendar: '1 January' },
  { chapterId: 'b', number: 2, title: 'Beta', calendar: null },
];

function setup(onClose: () => void = () => undefined) {
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  const card = new JourneyCard(host as unknown as HTMLElement, rows, onClose);
  return { doc, host, card, root: host.kids[0]! };
}

describe('JourneyCard', () => {
  it('has a labelled heading and one list item per row', () => {
    const { root } = setup();
    const h = root.all().find((e) => e.tag === 'h2')!;
    expect(h.textContent).toBe('Your journey through the cosmic calendar');
    expect(h.textContent).toBe(JOURNEY_CARD_TEXT.heading);
    expect(root.attrs['aria-labelledby']).toBe(h.id);
    const items = root.all().filter((e) => e.tag === 'li');
    expect(items.map((i) => i.textContent)).toEqual(['1 January: Alpha', 'Beta']);
  });

  it('does not take focus on construction, only when asked', () => {
    const { doc, card, root } = setup();
    const b = root.all().find((e) => e.tag === 'button')!;
    expect(doc.activeElement).toBeNull();
    card.focus();
    expect(doc.activeElement).toBe(b);
  });

  it('closes from the Close journey button, and only once', () => {
    let closed = 0;
    const { root } = setup(() => closed++);
    const b = root.all().find((e) => e.tag === 'button')!;
    expect(b.textContent).toBe('Close journey');
    expect(b.textContent).toBe(JOURNEY_CARD_TEXT.close);
    b.click();
    b.click();
    expect(closed).toBe(1);
  });

  it('closes on Escape wherever focus is, ignores it under another modal, and stops after destroy', () => {
    let closed = 0;
    const { doc, card } = setup(() => closed++);
    doc.activeElement = null; // focus on body, not the card
    doc.modal = true;
    doc.press('Escape');
    expect(closed).toBe(0);
    doc.modal = false;
    doc.press('a');
    expect(closed).toBe(0);
    doc.press('Escape');
    expect(closed).toBe(1);
    const second = setup(() => closed++);
    second.card.destroy();
    second.doc.press('Escape');
    expect(closed).toBe(1);
    expect(second.doc.listeners.get('keydown')?.size ?? 0).toBe(0);
    card.destroy();
  });

  it('leaves no nodes or listeners after destroy, which is safe twice', () => {
    const { doc, host, card, root } = setup();
    const b = root.all().find((e) => e.tag === 'button')!;
    card.destroy();
    card.destroy();
    expect(host.kids).toHaveLength(0);
    expect(b.listeners.get('click')?.size ?? 0).toBe(0);
    expect(root.listeners.get('keydown')?.size ?? 0).toBe(0);
    expect(doc.listeners.get('keydown')?.size ?? 0).toBe(0);
  });
});
