import { describe, expect, it, vi } from 'vitest';
import { ChapterRecapCard } from './ChapterRecapCard';
import { FACT_CARD_CSS } from './FactCardView';
import type { ChapterRecap } from '../../core/chapterRecap';

// Minimal fake DOM: vitest runs in node here and jsdom is not a dependency.
class FakeEl {
  attrs: Record<string, string> = {};
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  kids: FakeEl[] = [];
  parent: FakeEl | null = null;
  className = '';
  id = '';
  textContent = '';
  constructor(
    public tag: string,
    public ownerDocument: FakeDoc,
  ) {}
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  append(...n: FakeEl[]): void {
    for (const k of n) {
      k.parent = this;
      this.kids.push(k);
    }
  }
  before(n: FakeEl): void {
    const i = this.parent!.kids.indexOf(this);
    n.parent = this.parent;
    this.parent!.kids.splice(i, 0, n);
  }
  remove(): void {
    if (this.parent) this.parent.kids = this.parent.kids.filter((k) => k !== this);
    this.parent = null;
  }
  all(): FakeEl[] {
    return [this, ...this.kids.flatMap((k) => k.all())];
  }
}
class FakeDoc {
  createElement(tag: string): FakeEl {
    return new FakeEl(tag, this);
  }
}

const recap: ChapterRecap = {
  heading: 'What did we learn?',
  chapterId: 'ch01-she-said-yes',
  chapterTitle: 'Ch',
  items: [
    { factId: 'a', title: 'Alpha', tag: 'established' },
    { factId: 'b', title: 'Beta', tag: 'best-idea' },
    { factId: 'c', title: 'Gamma', tag: 'what-if' },
  ],
};

function mount(r: ChapterRecap = recap): { parent: FakeEl; card: ChapterRecapCard; el: FakeEl } {
  const parent = new FakeDoc().createElement('div');
  const card = new ChapterRecapCard(parent as unknown as HTMLElement, r);
  return { parent, card, el: card.element as unknown as FakeEl };
}

const HC = 'html[data-high-contrast="true"]';

/** Declarations of the first rule whose selector list includes `selector`. */
function rule(css: string, selector: string): Record<string, string> {
  for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!selectors!.split(',').some((s) => s.trim() === selector)) continue;
    return Object.fromEntries(
      body!
        .split(';')
        .filter((d) => d.includes(':'))
        .map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()]),
    );
  }
  return {};
}

/** The CSS the card carries inside itself. */
function cardCss(el: FakeEl): string {
  return el.kids.find((k) => k.tag === 'style')?.textContent ?? '';
}

describe('ChapterRecapCard', () => {
  it('has the fact card surface, heading colour and left alignment', () => {
    const css = cardCss(mount().el);
    const recapBox = rule(css, '.chapter-recap');
    const factBox = rule(FACT_CARD_CSS, '.fact-card');
    for (const key of [
      'background',
      'color',
      'border',
      'border-radius',
      'box-shadow',
      'text-align',
      'padding',
    ]) {
      expect(factBox[key], key).toBeTruthy();
      expect(recapBox[key], key).toBe(factBox[key]);
    }
    expect(rule(css, '.chapter-recap__heading')['color']).toBe(
      rule(FACT_CARD_CSS, '.fact-card__title')['color'],
    );
  });

  it('is plain black and white in high contrast', () => {
    const css = cardCss(mount().el);
    expect(rule(css, `${HC} .chapter-recap`)).toEqual({
      background: '#000000',
      color: '#ffffff',
      'border-color': '#ffffff',
      'box-shadow': 'none',
    });
    for (const part of ['heading', 'calendar']) {
      expect(rule(css, `${HC} .chapter-recap__${part}`)).toEqual({ color: '#ffffff' });
    }
  });

  it('is a section named by its h2 heading', () => {
    const { el } = mount();
    expect(el.tag).toBe('section');
    const h2 = el.all().find((n) => n.tag === 'h2');
    expect(h2?.textContent).toBe('What did we learn?');
    expect(el.attrs['aria-labelledby']).toBe(h2?.id);
    expect(h2?.id).not.toBe('');
  });

  it('has one li per item with the tier in words', () => {
    const { el } = mount();
    const lis = el.all().filter((n) => n.tag === 'li');
    expect(lis.map((l) => l.textContent)).toEqual([
      'Alpha (Established)',
      'Beta (Best idea)',
      'Gamma (What if)',
    ]);
    expect(el.all().some((n) => n.tag === 'ul')).toBe(true);
  });

  it('adds the calendar line as DOM text before the list once the import resolves', async () => {
    const { el } = mount();
    expect(el.all().some((n) => n.tag === 'p')).toBe(false);
    await vi.waitFor(() => expect(el.all().some((n) => n.tag === 'p')).toBe(true));
    const p = el.all().find((n) => n.tag === 'p')!;
    expect(p.textContent).toMatch(/^On the cosmic calendar, this was \d+ \w+\.$/);
    expect(el.kids.indexOf(p)).toBeLessThan(el.kids.findIndex((n) => n.tag === 'ul'));
  });

  it('adds no date line when the chapter has no calendar date', async () => {
    const { el } = mount({ ...recap, chapterId: 'no-such-chapter' });
    // A control card with a real chapter proves the lazy import resolved.
    const control = mount();
    await vi.waitFor(() => expect(control.el.all().some((n) => n.tag === 'p')).toBe(true));
    await new Promise((r) => setTimeout(r, 0));
    expect(el.all().some((n) => n.tag === 'p')).toBe(false);
  });

  it('adds nothing and does not throw when destroyed before the import resolves', async () => {
    const destroyed = mount();
    const control = mount();
    destroyed.card.destroy();
    await vi.waitFor(() => expect(control.el.all().some((n) => n.tag === 'p')).toBe(true));
    await new Promise((r) => setTimeout(r, 0));
    expect(destroyed.el.all().some((n) => n.tag === 'p')).toBe(false);
  });

  it('has no buttons', () => {
    const { el } = mount();
    expect(el.all().filter((n) => n.tag === 'button')).toHaveLength(0);
  });

  it('removes itself and can be destroyed twice', () => {
    const { parent, card } = mount();
    card.destroy();
    expect(parent.kids).toHaveLength(0);
    expect(() => card.destroy()).not.toThrow();
  });

  it('sets the heading font through displayFontCss so the Plain toggle applies live', () => {
    const { el } = mount();
    const h2 = el.all().find((n) => n.tag === 'h2');
    expect(h2?.style.fontFamily).toMatch(/^var\(--tj-display-font/);
  });
});
