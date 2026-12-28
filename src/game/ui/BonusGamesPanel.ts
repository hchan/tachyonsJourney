import { HIT_CSS, uiFont } from '../../core/uiScale';
import { nextFocusIndex } from './focusCycle';

/**
 * Bonus games panel (T-0674). DOM only and no motion. One row per game: an unlocked game has a
 * Play button; a locked game is plain text with no button. Play tears the panel down without
 * calling `onClose`, then calls `onPlay(id)` once.
 */

export interface BonusPanelEntry {
  readonly id: string;
  readonly mission: string;
  readonly chapterNumber: number;
  readonly chapterTitle: string;
  readonly unlocked: boolean;
}

export const BONUS_PANEL_TEXT = {
  title: 'Bonus games',
  intro: 'Extra games to play again and again. Finish a chapter to unlock its game.',
  empty: 'No bonus games yet.',
  play: 'Play',
  close: 'Close',
} as const;

/** "Unlocks when you finish Chapter 3". */
export function lockedText(chapterNumber: number): string {
  return `Unlocks when you finish Chapter ${chapterNumber}`;
}

export interface BonusGamesPanelOptions {
  entries: readonly BonusPanelEntry[];
  onPlay(id: string): void;
  onClose(): void;
}

export interface BonusGamesPanelHandle {
  root: HTMLElement;
  close(): void;
}

type Focusable = HTMLElement & { focus(): void };

let counter = 0;

export function openBonusGamesPanel(
  doc: Document,
  host: HTMLElement,
  opts: BonusGamesPanelOptions,
): BonusGamesPanelHandle {
  const titleId = `bonus-title-${++counter}`;
  const previous = doc.activeElement as Focusable | null;
  let closed = false;
  const cleanups: Array<() => void> = [];
  const buttons: HTMLElement[] = [];

  const root = doc.createElement('div');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', titleId);
  root.style.padding = '1rem';
  root.style.fontSize = uiFont(1);

  const title = doc.createElement('h2');
  title.setAttribute('id', titleId);
  title.textContent = BONUS_PANEL_TEXT.title;
  title.style.fontSize = uiFont(1.6);
  root.appendChild(title);

  const content = doc.createElement('div');
  content.setAttribute('tabindex', '-1');
  const intro = doc.createElement('p');
  intro.textContent = BONUS_PANEL_TEXT.intro;
  content.appendChild(intro);
  root.appendChild(content);

  const makeButton = (label: string, fn: () => void): HTMLElement => {
    const b = doc.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.minHeight = HIT_CSS;
    b.style.minWidth = HIT_CSS;
    b.style.fontSize = uiFont(1.2);
    b.addEventListener('click', fn);
    cleanups.push(() => b.removeEventListener('click', fn));
    buttons.push(b);
    return b;
  };

  // Takes the panel off the page without telling anyone.
  const remove = (): void => {
    doc.removeEventListener('keydown', onKey);
    for (const c of cleanups) c();
    cleanups.length = 0;
    root.remove();
  };

  const teardown = (): boolean => {
    if (closed) return false;
    closed = true;
    remove();
    return true;
  };

  const close = (): void => {
    if (!teardown()) return;
    opts.onClose();
    if (previous?.isConnected) previous.focus?.();
  };

  const play = (id: string): void => {
    if (!teardown()) return;
    opts.onPlay(id);
  };

  if (opts.entries.length === 0) {
    const none = doc.createElement('p');
    none.textContent = BONUS_PANEL_TEXT.empty;
    content.appendChild(none);
  } else {
    appendList();
  }
  function appendList(): void {
    const list = doc.createElement('ul');
    for (const e of opts.entries) {
      const li = doc.createElement('li');
      const name = doc.createElement('strong');
      name.textContent = e.mission;
      li.appendChild(name);
      const note = doc.createElement('span');
      note.textContent = ` (Chapter ${e.chapterNumber}: ${e.chapterTitle}) `;
      li.appendChild(note);
      if (e.unlocked) {
        const b = makeButton(BONUS_PANEL_TEXT.play, () => play(e.id));
        b.setAttribute('aria-label', `${BONUS_PANEL_TEXT.play} ${e.mission}`);
        li.appendChild(b);
      } else {
        const lock = doc.createElement('span');
        lock.textContent = lockedText(e.chapterNumber);
        li.appendChild(lock);
      }
      list.appendChild(li);
    }
    content.appendChild(list);
  }

  root.appendChild(makeButton(BONUS_PANEL_TEXT.close, close));

  function onKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.stopImmediatePropagation();
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      e.stopPropagation();
      e.preventDefault();
      const order = [content, ...buttons] as Focusable[];
      const active = doc.activeElement as Focusable | null;
      // Focus outside the panel enters at the first button, not the content.
      const next = active !== null && order.includes(active) ? nextFocusIndex(order, active, e.shiftKey) : 1;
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
