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
