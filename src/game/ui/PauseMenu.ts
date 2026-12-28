import { HIT_CSS, uiFont } from '../../core/uiScale';
import type { StorageLike } from '../../core/save';
import { openConfirm, type ConfirmHandle, type ConfirmOptions } from './ConfirmDialog';
import { openFeedbackPanel, type FeedbackHandle, type FeedbackPanelOptions } from './FeedbackPanel';

/** Always-available Menu button plus pause dialog. DOM only: callbacks, no Phaser, no Director. */

export const PAUSE_TEXT = {
  button: 'Menu',
  title: 'Paused',
  resume: 'Resume',
  settings: 'Settings',
  factBook: 'Fact book',
  feedback: 'Feedback',
  exit: 'Exit to title',
  confirmTitle: 'Go back to the title?',
  confirmBody: 'Your place is saved. You can carry on later.',
  yes: 'Yes, go back',
  no: 'No, stay',
  missionPrefix: 'Your mission: ', // draft string for the owner
} as const;

export interface PauseMenuOptions {
  onPause(): void;
  onResume(): void;
  onOpenSettings(): void;
  onOpenFactBook(): void;
  onExitToTitle(): void;
  /** When set, the dialog gets a Feedback button that opens the feedback panel (local only). */
  feedback?: {
    store: StorageLike;
    chapterIds: readonly string[];
    /** Read when the panel opens: the chapter and step the player is on. */
    current(): { chapterId: string; stepIndex: number };
  };
  /** Read each time the dialog opens. A string shows as "Your mission: ..." DOM text; null shows nothing. */
  getMission?: () => string | null;
  /** Where the Menu button mounts (the `.ui-root`). Defaults to `host`. */
  buttonHost?: HTMLElement;
}

export interface PauseMenuHandle {
  setVisible(v: boolean): void;
  isOpen(): boolean;
  /** Closes the pause dialog. With `resume` it also calls `onResume`. No-op when closed. */
  close(opts: { resume: boolean }): void;
  /** Makes the pause dialog inert and aria-hidden (Settings or the Fact book is open on top of it). */
  setInert(on: boolean): void;
  destroy(): void;
}

type Focusable = HTMLElement & { focus(): void };
const HIT = HIT_CSS; // at least 44px, grows with --ui-scale.

