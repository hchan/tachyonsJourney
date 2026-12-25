/**
 * A short win line ("You did it!") on the UI root. It listens for SOUND_CUE_EVENT with the
 * 'success' payload, shows one kind line for about 1.8 s, then fades it out. One element, so
 * only one line is ever visible. With reduced motion on it just appears and disappears: no
 * transform, no transition. Fade only: no flashing and no red. Its home is upper-middle (`top:32%`
 * of the UI root, not of the stage frame). A won game stays on screen, so just before showing, it
 * reads the text and controls on the page and moves to a clear spot if home would cover any. When
 * the page has no room for it, the line gets smaller and may wrap, so it stays off the words. A game
 * can also name parts of its picture to keep off (askWinLineClear), where the line has room. It
 * slides as it fades only at home with room below; anywhere else it just fades. A resize or zoom
 * while it is up moves the page, so the line is placed again once that settles. The spot suits the
 * won game only, so dismissWinLine takes the line down at once when that game is left.
 */
import { SOUND_CUE_EVENT } from '../../core/audio/cueEvents';
import { uiFont } from '../../core/uiScale';
import { winLineFor } from '../../story/winLines';
import { bodyFontStack } from './fonts';

/** How long the line stays fully shown. */
export const WIN_HOLD_MS = 1800;
/** Length of the fade in and the fade out. */
export const WIN_FADE_MS = 400;
/** Wait before the line appears: the hidden state gets painted and the game writes its win text. */
export const WIN_KICK_MS = 50;
/** Wait after a resize before placing again: the games lay themselves out a frame or two later. */
export const WIN_SETTLE_MS = 100;
/** Room kept between the line and anything it must not cover. */
export const WIN_GAP_PX = 8;
/** A line made smaller to fit stays at least this big, unless the full size is smaller still. */
export const WIN_MIN_FONT_PX = 20;

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** A greyed-out control: covered only when there is no other room. */
  spare?: boolean;
}

/** How much worse it is to cover live text or a control than a greyed-out one. */
const LIVE_WEIGHT = 1000;

/** All boxes are measured from the UI root's top left corner. */
export interface WinScreen {
  /** The line at its home spot. */
  home: Box;
  /** The UI root. */
  area: Box;
  /** Text and controls the line must not cover. */
  busy: Box[];
  /** Parts of a game's picture to keep off too, where the line has room: see askWinLineClear. */
  art?: Box[];
}

/** A part of a game's picture, in CSS px in the window, as getBoundingClientRect() measures. */
export type ArtBox = Pick<Box, 'left' | 'top' | 'right' | 'bottom'>;

/** The games' requests to keep the line off their pictures. */
const asking = new Set<() => ArtBox[]>();

/**
 * Asks the line to keep off the parts of a game's picture that `art` names: the page cannot be read
 * for what a canvas shows. Asked each time the line is placed. Returns how to take this request
 * back; others stay, so a scene that starts before the last one has shut down keeps its own.
 */
export function askWinLineClear(art: () => ArtBox[]): () => void {
  const request = (): ArtBox[] => art();
  asking.add(request);
  return () => void asking.delete(request);
}

export interface Spot {
  left: number;
  top: number;
  /** Set when even the best spot covers live text or a control. */
  covers?: true;
}

/**
 * Top left corner for the line, or null to stay home. Home wins if clear, then the clear spot
 * nearest to it in height (centred before left before right), else the least covered one,
 * where greyed-out controls count for far less.
 */
export function clearSpot({ home, area, busy }: WinScreen): Spot | null {
  const width = home.right - home.left;
  const height = home.bottom - home.top;
  const gap = WIN_GAP_PX;
  const first = area.top + gap;
  const last = area.bottom - gap - height;
  const rows = [first, last, ...busy.flatMap((b) => [b.bottom + gap, b.top - gap - height])]
    .filter((top) => top >= first && top <= last)
    .sort((a, b) => Math.abs(a - home.top) - Math.abs(b - home.top));
  const overlap = (left: number, top: number, b: Box): number => {
    const x = Math.min(left + width, b.right + gap) - Math.max(left, b.left - gap);
    const y = Math.min(top + height, b.bottom + gap) - Math.max(top, b.top - gap);
    // Half a pixel of slack: a spot placed exactly against a box must count as clear.
    return x > 0.5 && y > 0.5 ? x * y : 0;
  };
  const covered = (left: number, top: number): number =>
    busy.reduce((sum, b) => sum + overlap(left, top, b) * (b.spare ? 1 : LIVE_WEIGHT), 0);

  let best = { left: home.left, top: home.top, cost: covered(home.left, home.top) };
  if (best.cost === 0) return null;
  for (const left of [home.left, area.left + gap, area.right - gap - width]) {
    for (const top of [home.top, ...rows]) {
      const cost = covered(left, top);
      if (cost === 0) return { left, top };
      if (cost < best.cost) best = { left, top, cost };
    }
  }
  const { left, top } = best;
  return busy.some((b) => !b.spare && overlap(left, top, b) > 0)
    ? { left, top, covers: true }
    : { left, top };
}

