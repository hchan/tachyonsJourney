import type { SceneRunner } from '../Director';
import { SceneKey } from './keys';

/**
 * The Director only stops scenes it started, but the Title scene is started by Preload and
 * Ending. This wraps the Phaser runner so that any Director scene start first closes a running
 * Title (its DOM and backdrop would otherwise stay over the game). Title never closes itself.
 */
export function closeTitleOnStart(runner: SceneRunner, isRunning: (key: SceneKey) => boolean): SceneRunner {
  return {
    start(key, data) {
      if (key !== SceneKey.Title && isRunning(SceneKey.Title)) runner.stop(SceneKey.Title);
      runner.start(key, data);
    },
    stop(key) {
      runner.stop(key);
    },
    pause: runner.pause ? (key) => runner.pause?.(key) : undefined,
    resume: runner.resume ? (key) => runner.resume?.(key) : undefined,
  };
}
