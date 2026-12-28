import { HIT_CSS, uiFont } from '../../core/uiScale';
import type { Discovery } from '../../story/discoveries';
import { tagHint, tagLabel } from './FactCardView';
import { nextFocusIndex } from './focusCycle';

/**
 * "How do we know?" dialog. DOM text only and no motion at all (so reduced motion holds):
 * one card per discovery, oldest first.
 */

export const DISCOVERIES_TEXT = {
  title: 'How do we know?',
  intro: 'Clues that scientists found, from oldest to newest.',
  clueHeading: 'The clue',
  learnedHeading: 'What it told us',
  linkedPrefix: 'Linked facts: ',
  noLinks: 'No linked facts yet.',
  none: 'No discoveries to show yet.',
  close: 'Close',
} as const;

/** Plain entry this panel defines itself; callers map their data onto it. */
export type DiscoveryEntry = Pick<Discovery, 'id' | 'year' | 'who' | 'clue' | 'learned' | 'tag'> & {
  /** Readable names of the linked facts. */
  readonly linkedFacts: readonly string[];
};

export interface DiscoveriesPanelOptions {
  entries: readonly DiscoveryEntry[];
  onClose(): void;
}

export interface DiscoveriesPanelHandle {
  root: HTMLElement;
  close(): void;
}

type Focusable = HTMLElement & { focus(): void };

let counter = 0;

export function linkedText(facts: readonly string[]): string {
  return facts.length === 0
    ? DISCOVERIES_TEXT.noLinks
    : `${DISCOVERIES_TEXT.linkedPrefix}${facts.join(', ')}`;
}

export function openDiscoveriesPanel(
  doc: Document,
  host: HTMLElement,
  opts: DiscoveriesPanelOptions,
): DiscoveriesPanelHandle {
  const uid = ++counter;
  const entries = [...opts.entries].sort((a, b) => a.year - b.year);
  const previous = doc.activeElement as Focusable | null;
  let closed = false;
  const cleanups: Array<() => void> = [];
  const listen = (
    target: {
      addEventListener: (t: string, f: never) => void;
      removeEventListener: (t: string, f: never) => void;
    },
    type: string,
    fn: (e: never) => void,
  ): void => {
    target.addEventListener(type, fn as never);
    cleanups.push(() => target.removeEventListener(type, fn as never));
  };

  const root = doc.createElement('div');
  const titleId = `discoveries-title-${uid}`;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', titleId);
  root.style.padding = '1rem';
  root.style.fontSize = uiFont(1);

  const title = doc.createElement('h2');
  title.setAttribute('id', titleId);
  title.textContent = DISCOVERIES_TEXT.title;
  title.style.fontSize = uiFont(1.6);
  root.appendChild(title);

  // Focus lands on the content, not on a button.
  const content = doc.createElement('div');
  content.setAttribute('tabindex', '-1');
  content.style.maxHeight = '55vh';
  content.style.overflowY = 'auto';
  const intro = doc.createElement('p');
  intro.textContent = DISCOVERIES_TEXT.intro;
  content.appendChild(intro);

  if (entries.length === 0) {
    const none = doc.createElement('p');
    none.textContent = DISCOVERIES_TEXT.none;
    content.appendChild(none);
  }
  const list = doc.createElement('ul');
  entries.forEach((d, i) => {
    const li = doc.createElement('li');
    const headId = `discoveries-card-${uid}-${i}`;
    const card = doc.createElement('article');
    card.setAttribute('aria-labelledby', headId);
    const h = doc.createElement('h3');
    h.setAttribute('id', headId);
    h.textContent = `${d.year}: ${d.who}`;
    const tag = doc.createElement('p');
    // The tier is words, never colour only.
    tag.textContent = `${tagLabel(d.tag)}. ${tagHint(d.tag)}`;
    const clueH = doc.createElement('h4');
    clueH.textContent = DISCOVERIES_TEXT.clueHeading;
    const clue = doc.createElement('p');
    clue.textContent = d.clue;
    const learnedH = doc.createElement('h4');
    learnedH.textContent = DISCOVERIES_TEXT.learnedHeading;
    const learned = doc.createElement('p');
    learned.textContent = d.learned;
    const links = doc.createElement('p');
    links.textContent = linkedText(d.linkedFacts);
    for (const el of [h, tag, clueH, clue, learnedH, learned, links]) card.appendChild(el);
    li.appendChild(card);
    list.appendChild(li);
  });
  content.appendChild(list);
  root.appendChild(content);

  const button = doc.createElement('button');
  button.type = 'button';
  button.textContent = DISCOVERIES_TEXT.close;
  button.style.minHeight = HIT_CSS;
  button.style.minWidth = HIT_CSS;
  button.style.fontSize = uiFont(1.2);
  root.appendChild(button);

  // Takes the panel off the page without telling anyone.
  const remove = (): void => {
    for (const c of cleanups) c();
    cleanups.length = 0;
    root.remove();
  };

  const close = (): void => {
    if (closed) return;
    closed = true;
    remove();
    opts.onClose();
    if (previous?.isConnected) previous.focus?.();
  };

  listen(button, 'click', close);
  listen(doc, 'keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      // Trap: cycle between the content and Close.
      e.stopPropagation();
      e.preventDefault();
      const order = [content, button] as Focusable[];
      const active = doc.activeElement as Focusable | null;
      // Focus outside the panel enters at Close, not the content.
      const next = active !== null && order.includes(active) ? nextFocusIndex(order, active, e.shiftKey) : 1;
      order[next]?.focus();
    }
  });

  // A throw here leaves the caller no handle to close with, so the panel goes before the error does.
  try {
    host.appendChild(root);
    content.focus();
  } catch (error) {
    remove();
    throw error;
  }
  return { root, close };
}
