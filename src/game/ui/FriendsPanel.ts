import { HIT_CSS, uiFont } from '../../core/uiScale';
import type { FriendMet } from '../../core/friends';
import { speakerName } from './speakers';
import { nextFocusIndex } from './focusCycle';

/**
 * Friends you have met (T-0917). DOM only and no motion. One row per cast member from the
 * chapters you finished: the name, and a one-line note of where you first met them (from the
 * chapter data; no separate descriptions exist, so the name stands alone if that is missing).
 */

/** A friend; the chapter fields may be missing, and then only the name shows. */
export type FriendsPanelEntry = Pick<FriendMet, 'id'> & Partial<FriendMet>;

export const FRIENDS_PANEL_TEXT = {
  title: 'Friends you have met',
  intro: 'Everyone you have met on the journey so far.',
  empty: 'No friends yet. Finish a chapter to meet someone.',
  close: 'Close',
} as const;

/** "First met in Chapter 3: A planet called Earth"; empty when the chapter is not known. */
export function metText(e: FriendsPanelEntry): string {
  if (e.chapterNumber === undefined || !e.chapterTitle) return '';
  return `First met in Chapter ${e.chapterNumber}: ${e.chapterTitle}`;
}

export interface FriendsPanelOptions {
  entries: readonly FriendsPanelEntry[];
  onClose(): void;
}

export interface FriendsPanelHandle {
  root: HTMLElement;
  close(): void;
}

type Focusable = HTMLElement & { focus(): void };

let counter = 0;

export function openFriendsPanel(
  doc: Document,
  host: HTMLElement,
  opts: FriendsPanelOptions,
): FriendsPanelHandle {
  const titleId = `friends-title-${++counter}`;
  const previous = doc.activeElement as Focusable | null;
  let closed = false;
  const cleanups: Array<() => void> = [];

  const root = doc.createElement('div');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', titleId);
  root.style.padding = '1rem';
  root.style.fontSize = uiFont(1);

  const title = doc.createElement('h2');
  title.setAttribute('id', titleId);
  title.textContent = FRIENDS_PANEL_TEXT.title;
  title.style.fontSize = uiFont(1.6);
  root.appendChild(title);

  const content = doc.createElement('div');
  content.setAttribute('tabindex', '-1');
  const intro = doc.createElement('p');
  intro.textContent = FRIENDS_PANEL_TEXT.intro;
  content.appendChild(intro);
  root.appendChild(content);

  if (opts.entries.length === 0) {
    const none = doc.createElement('p');
    none.textContent = FRIENDS_PANEL_TEXT.empty;
    content.appendChild(none);
  } else {
    const list = doc.createElement('ul');
    for (const e of opts.entries) {
      const li = doc.createElement('li');
      const name = doc.createElement('strong');
      name.textContent = speakerName(e.id) ?? e.id;
      li.appendChild(name);
      const met = metText(e);
      if (met) {
        const note = doc.createElement('span');
        note.textContent = ` ${met}`;
        li.appendChild(note);
      }
      list.appendChild(li);
    }
    content.appendChild(list);
  }

  const closeButton = doc.createElement('button');
  closeButton.type = 'button';
  closeButton.textContent = FRIENDS_PANEL_TEXT.close;
  closeButton.style.minHeight = HIT_CSS;
  closeButton.style.minWidth = HIT_CSS;
  closeButton.style.fontSize = uiFont(1.2);
  root.appendChild(closeButton);

  // Takes the panel off the page without telling anyone.
  const remove = (): void => {
    doc.removeEventListener('keydown', onKey);
    for (const c of cleanups) c();
    cleanups.length = 0;
    root.remove();
  };

  function close(): void {
    if (closed) return;
    closed = true;
    remove();
    opts.onClose();
    if (previous?.isConnected) previous.focus?.();
  }
  closeButton.addEventListener('click', close);
  cleanups.push(() => closeButton.removeEventListener('click', close));

  function onKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.stopImmediatePropagation();
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      e.stopPropagation();
      e.preventDefault();
      const order = [content, closeButton] as Focusable[];
      const active = doc.activeElement as Focusable | null;
      // Focus outside the list enters at the first button, either direction.
      const next =
        active === null || !order.includes(active) ? 1 : nextFocusIndex(order, active, e.shiftKey);
      order[next]?.focus();
    }
  }

  doc.addEventListener('keydown', onKey);
  // A throw here leaves the caller no handle to close with, so the panel goes before the error does.
  try {
    host.appendChild(root);
    (content as Focusable).focus();
  } catch (error) {
    remove();
    throw error;
  }
  return { root, close };
}
