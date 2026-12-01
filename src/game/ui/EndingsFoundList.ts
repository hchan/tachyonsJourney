import { uiFont } from '../../core/uiScale';
import { ENDINGS } from '../../story/endings';
import { ENDING_IDS } from '../../story/types';
import type { EndingId } from '../../story/types';

/** DOM list of the five endings. Found ones show their title; the rest stay a gentle mystery. */

export const ENDINGS_FOUND_TEXT = {
  title: 'Endings found',
  notFound: 'Not found yet',
} as const;

/** "2 of 5 endings found". */
export function endingsFoundSummary(found: number, total: number): string {
  return `${found} of ${total} endings found`;
}

let nextId = 0;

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
    root.style.fontSize = uiFont(1);
    root.style.pointerEvents = 'auto';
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
    root.append(title, this.summary, list);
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
    const n = [...this.items.keys()].filter((id) => set.has(id)).length;
    this.summary.textContent = endingsFoundSummary(n, this.items.size);
  }

  destroy(): void {
    this.items.clear();
    this.element.remove();
  }
}
