import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({ default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } } }));

const { titleScale, buildTitleDom, TITLE_START, TitleScene } = await import('./TitleScene');

class FakeEl {
  children: FakeEl[] = [];
  style: Record<string, string> = {};
  listeners = new Map<string, () => void>();
  textContent = '';
  type = '';
  removed = false;
  constructor(readonly tag: string) {}
  setAttribute(): void {}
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

describe('titleScale', () => {
  it('goes 0.1 -> 1.0 -> 0.1 over 3 s', () => {
    expect(titleScale(0)).toBeCloseTo(0.1);
    expect(titleScale(1500)).toBeCloseTo(1);
    expect(titleScale(3000)).toBeCloseTo(0.1);
    expect(titleScale(750)).toBeGreaterThan(0.1);
    expect(titleScale(750)).toBeLessThan(1);
  });
  it('is time based and holds full size in reduced motion', () => {
    expect(titleScale(4500)).toBeCloseTo(titleScale(1500));
    expect(titleScale(700, true)).toBe(1);
  });
});

describe('buildTitleDom', () => {
  it('has a yellow heading and a start button that calls back', () => {
    const onStart = vi.fn();
    const { heading, button } = buildTitleDom(fakeDoc, onStart);
    expect(heading.textContent).toBe("Tachyon's Journey");
    expect(heading.style.color).toBe('#ffe14d');
    (button as unknown as FakeEl).listeners.get('click')?.();
    expect(onStart).toHaveBeenCalledOnce();
  });
});

describe('TitleScene', () => {
  it('pulses by time, emits TITLE_START on tap and tears down on shutdown', () => {
    const parent = new FakeEl('div');
    vi.stubGlobal('document', { createElement: fakeDoc.createElement, body: new FakeEl('body') });
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
    const scene = new TitleScene() as unknown as {
      create(): void;
      update(t: number, d: number): void;
      game: unknown;
      registry: { get: () => undefined };
      events: { once: (e: string, f: () => void, c: unknown) => void; emit: ReturnType<typeof vi.fn> };
    };
    let shutdown: (() => void) | undefined;
    scene.game = { canvas: { parentElement: parent } };
    scene.registry = { get: () => undefined };
    scene.events = { once: (_e, f, c) => (shutdown = f.bind(c)), emit: vi.fn() };
    scene.create();
    const root = parent.children[0] as FakeEl;
    const heading = root.children[0] as FakeEl;
    const button = root.children[1] as FakeEl;
    expect(heading.style['transform']).toBe('scale(0.1)');
    scene.update(0, 1500);
    expect(heading.style['transform']).toBe('scale(1)');
    button.listeners.get('click')?.();
    expect(scene.events.emit).toHaveBeenCalledWith(TITLE_START);
    shutdown?.();
    expect(root.removed).toBe(true);
    expect(button.listeners.size).toBe(0);
    vi.unstubAllGlobals();
  });
});
