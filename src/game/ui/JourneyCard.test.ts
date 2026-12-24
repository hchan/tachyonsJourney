import { describe, expect, it } from 'vitest';
import type { JourneyRow } from '../../core/journeySummary';
import { JOURNEY_CARD_TEXT, JourneyCard } from './JourneyCard';
import { mountPauseMenu } from './PauseMenu';

// Minimal fake DOM: vitest runs in node here and jsdom is not a dependency.
// A keydown bubbles from its target through the parents to the document, as in a browser.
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
  hidden = false;
  tabIndex = 0;
  constructor(
    public tag: string,
    public ownerDocument: FakeDoc,
  ) {}
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  removeAttribute(k: string): void {
    delete this.attrs[k];
  }
  contains(n: FakeEl): boolean {
    return this.all().includes(n);
  }
  get isConnected(): boolean {
    return this === this.ownerDocument.body || !!this.parent?.isConnected;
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
  body: FakeEl = new FakeEl('body', this);
  listeners = new Map<string, Set<Fn>>();
  addEventListener(t: string, f: Fn): void {
    if (!this.listeners.has(t)) this.listeners.set(t, new Set());
    this.listeners.get(t)?.add(f);
  }
  removeEventListener(t: string, f: Fn): void {
    this.listeners.get(t)?.delete(f);
  }
  /** Only the modal selector is asked for (modalOpen.ts). */
  querySelector(): unknown {
    return this.body.all().find((e) => e.attrs['aria-modal'] === 'true') ?? null;
  }
  /** One keydown on the focused element (else the body); returns whether it was prevented. */
  press(key: string, repeat = false): boolean {
    const e = {
      key,
      repeat,
      defaultPrevented: false,
      preventDefault() {
        e.defaultPrevented = true;
      },
    };
    // The path is fixed when the event starts, even if a listener removes its element.
    const path: Array<FakeEl | FakeDoc> = [];
    for (let n: FakeEl | null = this.activeElement ?? this.body; n; n = n.parent) path.push(n);
    path.push(this);
    for (const n of path) for (const f of [...(n.listeners.get('keydown') ?? [])]) f(e);
    return e.defaultPrevented;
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
  doc.body.appendChild(host);
  const card = new JourneyCard(host as unknown as HTMLElement, rows, onClose);
  const root = host.kids[0]!;
  return { doc, host, card, root, button: root.all().find((e) => e.tag === 'button')! };
}

/** The ending screen as the game builds it: the pause menu first (at start-up), then the card. */
function setupWithMenu() {
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  doc.body.appendChild(host);
  const calls = { paused: 0, closed: 0 };
  const menu = mountPauseMenu(doc as unknown as Document, host as unknown as HTMLElement, {
    onPause: () => calls.paused++,
    onResume: () => undefined,
    onOpenSettings: () => undefined,
    onOpenFactBook: () => undefined,
    onExitToTitle: () => undefined,
  });
  const slot = doc.createElement('div');
  host.appendChild(slot);
  // As in EndingScene: closing destroys the card.
  const card: JourneyCard = new JourneyCard(slot as unknown as HTMLElement, rows, () => {
    calls.closed++;
    card.destroy();
  });
  const root = slot.kids[0]!;
  const button = root.all().find((e) => e.tag === 'button')!;
  return { doc, menu, card, slot, root, button, calls };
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

  it('closes on Escape from inside the card, and the pause menu stays shut', () => {
    const { doc, menu, card, slot, calls } = setupWithMenu();
    card.focus();
    expect(doc.press('Escape')).toBe(true);
    expect(calls.closed).toBe(1);
    expect(menu.isOpen()).toBe(false);
    expect(calls.paused).toBe(0);
    expect(slot.kids).toHaveLength(0);
    menu.destroy();
  });

  it('leaves the card alone when Escape comes from elsewhere: the pause menu opens', () => {
    const { doc, menu, slot, calls } = setupWithMenu();
    doc.activeElement = null; // focus on the body
    doc.press('Escape');
    expect(menu.isOpen()).toBe(true);
    expect(calls.closed).toBe(0);
    doc.press('Escape'); // shuts the menu again
    expect(menu.isOpen()).toBe(false);
    expect(calls.closed).toBe(0);
    expect(slot.kids).toHaveLength(1);
    menu.destroy();
  });

  it('ignores a held Escape and other keys inside the card', () => {
    const { doc, menu, card, calls } = setupWithMenu();
    card.focus();
    doc.press('Escape', true);
    doc.press('a');
    expect(calls.closed).toBe(0);
    expect(menu.isOpen()).toBe(false);
    menu.destroy();
    card.destroy();
  });

  it('does not close under an open modal, even with focus inside the card', () => {
    let closed = 0;
    const { doc, card } = setup(() => closed++);
    const modal = doc.createElement('div');
    modal.setAttribute('aria-modal', 'true');
    doc.body.appendChild(modal);
    card.focus();
    doc.press('Escape');
    expect(closed).toBe(0);
    modal.remove();
    doc.press('Escape');
    expect(closed).toBe(1);
  });

  it('stops listening for Escape after destroy', () => {
    let closed = 0;
    const { doc, card, root } = setup(() => closed++);
    card.focus();
    card.destroy();
    root.parent = doc.body; // even if the node were still in the page
    expect(doc.press('Escape')).toBe(false);
    expect(closed).toBe(0);
    expect(root.listeners.get('keydown')?.size ?? 0).toBe(0);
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
