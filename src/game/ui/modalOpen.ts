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
