/**
 * A short win line ("You did it!") on the UI root. It listens for SOUND_CUE_EVENT with the
 * 'success' payload, shows one kind line for about 1.8 s, then fades it out. One element, so
 * only one line is ever visible. With reduced motion on it just appears and disappears: no
 * transform, no transition. Fade only: no flashing and no red. Sits upper-middle (`top:32%` of the
 * UI root, not of the stage frame) so it stays clear of the mission line and the sound caption at the top.
 */
import { SOUND_CUE_EVENT } from '../../core/audio/cueEvents';
import { uiFont } from '../../core/uiScale';
import { winLineFor } from '../../story/winLines';
import { bodyFontStack } from './fonts';

/** How long the line stays fully shown. */
export const WIN_HOLD_MS = 1800;
/** Length of the fade in and the fade out. */
export const WIN_FADE_MS = 400;
/** Wait before the fade-in starts, so the browser has painted the hidden state first. */
export const WIN_KICK_MS = 50;

interface WinNode {
  textContent: string | null;
  className: string;
  style: { cssText: string; opacity: string; transform: string; transition: string };
  setAttribute(name: string, value: string): void;
  remove(): void;
}

export interface WinMomentOptions {
  doc: { createElement(tag: 'div'): unknown };
  /** The UI root, from `uiRootFor(game).el`. */
  parent: { append(...nodes: unknown[]): void };
  /** `game.events`. */
  events: {
    on(event: string, fn: (payload: unknown) => void): unknown;
    off(event: string, fn: (payload: unknown) => void): unknown;
  };
  /** Read when a line is shown (registry `reducedMotion`). */
  reducedMotion?: () => boolean;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
}

export interface WinMoment {
  destroy(): void;
}

const RISE = 'translateY(0.75rem)';

export function createWinMoment({
  doc,
  parent,
  events,
  reducedMotion = () => false,
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
}: WinMomentOptions): WinMoment {
  const el = doc.createElement('div') as WinNode;
  el.className = 'win-moment';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.style.cssText =
    'position:absolute;left:0;right:0;top:32%;width:fit-content;max-width:70%;margin:0 auto;z-index:4;' +
    'padding:0.5rem 1.25rem;border-radius:0.75rem;background:#1b2540;color:#e8eefc;' +
    `font-family:${bodyFontStack()};font-size:${uiFont(1.4)};text-align:center;pointer-events:none;`;
  el.style.opacity = '0';
  el.textContent = '';
  parent.append(el);

  let wins = 0;
  let timer: unknown = null;
  const stopTimer = (): void => {
    if (timer !== null) clearTimer(timer);
    timer = null;
  };

  const hide = (): void => {
    timer = null;
    el.textContent = '';
    el.style.opacity = '0';
  };

  const show = (): void => {
    const calm = reducedMotion();
    const wasShown = el.textContent !== '' && el.textContent !== null;
    stopTimer();
    el.textContent = winLineFor(wins++);
    if (calm) {
      el.style.transition = '';
      el.style.transform = '';
      el.style.opacity = '1';
      timer = setTimer(hide, WIN_HOLD_MS);
      return;
    }
    const fade = `opacity ${WIN_FADE_MS}ms ease, transform ${WIN_FADE_MS}ms ease`;
    if (!wasShown) {
      el.style.transition = 'none';
      el.style.opacity = '0';
      el.style.transform = RISE;
    }
    const fadeOut = (): void => {
      el.style.transition = fade;
      el.style.opacity = '0';
      el.style.transform = RISE;
      timer = setTimer(hide, WIN_FADE_MS);
    };
    timer = setTimer(() => {
      el.style.transition = fade;
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
      timer = setTimer(fadeOut, WIN_HOLD_MS);
    }, WIN_KICK_MS);
  };

  const onCue = (payload: unknown): void => {
    if (payload === 'success') show();
  };
  events.on(SOUND_CUE_EVENT, onCue);

  let destroyed = false;
  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      events.off(SOUND_CUE_EVENT, onCue);
      stopTimer();
      el.remove();
    },
  };
}
