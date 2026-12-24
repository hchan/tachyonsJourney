import type { JourneyRow } from '../../core/journeySummary';
import { HIT_CSS, uiFont } from '../../core/uiScale';
import { otherModalOpen } from './modalOpen';
import { bodyFontStack, displayFontCss } from './fonts';

export const JOURNEY_CARD_TEXT = {
  heading: 'Your journey through the cosmic calendar',
  close: 'Close journey',
} as const;

let nextId = 0;

/** DOM card listing the chapters the player finished with their calendar dates. No motion. */
export class JourneyCard {
  readonly element: HTMLElement;
  private readonly button: HTMLButtonElement;
  private done = false;
  private destroyed = false;

  constructor(
    parent: HTMLElement,
    rows: readonly JourneyRow[],
    private readonly onClose: () => void,
  ) {
    const doc = parent.ownerDocument;
    const id = ++nextId;
    const el = doc.createElement('section');
    el.className = 'journey-card';
    el.setAttribute('role', 'region');
    el.style.fontFamily = bodyFontStack();
    el.style.pointerEvents = 'auto';

    const heading = doc.createElement('h2');
    heading.id = `journey-card-heading-${id}`;
    heading.textContent = JOURNEY_CARD_TEXT.heading;
    heading.style.fontFamily = displayFontCss();
    heading.style.fontSize = uiFont(1.5);
    el.setAttribute('aria-labelledby', heading.id);

    const list = doc.createElement('ol');
    for (const row of rows) {
      const li = doc.createElement('li');
      li.dataset.chapterId = row.chapterId;
      li.textContent = row.calendar ? `${row.calendar}: ${row.title}` : row.title;
      li.style.fontSize = uiFont(1.0625);
      list.append(li);
    }

    const button = doc.createElement('button');
    button.type = 'button';
    button.textContent = JOURNEY_CARD_TEXT.close;
    button.style.minWidth = HIT_CSS;
    button.style.minHeight = HIT_CSS;
    button.addEventListener('click', this.close);
    el.addEventListener('keydown', this.onKey);

    el.append(heading, list, button);
    parent.append(el);
    this.element = el;
    this.button = button;
  }

  /** Moves focus to the Close button. The caller decides when that is polite. */
  focus(): void {
    this.button.focus();
  }

  private readonly close = (): void => {
    if (this.done || this.destroyed) return;
    this.done = true;
    this.onClose();
  };

  /**
   * Escape from inside the card only. On the card, not the document: it runs before PauseMenu's
   * document listener, which skips a prevented key. A held key's repeats are ignored.
   */
  private readonly onKey = (e: Event): void => {
    const { key, repeat } = e as KeyboardEvent;
    if (key !== 'Escape' || repeat) return;
    if (otherModalOpen(this.element.ownerDocument)) return;
    e.preventDefault();
    this.close();
  };

  /** Removes the card and its listeners; safe to call twice. */
  destroy(): void {
    this.destroyed = true;
    this.button.removeEventListener('click', this.close);
    this.element.removeEventListener('keydown', this.onKey);
    this.element.remove();
  }
}
