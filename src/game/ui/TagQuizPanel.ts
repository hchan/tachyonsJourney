import { HIT_CSS, uiFont } from '../../core/uiScale';
import { TAG_CHOICES, explainAnswer, type TagQuestion } from '../../core/tagQuiz';
import type { FactTag } from '../../story/types';
import { tagLabel } from './FactCardView';
import { nextFocusIndex } from './focusCycle';

/** Optional tag quiz. DOM only. No score, no timer, no fail state: each answer gets a kind note. */

export const TAG_QUIZ_TEXT = {
  title: 'Fact quiz',
  intro:
    'Is this fact Established, a Best idea, or a What if? There is no score, so just have fun.',
  question: 'Pick a tag for this fact.',
  choicesLabel: 'Tags',
  next: 'Next fact',
  finish: 'Finish',
  done: 'All done! Come back any time to play again.',
  close: 'Close',
} as const;

export interface TagQuizPanelOptions {
  questions: readonly TagQuestion[];
  onClose(): void;
}

export interface TagQuizPanelHandle {
  root: HTMLElement;
  close(): void;
}

type Focusable = HTMLElement & { focus(): void };

export function openTagQuizPanel(
  doc: Document,
  host: HTMLElement,
  opts: TagQuizPanelOptions,
): TagQuizPanelHandle {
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
  root.setAttribute('aria-labelledby', 'tag-quiz-title');
  root.style.padding = '1rem';
  root.style.overflowY = 'auto';
  root.style.boxSizing = 'border-box';
  root.style.fontSize = uiFont(1);

  const title = doc.createElement('h2');
  title.setAttribute('id', 'tag-quiz-title');
  title.textContent = TAG_QUIZ_TEXT.title;
  title.style.fontSize = uiFont(1.6);
  root.appendChild(title);

  const intro = doc.createElement('p');
  intro.textContent = TAG_QUIZ_TEXT.intro;
  root.appendChild(intro);

  const card = doc.createElement('div');
  card.setAttribute('role', 'group');
  card.setAttribute('aria-label', TAG_QUIZ_TEXT.question);
  root.appendChild(card);
  const factName = doc.createElement('strong');
  factName.setAttribute('id', 'tag-quiz-fact-title');
  const factBody = doc.createElement('p');
  factBody.setAttribute('id', 'tag-quiz-fact-body');
  card.appendChild(factName);
  card.appendChild(factBody);

  const choices = doc.createElement('div');
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', TAG_QUIZ_TEXT.choicesLabel);
  // Focus lands in this group, so it describes itself with the fact (read once).
  choices.setAttribute('aria-describedby', 'tag-quiz-fact-title tag-quiz-fact-body');
  root.appendChild(choices);
  const choiceButtons = TAG_CHOICES.map((tag) => {
    const b = button(tagLabel(tag));
    choices.appendChild(b);
    return { tag, b };
  });

  // Polite live region: the explanation is read out without moving focus.
  const feedback = doc.createElement('p');
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('aria-live', 'polite');
  root.appendChild(feedback);

  const next = button(TAG_QUIZ_TEXT.next);
  next.style.display = 'none';
  root.appendChild(next);
  const closeBtn = button(TAG_QUIZ_TEXT.close);
  root.appendChild(closeBtn);

  const questions = opts.questions;
  const show = (): void => {
    const q = questions[index];
    answered = false;
    feedback.textContent = '';
    next.style.display = 'none';
    if (!q) {
      card.style.display = 'none';
      choices.style.display = 'none';
      feedback.textContent = TAG_QUIZ_TEXT.done;
      closeBtn.focus();
      return;
    }
    factName.textContent = q.title;
    factBody.textContent = q.body;
    for (const c of choiceButtons) c.b.setAttribute('aria-disabled', 'false');
    choiceButtons[0]?.b.focus();
  };

  const pick = (q: TagQuestion, tag: FactTag): void => {
    if (answered) return;
    answered = true;
    feedback.textContent = explainAnswer(q.answer, tag);
    for (const c of choiceButtons) c.b.setAttribute('aria-disabled', 'true');
    next.textContent = index + 1 >= questions.length ? TAG_QUIZ_TEXT.finish : TAG_QUIZ_TEXT.next;
    next.style.display = '';
    next.focus();
  };

  for (const c of choiceButtons) {
    listen(c.b, 'click', () => {
      const q = questions[index];
      if (q) pick(q, c.tag);
    });
  }
  listen(next, 'click', () => {
    index += 1;
    show();
  });

  const close = (): void => {
    if (closed) return;
    closed = true;
    for (const c of cleanups) c();
    cleanups.length = 0;
    root.remove();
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
          : [...choiceButtons.map((c) => c.b), ...(answered ? [next] : []), closeBtn]
      ) as Focusable[];
      const nxt = nextFocusIndex(order, doc.activeElement as Focusable | null, e.shiftKey);
      order[nxt]?.focus();
    }
  });

  host.appendChild(root);
  show();
  return { root, close };
}
