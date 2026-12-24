import {
  getThreeHost,
  type GameLike,
  type OnceEmitterLike,
  type ThreeHost,
} from '../../../three/ThreeHost';
import type { StringStage } from '../../../three/stages/StringStage';

export interface StringStageRequest {
  readonly game: GameLike;
  /** The scene's event emitter: the host disposes the stage on its `shutdown`. */
  readonly events: OnceEmitterLike;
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
 * Builds the 3D string and mounts it behind the string game. `StringStage` is a lazy import,
 * like the story stages in `scenes/storyStage.ts`. Returns the stage, or undefined when there
 * is nothing to show (no WebGL2, load failure, or stale scene): the 2D game needs no 3D.
 */
export async function mountStringStage(req: StringStageRequest): Promise<StringStage | undefined> {
  let stage: StringStage | undefined;
  let host: ThreeHost | undefined;
  try {
    if (!webgl2Available()) return undefined;
    const [ready, mod] = await Promise.all([
      getThreeHost(req.game),
      import('../../../three/stages/StringStage'),
    ]);
    if (!req.isCurrent()) return undefined;
    host = ready;
    stage = new mod.StringStage(host.three, { reducedMotion: req.reducedMotion });
    host.mountForScene(req.events, stage);
    return stage;
  } catch (error) {
    if (import.meta.env.DEV) console.error('stringStage: 3D string did not load, playing in 2D', error);
    try {
      if (host && stage) host.unmount(stage);
      else stage?.dispose();
    } catch {
      // already disposed: nothing more to free
    }
    return undefined;
  }
}
