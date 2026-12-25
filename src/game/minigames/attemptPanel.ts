import { HIT_CSS, uiFont } from '../../core/uiScale';
import { skipOffered } from '../../core/contracts';
import type { MiniGameSpec } from '../../story/types';
import { tagLabel } from '../ui/FactCardView';
import { CAPTION_CLEAR } from '../ui/SoundCaption';

export interface PanelState {
  readonly showHint: boolean;
  readonly showRetry: boolean;
  readonly showSkip: boolean;
  readonly showEasier: boolean;
}

/**
 * Hint, retry and try-it-easier from the first miss, skip from the second, nothing once finished.
 * `asked` (the child pressed Hint) shows only the hint and tip: no Retry, Skip or Try it easier.
 */
export function panelState(
  failedAttempts: number,
  finished: boolean,
  opts: { readonly asked?: boolean } = {},
): PanelState {
  if (finished) return { showHint: false, showRetry: false, showSkip: false, showEasier: false };
  const asked = opts.asked === true;
  if (asked || failedAttempts < 1)
    return {
      showHint: asked,
      showRetry: false,
      showSkip: false,
      showEasier: false,
    };
  return {
    showHint: true,
    showRetry: true,
    showSkip: skipOffered(failedAttempts),
    showEasier: true,
  };
}

export interface AttemptPanelHandlers {
  readonly onRetry: () => void;
  readonly onSkip: () => void;
  /** The child chose the gentler setting; the caller retries on 'gentle'. */
  readonly onEasier: () => void;
  /** The child closed the hint-only panel. */
  readonly onClose?: () => void;
}

export interface AttemptPanel {
  readonly root: HTMLElement;
  readonly retry: HTMLButtonElement;
  readonly skip: HTMLButtonElement;
  readonly easier: HTMLButtonElement;
  /** Shown only in the hint-only view, so a mouse or touch child can dismiss it. */
  readonly close: HTMLButtonElement;
  /** Hides the easier button once the game is already gentle. */
  setGentle(gentle: boolean): void;
  /** Shows or hides the parts for the current attempt count. */
  update(failedAttempts: number, finished: boolean, asked?: boolean): void;
  /** The button to focus after a miss: Try it easier the first time the nudge shows, else Retry. */
  focusTarget(): HTMLButtonElement;
  /** Stops the layout watching and drops its queued frame. Safe to call twice. */
  dispose(): void;
}

/** A HIT_CSS-sized DOM button, shared with the Hint button. */
export function button(doc: Document, text: string, onClick: () => void): HTMLButtonElement {
  const b = doc.createElement('button');
  b.type = 'button';
  b.textContent = text;
  b.style.cssText = 'font:inherit;padding:8px 20px;pointer-events:auto;';
  b.style.minHeight = HIT_CSS;
  b.style.minWidth = HIT_CSS;
  // A held Enter or Space repeats the click on a focused button; swallow the repeats.
  // Registered before click: some test fakes keep only the last listener.
  b.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
  });
  b.addEventListener('click', onClick);
  return b;
}

const KIND_LINE = 'Nearly! Have another go.';
/**
 * Keys the focused words keep from the game: those that scroll them, which a game would take, and
 * Enter, which several games read as "check" and would act on behind the hint.
 */
const WORDS_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
  'Enter',
]);
/** Buttons the scene and the pause menu lay over the game's corners, above the panel. */
const CORNER_BUTTONS = '[data-hint-button],[data-keep-going],[aria-haspopup="dialog"]';
/** Px kept between the panel's buttons and the Privacy link: a focus ring reaches 5px out. */
const LINK_GAP = 6;
/** Hint paragraphs built so far in each document: an id only has to be unique within its own. */
const hintCounts = new WeakMap<Document, number>();

