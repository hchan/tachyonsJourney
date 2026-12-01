import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({ default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } } }));

const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
vi.mock('../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));

const { buildEndingDom, EndingScene } = await import('./EndingScene');
const { resolveEnding } = await import('../../story/endings');

class FakeEl {
  children: FakeEl[] = [];
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  attrs: Record<string, string> = {};
  listeners = new Map<string, () => void>();
  textContent = '';
  type = '';
  removed = false;
  constructor(readonly tag: string) {}
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  append(c: FakeEl): void {
    this.children.push(c);
  }
  appendChild(c: FakeEl): void {
    this.children.push(c);
  }
  addEventListener(n: string, f: () => void): void {
    this.listeners.set(n, f);
  }
  removeEventListener(n: string): void {
    this.listeners.delete(n);
  }
  remove(): void {
    this.removed = true;
  }
  focus(): void {}
}
const fakeDoc = { createElement: (t: string) => new FakeEl(t) } as unknown as Document;

describe('buildEndingDom', () => {
  it('renders title, every line, a what-if note and a back button', () => {
    const ending = resolveEnding('phase-transition');
    const onBack = vi.fn();
    const { root, button } = buildEndingDom(fakeDoc, ending, onBack);
    const texts = (root as unknown as FakeEl).children.map((c) => c.textContent);
    expect(texts[0]).toBe(ending.title);
    for (const line of ending.lines) expect(texts).toContain(line);
    expect(texts.some((t) => t.startsWith('What-if:'))).toBe(true);
    (button as unknown as FakeEl).listeners.get('click')?.();
    expect(onBack).toHaveBeenCalledOnce();
  });
});

describe('EndingScene', () => {
  it('shows the canonical ending, goes back to title, and tears down on shutdown', () => {
    const body = new FakeEl('ui-root');
    uiRoot.el = body;
    vi.stubGlobal('document', { createElement: fakeDoc.createElement, body: new FakeEl('body') });
    const scene = new EndingScene() as unknown as {
      create(d?: unknown): void;
      scene: { start: ReturnType<typeof vi.fn> };
      events: { once: (e: string, f: () => void, c: unknown) => void };
    };
    let shutdown: (() => void) | undefined;
    (scene as unknown as { game: unknown }).game = {};
    scene.scene = { start: vi.fn() };
    scene.events = { once: (_e, f, c) => (shutdown = f.bind(c)) };
    scene.create({ ending: 'bogus' });
    const root = body.children[0] as FakeEl;
    expect(body.children).toHaveLength(1);
    expect(root.dataset['ending']).toBe('phase-transition');
    expect(root.style['position']).not.toBe('fixed');
    expect(root.style['pointerEvents']).toBe('auto');
    const button = root.children[root.children.length - 1] as FakeEl;
    button.listeners.get('click')?.();
    expect(scene.scene.start).toHaveBeenCalledWith('title');
    shutdown?.();
    expect(root.removed).toBe(true);
    expect(button.listeners.size).toBe(0);
    vi.unstubAllGlobals();
  });
});
