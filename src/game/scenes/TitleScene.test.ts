import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } },
}));

const { titleScale, buildTitleDom, webgl2Available, starField, canContinue, TitleScene } =
  await import('./TitleScene');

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

describe('webgl2Available / starField / canContinue', () => {
  it('detects webgl2 without throwing', () => {
    expect(webgl2Available(() => ({ getContext: () => ({}) }))).toBe(true);
    expect(webgl2Available(() => ({ getContext: () => null }))).toBe(false);
    expect(
      webgl2Available(() => {
        throw new Error('x');
      }),
    ).toBe(false);
  });
  it('makes a repeatable sky', () => {
    expect(starField(10)).toEqual(starField(10));
    expect(starField(10)).toHaveLength(10);
  });
  it('continues only with progress, never throws', () => {
    expect(canContinue(undefined)).toBe(false);
    expect(canContinue({ getItem: () => null, setItem: () => {}, removeItem: () => {} })).toBe(
      false,
    );
    expect(
      canContinue({
        getItem: () => {
          throw new Error('blocked');
        },
        setItem: () => {},
        removeItem: () => {},
      }),
    ).toBe(false);
  });
});

describe('buildTitleDom', () => {
  it('has a yellow h1 and wired buttons; Continue only when asked', () => {
    const onNewGame = vi.fn();
    const onContinue = vi.fn();
    const a = buildTitleDom(fakeDoc, { showContinue: true, onNewGame, onContinue });
    expect(a.heading.textContent).toBe("Tachyon's Journey");
    expect(a.heading.style.color).toBe('#ffe14d');
    (a.newButton as unknown as FakeEl).listeners.get('click')?.();
    (a.continueButton as unknown as FakeEl).listeners.get('click')?.();
    expect(onNewGame).toHaveBeenCalledOnce();
    expect(onContinue).toHaveBeenCalledOnce();
    const b = buildTitleDom(fakeDoc, { showContinue: false, onNewGame, onContinue });
    expect(b.continueButton).toBeNull();
  });
});

describe('TitleScene', () => {
  it('starts a new game via the Director, survives a missing one, and tears down', () => {
    const parent = new FakeEl('div');
    vi.stubGlobal('document', {
      createElement: (t: string) => (t === 'canvas' ? { getContext: () => null } : new FakeEl(t)),
      body: new FakeEl('body'),
    });
    vi.stubGlobal('window', {
      matchMedia: () => ({ matches: false }),
      localStorage: { getItem: () => null },
    });
    const newGame = vi.fn();
    const reg: { director?: { newGame: () => void; begin: () => void } } = {};
    const remove = vi.fn();
    const scene = new TitleScene() as unknown as {
      create(): void;
      game: unknown;
      registry: { get: () => unknown };
      tweens: { addCounter: () => { remove: () => void } };
      scale: { width: number; height: number };
      cameras: { main: { setBackgroundColor: () => void } };
      add: {
        graphics: () => { fillStyle: () => void; fillCircle: () => void; destroy: () => void };
      };
      events: { once: (e: string, f: () => void, c: unknown) => void };
    };
    let shutdown: (() => void) | undefined;
    scene.game = { canvas: { parentElement: parent } };
    scene.registry = { get: () => reg.director };
    scene.tweens = { addCounter: () => ({ remove }) };
    scene.scale = { width: 100, height: 100 };
    scene.cameras = { main: { setBackgroundColor: () => {} } };
    scene.add = { graphics: () => ({ fillStyle() {}, fillCircle() {}, destroy() {} }) };
    scene.events = { once: (_e, f, c) => (shutdown = f.bind(c)) };
    scene.create();
    const root = parent.children[0] as FakeEl;
    const heading = root.children[0] as FakeEl;
    const button = root.children[1] as FakeEl;
    expect(heading.style['transform']).toBe('scale(0.1)');
    expect(() => button.listeners.get('click')?.()).not.toThrow(); // no Director yet
    reg.director = { newGame, begin: vi.fn() };
    button.listeners.get('click')?.();
    expect(newGame).toHaveBeenCalledOnce();
    shutdown?.();
    expect(remove).toHaveBeenCalledOnce();
    expect(root.removed).toBe(true);
    expect(button.listeners.size).toBe(0);
    vi.unstubAllGlobals();
  });
});
