/**
 * A role=status DOM line that shows what a cue sounds like, for players who cannot hear it.
 * At most one caption per second; a newer one replaces the older. No animation, so reduced
 * motion needs nothing special. The node and the cue subscription go on destroy.
 */
import type { CueRecipe } from '../../core/audio/recipes';

/** Minimum gap between two captions. */
export const CAPTION_MIN_GAP_MS = 1000;
/** How long a caption stays before the line is cleared. */
export const CAPTION_HOLD_MS = 3000;

interface CaptionNode {
  textContent: string | null;
  className: string;
  style: { cssText: string };
  setAttribute(name: string, value: string): void;
  remove(): void;
}

export interface SoundCaptionOptions {
  doc: { createElement(tag: 'div'): unknown };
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
  el.style.cssText =
    'position:absolute;left:50%;bottom:1rem;transform:translateX(-50%);max-width:90%;' +
    'padding:0.25rem 0.75rem;border-radius:0.5rem;background:#1b2540;color:#e8eefc;' +
    'font:1rem sans-serif;text-align:center;pointer-events:none;';
  el.textContent = '';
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
    el.textContent = recipe.caption;
    stopTimer();
    timer = setTimer(() => {
      timer = null;
      el.textContent = '';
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