/** Builds the kind panel as DOM text (screen readers, zoom). Neutral colours, gentle words. */
export function buildAttemptPanel(
  doc: Document,
  spec: MiniGameSpec,
  handlers: AttemptPanelHandlers,
): AttemptPanel {
  const root = doc.createElement('div');
  root.setAttribute('data-attempt-panel', '');
  // A plain group, not a live region: the game keeps the one aria-live region. The words are
  // announced because focus moves to a button inside the group when it opens (MiniGameScene), and
  // that button is described by the hint.
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', KIND_LINE);
  // max-height stops the panel below the sound caption. Taller words scroll in their own block above
  // the buttons; the panel itself scrolls only if there is no room even for the buttons.
  // The backing is solid: any see-through lets the game's own words run into the panel's.
  root.style.cssText = `position:absolute;left:0;right:0;bottom:0;display:flex;flex-direction:column;align-items:center;gap:8px;color:#fff;background:rgb(20,30,60);font:${uiFont(1.125)} sans-serif;text-align:center;padding:16px;box-sizing:border-box;max-height:calc(100% - ${CAPTION_CLEAR});overflow:auto;pointer-events:auto;`;
  const words = doc.createElement('div');
  words.setAttribute('data-attempt-words', '');
  words.style.cssText =
    'display:flex;flex-direction:column;align-items:center;gap:8px;align-self:stretch;flex:0 1 auto;min-height:3em;overflow:auto;';
  words.addEventListener('keydown', (e: KeyboardEvent) => {
    if (WORDS_KEYS.has(e.key)) e.stopPropagation();
  });
  const row = doc.createElement('div');
  row.setAttribute('data-attempt-buttons', '');
  row.style.cssText =
    'display:flex;flex-wrap:wrap;justify-content:center;gap:8px;flex-shrink:0;max-width:100%;';
  // No margins of their own: the words' gap spaces them, and a short panel has no room to waste.
  const paragraph = (text: string): HTMLParagraphElement => {
    const p = doc.createElement('p');
    p.style.cssText = 'margin:0;';
    p.textContent = text;
    return p;
  };
  const kind = paragraph(KIND_LINE);
  const hint = paragraph(spec.hint);
  const hintCount = (hintCounts.get(doc) ?? 0) + 1;
  hintCounts.set(doc, hintCount);
  const hintId = `tj-attempt-hint-${hintCount}`;
  hint.setAttribute('id', hintId);
  const retry = button(doc, 'Try again', handlers.onRetry);
  const skip = button(doc, 'Skip for now', handlers.onSkip);
  const easier = button(doc, 'Try it easier', handlers.onEasier);
  const close = button(doc, 'Close', () => handlers.onClose?.());
  close.hidden = true;
  // Every button that can receive focus when the panel opens.
  for (const b of [retry, easier, close]) b.setAttribute('aria-describedby', hintId);
  let gentle = false;
  let nudgeFocused = false;
  // The spec's tip (if any) sits beside the hint, as plain DOM text with its tag label. It is a
  // child of root, so it goes when the panel goes; it adds no live region of its own.
  let tipEl: HTMLElement | null = null;
  if (spec.tip) {
    tipEl = doc.createElement('div');
    tipEl.setAttribute('data-attempt-tip', '');
    tipEl.style.cssText = 'max-width:40em;';
    const title = doc.createElement('p');
    title.style.cssText = 'font-weight:bold;margin:0;';
    title.textContent = spec.tip.title;
    const body = doc.createElement('p');
    body.style.cssText = 'margin:0;';
    body.textContent = spec.tip.body;
    const label = doc.createElement('p');
    label.style.cssText = 'margin:0;font-size:0.85em;opacity:0.85;';
    label.textContent = tagLabel(spec.tip.tag);
    for (const el of [title, body, label]) tipEl.appendChild(el);
  }
  // From the second miss, one gentle line points at the easier button (hidden once gentle).
  const nudge = paragraph("Want a gentler go? Press 'Try it easier'.");
  nudge.setAttribute('data-attempt-nudge', '');
  nudge.hidden = true;
  const lines = [kind, hint, ...(tipEl ? [tipEl] : []), nudge];
  for (const el of lines) words.appendChild(el);
  for (const b of [retry, easier, skip, close]) row.appendChild(b);
  for (const el of [words, row]) root.appendChild(el);

  // The words are a keyboard stop, with a name, only while some of them are out of view.
  let isStop = false;
  const fit = (): void => {
    const tooTall = words.scrollHeight > words.clientHeight + 1;
    // Never taken away while it has focus, which would drop focus to the page; blur fits again.
    if (tooTall === isStop || (!tooTall && doc.activeElement === words)) return;
    isStop = tooTall;
    if (isStop) {
      words.setAttribute('tabindex', '0');
      words.setAttribute('role', 'group');
      // Names what is in it: a name that starts with a verb sounds like a button.
      words.setAttribute('aria-label', spec.tip ? 'Hint and tip' : 'Hint');
    } else for (const name of ['tabindex', 'role', 'aria-label']) words.removeAttribute(name);
  };
  words.addEventListener('blur', fit);
  // The Privacy link is fixed at the bottom right, over the game: a row reaching it moves up, or,
  // where a short panel has no room above, ends to the left of it.
  const clearLink = (): void => {
    const link = doc.getElementById?.('privacy-link')?.getBoundingClientRect();
    if (!link) return;
    const r = row.getBoundingClientRect();
    const under = r.bottom - link.top;
    if (under <= -LINK_GAP || r.right <= link.left || r.left >= link.right) return;
    row.style.marginBottom = `${Math.ceil(under) + LINK_GAP}px`;
    if (row.getBoundingClientRect().bottom <= link.top - LINK_GAP) return;
    row.style.marginBottom = '';
    // Stretched, its right edge is the panel's.
    row.style.alignSelf = 'stretch';
    row.style.marginRight = `${Math.ceil(row.getBoundingClientRect().right - link.left) + LINK_GAP}px`;
  };
  // Words that reach under a corner button step aside, on whichever side of them it is. The whole
  // block moves, so no line passes under the button as the words scroll.
  const clearCorners = (): void => {
    const corners = doc.querySelectorAll?.(CORNER_BUTTONS);
    if (!corners?.length) return;
    const box = words.getBoundingClientRect();
    let left = 0;
    let right = 0;
    for (const b of corners) {
      // A hidden button measures as nothing at all, so it overlaps nothing.
      const r = b.getBoundingClientRect();
      if (r.bottom <= box.top || r.top >= box.bottom) continue;
      if (r.right <= box.left || r.left >= box.right) continue;
      if (r.left + r.right > box.left + box.right) right = Math.max(right, box.right - r.left);
      else left = Math.max(left, r.right - box.left);
    }
    if (left) words.style.marginLeft = `${Math.ceil(left) + 4}px`;
    if (right) words.style.marginRight = `${Math.ceil(right) + 4}px`;
  };
  const settle = (): void => {
    const scrolled = words.scrollTop;
    const panelScrolled = root.scrollTop;
    // Measured as if nothing had moved, so the answer cannot flip between two calls.
    row.style.marginBottom = row.style.marginRight = row.style.alignSelf = '';
    words.style.marginLeft = words.style.marginRight = '';
    clearLink();
    clearCorners();
    // Measuring without the margins must not move a child who has scrolled.
    words.scrollTop = scrolled;
    root.scrollTop = panelScrolled;
    fit();
  };
  // Text size and window changes move the fit while the panel is open.
  let watcher: ResizeObserver | undefined;
  let frame: number | undefined;
  const unwatch = (): void => {
    watcher?.disconnect();
    watcher = undefined;
    if (frame !== undefined) doc.defaultView?.cancelAnimationFrame(frame);
    frame = undefined;
  };
  const watch = (): void => {
    // From the panel's own window, like the rest of its DOM; a test document may have none.
    const view = doc.defaultView;
    if (watcher || !view?.ResizeObserver) return;
    watcher = new view.ResizeObserver(() => {
      // For a panel removed without dispose(): the removal itself resizes it.
      if (!root.isConnected) unwatch();
      // Next frame: moving the row resizes the watched words, which in here is a resize loop.
      else
        frame ??= view.requestAnimationFrame(() => {
          frame = undefined;
          if (root.isConnected) settle();
        });
    });
    for (const el of [words, ...lines]) watcher.observe(el);
  };

  return {
    root,
    retry,
    skip,
    easier,
    close,
    setGentle(value) {
      gentle = value;
      if (gentle) {
        easier.hidden = true;
        nudge.hidden = true;
      }
    },
    update(failedAttempts, finished, asked = false) {
      const s = panelState(failedAttempts, finished, { asked });
      root.hidden = !(s.showHint || s.showRetry || s.showSkip);
      kind.hidden = !s.showRetry;
      // Hint-only view is not a miss: do not announce the kind line then.
      root.setAttribute('aria-label', asked && !s.showRetry ? 'Hint' : KIND_LINE);
      hint.hidden = !s.showHint;
      if (tipEl) tipEl.hidden = !s.showHint;
      retry.hidden = !s.showRetry;
      skip.hidden = !s.showSkip;
      easier.hidden = gentle || !s.showEasier;
      close.hidden = !asked || finished;
      const showNudge = !gentle && !finished && !asked && failedAttempts >= 2;
      nudge.hidden = !showNudge;
      if (root.hidden) {
        unwatch();
        return;
      }
      // Each opening starts at the first words.
      words.scrollTop = 0;
      root.scrollTop = 0;
      settle();
      watch();
    },
    focusTarget() {
      // Easier gets focus once per run, when the nudge first shows; never reset by retry.
      if (!nudge.hidden && !nudgeFocused) {
        nudgeFocused = true;
        return easier;
      }
      return retry;
    },
    dispose: unwatch,
  };
}
