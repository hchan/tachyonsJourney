import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));

import { newSave } from '../../core/contracts';
import { HIT_CSS } from '../../core/uiScale';

const { createTitleController, TitleScene, TRAILER_BUTTON_TEXT } = await import('./TitleScene');

class FakeEl {
  children: FakeEl[] = [];
  style: Record<string, string> = {};
  listeners = new Map<string, () => void>();
  textContent = '';
  type = '';
  focused = false;
  constructor(readonly tag: string) {}
  setAttribute(): void {}
  removeAttribute(): void {}
  replaceChildren(...c: FakeEl[]): void {
    this.children = c;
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
  remove(): void {}
  focus(): void {
    this.focused = true;
  }
}
const fakeDoc = { createElement: (t: string) => new FakeEl(t) } as unknown as Document;

function setup(withTrailer: boolean) {
  const playTrailer = vi.fn(() => true);
  const dir = {
    state: newSave(),
    begin: vi.fn(),
    newGame: vi.fn(),
    eraseSave: vi.fn(() => true),
    updateSettings: vi.fn(),
    chapterChoices: vi.fn(() => []),
    replayChapter: vi.fn(() => true),
    playBonus: vi.fn(() => true),
    ...(withTrailer ? { playTrailer } : {}),
  };
  const ctl = createTitleController({
    doc: fakeDoc,
    host: new FakeEl('div') as unknown as HTMLElement,
    director: () => dir as never,
    storage: undefined,
    osPrefersReduced: () => false,
  });
  const labels = () => ctl.dom.buttons.map((b) => b.textContent);
  const button = () =>
    ctl.dom.buttons.find((b) => b.textContent === TRAILER_BUTTON_TEXT) as unknown as
      | FakeEl
      | undefined;
  return { ctl, playTrailer, labels, button };
}

describe('Title "Watch the trailer" button', () => {
  it('is labelled, 44 px high and sits between Explore and Settings', () => {
    const a = setup(true);
    expect(TRAILER_BUTTON_TEXT).toBe('Watch the trailer');
    const labels = a.labels();
    expect(labels.indexOf('Watch the trailer')).toBe(labels.indexOf('Explore the universe') + 1);
    expect(labels.indexOf('Settings')).toBe(labels.indexOf('Watch the trailer') + 1);
    expect(a.button()?.style['minHeight']).toBe(HIT_CSS);
    expect(a.button()?.style['minWidth']).toBe(HIT_CSS);
    expect(a.button()?.tag).toBe('button');
    a.ctl.dispose();
  });

  it('clicking it calls director.playTrailer once, even when pressed twice', () => {
    const a = setup(true);
    a.button()?.listeners.get('click')?.();
    a.button()?.listeners.get('click')?.();
    expect(a.playTrailer).toHaveBeenCalledOnce();
    a.ctl.dispose();
  });

  it('is hidden when the Director has no playTrailer', () => {
    const a = setup(false);
    expect(a.labels()).not.toContain('Watch the trailer');
    expect(a.ctl.focusTrailer()).toBe(false);
    a.ctl.dispose();
  });

  it('focusTrailer puts focus on the button', () => {
    const a = setup(true);
    expect(a.button()?.focused).toBe(false);
    expect(a.ctl.focusTrailer()).toBe(true);
    expect(a.button()?.focused).toBe(true);
    a.ctl.dispose();
  });
});

describe('TitleScene focus after the trailer', () => {
  afterEach(() => vi.unstubAllGlobals());

  function boot() {
    vi.stubGlobal('document', {
      createElement: (t: string) => (t === 'canvas' ? { getContext: () => null } : new FakeEl(t)),
      body: new FakeEl('body'),
    });
    vi.stubGlobal('window', {
      matchMedia: () => ({
        matches: false,
        addEventListener: () => {},
        removeEventListener: () => {},
      }),
      localStorage: { getItem: () => null },
    });
    const parent = new FakeEl('div');
    const director = {
      state: newSave(),
      begin: vi.fn(),
      newGame: vi.fn(),
      playBonus: vi.fn(),
      playTrailer: vi.fn(() => true),
    };
    const scene = new TitleScene() as unknown as Record<string, unknown> & {
      init(d?: { focus?: 'trailer' }): void;
      create(): void;
    };
    Object.assign(scene, {
      game: { canvas: { parentElement: parent } },
      registry: { get: () => director, events: { on() {}, off() {} } },
      tweens: { addCounter: () => ({ remove() {} }) },
      time: { delayedCall: () => ({ remove() {} }) },
      scale: { width: 1, height: 1 },
      cameras: { main: { setBackgroundColor: () => {} } },
      add: { graphics: () => ({ fillStyle() {}, fillCircle() {}, destroy() {} }) },
      events: { once() {}, off() {} },
    });
    /** The trailer button of the newest Title DOM under `parent`. */
    const trailerButton = (): FakeEl => {
      const root = parent.children[parent.children.length - 1] as FakeEl;
      const list = root.children[2] as FakeEl;
      return list.children.find((b) => b.textContent === TRAILER_BUTTON_TEXT) as FakeEl;
    };
    return { scene, trailerButton };
  }

  it('init({ focus: "trailer" }) then create focuses the trailer button; a restart without it does not', () => {
    const a = boot();
    a.scene.init({ focus: 'trailer' });
    a.scene.create();
    expect(a.trailerButton().focused).toBe(true);

    a.scene.init();
    a.scene.create();
    expect(a.trailerButton().focused).toBe(false);
  });
});
