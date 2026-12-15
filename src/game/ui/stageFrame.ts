/**
 * Class of the element that tracks the Phaser canvas box. Playfield overlays live inside it.
 * A class, not an id: two scenes may briefly overlap and each owns its own frame.
 */
export const STAGE_FRAME_CLASS = 'stage-frame';

interface RectLike {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

interface NodeLike {
  getBoundingClientRect(): RectLike;
}

export interface FrameElement {
  className: string;
  style: { cssText: string; left: string; top: string; width: string; height: string };
  setAttribute(name: string, value: string): void;
  remove(): void;
  append(...nodes: unknown[]): void;
}

export interface FrameCanvas extends NodeLike {
  readonly parentElement: (NodeLike & { append(...nodes: unknown[]): void }) | null;
}

export interface FrameDoc {
  createElement(tag: 'div'): FrameElement;
  readonly body: NodeLike & { append(...nodes: unknown[]): void };
}

export interface Emitter {
  on(event: string, fn: () => void): unknown;
  off(event: string, fn: () => void): unknown;
}

export interface WindowLike {
  addEventListener(type: string, fn: () => void): void;
  removeEventListener(type: string, fn: () => void): void;
}

export interface StageFrame {
  readonly el: FrameElement;
  /** Re-measures the canvas and moves the frame onto it. */
  sync(): void;
  /** Removes the listeners and the node. Safe to call twice. */
  destroy(): void;
}

/**
 * Creates a `.stage-frame` in the canvas's parent (which must be positioned, since the frame is
 * `position:absolute`) and keeps it on the canvas box (same rect
 * logic as ThreeHost.sync: canvas rect relative to the parent). The frame ignores the pointer
 * so the canvas still gets input; children that need clicks set `pointer-events:auto`.
 * `onSync` runs after each successful re-measure (the frame owns the only resize listeners).
 */
export function createStageFrame(
  doc: FrameDoc,
  canvas: FrameCanvas,
  scale: Emitter,
  win: WindowLike,
  onSync?: (el: FrameElement) => void,
): StageFrame {
  const parent = canvas.parentElement ?? doc.body;
  const el = doc.createElement('div');
  el.className = STAGE_FRAME_CLASS;
  el.setAttribute('data-stage-frame', '');
  // Padding once, here: in-flow overlay children stay clear of a notch. Absolute children (the
  // dialogue box, pause menu, caption) are placed against the padding box, so their own
  // env(safe-area-inset-*) is not doubled.
  el.style.cssText =
    'position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;box-sizing:border-box;' +
    'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);';
  let destroyed = false;

  const sync = (): void => {
    if (destroyed) return;
    const c = canvas.getBoundingClientRect();
    const p = parent.getBoundingClientRect();
    if (c.width <= 0 || c.height <= 0) return;
    el.style.left = `${c.left - p.left}px`;
    el.style.top = `${c.top - p.top}px`;
    el.style.width = `${c.width}px`;
    el.style.height = `${c.height}px`;
    onSync?.(el);
  };

  parent.append(el);
  scale.on('resize', sync);
  scale.on('orientationchange', sync);
  win.addEventListener('resize', sync);
  sync();

  return {
    el,
    sync,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      scale.off('resize', sync);
      scale.off('orientationchange', sync);
      win.removeEventListener('resize', sync);
      el.remove();
    },
  };
}