/** Reads the page around the line. Null when there is no layout to read (unit-test fakes). */
export function readScreen(node: unknown): WinScreen | null {
  const el = node as HTMLElement;
  const doc = el.ownerDocument;
  const root = el.parentElement;
  const view = doc?.defaultView;
  if (!doc || !root || !view) return null;
  const origin = root.getBoundingClientRect();
  const busy: Box[] = [];

  const shown = (from: Element): boolean => {
    for (let e: Element | null = from; e; e = e.parentElement) {
      const css = view.getComputedStyle(e);
      if (css.display === 'none' || css.visibility === 'hidden' || css.opacity === '0')
        return false;
    }
    return true;
  };
  // Only the part of a box that scrolling or clipping ancestors leave on screen counts.
  const add = (rect: DOMRect, from: Element): void => {
    let { left, top, right, bottom } = rect;
    for (let e: Element | null = from; e && e !== doc.body; e = e.parentElement) {
      const css = view.getComputedStyle(e);
      if (css.overflowX === 'visible' && css.overflowY === 'visible') continue;
      const clip = e.getBoundingClientRect();
      left = Math.max(left, clip.left);
      top = Math.max(top, clip.top);
      right = Math.min(right, clip.right);
      bottom = Math.min(bottom, clip.bottom);
    }
    // Under 2px is nothing to read (screen-reader-only text).
    if (right - left < 2 || bottom - top < 2) return;
    const box: Box = {
      left: left - origin.left,
      top: top - origin.top,
      right: right - origin.left,
      bottom: bottom - origin.top,
    };
    if (from.closest(':disabled, [aria-disabled="true"]')) box.spare = true;
    busy.push(box);
  };

  const walker = doc.createTreeWalker(doc.body, 4 /* NodeFilter.SHOW_TEXT */);
  const range = doc.createRange();
  for (let text = walker.nextNode(); text; text = walker.nextNode()) {
    const host = text.parentElement;
    if (!host || el.contains(host) || !text.textContent?.trim() || !shown(host)) continue;
    range.selectNodeContents(text);
    for (const rect of Array.from(range.getClientRects())) add(rect, host);
  }
  // A control is bigger than its words.
  for (const control of Array.from(doc.querySelectorAll('button, a[href], input, select'))) {
    if (shown(control)) add(control.getBoundingClientRect(), control);
  }

  const art = [...asking]
    .flatMap((ask) => ask())
    .map((b) => ({
      left: b.left - origin.left,
      top: b.top - origin.top,
      right: b.right - origin.left,
      bottom: b.bottom - origin.top,
    }));

  // offset*, not the client rect: the rise transform must not move the home spot.
  const { offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height } = el;
  return {
    home: { left, top, right: left + width, bottom: top + height },
    area: { left: 0, top: 0, right: origin.width, bottom: origin.height },
    busy,
    ...(art.length ? { art } : {}),
  };
}

interface WinNode {
  textContent: string | null;
  className: string;
  style: {
    cssText: string;
    opacity: string;
    transform: string;
    transition: string;
    left: string;
    right: string;
    top: string;
    margin: string;
    fontSize: string;
    padding: string;
    maxWidth: string;
    lineHeight: string;
  };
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
  /** Reads the page around the line, just before it appears. */
  screen?: (el: unknown) => WinScreen | null;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
  /** Its `resize` covers window resizing and browser zoom. Listened to only while a line is up. */
  view?: {
    addEventListener(type: 'resize', fn: () => void): void;
    removeEventListener(type: 'resize', fn: () => void): void;
  };
}

export interface WinMoment {
  destroy(): void;
}

/** The live line's take-down, by the `game.events` it listens on. */
const dismissers = new WeakMap<object, () => void>();

/**
 * The won game is being left, so its line goes before the next screen. A call, not an event:
 * `game.events` carries the sound cues. Does nothing when no line listens on `events`.
 */
export function dismissWinLine(events: object): void {
  dismissers.get(events)?.();
}

const RISE = 'translateY(0.75rem)';
/** RISE in px: how far below its spot the line reaches while it slides. */
const RISE_PX = 12;
const HOME_TOP = '32%';

const FULL_FONT = uiFont(1.4);
/** Smaller type: never over the full size, and not under WIN_MIN_FONT_PX to get there. */
const smallerFont = (rem: number): string =>
  `min(${FULL_FONT}, max(${WIN_MIN_FONT_PX}px, ${uiFont(rem)}))`;
/** The line's looks, best first. */
const SHAPES = [
  { fontSize: FULL_FONT, padding: '0.5rem 1.25rem', maxWidth: '70%', lineHeight: '' },
  // For a full page: each size on one line if it can, then wrapped narrower and taller.
  ...[1, 0.75].flatMap((rem) =>
    ['70%', '6.4em', '5em'].map((maxWidth) => ({
      fontSize: smallerFont(rem),
      padding: '0.15em 0.35em',
      maxWidth,
      lineHeight: '1.2',
    })),
  ),
] as const;

