/**
 * A role=status DOM line that shows what a cue sounds like, for players who cannot hear it.
 * At most one caption per second; a newer one replaces the older. No animation, so reduced
 * motion needs nothing special. The node and the cue subscription go on destroy.
 * With no words the box has zero opacity, so no empty pill is drawn. It is never display:none or
 * visibility:hidden, which can stop screen readers announcing the next caption.
 * It is one line at the top of the stage; CAPTION_CLEAR is the room it needs there.
 * It is centred, unless a game asks for the place beside Menu: see askCaptionAside.
 * Over the full-window screens it is lifted above them, and they leave it its line: see SCREEN_CSS.
 * The title screen does the same for itself: see TITLE_CAPTION_CSS in TitleScene.
 */
import type { CueRecipe } from '../../core/audio/recipes';
import { uiFont } from '../../core/uiScale';
import { bodyFontStack } from './fonts';

/** Minimum gap between two captions. */
export const CAPTION_MIN_GAP_MS = 1000;
/** How long a caption stays before the line is cleared. */
export const CAPTION_HOLD_MS = 3000;

const TOP = 'max(0.75rem, env(safe-area-inset-top))';
const PAD = '0.25rem';
const LINE_HEIGHT = 1.2;

const CENTRED = `left:50%;transform:translateX(-50%);padding:${PAD} 0.75rem;font-size:${uiFont(1)};`;
/**
 * Room for the Menu button at the right edge: 3 font sizes, 1rem and 3px, and never less than the
 * 58px that Menu's smallest box (46px) needs.
 */
const MENU_ROOM = `max(calc(${uiFont(3)} + 1rem + 3px), 58px)`;
/** Beside the Menu button. The sides are narrower than centred. */
const ASIDE = `right:${MENU_ROOM};padding:${PAD} min(0.75rem, 0.5em);`;
/**
 * Beside Menu at the largest text size, a frame under 450px tall also stops the font short (16px in
 * a 360px frame), or the longest caption would still reach ch03's flag ledge at 640x360.
 */
const SHORT_FONT = `font-size:min(${uiFont(1)}, max(16px, calc(var(--stage-h, 100vh) / 9 - 24px)));`;

/** The requests for the place beside Menu, and how to move each caption when they change. */
const asking = new Set<() => boolean>();
const placers = new Set<() => void>();
const placeAll = (): void => placers.forEach((place) => place());

/**
 * Asks for captions beside Menu whenever `when` says so, for a game whose picture a centred line
 * would cover. Returns how to take this request back; others stay, so a scene that starts before
 * the last one has shut down keeps its own.
 */
export function askCaptionAside(when: () => boolean): () => void {
  const request = (): boolean => when();
  asking.add(request);
  placeAll();
  return () => {
    if (asking.delete(request)) placeAll();
  };
}

/**
 * Height to leave free at the top of the stage so that nothing below covers the caption:
 * its top, one line, both paddings, and a gap the size of one padding.
 */
export const CAPTION_CLEAR = `calc(${TOP} + ${uiFont(1)} * ${LINE_HEIGHT} + ${PAD} * 2 + ${PAD})`;

/** The full-window dimmed screens, each a child of the UI root at z-index 9. */
const SCREENS = ':is(.ending-choice, .ending, section[aria-label="Fact card"])';
const CLEAR_LINE = `${CAPTION_CLEAR} solid transparent`;
const STAGE_W = 'var(--stage-w, 100vw)';
/**
 * While one of SCREENS is up (T-1976): the caption sits above it, under the dialogs (20), centred in
 * the room left of Menu. The screen starts its scroll box below the caption's line, so no words or
 * button pass under it. A tall window at normal text size leaves the same room at the
 * bottom of the two centred screens, which then stay where they were. A stylesheet, not place():
 * a screen can open while a caption is already showing.
 */
const SCREEN_CSS = `
.ui-root:has(> ${SCREENS}) > .sound-caption { z-index:10 !important;left:calc(50% - ${MENU_ROOM} / 2) !important;right:auto !important;transform:translateX(-50%) !important;max-width:min(90%, calc(${STAGE_W} - ${MENU_ROOM} - 0.5rem)) !important; }
.ui-root > ${SCREENS} { border-top:${CLEAR_LINE}; }
@media (min-height: 576px) { html[data-text-size="normal"] .ui-root > :is(.ending-choice, section[aria-label="Fact card"]) { border-bottom:${CLEAR_LINE}; } }
`;

interface CaptionNode {
  textContent: string | null;
  className: string;
  style: { cssText: string; opacity: string };
  setAttribute(name: string, value: string): void;
  remove(): void;
}

export interface SoundCaptionOptions {
  doc: {
    createElement(tag: 'div' | 'style'): unknown;
    /** Takes SCREEN_CSS. */
    head?: { append(...nodes: unknown[]): void };
    /** Read for the text size (`data-text-size`, set by applySettings). */
    documentElement?: { getAttribute(name: string): string | null };
  };
  /** The UI root, from `uiRootFor(game).el`. */
  parent: { append(...nodes: unknown[]): void };
  synth: { onCue(fn: (recipe: Pick<CueRecipe, 'caption'>) => void): () => void };
  now?: () => number;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
}

export interface SoundCaption {
  destroy(): void;
}

export function createSoundCaption({
  doc,
  parent,
  synth,
  now = () => performance.now(),
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
}: SoundCaptionOptions): SoundCaption {
  const el = doc.createElement('div') as CaptionNode;
  el.className = 'sound-caption';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  // max-content: with only left:50% the box would be capped at half the stage and could wrap.
  const base =
    `position:absolute;top:${TOP};width:max-content;max-width:90%;z-index:4;` +
    'border-radius:0.5rem;background:#1b2540;color:#e8eefc;' +
    `font-family:${bodyFontStack()};line-height:${LINE_HEIGHT};` +
    'text-align:center;pointer-events:none;';
  let shown = '';
  // Asked each time: a game's answer changes with the frame, and the player can change the text size.
  const place = (): void => {
    const aside = [...asking].some((ask) => ask());
    const largest = doc.documentElement?.getAttribute('data-text-size') === 'max';
    const aimed = aside ? ASIDE + (largest ? SHORT_FONT : `font-size:${uiFont(1)};`) : CENTRED;
    el.style.cssText = base + aimed;
    el.style.opacity = shown ? '1' : '0';
  };
  const show = (words: string): void => {
    shown = words;
    el.textContent = words;
    place();
  };
  show('');
  parent.append(el);
  const sheet = doc.head
    ? (doc.createElement('style') as { textContent: string | null; remove(): void })
    : null;
  if (sheet) {
    sheet.textContent = SCREEN_CSS;
    doc.head?.append(sheet);
  }
  placers.add(place);

  let last = -Infinity;
  let timer: unknown = null;
  const stopTimer = (): void => {
    if (timer !== null) clearTimer(timer);
    timer = null;
  };
  const stop = synth.onCue((recipe) => {
    const t = now();
    if (t - last < CAPTION_MIN_GAP_MS) return;
    last = t;
    show(recipe.caption);
    stopTimer();
    timer = setTimer(() => {
      timer = null;
      show('');
    }, CAPTION_HOLD_MS);
  });

  let destroyed = false;
  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      placers.delete(place);
      stop();
      stopTimer();
      el.remove();
      sheet?.remove();
    },
  };
}
