import { foundSummary } from '../../core/endingPath';
import { uiFont } from '../../core/uiScale';
import { ENDINGS } from '../../story/endings';
import { ENDING_IDS } from '../../story/types';
import type { EndingId } from '../../story/types';

/** DOM list of the five endings. Found ones show their title; the rest stay a gentle mystery. */

export const ENDINGS_FOUND_TEXT = {
  title: 'Endings found',
  notFound: 'Not found yet',
} as const;

let nextId = 0;

const HC = 'html[data-high-contrast="true"]';

/**
 * A small, quiet strip (T-1966). A found ending has a solid edge and a star, one not found a dashed
 * edge, so colour is not the only sign. An empty list marker keeps the list a list to VoiceOver,
 * which `none` would not.
 */
export const ENDINGS_FOUND_CSS = `
.endings-found { margin: 1.25em auto 0; padding: 0.7em 0 0; text-align: center; line-height: 1.4; border-top: 1px solid rgba(127, 156, 240, 0.45); color: #c3cae3; }
.endings-found h2 { display: inline; margin: 0 0.8em 0 0; font-size: 1em; color: #e8eefc; }
.endings-found p { display: inline; margin: 0; }
.endings-found ul { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.4em; margin: 0.6em 0 0; padding: 0; list-style-type: ""; }
.endings-found li { padding: 0.1em 0.8em; border: 2px dashed #6b77a3; border-radius: 999px; }
.endings-found li[data-found="true"] { border: 2px solid #ffe9a8; background: #4a4128; color: #ffe9a8; font-weight: bold; }
.endings-found li[data-found="true"]::before { content: "\\2605" / ""; margin-right: 0.4em; }
${HC} .endings-found, ${HC} .endings-found h2, ${HC} .endings-found li { border-color: #ffffff; color: #ffffff; }
${HC} .endings-found li { background: #000000; }
`;

export class EndingsFoundList {
  readonly element: HTMLElement;
  private readonly summary: HTMLElement;
  private readonly items = new Map<EndingId, HTMLElement>();

  constructor(parent: HTMLElement, found: readonly EndingId[]) {
    const doc = parent.ownerDocument;
    const titleId = `endings-found-title-${++nextId}`;
    const root = doc.createElement('section');
    root.setAttribute('role', 'region');
    root.setAttribute('aria-labelledby', titleId);
    root.className = 'endings-found';
    root.style.fontSize = uiFont(0.9);
    root.style.pointerEvents = 'auto';
    const style = doc.createElement('style');
    style.textContent = ENDINGS_FOUND_CSS;
    const title = doc.createElement('h2');
    title.id = titleId;
    title.textContent = ENDINGS_FOUND_TEXT.title;
    this.summary = doc.createElement('p');
    this.summary.setAttribute('role', 'status');
    this.summary.setAttribute('aria-live', 'polite');
    const list = doc.createElement('ul');
    for (const id of ENDING_IDS) {
      const li = doc.createElement('li');
      this.items.set(id, li);
      list.appendChild(li);
    }
    root.append(style, title, this.summary, list);
    parent.appendChild(root);
    this.element = root;
    this.setFound(found);
  }

  setFound(found: readonly EndingId[]): void {
    const set = new Set(found);
    for (const [id, li] of this.items) {
      const has = set.has(id);
      li.textContent = has ? ENDINGS[id].title : ENDINGS_FOUND_TEXT.notFound;
      li.dataset.found = String(has);
    }
    this.summary.textContent = `${foundSummary(found)} endings found`;
  }

  destroy(): void {
    this.items.clear();
    this.element.remove();
  }
}
