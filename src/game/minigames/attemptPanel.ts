import { HIT_CSS, uiFont } from '../../core/uiScale';
import { skipOffered } from '../../core/contracts';
import type { MiniGameSpec } from '../../story/types';
import { tagLabel } from '../ui/FactCardView';

export interface PanelState {
  readonly showHint: boolean;
  readonly showRetry: boolean;
  readonly showSkip: boolean;
  readonly showEasier: boolean;
}

/** Hint, retry and try-it-easier from the first miss, skip from the second, nothing once finished. */
export function panelState(failedAttempts: number, finished: boolean): PanelState {
  if (finished || failedAttempts < 1)
    return { showHint: false, showRetry: false, showSkip: false, showEasier: false };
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
}

export interface AttemptPanel {
  readonly root: HTMLElement;
  readonly retry: HTMLButtonElement;
  readonly skip: HTMLButtonElement;
  readonly easier: HTMLButtonElement;
  /** Hides the easier button once the game is already gentle. */
  setGentle(gentle: boolean): void;
  /** Shows or hides the parts for the current attempt count. */
  update(failedAttempts: number, finished: boolean): void;
  /** The button to focus after a miss: Try it easier the first time the nudge shows, else Retry. */
  focusTarget(): HTMLButtonElement;
}

/** Builds the kind panel as DOM text (screen readers, zoom). Neutral colours, gentle words. */
export function buildAttemptPanel(
  doc: Document,
  spec: MiniGameSpec,
  handlers: AttemptPanelHandlers,
): AttemptPanel {
  const root = doc.createElement('div');
  root.setAttribute('data-attempt-panel', '');
  root.setAttribute('role', 'status');
  root.style.cssText = `position:absolute;left:0;right:0;bottom:0;display:flex;flex-direction:column;align-items:center;gap:8px;color:#fff;background:rgba(20,30,60,0.85);font:${uiFont(1.125)} sans-serif;text-align:center;padding:16px;box-sizing:border-box;max-height:100%;overflow:auto;pointer-events:auto;`;
  const kind = doc.createElement('p');
  kind.textContent = 'Nearly! Have another go.';
  const hint = doc.createElement('p');
  hint.textContent = spec.hint;
  const retry = doc.createElement('button');
  retry.type = 'button';
  retry.textContent = 'Try again';
  retry.style.cssText = 'font:inherit;padding:8px 20px;pointer-events:auto;';
  retry.style.minHeight = HIT_CSS;
  retry.style.minWidth = HIT_CSS;
  retry.addEventListener('click', handlers.onRetry);
  const skip = doc.createElement('button');
  skip.type = 'button';
  skip.textContent = 'Skip for now';
  skip.style.cssText = 'font:inherit;padding:8px 20px;pointer-events:auto;';
  skip.style.minHeight = HIT_CSS;
  skip.style.minWidth = HIT_CSS;
  skip.addEventListener('click', handlers.onSkip);
  const easier = doc.createElement('button');
  easier.type = 'button';
  easier.textContent = 'Try it easier';
  easier.style.cssText = 'font:inherit;padding:8px 20px;pointer-events:auto;';
  easier.style.minHeight = HIT_CSS;
  easier.style.minWidth = HIT_CSS;
  easier.addEventListener('click', handlers.onEasier);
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
  const nudge = doc.createElement('p');
  nudge.setAttribute('data-attempt-nudge', '');
  nudge.textContent = "Want a gentler go? Press 'Try it easier'.";
  nudge.hidden = true;
  for (const el of [kind, hint, ...(tipEl ? [tipEl] : []), nudge, retry, easier, skip])
    root.appendChild(el);

  return {
    root,
    retry,
    skip,
    easier,
    setGentle(value) {
      gentle = value;
      if (gentle) {
        easier.hidden = true;
        nudge.hidden = true;
      }
    },
    update(failedAttempts, finished) {
      const s = panelState(failedAttempts, finished);
      root.hidden = !(s.showHint || s.showRetry || s.showSkip);
      hint.hidden = !s.showHint;
      if (tipEl) tipEl.hidden = !s.showHint;
      retry.hidden = !s.showRetry;
      skip.hidden = !s.showSkip;
      easier.hidden = gentle || !s.showEasier;
      const showNudge = !gentle && !finished && failedAttempts >= 2;
      nudge.hidden = !showNudge;
    },
    focusTarget() {
      // Easier gets focus once per run, when the nudge first shows; never reset by retry.
      if (!nudge.hidden && !nudgeFocused) {
        nudgeFocused = true;
        return easier;
      }
      return retry;
    },
  };
}
