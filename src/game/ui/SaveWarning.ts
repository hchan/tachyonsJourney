/** Calm, dismissible DOM notice for a save that could not be written. Never blocks play, no motion, no network. */
import type { StorageLike } from '../../core/save';
import { HIT_CSS } from '../../core/uiScale';

/** Owner-delegated wording (2026-12-15, T-1284). */
export const SAVE_WARNING_BUTTON = 'Got it';
export const SAVE_WARNING_TEXT = "Heads up! Your progress can't be saved on this device. You can keep playing.";

/** At least 44 CSS px, grows with --ui-scale. */
const HIT = HIT_CSS;

/** Delay before the text is set, so screen readers register the empty live region first. */
const ANNOUNCE_DELAY_MS = 100;

export interface SaveWarningHandle {
  root: HTMLElement;
  /** Removes the notice. Safe to call twice. */
  dispose(): void;
}

export function showSaveWarning(doc: Document, host: HTMLElement): SaveWarningHandle {
  let restoreTo = doc.activeElement as HTMLElement | null;
  const root = doc.createElement('div');
  root.setAttribute('role', 'status');
  root.setAttribute('aria-live', 'polite');
  root.style.position = 'fixed';
  root.style.left = '1rem';
  root.style.bottom = '1rem';
  root.style.maxWidth = '24rem';
  root.style.padding = '0.75rem 1rem';
  root.style.color = '#e8eefc';
  root.style.background = '#1b2540';
  root.style.fontFamily = 'sans-serif';
  root.style.pointerEvents = 'auto';
  root.style.zIndex = '1000'; // above the three.js and Phaser canvases

  const text = doc.createElement('span');
  root.appendChild(text);

  const button = doc.createElement('button');
  button.type = 'button';
  button.textContent = SAVE_WARNING_BUTTON;
  button.style.minHeight = HIT;
  button.style.minWidth = HIT;
  button.style.marginLeft = '0.75rem';
  const dispose = (): void => {
    // The focused button is about to leave the page: hand focus back so it does not drop to the body.
    const hadFocus = root.contains(doc.activeElement);
    clearTimeout(timer);
    root.remove();
    if (hadFocus && restoreTo && restoreTo.isConnected) restoreTo.focus?.();
  };
  button.addEventListener('click', dispose);
  // Remember what had focus just before the button got it; that is where focus goes back.
  root.addEventListener('focusin', (e) => {
    const from = (e as FocusEvent).relatedTarget as HTMLElement | null;
    if (e.target === button && from && !root.contains(from)) restoreTo = from;
  });
  root.appendChild(button);

  host.appendChild(root);
  // Text goes in a moment after the live region is in the page, so assistive tech announces it.
  const timer = setTimeout(() => {
    text.textContent = SAVE_WARNING_TEXT;
  }, ANNOUNCE_DELAY_MS);
  return { root, dispose };
}

export type SaveWarningStorage = StorageLike & { dispose(): void };

/**
 * Wraps a storage. The first getItem, setItem or removeItem that throws mounts the
 * notice once (even after dismissal), then the error is rethrown so the caller's own
 * fallback still runs. Successful calls show nothing. dispose() removes the notice.
 */
export function warnOnSaveFailure(
  storage: StorageLike,
  mount: () => { dispose(): void } | null,
): SaveWarningStorage {
  let handle: { dispose(): void } | null = null;
  let shown = false;
  const fail = (e: unknown): never => {
    if (!shown) {
      shown = true;
      try {
        handle = mount();
      } catch {
        handle = null;
      }
    }
    throw e;
  };
  return {
    getItem(key) {
      try {
        return storage.getItem(key);
      } catch (e) {
        return fail(e);
      }
    },
    setItem(key, value) {
      try {
        storage.setItem(key, value);
      } catch (e) {
        fail(e);
      }
    },
    removeItem(key) {
      try {
        storage.removeItem(key);
      } catch (e) {
        fail(e);
      }
    },
    dispose() {
      handle?.dispose();
      handle = null;
    },
  };
}

/**
 * A storage getter for the boot guard. A throw while reading it (blocked storage) shows the notice
 * and is rethrown so the guard still falls back to memory; otherwise the storage is wrapped by
 * warnOnSaveFailure. dispose() removes the notice.
 */
export function saveWarningGetter(
  get: () => StorageLike,
  mount: () => { dispose(): void } | null,
): { get(): StorageLike; dispose(): void } {
  let handle: { dispose(): void } | null = null;
  let mounted = false;
  const wrappers: SaveWarningStorage[] = [];
  // One notice per getter: every wrapper and the read-failure path share this guard.
  const mountOnce = (): { dispose(): void } | null => {
    if (mounted) return null;
    mounted = true;
    try {
      handle = mount();
    } catch {
      handle = null;
    }
    return handle;
  };
  return {
    get() {
      try {
        const w = warnOnSaveFailure(get(), mountOnce);
        wrappers.push(w);
        return w;
      } catch (e) {
        mountOnce();
        throw e;
      }
    },
    dispose() {
      handle?.dispose();
      handle = null;
      for (const w of wrappers) w.dispose();
      wrappers.length = 0;
    },
  };
}