export function mountPauseMenu(doc: Document, host: HTMLElement, opts: PauseMenuOptions): PauseMenuHandle {
  let open = false;
  let destroyed = false;
  let confirm: ConfirmHandle | null = null;
  let feedbackPanel: FeedbackHandle | null = null;
  let dialog: HTMLElement | null = null;
  let returnFocus: Focusable | null = null;
  let inert = false;
  // Is Enter down, and are its repeats to be dropped because the Menu closed meanwhile.
  let enterDown = false;
  let dropRepeats = false;
  const cleanups: Array<() => void> = [];
  const listen = (
    target: {
      addEventListener: (t: string, f: never, capture?: boolean) => void;
      removeEventListener: (t: string, f: never, capture?: boolean) => void;
    },
    type: string,
    fn: (e: never) => void,
    capture = false,
  ): void => {
    target.addEventListener(type, fn as never, capture);
    cleanups.push(() => target.removeEventListener(type, fn as never, capture));
  };

  const sized = (b: HTMLElement): void => {
    b.style.minHeight = HIT;
    b.style.minWidth = HIT;
  };

  const menuButton = doc.createElement('button');
  menuButton.type = 'button';
  menuButton.textContent = PAUSE_TEXT.button;
  menuButton.setAttribute('aria-haspopup', 'dialog');
  // Absolute, top-right of the picture (the ui-root tracks the canvas box). The root ignores
  // the pointer, so the button opts back in.
  menuButton.style.position = 'absolute';
  menuButton.style.pointerEvents = 'auto';
  menuButton.style.top = 'max(0.5rem, env(safe-area-inset-top))';
  menuButton.style.right = 'max(0.5rem, env(safe-area-inset-right))';
  menuButton.style.fontSize = uiFont(1);
  menuButton.style.zIndex = '10';
  sized(menuButton);
  (opts.buttonHost ?? host).appendChild(menuButton);

  let buttons: HTMLButtonElement[] = [];
  let dialogCleanups: Array<() => void> = [];

  const inDialog = (): boolean => {
    if (!dialog) return false;
    const a = doc.activeElement as Node | null;
    // A click on the heading or padding drops focus to the body: still ours unless Settings etc. made us inert.
    if (!a || a === (doc.body as Node | null)) return !inert && !confirm && !feedbackPanel;
    return a === dialog || dialog.contains(a);
  };

  const openMenu = (): void => {
    if (open || destroyed) return;
    open = true;
    returnFocus = doc.activeElement as Focusable | null;
    opts.onPause();
    const root = doc.createElement('div');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'pause-title');
    root.tabIndex = -1; // a click inside the dialog focuses it, not the body
    root.style.padding =
      'max(1rem, env(safe-area-inset-top)) max(1rem, env(safe-area-inset-right)) max(1rem, env(safe-area-inset-bottom)) max(1rem, env(safe-area-inset-left))';
    // Huge text can outgrow a short frame: scroll inside the panel.
    root.style.overflowY = 'auto';
    const h = doc.createElement('h2');
    h.setAttribute('id', 'pause-title');
    h.textContent = PAUSE_TEXT.title;
    root.appendChild(h);
    const mission = opts.getMission?.() ?? null;
    if (mission) {
      const p = doc.createElement('p');
      p.setAttribute('id', 'pause-mission');
      p.textContent = PAUSE_TEXT.missionPrefix + mission;
      root.appendChild(p);
    }
    const make = (label: string, fn: () => void): HTMLButtonElement => {
      const b = doc.createElement('button');
      b.type = 'button';
      b.textContent = label;
      sized(b);
      // A held Enter or Space repeats; swallow it so it cannot click the focused button.
      const onKey = (e: KeyboardEvent): void => {
        if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
      };
      b.addEventListener('click', fn);
      b.addEventListener('keydown', onKey);
      dialogCleanups.push(() => {
        b.removeEventListener('click', fn);
        b.removeEventListener('keydown', onKey);
      });
      root.appendChild(b);
      return b;
    };
    buttons = [
      make(PAUSE_TEXT.resume, () => closeMenu(true)),
      make(PAUSE_TEXT.settings, () => opts.onOpenSettings()),
      make(PAUSE_TEXT.factBook, () => opts.onOpenFactBook()),
      ...(opts.feedback ? [make(PAUSE_TEXT.feedback, askFeedback)] : []),
      make(PAUSE_TEXT.exit, askExit),
    ];
    dialog = root;
    applyInert();
    host.appendChild(root);
    buttons[0]?.focus();
  };

  const applyInert = (): void => {
    if (!dialog) return;
    if (inert) {
      dialog.setAttribute('inert', '');
      dialog.setAttribute('aria-hidden', 'true');
    } else {
      dialog.removeAttribute('inert');
      dialog.removeAttribute('aria-hidden');
    }
  };

  const closeMenu = (resume: boolean): void => {
    if (!open) return;
    open = false;
    dropRepeats = enterDown;
    inert = false;
    confirm?.close();
    confirm = null;
    feedbackPanel?.close();
    feedbackPanel = null;
    for (const c of dialogCleanups) c();
    dialogCleanups = [];
    const active = doc.activeElement as Node | null;
    const ours = !active || active === (doc.body as Node | null) || (dialog?.contains(active) ?? false);
    dialog?.remove();
    dialog = null;
    buttons = [];
    // Restore only to a live opener, and only if focus is still ours.
    if (returnFocus?.isConnected && ours) returnFocus.focus?.();
    returnFocus = null;
    if (resume) opts.onResume();
  };

  // The dialog on top is gone: wake the Menu, then focus. An inert button cannot take the focus.
  const release = (opener: Focusable | undefined): void => {
    inert = false;
    applyInert();
    if (open) opener?.focus();
  };

  const askFeedback = (): void => {
    const fb = opts.feedback;
    if (feedbackPanel || !fb) return;
    const cur = fb.current();
    const feedbackButton = buttons[buttons.length - 2];
    inert = true;
    applyInert();
    const options: FeedbackPanelOptions = {
      store: fb.store,
      chapterId: cur.chapterId,
      stepIndex: cur.stepIndex,
      chapterIds: fb.chapterIds,
      onClose: () => {
        feedbackPanel = null;
        inert = false;
        applyInert();
      },
    };
    try {
      feedbackPanel = openFeedbackPanel(doc, host, options);
    } catch (error) {
      console.error('Feedback could not open', error);
      release(feedbackButton);
    }
  };

  const askExit = (): void => {
    if (confirm) return;
    const exitButton = buttons[buttons.length - 1];
    inert = true;
    applyInert();
    const options: ConfirmOptions = {
      title: PAUSE_TEXT.confirmTitle,
      body: PAUSE_TEXT.confirmBody,
      yesLabel: PAUSE_TEXT.yes,
      noLabel: PAUSE_TEXT.no,
      onYes: () => {
        confirm = null;
        closeMenu(false);
        opts.onExitToTitle();
      },
      onNo: () => {
        confirm = null;
        // The confirm tried to restore focus while the dialog was still inert; do it again now.
        release(exitButton);
      },
    };
    try {
      confirm = openConfirm(doc, host, options);
    } catch (error) {
      console.error('Exit question could not open', error);
      release(exitButton);
    }
  };

  const typing = (): boolean => {
    const a = doc.activeElement as (HTMLElement & { isContentEditable?: boolean }) | null;
    if (!a) return false;
    const tag = String(a.tagName ?? '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || a.isContentEditable === true;
  };

  // An Enter held on whatever closed the Menu (Resume, Done, Close, Yes) repeats onto the control that
  // gets the focus, and would press it. Followed from mount: closing cannot ask which keys are down.
  // Capture phase, so a dropped repeat reaches no control (some steer for as long as a key repeats).
  // Also for a lost window or tab: the keyup may never arrive.
  const forgetEnter = (): void => {
    enterDown = false;
    dropRepeats = false;
  };
  listen(
    doc,
    'keydown',
    (e: KeyboardEvent) => {
      if (e.key !== 'Enter') {
        dropRepeats = false;
        return;
      }
      enterDown = true;
      if (!e.repeat) dropRepeats = false;
      else if (dropRepeats) {
        e.preventDefault();
        e.stopPropagation?.(); // optional: some tests' key events are bare objects
      }
    },
    true,
  );
  listen(
    doc,
    'keyup',
    (e: KeyboardEvent) => {
      if (e.key === 'Enter') forgetEnter();
    },
    true,
  );
  if (doc.defaultView) {
    listen(doc.defaultView, 'blur', forgetEnter);
    listen(doc.defaultView, 'visibilitychange', forgetEnter); // the document's event bubbles to the window
  }

  listen(menuButton, 'click', openMenu);
  listen(doc, 'keydown', (e: KeyboardEvent) => {
    if (destroyed) return;
    // A held key repeats: only a fresh press opens or closes the menu.
    if (e.repeat && (e.key === 'Escape' || e.key === 'p' || e.key === 'P')) return;
    if (!open) {
      if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && !e.defaultPrevented && !typing() && !menuButton.hidden) {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    // Settings or the confirm dialog on top own the keyboard while focus is in them.
    if (!inDialog()) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeMenu(true);
      return;
    }
    if (e.key !== 'Tab' || buttons.length === 0) return;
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

  return {
    setVisible(v) {
      if (destroyed) return;
      menuButton.hidden = !v;
      menuButton.style.display = v ? '' : 'none';
      if (!v) closeMenu(true);
    },
    isOpen: () => open,
    close: ({ resume }) => {
      if (!destroyed) closeMenu(resume);
    },
    setInert(on) {
      if (destroyed || !open) return;
      inert = on;
      applyInert();
    },
    destroy() {
      if (destroyed) return;
      closeMenu(false);
      destroyed = true;
      for (const c of cleanups) c();
      cleanups.length = 0;
      menuButton.remove();
    },
  };
}
