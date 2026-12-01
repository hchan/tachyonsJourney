import { describe, expect, it, vi } from 'vitest';
import type { FactCard } from '../../story/types';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } },
}));

const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
vi.mock('../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));

const shown: { card: FactCard; destroy: ReturnType<typeof vi.fn>; element: { id: string } }[] = [];
vi.mock('../ui/FactCardView', () => ({
  FactCardView: class {
    destroy = vi.fn();
    card: FactCard;
    element: { id: string };
    constructor(_p: unknown, card: FactCard) {
      this.card = card;
      this.element = { id: `card-${card.id}-${shown.length}` };
      shown.push(this);
    }
  },
}));

const { FactSequence, resolveFacts, ResultScene } = await import('./ResultScene');

const a: FactCard = { id: 'a', title: 'A', body: 'x', tag: 'established' };
const b: FactCard = { id: 'b', title: 'B', body: 'y', tag: 'what-if' };

describe('resolveFacts', () => {
  it('keeps order and skips missing ids', () => {
    expect(resolveFacts({ facts: [a, b] }, ['b', 'zz', 'a'])).toEqual([b, a]);
  });
});

describe('FactSequence', () => {
  it('steps through cards and finishes once', () => {
    const done = vi.fn();
    const s = new FactSequence([a, b], done);
    s.start();
    expect(s.current).toBe(a);
    expect(s.buttonLabel).toBe('Next');
    s.next();
    expect(s.current).toBe(b);
    expect(s.buttonLabel).toBe('Continue');
    s.next();
    s.next();
    expect(done).toHaveBeenCalledOnce();
    expect(s.current).toBeUndefined();
  });
  it('finishes immediately when empty', () => {
    const done = vi.fn();
    new FactSequence([], done).start();
    expect(done).toHaveBeenCalledOnce();
  });
});

function fakeEl(): Record<string, unknown> {
  const el: Record<string, unknown> = {
    style: {},
    removed: 0,
    setAttribute: vi.fn(),
    append: vi.fn(),
    focus: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  el['remove'] = () => {
    (el['removed'] as number) += 1;
  };
  return el;
}

function makeScene() {
  const handlers = new Map<string, () => void>();
  const scene = new ResultScene() as unknown as Record<string, unknown> & {
    create(d: unknown): void;
  };
  const parent = fakeEl();
  const els: Record<string, unknown>[] = [];
  (globalThis as Record<string, unknown>)['document'] = {
    body: parent,
    createElement: () => {
      const e = fakeEl();
      els.push(e);
      return e;
    },
  };
  uiRoot.el = parent;
  scene['game'] = { canvas: { parentElement: null } };
  (scene as Record<string, unknown>)['parentForTest'] = parent;
  scene['input'] = {
    keyboard: {
      on: (k: string, f: () => void) => handlers.set(k, f),
      off: (k: string) => handlers.delete(k),
    },
  };
  let shutdown: (() => void) | undefined;
  scene['events'] = {
    once: (_e: string, f: () => void, c: unknown) => (shutdown = f.bind(c)),
    off: vi.fn(),
  };
  return { scene, parent, handlers, els, shutdown: () => shutdown?.() };
}

describe('ResultScene', () => {
  const chapter = { facts: [a, b] };

  it('shows cards via Enter, calls onDone once, tears down, survives restarts', () => {
    for (let run = 0; run < 3; run++) {
      shown.length = 0;
      const { scene, parent, handlers, els, shutdown } = makeScene();
      const onDone = vi.fn();
      scene.create({ chapter, step: { kind: 'facts', factIds: ['a', 'nope', 'b'] }, stepIndex: 0, onDone });
      expect(shown.map((s) => s.card.id)).toEqual(['a']);
      // Mounted in the UI root, clickable, not fixed.
      expect(parent['append']).toHaveBeenCalledWith(els[0]);
      const rootStyle = (els[0]?.['style'] ?? {}) as Record<string, string>;
      expect(rootStyle['position']).not.toBe('fixed');
      expect(rootStyle['pointerEvents']).toBe('auto');
      handlers.get('keydown-ENTER')?.();
      expect(shown.map((s) => s.card.id)).toEqual(['a', 'b']);
      expect(shown[0]?.destroy).toHaveBeenCalled();
      expect(onDone).not.toHaveBeenCalled();
      handlers.get('keydown-SPACE')?.();
      handlers.get('keydown-SPACE')?.();
      expect(onDone).toHaveBeenCalledOnce();
      shutdown();
      expect(handlers.size).toBe(0);
      expect(els[0]?.['removed']).toBe(1);
    }
  });

  it('one Enter on the focused Next advances exactly one card; unfocused Enter still advances', () => {
    shown.length = 0;
    const { scene, handlers, els } = makeScene();
    const onDone = vi.fn();
    scene.create({ chapter, step: { kind: 'facts', factIds: ['a', 'b'] }, stepIndex: 0, onDone });
    const button = els[1] as Record<string, unknown>;
    const doc = (globalThis as Record<string, unknown>)['document'] as Record<string, unknown>;
    const click = (button['addEventListener'] as ReturnType<typeof vi.fn>).mock.calls.find((c) => c[0] === 'click')?.[1] as () => void;
    // Browser: Enter on a focused button fires keydown (Phaser) and click (button).
    doc['activeElement'] = button;
    handlers.get('keydown-ENTER')?.();
    click();
    expect(shown.map((s) => s.card.id)).toEqual(['a', 'b']);
    expect(onDone).not.toHaveBeenCalled();
    // Focus elsewhere: the Phaser key is the only path and still works.
    doc['activeElement'] = {};
    handlers.get('keydown-ENTER')?.();
    expect(onDone).toHaveBeenCalledOnce();
  });

  it('points the button aria-describedby at the current card and follows Next', () => {
    shown.length = 0;
    const { scene, handlers, els, shutdown } = makeScene();
    scene.create({ chapter, step: { kind: 'facts', factIds: ['a', 'b'] }, stepIndex: 0, onDone: vi.fn() });
    const button = els[1] as Record<string, unknown>;
    const calls = (button['setAttribute'] as ReturnType<typeof vi.fn>).mock.calls;
    const last = (): unknown => calls.filter((c) => c[0] === 'aria-describedby').at(-1)?.[1];
    expect(last()).toBe(shown[0]?.element.id);
    handlers.get('keydown-ENTER')?.();
    expect(last()).toBe(shown[1]?.element.id);
    expect(shown[1]?.element.id).not.toBe(shown[0]?.element.id);
    shutdown();
  });

  it('calls onDone immediately for an empty list', () => {
    const { scene } = makeScene();
    const onDone = vi.fn();
    scene.create({ chapter, step: { kind: 'facts', factIds: ['gone'] }, stepIndex: 0, onDone });
    expect(onDone).toHaveBeenCalledOnce();
  });
});
