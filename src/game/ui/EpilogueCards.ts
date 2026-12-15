import { HIT_CSS, uiFont } from '../../core/uiScale';
import type { EpilogueCard } from '../../story/epilogueCards';
import { tagLabel } from './FactCardView';

/** Collapsed DOM panel of the other endings. All text is DOM text; nothing animates. */

export const EPILOGUE_CARDS_TEXT = {
  heading: 'Other ways the universe might end',
  found: 'Found',
  notFound: 'Not found yet',
} as const;

let panelSeq = 0;

export class EpilogueCards {
  readonly element: HTMLElement;

  constructor(parent: HTMLElement, cards: readonly EpilogueCard[]) {
    const doc = parent.ownerDocument;
    const root = doc.createElement('details');
    root.style.fontSize = uiFont(1);
    root.style.pointerEvents = 'auto';
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', EPILOGUE_CARDS_TEXT.heading);
    const summary = doc.createElement('summary');
    summary.style.minHeight = HIT_CSS;
    summary.textContent = EPILOGUE_CARDS_TEXT.heading;
    const panelId = `epilogue-cards-${panelSeq++}`;
    const list = doc.createElement('ul');
    list.setAttribute('role', 'list');
    for (const [i, card] of cards.entries()) {
      const li = doc.createElement('li');
      li.dataset.found = String(card.found);
      const stateText = card.found ? EPILOGUE_CARDS_TEXT.found : EPILOGUE_CARDS_TEXT.notFound;
      li.setAttribute(
        'aria-label',
        `${card.title}, ${tagLabel(card.tag).toLowerCase()}, ${stateText.toLowerCase()}`,
      );
      const title = doc.createElement('h3');
      title.textContent = card.title;
      const tag = doc.createElement('span');
      tag.textContent = tagLabel(card.tag);
      tag.setAttribute('aria-hidden', 'true');
      const note = doc.createElement('p');
      note.textContent = card.note;
      note.id = `${panelId}-note-${i}`;
      li.setAttribute('aria-describedby', note.id);
      const state = doc.createElement('span');
      state.textContent = stateText;
      state.setAttribute('aria-hidden', 'true');
      li.append(title, tag, note, state);
      list.appendChild(li);
    }
    root.append(summary, list);
    parent.appendChild(root);
    this.element = root;
  }

  destroy(): void {
    this.element.remove();
  }
}