export function createWinMoment({
  doc,
  parent,
  events,
  reducedMotion = () => false,
  screen = readScreen,
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
  view = typeof window === 'undefined' ? undefined : window,
}: WinMomentOptions): WinMoment {
  const el = doc.createElement('div') as WinNode;
  el.className = 'win-moment';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.style.cssText =
    `position:absolute;left:0;right:0;top:${HOME_TOP};width:fit-content;max-width:${SHAPES[0].maxWidth};margin:0 auto;z-index:4;` +
    `padding:${SHAPES[0].padding};border-radius:0.75rem;background:#1b2540;color:#e8eefc;` +
    `font-family:${bodyFontStack()};font-size:${FULL_FONT};text-align:center;pointer-events:none;`;
  el.style.opacity = '0';
  el.textContent = '';
  parent.append(el);

  let wins = 0;
  let timer: unknown = null;
  const stopTimer = (): void => {
    if (timer !== null) clearTimer(timer);
    timer = null;
  };

  /** The line may slide: it is at home with room below. */
  let slide = false;
  let settle: unknown = null;
  const stopSettle = (): void => {
    if (settle !== null) clearTimer(settle);
    settle = null;
  };
  const onResize = (): void => {
    stopSettle();
    settle = setTimer(replace, WIN_SETTLE_MS);
  };
  const stopWatching = (): void => {
    view?.removeEventListener('resize', onResize);
    stopSettle();
  };

  const hide = (): void => {
    stopWatching();
    timer = null;
    el.textContent = '';
    el.style.opacity = '0';
  };

  /** At once, not a fade: the next screen must be clear. Also stops a line not yet shown. */
  const dismiss = (): void => {
    stopTimer();
    el.style.transition = 'none';
    el.style.transform = '';
    hide();
  };

  /**
   * Picks the first shape with a spot off live text and controls (the last shape if none has one),
   * and moves it there if home would cover something. A game's art counts as live text too, only if
   * that shape still has a spot with it: art never shrinks the line or puts it on words.
   * True when it has room to slide.
   */
  const place = (): boolean => {
    let seen: WinScreen | null = null;
    let spot: Spot | null = null;
    for (const shape of SHAPES) {
      // Back home first, so each line is measured from the same spot.
      Object.assign(el.style, { left: '0', right: '0', top: HOME_TOP, margin: '0 auto' }, shape);
      seen = screen(el);
      if (!seen) return true;
      spot = clearSpot(seen);
      if (!spot?.covers) break;
    }
    if (!seen) return true;
    if (seen.art && !spot?.covers) {
      const clear = { ...seen, busy: [...seen.busy, ...seen.art] };
      const offArt = clearSpot(clear);
      if (!offArt?.covers) [seen, spot] = [clear, offArt];
    }
    if (spot) {
      Object.assign(el.style, {
        left: `${spot.left}px`,
        right: 'auto',
        top: `${spot.top}px`,
        margin: '0',
      });
      return false;
    }
    const low = { ...seen.home, bottom: seen.home.bottom + RISE_PX };
    return clearSpot({ ...seen, home: low }) === null;
  };

  /** After a resize. The fade and the hold run on, and the words stay, so it is not read again. */
  const replace = (): void => {
    settle = null;
    // A line that has had to leave home stops sliding, and one that never slid does not start.
    slide = place() && slide;
    if (!slide) el.style.transform = '';
  };

  const show = (): void => {
    const calm = reducedMotion();
    const wasShown = el.textContent !== '' && el.textContent !== null;
    stopTimer();
    el.textContent = winLineFor(wins++);
    view?.addEventListener('resize', onResize);
    if (calm) {
      slide = false;
      el.style.transition = '';
      el.style.transform = '';
      if (!wasShown) el.style.opacity = '0';
      timer = setTimer(() => {
        place();
        el.style.opacity = '1';
        // The hold still ends WIN_HOLD_MS after the win.
        timer = setTimer(hide, WIN_HOLD_MS - WIN_KICK_MS);
      }, WIN_KICK_MS);
      return;
    }
    if (!wasShown) {
      el.style.transition = 'none';
      el.style.opacity = '0';
      el.style.transform = RISE;
    }
    timer = setTimer(() => {
      slide = place();
      const fade = `opacity ${WIN_FADE_MS}ms ease`;
      el.style.transition = slide ? `${fade}, transform ${WIN_FADE_MS}ms ease` : fade;
      el.style.opacity = '1';
      el.style.transform = slide ? 'translateY(0)' : '';
      timer = setTimer(() => {
        el.style.opacity = '0';
        if (slide) el.style.transform = RISE;
        timer = setTimer(hide, WIN_FADE_MS);
      }, WIN_HOLD_MS);
    }, WIN_KICK_MS);
  };

  const onCue = (payload: unknown): void => {
    if (payload === 'success') show();
  };
  events.on(SOUND_CUE_EVENT, onCue);
  dismissers.set(events, dismiss);

  let destroyed = false;
  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      events.off(SOUND_CUE_EVENT, onCue);
      dismissers.delete(events);
      stopTimer();
      stopWatching();
      el.remove();
    },
  };
}
