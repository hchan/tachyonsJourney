import { describe, expect, it } from 'vitest';
import { HIT_CSS } from '../../core/uiScale';
import { epilogueCards } from '../../story/epilogueCards';
import { EPILOGUE_CARDS_TEXT, EpilogueCards } from './EpilogueCards';
import { tagLabel } from './FactCardView';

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

function setup(found: Parameters<typeof epilogueCards>[1] = ['big-freeze']) {
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  const cards = epilogueCards('big-freeze', found);
  const panel = new EpilogueCards(host as unknown as HTMLElement, cards);
  const root = host.kids[0] as FakeEl;
  return { host, panel, root, cards };
}

describe('EpilogueCards', () => {
  it('is one collapsed native details with a keyboard-reachable summary', () => {
    const { root } = setup();
    expect(root.tag).toBe('details');
    expect('open' in root.attrs).toBe(false);
    const summary = root.kids[0] as FakeEl;
    expect(summary.tag).toBe('summary');
    expect(summary.textContent).toBe(EPILOGUE_CARDS_TEXT.heading);
    expect(summary.textContent).toBe('Other ways the universe might end');
    // Native summary opens on Enter; it must not be taken out of the tab order.
    expect(summary.attrs.tabindex).toBeUndefined();
  });

  it('sizes the summary to the 44px hit target', () => {
    const { root } = setup();
    const summary = root.kids[0] as FakeEl;
    expect(summary.style.minHeight).toBe(HIT_CSS);
  });

  it('shows 4 cards, each with a tag label and a note', () => {
    const { root, cards } = setup();
    const items = root.all().filter((e) => e.tag === 'li');
    expect(items).toHaveLength(4);
    const texts = items.map((i) =>
      i
        .all()
        .map((e) => e.textContent)
        .join('|'),
    );
    cards.forEach((c, i) => {
      expect(texts[i]).toContain(c.title);
      expect(texts[i]).toContain(tagLabel(c.tag));
      expect(texts[i]).toContain(c.note);
    });
  });

  it('says Found or Not found yet', () => {
    const { root, cards } = setup(['big-rip']);
    const all = root.all().map((e) => e.textContent);
    expect(all.filter((t) => t === EPILOGUE_CARDS_TEXT.found)).toHaveLength(
      cards.filter((c) => c.found).length,
    );
    expect(all).toContain(EPILOGUE_CARDS_TEXT.notFound);
  });

  it('names the panel and labels each ending in a real list', () => {
    const { root, cards } = setup(['big-rip']);
    expect(root.attrs['aria-label']).toBe(EPILOGUE_CARDS_TEXT.heading);
    const list = root.kids.find((k) => k.tag === 'ul') as FakeEl;
    expect(list.attrs.role).toBe('list');
    const items = list.kids;
    expect(items).toHaveLength(cards.length);
    cards.forEach((c, i) => {
      const state = (
        c.found ? EPILOGUE_CARDS_TEXT.found : EPILOGUE_CARDS_TEXT.notFound
      ).toLowerCase();
      expect(items[i]?.attrs['aria-label']).toBe(
        `${c.title}, ${tagLabel(c.tag).toLowerCase()}, ${state}`,
      );
    });
  });

  it('keeps each note reachable through aria-describedby', () => {
    const { root, cards } = setup(['big-rip']);
    const all = root.all();
    const items = all.filter((e) => e.tag === 'li');
    cards.forEach((c, i) => {
      const id = items[i]?.attrs['aria-describedby'];
      expect(id).toBeTruthy();
      const target = all.filter((e) => e.id === id);
      expect(target).toHaveLength(1);
      expect(target[0]?.textContent).toBe(c.note);
      expect(target[0]?.attrs['aria-hidden']).toBeUndefined();
    });
  });

  it('hides every span in a card from screen readers', () => {
    const { root, cards } = setup(['big-rip']);
    const spans = root.all().filter((e) => e.tag === 'span');
    expect(spans).toHaveLength(cards.length * 2);
    for (const s of spans) expect(s.attrs['aria-hidden']).toBe('true');
  });

  it('leaves nothing after destroy', () => {
    const { host, panel, root } = setup();
    panel.destroy();
    expect(host.kids).toHaveLength(0);
    expect(root.listenerCount()).toBe(0);
  });
});
