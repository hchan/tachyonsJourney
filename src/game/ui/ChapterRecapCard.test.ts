import { describe, expect, it } from 'vitest';
import { ChapterRecapCard } from './ChapterRecapCard';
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
  chapterTitle: 'Ch',
  items: [
    { factId: 'a', title: 'Alpha', tag: 'established' },
    { factId: 'b', title: 'Beta', tag: 'best-idea' },
    { factId: 'c', title: 'Gamma', tag: 'what-if' },
  ],
};

function mount(): { parent: FakeEl; card: ChapterRecapCard; el: FakeEl } {
  const parent = new FakeDoc().createElement('div');
  const card = new ChapterRecapCard(parent as unknown as HTMLElement, recap);
  return { parent, card, el: card.element as unknown as FakeEl };
}

describe('ChapterRecapCard', () => {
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
});
