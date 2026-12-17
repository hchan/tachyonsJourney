import { describe, expect, it } from 'vitest';
import { findUiRoot, uiRootFor, UI_ROOT_CLASS, type UiEnv, type UiGameLike } from './uiRoot';

function setup(width = 2560, viewport = { innerWidth: 1280, innerHeight: 720 }) {
  const handlers = new Map<string, Set<() => void>>();
  const reg = (p: string) => ({
    on: (e: string, f: () => void) => {
      if (!handlers.has(p + e)) handlers.set(p + e, new Set());
      handlers.get(p + e)!.add(f);
    },
    off: (e: string, f: () => void) => void handlers.get(p + e)?.delete(f),
  });
  const count = () => [...handlers.values()].reduce((n, s) => n + s.size, 0);
  const fire = (key: string) => handlers.get(key)?.forEach((f) => f());
  const rect = { left: 0, top: 0, width, height: width * 0.5625 };
  const parent = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 4000, height: 3000 }), append() {} };
  const nodes: { removed: boolean; style: Record<string, string> }[] = [];
  const htmlVars = new Map<string, string>();
  const htmlAttrs = new Map<string, string>();
  const s = reg('s:');
  const e = reg('e:');
  const w = reg('w:');
  const game = {
    canvas: { getBoundingClientRect: () => rect, parentElement: parent },
    scale: s,
    events: { ...e, once: e.on },
  } as unknown as UiGameLike;
  const env = {
    doc: {
      createElement: () => {
        const vars: Record<string, string> = {};
        const n = {
          className: '',
          removed: false,
          vars,
          style: { cssText: '', left: '', top: '', width: '', height: '', setProperty: (k: string, v: string) => void (vars[k] = v) },
          setAttribute() {},
          remove() { n.removed = true; },
          append() {},
        };
        nodes.push(n as never);
        return n;
      },
      body: parent,
      documentElement: { setAttribute: (k: string, v: string) => void htmlAttrs.set(k, v), removeAttribute: (k: string) => void htmlAttrs.delete(k), style: { setProperty: (k: string, v: string) => void htmlVars.set(k, v), removeProperty: (k: string) => void htmlVars.delete(k) } },
    },
    win: Object.assign(viewport, { addEventListener: w.on, removeEventListener: w.off }),
  } as unknown as UiEnv;
  return { game, env, count, fire, rect, nodes, htmlVars, htmlAttrs, viewport };
}

describe('uiRootFor', () => {
  it('returns the same root for one game and sets the variables', () => {
    const s = setup(2560);
    const a = uiRootFor(s.game, s.env);
    const b = uiRootFor(s.game, s.env);
    expect(b).toBe(a);
    expect(s.nodes).toHaveLength(1);
    expect(a.el.className).toBe(UI_ROOT_CLASS);
    expect(s.htmlVars.get('--ui-scale')).toBe('2');
    expect(s.htmlVars.get('--stage-w')).toBe('2560px');
    expect((a.el as unknown as { vars: Record<string, string> }).vars['--stage-h']).toBe('1440px');
  });

  it('refreshes the scale on resize', () => {
    const s = setup(1280);
    uiRootFor(s.game, s.env);
    s.rect.width = 390;
    s.fire('s:resize');
    expect(s.htmlVars.get('--ui-scale')).toBe('0.75');
  });

  it('runs the layout once per resize event, whichever source fires', () => {
    const s = setup(1280);
    const parent = s.game.canvas.parentElement as unknown as { getBoundingClientRect(): unknown };
    let measures = 0;
    const rectOf = parent.getBoundingClientRect;
    parent.getBoundingClientRect = () => (measures++, rectOf());
    uiRootFor(s.game, s.env);
    for (const key of ['s:resize', 's:orientationchange', 'w:resize']) {
      measures = 0;
      s.fire(key);
      expect(measures, key).toBe(1);
    }
  });

  it('removes the node, variables and every listener when the game is destroyed', () => {
    const s = setup();
    const a = uiRootFor(s.game, s.env);
    expect(s.count()).toBeGreaterThan(0);
    s.fire('e:destroy');
    expect(s.count()).toBe(0);
    expect(s.nodes[0]!.removed).toBe(true);
    expect(s.htmlVars.size).toBe(0);
    expect(uiRootFor(s.game, s.env)).not.toBe(a);
  });
});

describe('portrait flag', () => {
  it('sets data-portrait on a portrait phone, updates on resize and orientationchange, clears on destroy', () => {
    const s = setup(390, { innerWidth: 390, innerHeight: 844 });
    uiRootFor(s.game, s.env);
    expect(s.htmlAttrs.get('data-portrait')).toBe('true');
    s.viewport.innerWidth = 844;
    s.viewport.innerHeight = 390;
    s.fire('w:orientationchange');
    expect(s.htmlAttrs.has('data-portrait')).toBe(false);
    s.viewport.innerWidth = 390;
    s.viewport.innerHeight = 844;
    s.fire('w:resize');
    expect(s.htmlAttrs.get('data-portrait')).toBe('true');
    s.fire('e:destroy');
    expect(s.htmlAttrs.has('data-portrait')).toBe(false);
    expect(s.count()).toBe(0);
  });

  it('is absent on a desktop viewport', () => {
    const s = setup();
    uiRootFor(s.game, s.env);
    expect(s.htmlAttrs.has('data-portrait')).toBe(false);
  });
});

describe('findUiRoot', () => {
  it('returns the root element of a full game, the same one each time', () => {
    const s = setup();
    const a = findUiRoot(s.game, s.env);
    expect(a).toBeDefined();
    expect(findUiRoot(s.game, s.env)).toBe(a);
    expect(s.nodes).toHaveLength(1);
  });

  it('returns undefined for partial fakes', () => {
    expect(findUiRoot({})).toBeUndefined();
    expect(findUiRoot({ canvas: { getBoundingClientRect: () => ({}) } })).toBeUndefined();
    expect(findUiRoot({ canvas: { getBoundingClientRect() {}, parentElement: { append() {} } } })).toBeUndefined();
  });
});
