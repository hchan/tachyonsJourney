import { HIT_CSS } from '../../core/uiScale';

/** Accessible yes/no dialog. DOM only. Focus starts on No, the safe choice. */

export interface ConfirmOptions {
  title: string;
  body: string;
  yesLabel: string;
  noLabel: string;
  onYes(): void;
  onNo(): void;
}

export interface ConfirmHandle {
  root: HTMLElement;
  /** Removes the dialog and its listeners. Calls neither onYes nor onNo. */
  close(): void;
}

type Focusable = HTMLElement & { focus(): void };
const HIT = HIT_CSS; // at least 44px, grows with --ui-scale.
let counter = 0;

export function openConfirm(doc: Document, host: HTMLElement, opts: ConfirmOptions): ConfirmHandle {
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
  root.setAttribute('role', 'alertdialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', `confirm-title-${n}`);
  root.setAttribute('aria-describedby', `confirm-body-${n}`);
  root.style.padding = '1rem';
  // Huge text can outgrow a short frame: scroll inside the dialog.
  root.style.overflowY = 'auto';

  const title = doc.createElement('h2');
  title.setAttribute('id', `confirm-title-${n}`);
  title.textContent = opts.title;
  root.appendChild(title);
  const body = doc.createElement('p');
  body.setAttribute('id', `confirm-body-${n}`);
  body.textContent = opts.body;
  root.appendChild(body);

  const button = (label: string): HTMLButtonElement => {
    const b = doc.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.minHeight = HIT;
    b.style.minWidth = HIT;
    root.appendChild(b);
    return b;
  };
  const no = button(opts.noLabel);
  const yes = button(opts.yesLabel);

  // Takes the dialog off the page without moving the focus.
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
    // Restore focus only to a live opener, and only if focus is still ours.
    if (previous?.isConnected && ours) previous.focus?.();
  };
  const answer = (cb: () => void): void => {
    if (closed) return;
    close();
    cb();
  };

  listen(no, 'click', () => answer(opts.onNo));
  listen(yes, 'click', () => answer(opts.onYes));
  listen(doc, 'keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      answer(opts.onNo);
      return;
    }
    // A held Enter or Space auto-repeats onto the focused button: swallow it.
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      return;
    }
    if (e.key !== 'Tab') return;
    const items: Focusable[] = [no, yes];
    const first = items[0] as Focusable;
    const last = items[items.length - 1] as Focusable;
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

  // A throw here leaves the caller no handle to close with, so the dialog goes before the error does.
  try {
    host.appendChild(root);
    no.focus();
  } catch (error) {
    remove();
    throw error;
  }
  return { root, close };
}
