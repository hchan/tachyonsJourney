import { HIT_CSS, uiFont } from '../../core/uiScale';
import { GLOSSARY, type GlossaryEntry, filterGlossary, sortedGlossary } from '../../story/glossary';
import { tagLabel } from './FactCardView';
import { nextFocusIndex } from './focusCycle';

/** Word book dialog. DOM text only, no motion: a filter box and an A to Z list of science words. */

export const WORD_BOOK_TEXT = {
  title: 'Word book',
  intro: 'Science words from your journey, in simple language.',
  filterLabel: 'Find a word',
  listLabel: 'Words',
  none: 'No words found. Try a shorter word.',
  allChapters: 'All chapters',
  close: 'Close',
} as const;

export interface WordBookPanelOptions {
  entries?: readonly GlossaryEntry[];
  onClose(): void;
}

export interface WordBookPanelHandle {
  root: HTMLElement;
  close(): void;
}

type Focusable = HTMLElement & { focus(): void };

export function chapterText(g: GlossaryEntry): string {
  if (g.chapters === 'all') return WORD_BOOK_TEXT.allChapters;
  return `Chapter ${g.chapters.join(', ')}`;
}

export function countText(n: number): string {
  if (n === 0) return WORD_BOOK_TEXT.none;
  return n === 1 ? '1 word' : `${n} words`;
}

export function openWordBookPanel(
  doc: Document,
  host: HTMLElement,
  opts: WordBookPanelOptions,
): WordBookPanelHandle {
  const entries = sortedGlossary(opts.entries ?? GLOSSARY);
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
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'word-book-title');
  root.style.padding = '1rem';
  root.style.fontSize = uiFont(1);

  const title = doc.createElement('h2');
  title.setAttribute('id', 'word-book-title');
  title.textContent = WORD_BOOK_TEXT.title;
  title.style.fontSize = uiFont(1.6);
  root.appendChild(title);

  const intro = doc.createElement('p');
  intro.textContent = WORD_BOOK_TEXT.intro;
  root.appendChild(intro);

  const label = doc.createElement('label');
  label.setAttribute('for', 'word-book-filter');
  label.htmlFor = 'word-book-filter';
  label.textContent = WORD_BOOK_TEXT.filterLabel;
  root.appendChild(label);
  const input = doc.createElement('input');
  input.setAttribute('id', 'word-book-filter');
  input.type = 'search';
  input.style.minHeight = HIT_CSS;
  input.style.fontSize = uiFont(1.2);
  root.appendChild(input);

  const live = doc.createElement('p');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  root.appendChild(live);

  const scroller = doc.createElement('div');
  scroller.setAttribute('role', 'region');
  scroller.setAttribute('aria-label', WORD_BOOK_TEXT.listLabel);
  scroller.setAttribute('tabindex', '0');
  scroller.style.maxHeight = '50vh';
  scroller.style.overflowY = 'auto';
  const list = doc.createElement('ul');
  scroller.appendChild(list);
  root.appendChild(scroller);

  const render = (): void => {
    const shown = filterGlossary(entries, input.value);
    const items = shown.map((g) => {
      const li = doc.createElement('li');
      const name = doc.createElement('strong');
      name.textContent = g.term;
      const meta = doc.createElement('p');
      // The tier is words, never colour only.
      meta.textContent = `${chapterText(g)} - ${tagLabel(g.tag)}`;
      const body = doc.createElement('p');
      body.textContent = g.meaning;
      li.appendChild(name);
      li.appendChild(meta);
      li.appendChild(body);
      return li;
    });
    list.replaceChildren(...items);
    live.textContent = countText(shown.length);
  };
  render();

  const button = doc.createElement('button');
  button.type = 'button';
  button.textContent = WORD_BOOK_TEXT.close;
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
  listen(input, 'input', render);
  listen(doc, 'keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      // Trap: cycle between filter, list and Close.
      e.stopPropagation();
      e.preventDefault();
      const order = [input, scroller, button] as Focusable[];
      const next = nextFocusIndex(order, doc.activeElement as Focusable | null, e.shiftKey);
      order[next]?.focus();
    }
  });

  // A throw here leaves the caller no handle to close with, so the panel goes before the error does.
  try {
    host.appendChild(root);
    input.focus();
  } catch (error) {
    remove();
    throw error;
  }
  return { root, close };
}
