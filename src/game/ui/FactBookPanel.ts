import type { FactBookChapter } from '../../core/factBook';
import { buildTagQuiz, canQuiz } from '../../core/tagQuiz';
import { HIT_CSS, uiFont } from '../../core/uiScale';
import { CHAPTERS } from '../../story/chapters';
import { tagLabel } from './FactCardView';
import type { TagQuizPanelHandle } from './TagQuizPanel';
import { nextFocusIndex } from './focusCycle';

/** Fact book dialog. DOM only: takes the grouped cards, shows each with its tier in words. */

export const FACT_BOOK_TEXT = {
  title: 'Fact book',
  intro: 'Every fact you have found, chapter by chapter.',
  legend:
    'Established: tested many times. Best idea: our best guess so far. What if: a fun question, not a known fact.',
  empty: 'Finish a chapter to start filling your Fact book!',
  listLabel: 'Your facts',
  close: 'Close',
  quiz: 'Try the fact quiz',
  tipLabel: 'Game tip',
} as const;

export interface FactBookPanelOptions {
  groups: readonly FactBookChapter[];
  onClose(): void;
  /** Seed for the quiz question order; defaults to a random one. */
  quizSeed?: number;
}

export interface FactBookPanelHandle {
  root: HTMLElement;
  close(): void;
}

type Focusable = HTMLElement & { focus(): void };

export function openFactBookPanel(
  doc: Document,
  host: HTMLElement,
  opts: FactBookPanelOptions,
): FactBookPanelHandle {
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
  root.setAttribute('aria-labelledby', 'fact-book-title');
  root.style.padding = '1rem';
  root.style.fontSize = uiFont(1);

  const title = doc.createElement('h2');
  title.setAttribute('id', 'fact-book-title');
  title.textContent = FACT_BOOK_TEXT.title;
  title.style.fontSize = uiFont(1.6);
  root.appendChild(title);

  // Keyboard users can scroll this region (it is the one that grows at Huge text).
  const scroller = doc.createElement('div');
  scroller.setAttribute('role', 'region');
  scroller.setAttribute('aria-label', FACT_BOOK_TEXT.listLabel);
  scroller.setAttribute('tabindex', '0');
  scroller.style.maxHeight = '60vh';
  scroller.style.overflowY = 'auto';
  root.appendChild(scroller);

  if (opts.groups.length === 0) {
    const empty = doc.createElement('p');
    empty.textContent = FACT_BOOK_TEXT.empty;
    scroller.appendChild(empty);
  } else {
    const intro = doc.createElement('p');
    intro.textContent = FACT_BOOK_TEXT.intro;
    scroller.appendChild(intro);
    const legend = doc.createElement('p');
    legend.textContent = FACT_BOOK_TEXT.legend;
    scroller.appendChild(legend);
    for (const g of opts.groups) {
      const section = doc.createElement('section');
      const h3 = doc.createElement('h3');
      h3.textContent = `Chapter ${g.number}: ${g.title}`;
      h3.style.fontSize = uiFont(1.3);
      section.appendChild(h3);
      const list = doc.createElement('ul');
      const tip = CHAPTERS.find((c) => c.id === g.id)?.miniGame.tip;
      for (const card of tip ? [...g.cards, tip] : g.cards) {
        const li = doc.createElement('li');
        if (card === tip) {
          const label = doc.createElement('small');
          label.textContent = FACT_BOOK_TEXT.tipLabel;
          li.appendChild(label);
        }
        const name = doc.createElement('strong');
        name.textContent = card.title;
        const tag = doc.createElement('p');
        // The tier is words, never colour only.
        tag.textContent = tagLabel(card.tag);
        const body = doc.createElement('p');
        body.textContent = card.body;
        li.appendChild(name);
        li.appendChild(tag);
        li.appendChild(body);
        list.appendChild(li);
      }
      section.appendChild(list);
      scroller.appendChild(section);
    }
  }

  let quiz: TagQuizPanelHandle | null = null;
  const quizButton = doc.createElement('button');
  quizButton.type = 'button';
  quizButton.textContent = FACT_BOOK_TEXT.quiz;
  quizButton.style.minHeight = HIT_CSS;
  quizButton.style.minWidth = HIT_CSS;
  quizButton.style.fontSize = uiFont(1.2);
  const showQuiz = canQuiz(opts.groups);
  if (showQuiz) root.appendChild(quizButton);

  const button = doc.createElement('button');
  button.type = 'button';
  button.textContent = FACT_BOOK_TEXT.close;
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
    quiz?.close();
    remove();
    opts.onClose();
    if (previous?.isConnected) previous.focus?.();
  };

  listen(button, 'click', close);
  // The quiz code loads on first use, so it stays out of the entry chunk.
  let pending = false;
  listen(quizButton, 'click', async () => {
    if (quiz || pending) return;
    pending = true;
    try {
      const { openTagQuizPanel } = await import('./TagQuizPanel');
      if (closed) return;
      const seed = opts.quizSeed ?? Math.floor(Math.random() * 0x100000000);
      quiz = openTagQuizPanel(doc, root, {
        questions: buildTagQuiz(opts.groups, seed),
        onClose: () => {
          quiz = null;
        },
      });
    } finally {
      pending = false;
    }
  });
  listen(doc, 'keydown', (e: KeyboardEvent) => {
    if (quiz) return; // the quiz owns the keys while it is open
    if (e.key === 'Escape') {
      e.stopPropagation();
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      // Trap: cycle between the scroll region and Close only.
      e.stopPropagation();
      e.preventDefault();
      const order = (showQuiz ? [scroller, quizButton, button] : [scroller, button]) as Focusable[];
      const next = nextFocusIndex(order, doc.activeElement as Focusable | null, e.shiftKey);
      order[next]?.focus();
    }
  });

  // A throw here leaves the caller no handle to close with, so the panel goes before the error does.
  try {
    host.appendChild(root);
    (button as Focusable).focus();
  } catch (error) {
    remove();
    throw error;
  }
  return { root, close };
}
