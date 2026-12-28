import { HIT_CSS, uiFont } from '../../core/uiScale';
import {
  buildRecapQuiz,
  explainRecap,
  type RecapChoice,
  type RecapQuestion,
} from '../../core/recapQuiz';
import type { FactBookChapter } from '../../core/factBook';
import { nextFocusIndex } from './focusCycle';

/** Optional recap quiz: which chapter was this fact from? DOM only. No score, no timer, no fail state: each answer gets a kind note. No motion. */

export const RECAP_QUIZ_TEXT = {
  title: 'Chapter recap quiz',
  intro: 'Which chapter did this fact come from? There is no score, so just have fun.',
  question: 'Pick a chapter for this fact.',
  choicesLabel: 'Chapters',
  empty: 'Finish two chapters to unlock this quiz.',
  next: 'Next fact',
  finish: 'Finish',
  done: 'All done! Come back any time to play again.',
  close: 'Close',
} as const;

const MAX_BUTTONS = 3;

export interface RecapQuizPanelOptions {
  /** Finished chapters with facts (from `factBook`). */
  groups: readonly FactBookChapter[];
  seed: number;
  onClose(): void;
}

export interface RecapQuizPanelHandle {
  root: HTMLElement;
  close(): void;
}

type Focusable = HTMLElement & { focus(): void };

export function openRecapQuizPanel(
  doc: Document,
  host: HTMLElement,
  opts: RecapQuizPanelOptions,
): RecapQuizPanelHandle {
  const previous = doc.activeElement as Focusable | null;
  let closed = false;
  let index = 0;
  let answered = false;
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
  const button = (label: string): HTMLButtonElement => {
    const b = doc.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.minHeight = HIT_CSS;
    b.style.minWidth = HIT_CSS;
    b.style.fontSize = uiFont(1.2);
    return b;
  };

  const root = doc.createElement('div');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'recap-quiz-title');
  root.style.padding = '1rem';
  root.style.overflowY = 'auto';
  root.style.boxSizing = 'border-box';
  root.style.fontSize = uiFont(1);

  const title = doc.createElement('h2');
  title.setAttribute('id', 'recap-quiz-title');
  title.textContent = RECAP_QUIZ_TEXT.title;
  title.style.fontSize = uiFont(1.6);
  root.appendChild(title);

  const intro = doc.createElement('p');
  intro.textContent = RECAP_QUIZ_TEXT.intro;
  root.appendChild(intro);

  const card = doc.createElement('div');
  card.setAttribute('role', 'group');
  card.setAttribute('aria-label', RECAP_QUIZ_TEXT.question);
  root.appendChild(card);
  const factName = doc.createElement('strong');
  factName.setAttribute('id', 'recap-quiz-fact');
  card.appendChild(factName);

  const choices = doc.createElement('div');
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', RECAP_QUIZ_TEXT.choicesLabel);
  // Focus lands in this group, so it describes itself with the fact (read once).
  choices.setAttribute('aria-describedby', 'recap-quiz-fact');
  root.appendChild(choices);
  const choiceButtons: Array<{ choice: RecapChoice | null; b: HTMLButtonElement }> = [];
  for (let i = 0; i < MAX_BUTTONS; i++) {
    const b = button('');
    choices.appendChild(b);
    choiceButtons.push({ choice: null, b });
  }

  // Polite live region: the explanation is read out without moving focus.
  const feedback = doc.createElement('p');
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('aria-live', 'polite');
  root.appendChild(feedback);

  const next = button(RECAP_QUIZ_TEXT.next);
  next.style.display = 'none';
  root.appendChild(next);
  const closeBtn = button(RECAP_QUIZ_TEXT.close);
  root.appendChild(closeBtn);

  const questions = buildRecapQuiz(opts.groups, opts.seed);
  const show = (): void => {
    const q = questions[index];
    answered = false;
    feedback.textContent = '';
    next.style.display = 'none';
    if (!q) {
      card.style.display = 'none';
      choices.style.display = 'none';
      feedback.textContent = questions.length === 0 ? RECAP_QUIZ_TEXT.empty : RECAP_QUIZ_TEXT.done;
      closeBtn.focus();
      return;
    }
    factName.textContent = q.title;
    choiceButtons.forEach((c, i) => {
      const ch = q.choices[i] ?? null;
      c.choice = ch;
      c.b.textContent = ch ? `Chapter ${ch.number}: ${ch.title}` : '';
      c.b.style.display = ch ? '' : 'none';
      c.b.setAttribute('aria-disabled', 'false');
    });
    choiceButtons[0]?.b.focus();
  };

  const pick = (q: RecapQuestion, picked: RecapChoice): void => {
    if (answered) return;
    answered = true;
    feedback.textContent = explainRecap(q.answer, picked);
    for (const c of choiceButtons) c.b.setAttribute('aria-disabled', 'true');
    next.textContent =
      index + 1 >= questions.length ? RECAP_QUIZ_TEXT.finish : RECAP_QUIZ_TEXT.next;
    next.style.display = '';
    next.focus();
  };

  for (const c of choiceButtons) {
    listen(c.b, 'click', () => {
      const q = questions[index];
      if (q && c.choice) pick(q, c.choice);
    });
  }
  listen(next, 'click', () => {
    index += 1;
    show();
  });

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

  listen(closeBtn, 'click', close);
  listen(doc, 'keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopImmediatePropagation();
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      e.stopPropagation();
      e.preventDefault();
      const order = (
        index >= questions.length
          ? [closeBtn]
          : [
              ...choiceButtons.filter((c) => c.choice).map((c) => c.b),
              ...(answered ? [next] : []),
              closeBtn,
            ]
      ) as Focusable[];
      const nxt = nextFocusIndex(order, doc.activeElement as Focusable | null, e.shiftKey);
      order[nxt]?.focus();
    }
  });

  // A throw here leaves the caller no handle to close with, so the panel goes before the error does.
  try {
    host.appendChild(root);
    show();
  } catch (error) {
    remove();
    throw error;
  }
  return { root, close };
}
