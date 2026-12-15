import type { ChapterArt } from '../../story/types';
import {
  getThreeHost,
  type GameLike,
  type OnceEmitterLike,
  type ThreeHost,
} from '../../three/ThreeHost';
import type { ChapterStage } from '../../three/stages/ChapterStage';

export interface StoryStageRequest {
  readonly game: GameLike;
  /** The scene's event emitter: the host disposes the stage on its `shutdown`. */
  readonly events: OnceEmitterLike;
  readonly art: ChapterArt | undefined;
  readonly reducedMotion: boolean;
  /** False once the scene shut down or restarted: a late stage is then never mounted. */
  readonly isCurrent: () => boolean;
}

function webgl2Available(): boolean {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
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
  const off = host.onContextChange((lost) => {
    if (fired) return;
    if (!lost) return cancel();
    if (pending) return;
    pending = true;
    handle = w.setTimer(() => {
      pending = false;
      fired = true;
      w.onFallback();
    }, w.timeoutMs ?? CONTEXT_LOSS_FALLBACK_MS);
  });
  if (host.isContextLost && !pending && !fired) {
    pending = true;
    handle = w.setTimer(() => {
      pending = false;
      fired = true;
      w.onFallback();
    }, w.timeoutMs ?? CONTEXT_LOSS_FALLBACK_MS);
  }
  return () => {
    off();
    cancel();
  };
}
