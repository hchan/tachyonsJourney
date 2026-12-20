import { resolveReducedMotion, textScale } from '../../core/settings';
import { plainDisplayFontStack } from './fonts';
import type { Settings } from '../../story/types';

/** Writes settings onto the root element so CSS and rem units follow them in every scene. */
export function applySettings(
  root: HTMLElement,
  settings: Settings,
  osPrefersReduced: boolean,
): void {
  root.style.fontSize = `${Math.round(textScale(settings.textSize) * 100)}%`;
  root.setAttribute('data-text-size', settings.textSize);
  root.setAttribute('data-high-contrast', settings.highContrast ? 'true' : 'false');
  root.setAttribute('data-plain-font', settings.plainFont ? 'true' : 'false');
  if (settings.plainFont) root.style.setProperty('--tj-display-font', plainDisplayFontStack());
  else root.style.removeProperty('--tj-display-font');
  root.setAttribute(
    'data-reduced-motion',
    resolveReducedMotion(settings, osPrefersReduced) ? 'true' : 'false',
  );
}

const QUERY = '(prefers-reduced-motion: reduce)';

/** Never throws; false when matchMedia is missing. */
export function readOsReducedMotion(win: Window): boolean {
  try {
    return typeof win.matchMedia === 'function' ? win.matchMedia(QUERY).matches === true : false;
  } catch {
    return false;
  }
}

/** Calls fn with the new value on every OS change. Returns the remover. */
export function watchOsReducedMotion(win: Window, fn: (reduced: boolean) => void): () => void {
  if (typeof win.matchMedia !== 'function') return () => {};
  let mql: MediaQueryList;
  try {
    mql = win.matchMedia(QUERY);
  } catch {
    return () => {};
  }
  const listener = (e: MediaQueryListEvent): void => fn(e.matches);
  try {
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', listener);
      return () => {
        try {
          mql.removeEventListener('change', listener);
        } catch {
          /* ignore */
        }
      };
    }
    if (typeof mql.addListener === 'function') {
      mql.addListener(listener);
      return () => {
        try {
          mql.removeListener(listener);
        } catch {
          /* ignore */
        }
      };
    }
  } catch {
    /* fall through */
  }
  return () => {};
}
