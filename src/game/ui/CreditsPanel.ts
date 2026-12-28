import { isUncleared, type LicenceRow } from '../../core/licences';
import { HIT_CSS } from '../../core/uiScale';

/** Credits dialog. DOM only: takes parsed licence rows, shows every one honestly. */

export const CREDITS_TEXT = {
  title: 'Credits and licences',
  intro: 'Who made each picture, sound and font. A few say "Not cleared": we are still checking those.',
  uncleared: 'Not cleared',
  close: 'Close',
} as const;

export interface CreditsPanelOptions {
  rows: readonly LicenceRow[];
  onClose(): void;
}

export interface CreditsPanelHandle {
  root: HTMLElement;
  close(): void;
}

type Focusable = HTMLElement & { focus(): void };

export function openCreditsPanel(
  doc: Document,
  host: HTMLElement,
  opts: CreditsPanelOptions,
): CreditsPanelHandle {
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
  root.setAttribute('aria-labelledby', 'credits-title');
  root.style.padding = '1rem';
  root.style.overflowY = 'auto';

  const title = doc.createElement('h2');
  title.setAttribute('id', 'credits-title');
  title.textContent = CREDITS_TEXT.title;
  root.appendChild(title);

  const intro = doc.createElement('p');
  intro.textContent = CREDITS_TEXT.intro;
  root.appendChild(intro);

  const list = doc.createElement('ul');
  for (const r of opts.rows) {
    const li = doc.createElement('li');
    // Status is words, never colour only.
    const flag = isUncleared(r) ? ` (${CREDITS_TEXT.uncleared})` : '';
    li.textContent = `${r.file}. Author: ${r.author}. Licence: ${r.licence}. Status: ${r.status}${flag}. Source: ${r.source}`;
    list.appendChild(li);
  }
  root.appendChild(list);

  const button = doc.createElement('button');
  button.type = 'button';
  button.textContent = CREDITS_TEXT.close;
  button.style.minHeight = HIT_CSS;
  button.style.minWidth = HIT_CSS;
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
    const active = doc.activeElement;
    const ours = !active || active === doc.body || root.contains(active);
    remove();
    opts.onClose();
    if (previous?.isConnected && ours) previous.focus?.(); // only if focus is still ours
  };

  listen(button, 'click', close);
  listen(doc, 'keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      // Keep Phaser keys from also seeing this press while the dialog is open.
      e.stopPropagation();
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      // One focusable control: keep focus on it.
      e.stopPropagation();
      e.preventDefault();
      (button as Focusable).focus();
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
