/**
 * A role=status DOM line that shows what a cue sounds like, for players who cannot hear it.
 * At most one caption per second; a newer one replaces the older. No animation, so reduced
 * motion needs nothing special. The node and the cue subscription go on destroy.
 * With no words the box has zero opacity, so no empty pill is drawn. It is never display:none or
 * visibility:hidden, which can stop screen readers announcing the next caption.
 * It is one line at the top of the stage; CAPTION_CLEAR is the room it needs there.
 * It is centred, except at the largest text size: see LARGEST.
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
 * At the largest text size a centred line covers the flag at the top of ch03's climb, so it ends
 * beside the Menu button instead: 3 font sizes and 1rem from the right edge. A frame under 450px
 * tall also stops the font short (16px in a 360px frame) and the sides are narrower, or the longest
 * caption would still reach the flag ledge at 640x360.
 */
const LARGEST =
  `right:calc(${uiFont(3)} + 1rem);padding:${PAD} min(0.75rem, 0.5em);` +
  `font-size:min(${uiFont(1)}, max(16px, calc(var(--stage-h, 100vh) / 9 - 24px)));`;

/**
 * Height to leave free at the top of the stage so that nothing below covers the caption:
 * its top, one line, both paddings, and a gap the size of one padding.
 */
export const CAPTION_CLEAR = `calc(${TOP} + ${uiFont(1)} * ${LINE_HEIGHT} + ${PAD} * 2 + ${PAD})`;

interface CaptionNode {
  textContent: string | null;
  className: string;
  style: { cssText: string; opacity: string };
  setAttribute(name: string, value: string): void;
  remove(): void;
}

export interface SoundCaptionOptions {
  doc: {
    createElement(tag: 'div'): unknown;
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
  const show = (words: string): void => {
    el.textContent = words;
    // Read each time: the player can change the text size at any point.
    const largest = doc.documentElement?.getAttribute('data-text-size') === 'max';
    el.style.cssText = base + (largest ? LARGEST : CENTRED);
    el.style.opacity = words ? '1' : '0';
  };
  show('');
  parent.append(el);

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
      stop();
      stopTimer();
      el.remove();
    },
  };
}
