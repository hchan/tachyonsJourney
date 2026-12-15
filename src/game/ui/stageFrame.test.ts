import { describe, expect, it } from 'vitest';
import { createStageFrame, STAGE_FRAME_CLASS, type FrameDoc, type FrameCanvas } from './stageFrame';

function setup(canvasRect = { left: 100, top: 20, width: 390, height: 219 }) {
  const handlers = new Map<string, Set<() => void>>();
  const on = (e: string, f: () => void) => {
    if (!handlers.has(e)) handlers.set(e, new Set());
    handlers.get(e)!.add(f);
  };
  const off = (e: string, f: () => void) => void handlers.get(e)?.delete(f);
  const count = () => [...handlers.values()].reduce((n, s) => n + s.size, 0);
  const appended: unknown[] = [];
  let removed = false;
  const parent = {
    getBoundingClientRect: () => ({ left: 10, top: 5, width: 800, height: 300 }),
    append: (n: unknown) => void appended.push(n),
  };
  const canvas = {
    getBoundingClientRect: () => canvasRect,
    parentElement: parent,
  } as unknown as FrameCanvas;
  const doc = {
    createElement: () => ({
      className: '',
      style: { cssText: '', left: '', top: '', width: '', height: '' },
      setAttribute() {},
      remove() { removed = true; },
      append() {},
    }),
    body: parent,
  } as unknown as FrameDoc;
  const scale = { on: (e: string, f: () => void) => on('s:' + e, f), off: (e: string, f: () => void) => off('s:' + e, f) };
  const win = { addEventListener: (e: string, f: () => void) => on('w:' + e, f), removeEventListener: (e: string, f: () => void) => off('w:' + e, f) };
  return { canvas, doc, scale, win, count, appended, isRemoved: () => removed, canvasRect };
}

describe('createStageFrame', () => {
  it('mounts .stage-frame on the canvas box relative to its parent', () => {
    const s = setup();
    const f = createStageFrame(s.doc, s.canvas, s.scale, s.win);
    expect(f.el.className).toBe(STAGE_FRAME_CLASS);
    expect(s.appended).toHaveLength(1);
    expect(f.el.style).toMatchObject({ left: '90px', top: '15px', width: '390px', height: '219px' });
  });

  it('pads the frame once by the device safe-area insets', () => {
    const s = setup();
    const f = createStageFrame(s.doc, s.canvas, s.scale, s.win);
    const css = f.el.style.cssText;
    expect(css).toContain('box-sizing:border-box');
    for (const side of ['top', 'right', 'bottom', 'left']) {
      expect(css.split(`env(safe-area-inset-${side})`)).toHaveLength(2);
    }
    expect(css).toContain('padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)');
  });

  it('follows the canvas when it is re-measured', () => {
    const rect = { left: 10, top: 5, width: 800, height: 300 };
    const s = setup(rect);
    const f = createStageFrame(s.doc, s.canvas, s.scale, s.win);
    rect.width = 400;
    f.sync();
    expect(f.el.style.width).toBe('400px');
  });

  it('removes every listener and the node on destroy, twice safely', () => {
    const s = setup();
    const f = createStageFrame(s.doc, s.canvas, s.scale, s.win);
    expect(s.count()).toBe(3);
    f.destroy();
    f.destroy();
    expect(s.count()).toBe(0);
    expect(s.isRemoved()).toBe(true);
  });

  it('lets two frames coexist and removes only its own', () => {
    const s = setup();
    const a = createStageFrame(s.doc, s.canvas, s.scale, s.win);
    const b = createStageFrame(s.doc, s.canvas, s.scale, s.win);
    expect(a.el).not.toBe(b.el);
    expect(a.el.className).toBe(b.el.className);
    expect(s.appended).toHaveLength(2);
    a.destroy();
    expect(s.count()).toBe(3);
  });
});

describe('createStageFrame onSync', () => {
  it('calls the hook with the element on creation and on every sync, not after destroy', () => {
    const s = setup();
    const seen: unknown[] = [];
    const f = createStageFrame(s.doc, s.canvas, s.scale, s.win, (el) => seen.push(el));
    expect(seen).toEqual([f.el]);
    f.sync();
    expect(seen).toHaveLength(2);
    f.destroy();
    f.sync();
    expect(seen).toHaveLength(2);
  });
});
