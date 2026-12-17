import { computeUiScale, isPortraitPhone } from '../../core/uiScale';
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

interface AttrTarget {
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
}

/** The slice of a Phaser Game that uiRootFor needs. */
export interface UiGameLike {
  readonly canvas: FrameCanvas;
  readonly scale: Emitter;
  readonly events: Emitter & { once(event: string, fn: () => void): unknown };
}

export interface UiEnv {
  readonly doc: FrameDoc & { readonly documentElement: StyleTarget & AttrTarget };
  readonly win: WindowLike & { readonly innerWidth?: number; readonly innerHeight?: number };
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

/** Attribute set on `<html>` for a portrait phone. */
export const PORTRAIT_ATTR = 'data-portrait';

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

  const html = env.doc.documentElement;

  // The frame owns the resize listeners; this hook only refreshes the CSS variables after it re-measures.
  const refresh = (el: FrameElement): void => {
    const rect = game.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const values = [String(computeUiScale(rect.width)), `${rect.width}px`, `${rect.height}px`];
    VARS.forEach((name, i) => {
      (el as unknown as StyleTarget).style.setProperty(name, values[i]!);
      html.style.setProperty(name, values[i]!);
    });
  };
  const frame: StageFrame = createStageFrame(env.doc, game.canvas, game.scale, env.win, refresh);
  frame.el.className = UI_ROOT_CLASS;

  // data-portrait='true' on <html> while the viewport is a portrait phone; absent otherwise.
  const syncPortrait = (): void => {
    if (isPortraitPhone(env.win.innerWidth ?? Number.NaN, env.win.innerHeight ?? Number.NaN)) {
      html.setAttribute(PORTRAIT_ATTR, 'true');
    } else html.removeAttribute(PORTRAIT_ATTR);
  };
  syncPortrait();
  env.win.addEventListener('resize', syncPortrait);
  env.win.addEventListener('orientationchange', syncPortrait);

  const destroy = (): void => {
    game.events.off('destroy', destroy);
    env.win.removeEventListener('resize', syncPortrait);
    env.win.removeEventListener('orientationchange', syncPortrait);
    html.removeAttribute(PORTRAIT_ATTR);
    frame.destroy();
    for (const name of VARS) html.style.removeProperty(name);
    roots.delete(game);
  };

  game.events.once('destroy', destroy);

  const root: UiRoot = { el: frame.el, sync: frame.sync };
  roots.set(game, { root, destroy });
  return root;
}

/**
 * The game's `.ui-root` element, or undefined when `game` is not a full Phaser game (partial
 * fakes in unit tests). One guard for every caller.
 */
export function findUiRoot(game: unknown, env?: UiEnv): HTMLElement | undefined {
  const g = game as Partial<UiGameLike>;
  if (!g.canvas || typeof g.canvas.getBoundingClientRect !== 'function') return undefined;
  if (typeof g.canvas.parentElement?.append !== 'function') return undefined;
  if (!g.scale || !g.events || typeof g.events.once !== 'function') return undefined;
  return uiRootFor(g as UiGameLike, env).el as unknown as HTMLElement;
}
