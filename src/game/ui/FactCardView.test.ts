import { describe, expect, it } from 'vitest';
import { FACT_CARD_CSS, FactCardView, tagHint } from './FactCardView';
import type { FactCard } from '../../story/types';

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
  title = '';
  constructor(
    public tag: string,
    public ownerDocument: FakeDoc,
  ) {}
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  hasAttribute(k: string): boolean {
    return k in this.attrs || (k === 'title' && this.title !== '');
  }
  append(...n: FakeEl[]): void {
    for (const k of n) {
      k.parent = this;
      this.kids.push(k);
    }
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

const card: FactCard = { id: 'f1', title: 'T', body: 'B', tag: 'best-idea' };

function mount(c: FactCard = card): { parent: FakeEl; view: FactCardView; el: FakeEl } {
  const parent = new FakeDoc().createElement('div');
  const view = new FactCardView(parent as unknown as HTMLElement, c);
  return { parent, view, el: view.element as unknown as FakeEl };
}

describe('FactCardView hint', () => {
  it('shows the tier hint as visible text and sets no title tooltip', () => {
    const { el } = mount();
    const hint = el.all().find((n) => n.className === 'fact-card__hint');
    expect(hint?.textContent).toBe(tagHint('best-idea'));
    for (const n of el.all()) {
      expect(n.title).toBe('');
      expect(n.hasAttribute('title')).toBe(false);
    }
  });

  it('words the what-if hint kindly', () => {
    expect(tagHint('what-if')).toBe('A fun what-if question, not a known fact.');
  });

  it('gives each card a stable unique id and removes it on destroy', () => {
    const one = mount();
    const two = mount();
    expect(one.el.id).not.toBe('');
    expect(one.el.id).not.toBe(two.el.id);
    one.view.destroy();
    expect(one.parent.kids).toHaveLength(0);
  });
});

describe('FactCardView words', () => {
  it('lists a Word book term the card mentions, with its meaning', async () => {
    const { el, view } = mount({
      id: 'f2',
      title: 'Far',
      body: 'A light-year is far.',
      tag: 'established',
    });
    await view.wordsReady;
    const items = el.all().filter((n) => n.tag === 'li');
    const lightYear = items.find((n) => n.kids[0]?.textContent === 'Light-year:');
    expect(lightYear?.kids[0]?.tag).toBe('strong');
    expect(lightYear?.kids.map((n) => n.textContent).join('')).toBe(
      'Light-year: A distance, not a time: how far light travels in one year. That is about 9.5 trillion km.',
    );
    expect(el.all().some((n) => n.textContent === 'Words on this card')).toBe(true);
  });

  it('shows no list when the card has no terms', async () => {
    const { el, view } = mount();
    await view.wordsReady;
    expect(el.all().some((n) => n.className === 'fact-card__words')).toBe(false);
  });

  it('adds nothing and does not throw when destroyed before the glossary loads', async () => {
    const termCard: FactCard = {
      id: 'f3',
      title: 'Far',
      body: 'A light-year is far.',
      tag: 'established',
    };
    const late = mount(termCard);
    const control = mount(termCard);
    late.view.destroy();
    await expect(late.view.wordsReady).resolves.toBeUndefined();
    await control.view.wordsReady;
    expect(control.el.all().some((n) => n.textContent === 'Words on this card')).toBe(true);
    expect(late.el.all().some((n) => n.textContent === 'Words on this card')).toBe(false);
    expect(late.el.all().some((n) => n.tag === 'li')).toBe(false);
  });
});

describe('FactCardView font', () => {
  it('sets the title font through displayFontCss so the Plain toggle applies live', () => {
    const { el } = mount();
    const title = el.all().find((n) => n.className === 'fact-card__title');
    expect(title?.style.fontFamily).toMatch(/^var\(--tj-display-font/);
  });
});

describe('FactCardView look', () => {
  it('keeps the reading order: tag, hint, title, body, then the words', async () => {
    const { el, view } = mount({ id: 'f4', title: 'Far', body: 'A light-year is far.', tag: 'established' });
    await view.wordsReady;
    const order = el.all().map((n) => n.className);
    const at = (name: string): number => order.indexOf(`fact-card__${name}`);
    const found = ['main', 'tag', 'hint', 'title', 'body', 'words'].map(at);
    expect(found).not.toContain(-1);
    expect(found).toEqual([...found].sort((a, b) => a - b));
  });

  it('carries its own style and a still star sky that screen readers skip', () => {
    const { el } = mount();
    expect(el.kids.find((n) => n.tag === 'style')?.textContent).toBe(FACT_CARD_CSS);
    const sky = el.kids.find((n) => n.className === 'fact-card__sky');
    expect(sky?.attrs['aria-hidden']).toBe('true');
    expect(sky?.textContent).toBe('');
    expect(sky?.style.backgroundImage?.match(/radial-gradient\(/g)).toHaveLength(90);
  });

  it('is left-aligned, shows the sky only on the facts screen and is plain in high contrast', () => {
    const rule = (selector: string): string =>
      FACT_CARD_CSS.split('\n').find((line) => line.startsWith(`${selector} {`)) ?? '';
    expect(rule('.fact-card')).toContain('text-align: left;');
    expect(rule('.fact-card__sky')).toContain('display: none;');
    expect(rule('section[aria-label="Fact card"] .fact-card__sky')).toContain('display: block;');
    const hc = 'html[data-high-contrast="true"]';
    expect(rule(`${hc} .fact-card, ${hc} .fact-card__words`)).toContain(
      'background: #000000; color: #ffffff; border-color: #ffffff;',
    );
  });
});
