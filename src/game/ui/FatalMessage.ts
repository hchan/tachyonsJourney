/** Calm DOM message for a boot failure or crash. No red, no motion, no network. */
import { HIT_CSS } from '../../core/uiScale';

export interface FatalOptions {
  /** Reloads the page. Injected so tests do not navigate. */
  reload(): void;
}

export interface FatalHandle {
  root: HTMLElement;
  /** Clears the pending re-arm timer. */
  dispose(): void;
}

type Focusable = HTMLElement & { focus(): void };
const HIT = HIT_CSS;
/** If the reload has not replaced the page by then, Try again works again. */
const REARM_MS = 3000;
const shown = new WeakMap<object, FatalHandle>();

/** Shows the message once per host. A second call returns the same handle and changes nothing,
 * unless the old root was detached, in which case a fresh message is built. */
export function showFatalMessage(doc: Document, host: HTMLElement, opts: FatalOptions): FatalHandle {
  const existing = shown.get(host);
  if (existing && existing.root.isConnected !== false) return existing;

  const root = doc.createElement('div');
  root.setAttribute('role', 'alert');
  root.style.padding = '1.5rem';
  root.style.maxWidth = '32rem';
  root.style.margin = '2rem auto';
  root.style.color = '#e8eefc';
  root.style.background = '#1b2540';
  root.style.fontFamily = 'sans-serif';

  const title = doc.createElement('h1');
  title.textContent = 'Oops, the universe hit a bump!';
  root.appendChild(title);
  const body = doc.createElement('p');
  body.textContent = 'Something went wrong and the game could not carry on. Nothing is broken for good. Press the button to try again.';
  root.appendChild(body);

  const button = doc.createElement('button');
  button.type = 'button';
  button.textContent = 'Try again';
  button.style.minHeight = HIT;
  button.style.minWidth = HIT;
  let fired = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const dispose = (): void => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };
  button.addEventListener('keydown', (e: KeyboardEvent) => {
    // A held Enter or Space repeats; swallow it so it cannot trigger a click.
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
  });
  button.addEventListener('click', () => {
    if (fired) return;
    fired = true;
    try {
      opts.reload();
    } catch {
      fired = false;
      return;
    }
    dispose();
    timer = setTimeout(() => {
      fired = false;
      timer = undefined;
    }, REARM_MS);
  });
  root.appendChild(button);

  const hint = doc.createElement('p');
  hint.textContent = 'Still stuck? Try another browser, like Chrome, Firefox, Safari or Edge.';
  root.appendChild(hint);

  host.appendChild(root);
  (button as Focusable).focus();
  const handle = { root, dispose };
  shown.set(host, handle);
  return handle;
}
