/**
 * Testable boot wrapper: safe storage, and a kind fatal message when the game
 * cannot start. Before the Title has started, an uncaught error or rejection
 * shows the message (once); afterwards errors are only logged.
 */
import type { StorageLike } from '../core/save';
import { safeStorage } from '../core/safeStorage';
import { showFatalMessage } from './ui/FatalMessage';

/** The slice of window the guard uses. */
export interface GuardWindow {
  addEventListener(type: 'error' | 'unhandledrejection', fn: (e: unknown) => void): void;
  removeEventListener(type: 'error' | 'unhandledrejection', fn: (e: unknown) => void): void;
}

export interface BootGuardDeps {
  doc: Document;
  win: GuardWindow;
  /** Where the message goes (e.g. document.body). */
  host: HTMLElement;
  reload(): void;
  /** Real storage getter, e.g. () => window.localStorage. May throw. */
  getStorage(): StorageLike;
  /** True when WebGL or canvas rendering is available. */
  canRender(): boolean;
  log?(message: string, error: unknown): void;
}

export interface BootGuard {
  /** Never throws; falls back to memory. */
  storage: StorageLike;
  /** Runs create(); on a throw, or with no renderer, shows the message and returns null. */
  boot<T>(create: () => T): T | null;
  /** Call once the Title has started: later errors are only logged. */
  markStarted(): void;
  destroy(): void;
}

export function createBootGuard(deps: BootGuardDeps): BootGuard {
  const log = deps.log ?? ((m, e) => console.error(m, e));
  let started = false;
  const fatal = (): void => void showFatalMessage(deps.doc, deps.host, { reload: deps.reload });
  const onProblem = (e: unknown): void => {
    log('Uncaught error', e);
    if (!started) fatal();
  };
  deps.win.addEventListener('error', onProblem);
  deps.win.addEventListener('unhandledrejection', onProblem);

  return {
    storage: safeStorage(deps.getStorage),
    boot<T>(create: () => T): T | null {
      if (!deps.canRender()) {
        log('No WebGL or canvas', null);
        fatal();
        return null;
      }
      try {
        return create();
      } catch (e) {
        log('Game could not start', e);
        fatal();
        return null;
      }
    },
    markStarted() {
      started = true;
    },
    destroy() {
      deps.win.removeEventListener('error', onProblem);
      deps.win.removeEventListener('unhandledrejection', onProblem);
    },
  };
}

/** Real-browser check: a WebGL or 2D canvas context can be made. */
export function browserCanRender(doc: Document): boolean {
  try {
    const c = doc.createElement('canvas');
    return Boolean(c.getContext('webgl2') ?? c.getContext('webgl') ?? c.getContext('2d'));
  } catch {
    return false;
  }
}

/** The slice of a Phaser game that `markStartedAfterTitle` needs (structural, so tests can fake it). */
export interface StartedGame {
  readonly events: { once(event: string, fn: () => void): unknown };
  readonly scene: {
    getScene(key: string): { events: { once(event: string, fn: () => void): unknown } } | null;
    isActive(key: string): boolean;
  };
}

/**
 * Runs `fn` once, after the game's READY event and the Title's `create` (at once if the Title is
 * already running at READY). The scene manager only knows the Title after READY (before that
 * `getScene` returns null), so a caller must never look it up earlier.
 */
export function onTitleCreated(game: StartedGame, titleKey: string, fn: () => void): void {
  game.events.once('ready', () => {
    if (game.scene.isActive(titleKey)) fn();
    else game.scene.getScene(titleKey)?.events.once('create', fn);
  });
}

/** Calls `guard.markStarted()` once the Title has been created. */
export function markStartedAfterTitle(
  game: StartedGame,
  guard: Pick<BootGuard, 'markStarted'>,
  titleKey: string,
): void {
  onTitleCreated(game, titleKey, () => guard.markStarted());
}
