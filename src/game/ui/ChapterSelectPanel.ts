import { HIT_CSS } from '../../core/uiScale';
import type { ChapterChoice } from '../../core/chapterSelect';
import type { ChapterId } from '../../story/types';

/** Accessible chapter list. DOM only: takes choices, reports a pick. No Director import. */

export const CHAPTER_SELECT_TEXT = {
  title: 'Chapters',
  back: 'Back',
  locked: 'Not yet',
  comingSoon: 'Coming soon',
} as const;

const HIT = HIT_CSS; // at least 44px, grows with --ui-scale.

export interface ChapterSelectOptions {
  choices: readonly ChapterChoice[];
  onPick(id: ChapterId): void;
  onClose(): void;
}

export interface ChapterSelectHandle {
  root: HTMLElement;
  close(): void;
}

type Focusable = HTMLElement & { focus(): void };

export function openChapterSelect(
  doc: Document,
  host: HTMLElement,
  opts: ChapterSelectOptions,
): ChapterSelectHandle {
  const previous = doc.activeElement as Focusable | null;
  let closed = false;
  const cleanups: Array<() => void> = [];

  const listen = (
    target: { addEventListener: (t: string, f: never) => void; removeEventListener: (t: string, f: never) => void },
    type: string,
    fn: (e: never) => void,
  ): void => {
    target.addEventListener(type, fn as never);
    cleanups.push(() => target.removeEventListener(type, fn as never));
  };

  const root = doc.createElement('div');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'chapter-select-title');
  root.style.padding = '1rem';
  root.style.maxHeight = '90vh';
  root.style.overflowY = 'auto';

  const title = doc.createElement('h2');
  title.setAttribute('id', 'chapter-select-title');
  title.textContent = CHAPTER_SELECT_TEXT.title;
  root.appendChild(title);

  // Takes the panel off the page without telling anyone.
  const remove = (): void => {
    for (const c of cleanups) c();
    cleanups.length = 0;
    root.remove();
  };

  const close = (): void => {
    if (closed) return;
    closed = true;
    const active = doc.activeElement;
    const ours = !active || active === doc.body || root.contains(active);
    remove();
    opts.onClose();
    if (previous?.isConnected && ours) previous.focus?.(); // only if focus is still ours
  };

  const list = doc.createElement('ol');
  list.style.listStyle = 'none';
  list.style.margin = '0';
  list.style.padding = '0';
  const buttons: HTMLButtonElement[] = [];
  for (const choice of opts.choices) {
    const li = doc.createElement('li');
    const btn = doc.createElement('button');
    btn.type = 'button';
    btn.style.minHeight = HIT;
    btn.style.minWidth = HIT;
    btn.style.width = '100%';
    btn.style.textAlign = 'left';
    const label = doc.createElement('span');
    label.textContent = `Chapter ${choice.number}: ${choice.title}`;
    btn.appendChild(label);
    if (choice.state !== 'play') {
      btn.disabled = true;
      const note = doc.createElement('span');
      note.textContent = ` (${choice.state === 'locked' ? CHAPTER_SELECT_TEXT.locked : CHAPTER_SELECT_TEXT.comingSoon})`;
      btn.appendChild(note);
    } else {
      listen(btn, 'click', () => {
        opts.onPick(choice.id);
        close();
      });
    }
    li.appendChild(btn);
    list.appendChild(li);
    buttons.push(btn);
  }
  root.appendChild(list);

  const back = doc.createElement('button');
  back.type = 'button';
  back.textContent = CHAPTER_SELECT_TEXT.back;
  back.style.minHeight = HIT;
  back.style.minWidth = HIT;
  root.appendChild(back);
  listen(back, 'click', close);

  const ring = (): Focusable[] =>
    [...buttons, back].filter((e) => !e.disabled) as Focusable[];

  listen(doc, 'keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = ring();
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    const active = doc.activeElement;
    const outside = !active || !items.includes(active as Focusable);
    if (e.shiftKey && (outside || active === first)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (outside || active === last)) {
      e.preventDefault();
      first.focus();
    }
  });

  // A throw here leaves the caller no handle to close with, so the panel goes before the error does.
  try {
    host.appendChild(root);
    (ring()[0] ?? back).focus();
  } catch (error) {
    remove();
    throw error;
  }

  return { root, close };
}
