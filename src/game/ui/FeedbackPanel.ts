import { exportCode, loadFeedback, recordConfusing, recordRating, type Rating } from '../../core/feedback';
import type { StorageLike } from '../../core/save';
import { HIT_CSS } from '../../core/uiScale';

/**
 * Feedback dialog (opened from the Pause menu). DOM only. Everything stays on the device: ratings
 * and "this was confusing" notes go to the injected store, and the short export code is text an
 * adult can copy by hand. No network. Button labels are draft copy for the owner.
 */

export const FEEDBACK_TEXT = {
  title: 'Tell us how it went',
  question: 'How was this part?',
  faces: ['Not fun', 'Okay', 'Fun'],
  confusing: 'This was confusing',
  confusingDone: 'Thanks, we noted that.',
  codeLabel: 'A grown-up can copy this code to share your feedback:',
  close: 'Close',
} as const;

export interface FeedbackPanelOptions {
  store: StorageLike;
  /** The chapter the feedback is about. */
  chapterId: string;
  /** The step the player is on (recorded with a confusing note). */
  stepIndex: number;
  /** All chapter ids in list order, for the export code. */
  chapterIds: readonly string[];
  onClose(): void;
}

export interface FeedbackHandle {
  root: HTMLElement;
  /** Removes the dialog and its listeners, returns focus, calls onClose once. */
  close(): void;
}

type Focusable = HTMLElement & { focus(): void };
const HIT = HIT_CSS; // at least 44px, grows with --ui-scale.
let counter = 0;

export function openFeedbackPanel(
  doc: Document,
  host: HTMLElement,
  opts: FeedbackPanelOptions,
): FeedbackHandle {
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

  const n = ++counter;
  const root = doc.createElement('div');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', `feedback-title-${n}`);
  root.style.padding = '1rem';
  root.style.overflowY = 'auto';

  const title = doc.createElement('h2');
  title.setAttribute('id', `feedback-title-${n}`);
  title.textContent = FEEDBACK_TEXT.title;
  root.appendChild(title);
  const question = doc.createElement('p');
  question.textContent = FEEDBACK_TEXT.question;
  root.appendChild(question);

  const buttons: HTMLButtonElement[] = [];
  const faceButtons: HTMLButtonElement[] = [];
  const button = (label: string, fn: () => void): HTMLButtonElement => {
    const b = doc.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.minHeight = HIT;
    b.style.minWidth = HIT;
    listen(b, 'click', fn);
    root.appendChild(b);
    buttons.push(b);
    return b;
  };

  const status = doc.createElement('p');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  const code = doc.createElement('output');
  const refresh = (): void => {
    code.textContent = exportCode(opts.store, opts.chapterIds);
  };

  let saved = 0;
  for (const e of loadFeedback(opts.store)) if (e.kind === 'rating' && e.chapterId === opts.chapterId) saved = e.value;
  FEEDBACK_TEXT.faces.forEach((label, i) => {
    const b = button(label, () => {
      recordRating(opts.store, opts.chapterId, (i + 1) as Rating);
      for (const other of faceButtons) other.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-pressed', 'true');
      refresh();
    });
    b.setAttribute('aria-pressed', saved === i + 1 ? 'true' : 'false');
    faceButtons.push(b);
  });
  let noted = false;
  const confusingButton = button(FEEDBACK_TEXT.confusing, () => {
    if (noted) return;
    noted = true;
    confusingButton.setAttribute('aria-disabled', 'true');
    // index.html draws the faded button for aria-disabled, in colours: the button's own opacity
    // would fade its focus ring too. High contrast forces `color` and leaves this alone, so the
    // words still grey there.
    confusingButton.style.webkitTextFillColor = 'color-mix(in srgb, currentColor 70%, black)';
    recordConfusing(opts.store, opts.chapterId, opts.stepIndex);
    status.textContent = FEEDBACK_TEXT.confusingDone;
    refresh();
  });
  root.appendChild(status);
  const codeLabel = doc.createElement('p');
  codeLabel.textContent = FEEDBACK_TEXT.codeLabel;
  codeLabel.setAttribute('id', `feedback-code-label-${n}`);
  root.appendChild(codeLabel);
  code.setAttribute('aria-labelledby', `feedback-code-label-${n}`);
  refresh();
  root.appendChild(code);
  button(FEEDBACK_TEXT.close, () => close());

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
    // onClose first: the caller clears inert on the opener, which cannot take focus while inert.
    opts.onClose();
    if (previous?.isConnected && ours) previous.focus?.(); // only if focus is still ours
  };

  listen(doc, 'keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }
    if (e.key !== 'Tab') return;
    const first = buttons[0] as Focusable;
    const last = buttons[buttons.length - 1] as Focusable;
    const active = doc.activeElement;
    const outside = !active || !buttons.includes(active as HTMLButtonElement);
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
    (buttons[0] as Focusable).focus();
  } catch (error) {
    remove();
    throw error;
  }
  return { root, close };
}
