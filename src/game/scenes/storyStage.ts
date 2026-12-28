import type { StagedArt, StoryLine } from '../../story/types';
import {
  getThreeHost,
  type GameLike,
  type OnceEmitterLike,
  type ThreeHost,
} from '../../three/ThreeHost';
import type { ChapterStage, ClearBand } from '../../three/stages/ChapterStage';
import { CAPTION_CLEAR } from '../ui/SoundCaption';
import { speakerName } from '../ui/speakers';
import { webgl2Available } from '../webgl2Available';

export interface StoryStageRequest {
  readonly game: GameLike;
  /** The scene's event emitter: the host disposes the stage on its `shutdown`. */
  readonly events: OnceEmitterLike;
  readonly art: StagedArt | undefined;
  readonly reducedMotion: boolean;
  /** False once the scene shut down or restarted: a late stage is then never mounted. */
  readonly isCurrent: () => boolean;
}

/**
 * Builds the chapter's 3D stage and mounts it behind the story beat. `ChapterStage` is a
 * lazy import so the entry chunk stays small. Returns the stage, or undefined when the
 * caller should draw the Phaser star field instead (no WebGL2, load failure, or stale scene).
 */
export async function mountStoryStage(req: StoryStageRequest): Promise<ChapterStage | undefined> {
  let stage: ChapterStage | undefined;
  let host: ThreeHost | undefined;
  try {
    if (!webgl2Available()) return undefined;
    const [h, mod] = await Promise.all([
      getThreeHost(req.game),
      import('../../three/stages/ChapterStage'),
    ]);
    host = h;
    if (!req.isCurrent()) return undefined;
    stage = new mod.ChapterStage(host.three, req.art, { reducedMotion: req.reducedMotion });
    host.mountForScene(req.events, stage);
    return stage;
  } catch (error) {
    if (import.meta.env.DEV)
      console.error('storyStage: 3D backdrop failed, using the star field', error);
    try {
      if (stage) {
        if (host) host.unmount(stage);
        else stage.dispose();
      }
    } catch {
      // already disposed or never mounted: nothing more to free
    }
    return undefined;
  }
}

/**
 * The part of the picture left free by the sound caption at the top and by the dialogue box at its
 * tallest for these lines, so it is the same for every line of a beat. `box` and the caption are
 * measured inside `root`, the picture-sized UI layer. Null while the box is hidden, or is the
 * portrait sheet below the picture.
 */
export function measureClearBand(
  box: HTMLElement,
  root: HTMLElement,
  lines: readonly StoryLine[],
): ClearBand | null {
  const height = root.clientHeight;
  if (!height || box.offsetParent !== root) return null;
  let top = box.offsetTop;
  for (const line of lines) {
    // A copy takes the same styles and wraps the same way; it is gone again before anything draws.
    const copy = box.cloneNode(true) as HTMLElement;
    copy.setAttribute('aria-hidden', 'true');
    copy.style.visibility = 'hidden';
    const speaker = copy.querySelector<HTMLElement>('.dialogue-box__speaker');
    const text = copy.querySelector<HTMLElement>('.dialogue-box__text');
    const name = speakerName(line.speaker);
    if (speaker) {
      speaker.textContent = name ?? '';
      speaker.style.display = name === null ? 'none' : '';
    }
    if (text) text.textContent = line.text;
    root.append(copy);
    top = Math.min(top, copy.offsetTop);
    copy.remove();
  }
  const caption = box.ownerDocument.createElement('div');
  Object.assign(caption.style, {
    position: 'absolute',
    visibility: 'hidden',
    height: CAPTION_CLEAR,
  });
  root.append(caption);
  const captionHeight = caption.offsetHeight;
  caption.remove();
  return { top: captionHeight / height, bottom: top / height };
}

/**
 * Gives `apply` the free part of the picture now and again when the window or the text size
 * changes. Returns the way to stop watching.
 */
export function watchClearBand(
  box: HTMLElement | undefined,
  root: HTMLElement,
  lines: readonly StoryLine[],
  apply: (band: ClearBand) => void,
): () => void {
  const view = box?.ownerDocument?.defaultView;
  if (!box || !view) return () => {};
  let last = '';
  const measure = (): void => {
    const band = measureClearBand(box, root, lines);
    // The box changes height with every line; the free part does not.
    const key = JSON.stringify(band);
    if (!band || key === last) return;
    last = key;
    apply(band);
  };
  measure();
  if (!view.ResizeObserver) return () => {};
  const observer = new view.ResizeObserver(measure);
  observer.observe(box);
  observer.observe(root);
  return () => observer.disconnect();
}

/** How long the context may stay lost before the star field takes over. */
export const CONTEXT_LOSS_FALLBACK_MS = 2000;

/** Star fallback fade: always a fade, never a cut; shorter and without twinkle when reduced. */
export function starFallbackFade(reducedMotion: boolean): {
  readonly durationMs: number;
  readonly twinkle: boolean;
} {
  return reducedMotion ? { durationMs: 300, twinkle: false } : { durationMs: 800, twinkle: true };
}

export interface ContextLossWatch {
  readonly timeoutMs?: number;
  /** Called once, after the context has stayed lost for the timeout. Never undone (no flip-flop). */
  readonly onFallback: () => void;
  readonly setTimer: (fn: () => void, ms: number) => unknown;
  readonly clearTimer: (handle: unknown) => void;
}

/**
 * Starts a timer when the host loses its context and cancels it on restore; fires
 * `onFallback` once if the loss lasts the timeout. Returns an unsubscribe that also
 * cancels a pending timer.
 */
export function watchContextLoss(host: ThreeHost, w: ContextLossWatch): () => void {
  let handle: unknown;
  let pending = false;
  let fired = false;
  const cancel = (): void => {
    if (pending) w.clearTimer(handle);
    pending = false;
  };
  const arm = (): void => {
    pending = true;
    handle = w.setTimer(() => {
      pending = false;
      fired = true;
      w.onFallback();
    }, w.timeoutMs ?? CONTEXT_LOSS_FALLBACK_MS);
  };
  const off = host.onContextChange((lost) => {
    if (fired) return;
    if (!lost) return cancel();
    if (pending) return;
    arm();
  });
  if (host.isContextLost && !pending && !fired) arm();
  return () => {
    off();
    cancel();
  };
}
