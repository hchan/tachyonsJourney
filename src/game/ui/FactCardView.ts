import type { FactCard, FactTag } from '../../story/types';
import { READABLE_STACK } from './fonts';

/** Visible labels for the science tiers (.claude/rules/content-science.md). */
export const FACT_TAG_LABELS: Record<FactTag, string> = {
  established: 'Established',
  'best-idea': 'Best idea so far',
  'what-if': 'What if...?',
};

export function factTagLabel(tag: FactTag): string {
  return FACT_TAG_LABELS[tag];
}

/** DOM card: tag label, title, body. Screen readers get it as an article. */
export class FactCardView {
  readonly root: HTMLElement;

  constructor(parent: HTMLElement, fact: FactCard) {
    const doc = parent.ownerDocument;
    this.root = doc.createElement('article');
    this.root.setAttribute('aria-label', fact.title);
    this.root.dataset.tag = fact.tag;
    this.root.style.fontFamily = READABLE_STACK;
    this.root.style.fontSize = '22px';
    const label = doc.createElement('span');
    label.className = 'fact-tag';
    label.textContent = factTagLabel(fact.tag);
    const title = doc.createElement('h3');
    title.textContent = fact.title;
    const body = doc.createElement('p');
    body.textContent = fact.body;
    this.root.append(label, title, body);
    parent.appendChild(this.root);
  }

  destroy(): void {
    this.root.remove();
  }
}
