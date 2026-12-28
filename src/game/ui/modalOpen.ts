/** CSS selector for any open modal dialog (pause, settings, fact book, confirm, opening card). */
export const MODAL_SELECTOR = '[aria-modal="true"]';

/**
 * True when a modal dialog is open. `except` is a selector for a dialog that does not count
 * (the caller's own root). A doc without `querySelector` reports false.
 */
export function otherModalOpen(
  doc: { querySelector?(s: string): Element | null },
  except?: string,
): boolean {
  const selector = except ? `${MODAL_SELECTOR}:not(${except})` : MODAL_SELECTOR;
  return !!doc.querySelector?.(selector);
}

/** On the game box while a mini-game is up: index.html then draws the sheet described below. */
const SHIELD_ATTR = 'data-dialog-shield';

/** The dialogs the game box holds itself. The opening card sits deeper and keeps its own buttons. */
const OPEN_DIALOG = `:scope > ${MODAL_SELECTOR}:not([hidden])`;

/**
 * A dialog covers only part of the page. While one is open in `host`, index.html lays a clear sheet
 * over the page, under the dialog, so no press beside it reaches the game. Such a press lands on
 * `host`; cancelling it keeps the focus in the dialog. Returns the undo.
 */
export function shieldDialogs(host: HTMLElement | null | undefined): () => void {
  // The tests' fake elements have no way to take these back; every browser element does.
  if (!host?.removeAttribute) return () => {};
  const onPointerDown = (e: Event): void => {
    if (e.target === host && host.querySelector(OPEN_DIALOG)) e.preventDefault();
  };
  host.setAttribute(SHIELD_ATTR, '');
  host.addEventListener('pointerdown', onPointerDown);
  return () => {
    host.removeAttribute(SHIELD_ATTR);
    host.removeEventListener('pointerdown', onPointerDown);
  };
}
