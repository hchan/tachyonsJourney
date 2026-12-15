import type { SceneRunner } from '../Director';
import type { SceneKey } from '../scenes/keys';

/**
 * Phaser's emitter takes a context argument, which Node's EventEmitter ignores. As in
 * Phaser, `on` listeners stay until `off`; only `once` listeners are removed after firing.
 */
export class SceneEvents {
  private readonly subs: Array<{
    e: string;
    fn: (...a: unknown[]) => void;
    ctx: unknown;
    once: boolean;
  }> = [];
  on(e: string, fn: (...a: unknown[]) => void, ctx?: unknown): this {
    this.subs.push({ e, fn, ctx, once: false });
    return this;
  }
  once(e: string, fn: (...a: unknown[]) => void, ctx?: unknown): this {
    this.subs.push({ e, fn, ctx, once: true });
    return this;
  }
  off(e: string, fn: (...a: unknown[]) => void, ctx?: unknown): this {
    const i = this.subs.findIndex((s) => s.e === e && s.fn === fn && s.ctx === ctx);
    if (i >= 0) this.subs.splice(i, 1);
    return this;
  }
  emit(e: string, ...args: unknown[]): void {
    for (const s of this.subs.filter((x) => x.e === e)) {
      if (s.once) this.off(e, s.fn, s.ctx);
      s.fn.apply(s.ctx, args);
    }
  }
  listenerCount(e: string): number {
    return this.subs.filter((s) => s.e === e).length;
  }
}

export interface StartedScene {
  readonly key: SceneKey;
  readonly data?: object;
}

/** Builds a scene for a started key and returns the events it shuts down on (if it has any). */
export type SceneFactory = (data: object | undefined) => SceneEvents | undefined;

export interface FakeSceneManager extends SceneRunner {
  readonly starts: StartedScene[];
  last(): StartedScene;
  /** Keys of scenes started and not yet stopped. */
  running(): SceneKey[];
}

/**
 * A scene runner for the real Director. `start` builds the scene through its factory (keys
 * without one run as a no-op scene); `stop` emits `shutdown` on that scene's events, as
 * Phaser does when the Director stops a scene. Nothing here shuts a scene down by hand.
 * `emitShutdown: false` simulates a runner that forgets to (a mutation for leak tests).
 */
export function fakeSceneManager(
  factories: Partial<Record<SceneKey, SceneFactory>> = {},
  options: { readonly emitShutdown?: boolean } = {},
): FakeSceneManager {
  const starts: StartedScene[] = [];
  const live = new Map<SceneKey, SceneEvents | undefined>();
  return {
    starts,
    last() {
      const s = starts[starts.length - 1];
      if (s === undefined) throw new Error('no scene started');
      return s;
    },
    running: () => [...live.keys()],
    start(key, data) {
      starts.push({ key, data });
      live.set(key, factories[key]?.(data));
    },
    stop(key) {
      const events = live.get(key);
      live.delete(key);
      if (options.emitShutdown !== false) events?.emit('shutdown');
    },
  };
}
