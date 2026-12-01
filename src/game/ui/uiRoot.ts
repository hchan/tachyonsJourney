import { computeUiScale } from '../../core/uiScale';
import {
  createStageFrame,
  type Emitter,
  type FrameCanvas,
  type FrameDoc,
  type FrameElement,
  type StageFrame,
  type WindowLike,
} from './stageFrame';

/** Class of the root element for DOM overlays. */
export const UI_ROOT_CLASS = 'ui-root';

interface StyleTarget {
  style: { setProperty(name: string, value: string): void; removeProperty(name: string): unknown };
}

/** The slice of a Phaser Game that uiRootFor needs. */
export interface UiGameLike {
  readonly canvas: FrameCanvas;
  readonly scale: Emitter;
  readonly events: Emitter & { once(event: string, fn: () => void): unknown };
}

export interface UiEnv {
  readonly doc: FrameDoc & { readonly documentElement: StyleTarget };
  readonly win: WindowLike;
}

export interface UiRoot {
  readonly el: FrameElement;
  /** Re-measures the canvas, moves the root onto it and refreshes the CSS variables. */
  sync(): void;
}

const roots = new WeakMap<object, { root: UiRoot; destroy(): void }>();

function browserEnv(): UiEnv {
  return { doc: document as unknown as UiEnv['doc'], win: window };
}

const VARS = ['--ui-scale', '--stage-w', '--stage-h'] as const;

/**
 * The one `.ui-root` of a game: an overlay box that tracks the canvas box (not the window),
 * `pointer-events:none` so the canvas keeps input; children opt in with `pointer-events:auto`.
 * Sets `--ui-scale`, `--stage-w` and `--stage-h` on the root and on `<html>`. Created lazily
 * on the first call, the same element is returned afterwards, and it is removed (node and
 * listeners) when the game is destroyed. Safe to call before or after scenes start.
 */
export function uiRootFor(game: UiGameLike, env: UiEnv = browserEnv()): UiRoot {
  const existing = roots.get(game);
  if (existing) return existing.root;

  const frame: StageFrame = createStageFrame(env.doc, game.canvas, game.scale, env.win);
  frame.el.className = UI_ROOT_CLASS;
  const html = env.doc.documentElement;

  const sync = (): void => {
    frame.sync();
    const w = game.canvas.getBoundingClientRect().width;
    const h = game.canvas.getBoundingClientRect().height;
    if (w <= 0 || h <= 0) return;
    const values = [String(computeUiScale(w)), `${w}px`, `${h}px`];
    VARS.forEach((name, i) => {
      (frame.el as unknown as StyleTarget).style.setProperty(name, values[i]!);
      html.style.setProperty(name, values[i]!);
    });
  };

  const destroy = (): void => {
    game.scale.off('resize', sync);
    game.scale.off('orientationchange', sync);
    env.win.removeEventListener('resize', sync);
    game.events.off('destroy', destroy);
    frame.destroy();
    for (const name of VARS) html.style.removeProperty(name);
    roots.delete(game);
  };

  game.scale.on('resize', sync);
  game.scale.on('orientationchange', sync);
  env.win.addEventListener('resize', sync);
  game.events.once('destroy', destroy);
  sync();

  const root: UiRoot = { el: frame.el, sync };
  roots.set(game, { root, destroy });
  return root;
}
