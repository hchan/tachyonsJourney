import type { FactCard, FactTag } from '../../story/types';
import { bodyFontStack, displayFontStack } from './fonts';

const TAG_LABELS: Record<FactTag, string> = {
  established: 'Established',
  'best-idea': 'Best idea',
  'what-if': 'What if',
};

const TAG_HINTS: Record<FactTag, string> = {
  established: 'Scientists have tested this many times.',
  'best-idea': 'The best explanation we have so far.',
  'what-if': 'An imaginative question, not a known fact.',
};

/** Visible tier label for a fact tag (content-science rule). */
export function tagLabel(tag: FactTag): string {
  return TAG_LABELS[tag];
}

/** One short kid-friendly sentence explaining the tier. */
export function tagHint(tag: FactTag): string {
  return TAG_HINTS[tag];
}

/** DOM card showing a fact's title, body and its visible tier label. */
export class FactCardView {
  readonly element: HTMLElement;

  constructor(parent: HTMLElement, card: FactCard) {
    const doc = parent.ownerDocument;
    const el = doc.createElement('article');
    el.className = `fact-card fact-card--${card.tag}`;
    el.dataset.factId = card.id;
    el.setAttribute('aria-label', `${tagLabel(card.tag)}: ${card.title}`);
    el.style.fontFamily = bodyFontStack();
    el.style.pointerEvents = 'auto';

    const label = doc.createElement('p');
    label.className = 'fact-card__tag';
    label.textContent = tagLabel(card.tag);
    label.title = tagHint(card.tag);

    const title = doc.createElement('h2');
    title.className = 'fact-card__title';
    title.textContent = card.title;
    title.style.fontFamily = displayFontStack();

    const body = doc.createElement('p');
    body.className = 'fact-card__body';
    body.textContent = card.body;

    el.append(label, title, body);
    parent.append(el);
    this.element = el;
  }

  destroy(): void {
    this.element.remove();
  }
}
