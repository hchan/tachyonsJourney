import type { FactCard, FactTag } from '../../story/types';
import { termSpans } from '../../core/termSpans';
import type { GlossaryEntry } from '../../story/glossary';
import { uiFont } from '../../core/uiScale';
import { bodyFontStack, displayFontStack } from './fonts';

const TAG_LABELS: Record<FactTag, string> = {
  established: 'Established',
  'best-idea': 'Best idea',
  'what-if': 'What if',
};

const TAG_HINTS: Record<FactTag, string> = {
  established: 'Scientists have tested this many times.',
  'best-idea': 'The best explanation we have so far.',
  'what-if': 'A fun what-if question, not a known fact.',
};

/** Visible tier label for a fact tag (content-science rule). */
export function tagLabel(tag: FactTag): string {
  return TAG_LABELS[tag];
}

/** One short kid-friendly sentence explaining the tier. */
export function tagHint(tag: FactTag): string {
  return TAG_HINTS[tag];
}

let nextId = 0;

/** DOM card showing a fact's title, body and its visible tier label. */
export class FactCardView {
  readonly element: HTMLElement;

  constructor(parent: HTMLElement, card: FactCard, glossary?: readonly GlossaryEntry[]) {
    const doc = parent.ownerDocument;
    const el = doc.createElement('article');
    el.className = `fact-card fact-card--${card.tag}`;
    el.id = `fact-card-${++nextId}`;
    el.dataset.factId = card.id;
    el.setAttribute('aria-label', `${tagLabel(card.tag)}: ${card.title}`);
    el.style.fontFamily = bodyFontStack();
    el.style.pointerEvents = 'auto';

    const label = doc.createElement('p');
    label.className = 'fact-card__tag';
    label.textContent = tagLabel(card.tag);

    // Visible, not a title tooltip: touch, keyboard and screen-reader users get it too.
    const hint = doc.createElement('p');
    hint.className = 'fact-card__hint';
    hint.textContent = tagHint(card.tag);
    hint.style.fontFamily = bodyFontStack();
    hint.style.fontSize = uiFont(1.0625);

    const title = doc.createElement('h2');
    title.className = 'fact-card__title';
    title.textContent = card.title;
    title.style.fontFamily = displayFontStack();

    const body = doc.createElement('p');
    body.className = 'fact-card__body';
    body.textContent = card.body;

    el.append(label, hint, title, body);

    parent.append(el);
    this.element = el;
    // The Word book data is lazy-loaded so it stays out of the entry chunk.
    this.wordsReady = (
      glossary ? Promise.resolve(glossary) : import('../../story/glossary').then((m) => m.GLOSSARY)
    ).then((g) => {
      if (!this.destroyed) this.addWords(doc, card, g);
    });
  }

  /** Resolves once the "Words on this card" list has been added (or skipped). */
  readonly wordsReady: Promise<void>;
  private destroyed = false;

  private addWords(doc: Document, card: FactCard, glossary: readonly GlossaryEntry[]): void {
    const found = termSpans(
      `${card.title} ${card.body}`,
      glossary.map((g) => g.term),
    );
    if (found.length === 0) return;
    const words = doc.createElement('section');
    words.className = 'fact-card__words';
    const heading = doc.createElement('h3');
    heading.className = 'fact-card__words-title';
    heading.textContent = 'Words on this card';
    const list = doc.createElement('ul');
    list.className = 'fact-card__words-list';
    for (const f of found) {
      const g = glossary.find((x) => x.term === f.term);
      if (!g) continue;
      const li = doc.createElement('li');
      li.textContent = `${g.term}: ${g.meaning}`;
      list.append(li);
    }
    words.append(heading, list);
    this.element.append(words);
  }

  destroy(): void {
    this.destroyed = true;
    this.element.remove();
  }
}
