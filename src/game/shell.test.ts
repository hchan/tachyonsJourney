import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '../core/contracts';
import type { ChapterId, Settings } from '../story/types';
import { uiFont } from '../core/uiScale';
import { createShell, type ShellDirector, type ShellGame } from './shell';

// Lazy panels can load slowly under machine load: generous waits, matching test timeout.
const WAIT = { timeout: 15000 };
vi.setConfig({ testTimeout: 20000 });

// Minimal fake DOM: vitest runs in node here and jsdom is not a dependency.
type Fn = (e: unknown) => void;

class FakeEl {
  attrs: Record<string, string> = {};
  style: Record<string, string> & {
    setProperty: (k: string, v: string) => void;
    removeProperty: (k: string) => void;
  } = {
    setProperty: () => {},
    removeProperty: () => {},
  } as unknown as FakeEl['style'];
  kids: FakeEl[] = [];
  parent: FakeEl | null = null;
  listeners = new Map<string, Set<Fn>>();
  type = '';
  hidden = false;
  own = '';
  constructor(
    public tag: string,
    public doc: FakeDoc,
  ) {}
  get tagName(): string {
    return this.tag.toUpperCase();
  }
  get textContent(): string {
    return this.own + this.kids.map((k) => k.textContent).join('');
  }
  set textContent(v: string) {
    this.own = v;
  }
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  removeAttribute(k: string): void {
    delete this.attrs[k];
  }
  appendChild(c: FakeEl): FakeEl {
    c.parent = this;
    this.kids.push(c);
    return c;
  }
  contains(n: FakeEl): boolean {
    return this.all().includes(n);
  }
  remove(): void {
    if (!this.parent) return;
    this.parent.kids = this.parent.kids.filter((k) => k !== this);
    this.parent = null;
  }
  addEventListener(t: string, f: Fn): void {
    if (!this.listeners.has(t)) this.listeners.set(t, new Set());
    this.listeners.get(t)?.add(f);
  }
  removeEventListener(t: string, f: Fn): void {
    this.listeners.get(t)?.delete(f);
  }
  dispatch(t: string, e: object = {}): void {
    for (const f of [...(this.listeners.get(t) ?? [])]) f({ preventDefault() {}, ...e });
  }
  focus(): void {
    this.doc.activeElement = this;
  }
  all(): FakeEl[] {
    return [this, ...this.kids.flatMap((k) => k.all())];
  }
  count(): number {
    return [...this.listeners.values()].reduce((n, s) => n + s.size, 0);
  }
}

class FakeDoc extends FakeEl {
  activeElement: FakeEl | null = null;
  visibilityState = 'visible';
  documentElement = new FakeEl('html', null as unknown as FakeDoc);
  body = new FakeEl('body', null as unknown as FakeDoc);
  constructor() {
    super('#document', null as unknown as FakeDoc);
    this.doc = this;
  }
  createElement(tag: string): FakeEl {
    return new FakeEl(tag, this);
  }
}


function setup(
  opts: { os?: boolean; titleActive?: boolean; lateTitle?: boolean; create?: typeof createShell } = {},
) {
  const doc = new FakeDoc();
  const parent = doc.createElement('div');
  const registry = new Map<string, unknown>();
  const titleHandlers = new Map<string, Set<() => void>>();
  const titleEvents = {
    on: (e: string, f: () => void) => {
      if (!titleHandlers.has(e)) titleHandlers.set(e, new Set());
      titleHandlers.get(e)?.add(f);
    },
    off: (e: string, f: () => void) => void titleHandlers.get(e)?.delete(f),
  };
  const emit = (e: string): void => {
    for (const f of [...(titleHandlers.get(e) ?? [])]) f();
  };
  let titleExists = opts.lateTitle !== true;
  const gameHandlers = new Map<string, Set<() => void>>();
  const gameEmit = (e: string): void => {
    for (const f of [...(gameHandlers.get(e) ?? [])]) f();
  };
  const game: ShellGame = {
    events: {
      on: (e, f) => {
        if (!gameHandlers.has(e)) gameHandlers.set(e, new Set());
        gameHandlers.get(e)?.add(f);
      },
      off: (e, f) => void gameHandlers.get(e)?.delete(f),
    },
    canvas: { parentElement: parent as unknown as HTMLElement },
    registry: { set: (k, v) => void registry.set(k, v), get: (k) => registry.get(k) },
    scene: { getScene: () => (titleExists ? { events: titleEvents } : null), isActive: () => opts.titleActive === true },
  };
  let settings: Settings = { ...DEFAULT_SETTINGS };
  const listeners = new Set<(s: Settings) => void>();
  let mission: string | null = null;
  const director = {
    get state() {
      return { settings, completedChapters: [] as ChapterId[] };
    },
    updateSettings: vi.fn((patch: Partial<Settings>) => {
      settings = { ...settings, ...patch };
      for (const f of [...listeners]) f(settings);
    }),
    onSettingsChange: (fn: (s: Settings) => void) => {
      listeners.add(fn);
      return () => void listeners.delete(fn);
    },
    pause: vi.fn(),
    resume: vi.fn(),
    exitToTitle: vi.fn(),
    currentMission: () => mission,
    setMission: (m: string | null) => {
      mission = m;
    },
  } satisfies ShellDirector & { setMission(m: string | null): void };
  let osFn: ((e: { matches: boolean }) => void) | null = null;
  let os = opts.os === true;
  const win = {
    matchMedia: () => ({
      get matches() {
        return os;
      },
      addEventListener: (_t: string, f: (e: { matches: boolean }) => void) => {
        osFn = f;
      },
      removeEventListener: () => {
        osFn = null;
      },
    }),
  };
  const shell = (opts.create ?? createShell)({
    doc: doc as unknown as Document,
    win: win as unknown as Window,
    game,
    director,
  });
  const btn = (t: string): FakeEl => {
    const b = parent.all().find((e) => e.tag === 'button' && e.own === t);
    if (!b) throw new Error(t);
    return b;
  };
  return {
    doc, parent, registry, director, shell, btn, emit, listeners, titleHandlers, gameHandlers, gameEmit,
    addTitle: () => {
      titleExists = true;
    },
    setOs: (v: boolean) => {
      os = v;
      osFn?.({ matches: v });
    },
    osListening: () => osFn !== null,
    setSettings: (s: Settings) => {
      settings = s;
    },
  };
}

describe('createShell ui root', () => {
  it('mounts the Menu button in the given ui root and removes it on destroy', () => {
    const doc = new FakeDoc();
    const root = doc.createElement('div');
    const s = setup();
    s.shell.destroy();
    const parent = doc.createElement('div');
    const sh = createShell({
      doc: doc as unknown as Document,
      win: { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) } as unknown as Window,
      game: {
        canvas: { parentElement: parent as unknown as HTMLElement },
        registry: { set() {} },
        scene: { getScene: () => null, isActive: () => false },
      },
      director: {
        state: { settings: { ...DEFAULT_SETTINGS }, completedChapters: [] },
        updateSettings() {},
        onSettingsChange: () => () => {},
        pause() {},
        resume() {},
        exitToTitle() {},
        currentMission: () => null,
      },
      uiRoot: root as unknown as HTMLElement,
    });
    const b = root.kids.find((k) => k.own === 'Menu');
    expect(b?.style.position).toBe('absolute');
    expect(parent.kids).toHaveLength(0);
    sh.destroy();
    expect(root.kids).toHaveLength(0);
  });
});

async function settingsUp(s: { btn(t: string): FakeEl }): Promise<void> {
  await vi.waitFor(() => expect(s.btn('Done')).toBeDefined(), WAIT);
}

describe('createShell', () => {
  it('applies settings and the registry flags on boot', () => {
    const s = setup();
    expect(s.doc.documentElement.attrs['data-text-size']).toBe('normal');
    expect(s.registry.get('reducedMotion')).toBe(false);
    expect(s.registry.get('musicOn')).toBe(true);
  });

  it('re-applies on a Director settings change', () => {
    const s = setup();
    s.director.updateSettings({ textSize: 'huge', reducedMotion: true, musicOn: false });
    expect(s.doc.documentElement.attrs['data-text-size']).toBe('huge');
    expect(s.registry.get('reducedMotion')).toBe(true);
    expect(s.registry.get('musicOn')).toBe(false);
  });

  it('scales text once, through the root font-size, on boot and on every live change', () => {
    const s = setup();
    const root = s.doc.documentElement;
    expect(root.style['fontSize']).toBe('100%');
    s.director.updateSettings({ textSize: 'large' });
    expect(root.style['fontSize']).toBe('125%');
    s.director.updateSettings({ textSize: 'huge' });
    expect(root.style['fontSize']).toBe('150%');
    s.director.updateSettings({ textSize: 'normal' });
    expect(root.style['fontSize']).toBe('100%');
  });

  it('does not add a second scale through the registry (dialogue is rem-based and follows the root)', () => {
    const s = setup();
    s.director.updateSettings({ textSize: 'huge' });
    expect(s.registry.has('textScale')).toBe(false);
    expect(uiFont(1.25)).toContain('rem');
    expect(readFileSync(new URL('./ui/DialogueBox.ts', import.meta.url), 'utf8')).toContain('uiFont(');
  });

  it('re-applies when the OS reduced-motion preference changes', () => {
    const s = setup();
    expect(s.registry.get('reducedMotion')).toBe(false);
    s.setOs(true);
    expect(s.registry.get('reducedMotion')).toBe(true);
    expect(s.doc.documentElement.attrs['data-reduced-motion']).toBe('true');
  });

  it('Menu pauses once; Exit then Yes goes to the title', () => {
    const s = setup();
    s.btn('Menu').dispatch('click');
    expect(s.director.pause).toHaveBeenCalledTimes(1);
    s.btn('Exit to title').dispatch('click');
    s.btn('Yes, go back').dispatch('click');
    expect(s.director.exitToTitle).toHaveBeenCalledTimes(1);
  });

  it('the Pause menu shows the mission in a mini-game and nothing on a story beat', () => {
    const s = setup();
    s.director.setMission('Sort the forces');
    s.btn('Menu').dispatch('click');
    expect(s.parent.all().map((e) => e.textContent).join('|')).toContain('Your mission: Sort the forces');
    s.btn('Resume').dispatch('click');
    s.director.setMission(null);
    s.btn('Menu').dispatch('click');
    expect(s.parent.all().map((e) => e.textContent).join('|')).not.toContain('Your mission');
  });

  it('the Pause menu offers Feedback', () => {
    const s = setup();
    s.btn('Menu').dispatch('click');
    expect(s.btn('Feedback').tag).toBe('button');
  });

  it('Settings opens the panel, and a choice reaches the Director', async () => {
    const s = setup();
    s.btn('Menu').dispatch('click');
    s.btn('Settings').dispatch('click');
    await settingsUp(s);
    const label = s.parent.all().find((e) => e.tag === 'label' && e.textContent.startsWith('Huge'));
    const radio = label?.kids.find((k) => k.tag === 'input') as (FakeEl & { checked?: boolean }) | undefined;
    if (!radio) throw new Error('Huge radio');
    radio.checked = true;
    radio.dispatch('change');
    expect(s.director.updateSettings).toHaveBeenCalledWith({ textSize: 'huge' });
    expect(s.doc.documentElement.attrs['data-text-size']).toBe('huge');
  });

  it('a volume drag reaches the Director as previews, then one saving update on release', async () => {
    const s = setup();
    s.btn('Menu').dispatch('click');
    s.btn('Settings').dispatch('click');
    await settingsUp(s);
    const label = s.parent.all().find((e) => e.tag === 'label' && e.textContent.startsWith('Volume'));
    const slider = label?.kids.find((k) => k.tag === 'input') as (FakeEl & { value: string }) | undefined;
    if (!slider) throw new Error('Volume slider');
    for (const v of ['30', '35', '40']) {
      slider.value = v;
      slider.dispatch('input');
    }
    expect(s.director.updateSettings).toHaveBeenCalledTimes(3);
    expect(s.director.updateSettings).toHaveBeenLastCalledWith({ volume: 0.4 }, { persist: false });
    slider.dispatch('change');
    expect(s.director.updateSettings).toHaveBeenCalledTimes(4);
    expect(s.director.updateSettings).toHaveBeenLastCalledWith({ volume: 0.4 });
  });

  it('hides the Menu button while Title is active and shows it otherwise', () => {
    const s = setup({ titleActive: true });
    expect(s.btn('Menu').hidden).toBe(true);
    s.emit('shutdown');
    expect(s.btn('Menu').hidden).toBe(false);
    s.emit('create');
    expect(s.btn('Menu').hidden).toBe(true);
  });

  it('hides the Menu button at boot before Title is active, and across Title cycles', () => {
    const s = setup({ titleActive: false });
    expect(s.btn('Menu').hidden).toBe(true);
    s.emit('create');
    expect(s.btn('Menu').hidden).toBe(true);
    s.emit('shutdown');
    expect(s.btn('Menu').hidden).toBe(false);
    s.emit('create');
    expect(s.btn('Menu').hidden).toBe(true);
  });

  it('attaches when the Title appears after creation', () => {
    const s = setup({ lateTitle: true });
    expect(s.btn('Menu').hidden).toBe(true);
    s.emit('shutdown');
    expect(s.btn('Menu').hidden).toBe(true);
    s.addTitle();
    s.gameEmit('ready');
    s.emit('create');
    expect(s.btn('Menu').hidden).toBe(true);
    s.emit('shutdown');
    expect(s.btn('Menu').hidden).toBe(false);
    s.emit('create');
    expect(s.btn('Menu').hidden).toBe(true);
    for (const set of s.gameHandlers.values()) expect(set.size).toBe(0);
  });

  it('destroy before the Title appears leaves no game listeners', () => {
    const s = setup({ lateTitle: true });
    s.shell.destroy();
    for (const set of s.gameHandlers.values()) expect(set.size).toBe(0);
  });

  it('destroy leaves no listeners and no nodes', () => {
    const s = setup();
    s.btn('Menu').dispatch('click');
    s.btn('Settings').dispatch('click');
    s.shell.destroy();
    expect(s.listeners.size).toBe(0);
    expect(s.osListening()).toBe(false);
    for (const set of s.titleHandlers.values()) expect(set.size).toBe(0);
    expect(s.parent.kids).toHaveLength(0);
    expect(s.doc.count()).toBe(0);
  });

  it('forwards tab hidden and visible to the synth in the registry', () => {
    const s = setup();
    const setHidden = vi.fn();
    s.registry.set('synth', { setHidden });
    s.doc.visibilityState = 'hidden';
    s.doc.dispatch('visibilitychange');
    expect(setHidden).toHaveBeenLastCalledWith(true);
    s.doc.visibilityState = 'visible';
    s.doc.dispatch('visibilitychange');
    expect(setHidden).toHaveBeenLastCalledWith(false);
    expect(setHidden).toHaveBeenCalledTimes(2);
  });

  it('a missing synth, or one without setHidden, is harmless on visibilitychange', () => {
    const s = setup();
    s.doc.visibilityState = 'hidden';
    expect(() => s.doc.dispatch('visibilitychange')).not.toThrow();
    s.registry.set('synth', {});
    expect(() => s.doc.dispatch('visibilitychange')).not.toThrow();
  });

  it('destroy removes the visibilitychange listener', () => {
    const s = setup();
    expect(s.doc.listeners.get('visibilitychange')?.size).toBe(1);
    const setHidden = vi.fn();
    s.registry.set('synth', { setHidden });
    s.shell.destroy();
    expect(s.doc.listeners.get('visibilitychange')?.size ?? 0).toBe(0);
    s.doc.dispatch('visibilitychange');
    expect(setHidden).not.toHaveBeenCalled();
  });

  it('closing Settings with Done leaves no pause buttons and resumes', async () => {
    const s = setup();
    s.btn('Menu').dispatch('click');
    s.btn('Settings').dispatch('click');
    await settingsUp(s);
    s.btn('Done').dispatch('click');
    const labels = s.parent.all().filter((e) => e.tag === 'button').map((e) => e.own);
    expect(labels).toEqual(['Menu']);
    expect(s.parent.all().some((e) => e.attrs.role === 'dialog')).toBe(false);
    expect(s.director.resume).toHaveBeenCalledTimes(1);
    // Closing no longer toggles the Menu button; the Title events own its visibility.
    expect(s.btn('Menu').hidden).toBe(true);
    s.emit('shutdown');
    expect(s.btn('Menu').hidden).toBe(false);
  });

  it('the pause panel is inert and aria-hidden while Settings is open, and not after', async () => {
    const s = setup();
    s.btn('Menu').dispatch('click');
    const pause = () => s.parent.all().find((e) => e.attrs['aria-labelledby'] === 'pause-title');
    expect(pause()?.attrs.inert).toBeUndefined();
    s.btn('Settings').dispatch('click');
    await settingsUp(s);
    expect(pause()?.attrs.inert).toBe('');
    expect(pause()?.attrs['aria-hidden']).toBe('true');
    s.btn('Done').dispatch('click');
    expect(pause()).toBeUndefined();
    s.btn('Menu').dispatch('click');
    expect(pause()?.attrs.inert).toBeUndefined();
    expect(pause()?.attrs['aria-hidden']).toBeUndefined();
  });

  it('the Fact book opens from the pause menu, makes it inert, and closing resumes', async () => {
    const s = setup();
    s.btn('Menu').dispatch('click');
    const pause = () => s.parent.all().find((e) => e.attrs['aria-labelledby'] === 'pause-title');
    const book = () => s.parent.all().find((e) => e.attrs['aria-labelledby'] === 'fact-book-title');
    s.btn('Fact book').dispatch('click');
    expect(pause()?.attrs.inert).toBe('');
    await vi.waitFor(() => expect(book()).toBeDefined(), WAIT);
    s.btn('Close').dispatch('click');
    expect(book()).toBeUndefined();
    expect(pause()).toBeUndefined();
    expect(s.director.resume).toHaveBeenCalledTimes(1);
  });

  it('Resume removes the pause buttons and Settings together', async () => {
    const s = setup();
    s.btn('Menu').dispatch('click');
    s.btn('Settings').dispatch('click');
    await settingsUp(s);
    s.btn('Resume').dispatch('click');
    expect(s.parent.all().filter((e) => e.tag === 'button').map((e) => e.own)).toEqual(['Menu']);
    expect(s.director.resume).toHaveBeenCalledTimes(1);
  });

  it('destroy with Settings open does not resume the game', async () => {
    const s = setup();
    s.btn('Menu').dispatch('click');
    s.btn('Settings').dispatch('click');
    await settingsUp(s);
    s.shell.destroy();
    expect(s.director.resume).not.toHaveBeenCalled();
  });

  it('SettingsPanel is not a static import of the shell (it loads on the click)', () => {
    const src = readFileSync(new URL('./shell.ts', import.meta.url), 'utf8');
    expect(src).not.toMatch(/^import\s+(?!type\b)[^;]*from\s+'\.\/ui\/SettingsPanel'/m);
  });

  it('Resume before the Settings code arrives opens nothing', async () => {
    const s = setup();
    s.btn('Menu').dispatch('click');
    s.btn('Settings').dispatch('click');
    s.btn('Resume').dispatch('click');
    await new Promise((r) => setTimeout(r, 20));
    expect(s.parent.all().some((e) => e.attrs.role === 'dialog')).toBe(false);
    expect(s.director.resume).toHaveBeenCalledTimes(1);
  });

  it('a double click on Settings opens one panel', async () => {
    const s = setup();
    s.btn('Menu').dispatch('click');
    const settings = s.btn('Settings');
    settings.dispatch('click');
    settings.dispatch('click');
    await settingsUp(s);
    await new Promise((r) => setTimeout(r, 20));
    expect(s.parent.all().filter((e) => e.attrs.role === 'dialog' && e.attrs['aria-labelledby'] !== 'pause-title')).toHaveLength(1);
  });

  it('an import error leaves the menu usable and focus on the Settings button', async () => {
    vi.resetModules();
    vi.doMock('./ui/SettingsPanel', () => {
      throw new Error('chunk failed');
    });
    const { createShell: fresh } = await import('./shell');
    const log = vi.spyOn(console, 'error');
    const s = setup({ create: fresh });
    s.btn('Menu').dispatch('click');
    const pause = () => s.parent.all().find((e) => e.attrs['aria-labelledby'] === 'pause-title');
    const settings = s.btn('Settings');
    settings.focus();
    settings.dispatch('click');
    await vi.waitFor(() => expect(pause()?.attrs.inert).toBeUndefined(), WAIT);
    expect(s.doc.activeElement).toBe(settings);
    expect(s.director.resume).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled(); // a failed load reports nothing
    log.mockRestore();
    s.btn('Settings').dispatch('click');
    vi.doUnmock('./ui/SettingsPanel');
    vi.resetModules();
  });
});

describe('a Fact book whose code fails to load (T-2080)', () => {
  afterEach(() => {
    vi.doUnmock('./ui/FactBookPanel');
    vi.resetModules();
  });

  const dialog = (s: { parent: FakeEl }, title: string): FakeEl | undefined =>
    s.parent.all().find((e) => e.attrs['aria-labelledby'] === title);

  function pressFactBook(s: { btn(t: string): FakeEl }): FakeEl {
    s.btn('Menu').dispatch('click');
    const button = s.btn('Fact book');
    button.focus();
    button.dispatch('click');
    return button;
  }

  /** A shell whose Fact book load stays pending until `fail()`. */
  async function held() {
    vi.resetModules();
    let reject: ((e: Error) => void) | undefined;
    vi.doMock('./ui/FactBookPanel', () => new Promise((_, r) => (reject = r)));
    const { createShell: fresh } = await import('./shell');
    const s = setup({ create: fresh });
    pressFactBook(s);
    await vi.waitFor(() => expect(reject).toBeDefined(), WAIT);
    const fail = async (): Promise<void> => {
      reject?.(new Error('chunk failed'));
      // The rejection reaches the shell through microtasks only, so any timer runs after it.
      await new Promise((r) => setTimeout(r, 20));
    };
    return { s, fail };
  }

  it('leaves the menu usable, focus on the Fact book button, and a second press tries again', async () => {
    vi.resetModules();
    let loads = 0;
    vi.doMock('./ui/FactBookPanel', async () => {
      if (++loads === 1) throw new Error('chunk failed');
      return vi.importActual('./ui/FactBookPanel');
    });
    const { createShell: fresh } = await import('./shell');
    const s = setup({ create: fresh });
    const button = pressFactBook(s);
    s.doc.activeElement = null; // a browser drops the focus from an inert dialog
    await vi.waitFor(() => expect(dialog(s, 'pause-title')?.attrs.inert).toBeUndefined(), WAIT);
    expect(dialog(s, 'pause-title')?.attrs['aria-hidden']).toBeUndefined();
    expect(s.doc.activeElement).toBe(button);
    expect(s.director.resume).not.toHaveBeenCalled();
    button.dispatch('click');
    await vi.waitFor(() => expect(dialog(s, 'fact-book-title')).toBeDefined(), WAIT);
    expect(loads).toBe(2);
  });

  it('changes nothing when it arrives after Resume', async () => {
    const { s, fail } = await held();
    s.btn('Resume').dispatch('click');
    s.btn('Menu').focus(); // the player has moved on
    await fail();
    expect(s.doc.activeElement).toBe(s.btn('Menu'));
    expect(s.director.resume).toHaveBeenCalledTimes(1);
  });

  it('does not release a reopened Menu that has Settings on top', async () => {
    const { s, fail } = await held();
    s.btn('Resume').dispatch('click');
    s.btn('Menu').dispatch('click');
    s.btn('Settings').dispatch('click');
    await settingsUp(s);
    const focus = s.doc.activeElement;
    await fail();
    expect(dialog(s, 'pause-title')?.attrs.inert).toBe('');
    expect(s.doc.activeElement).toBe(focus);
  });

  it('changes nothing when it arrives after the shell is destroyed', async () => {
    const { s, fail } = await held();
    s.shell.destroy();
    s.doc.activeElement = null;
    await fail();
    expect(s.doc.activeElement).toBeNull();
    expect(s.parent.kids).toHaveLength(0);
  });

  it('two quick presses open one Fact book', async () => {
    const s = setup();
    pressFactBook(s).dispatch('click');
    await vi.waitFor(() => expect(dialog(s, 'fact-book-title')).toBeDefined(), WAIT);
    await new Promise((r) => setTimeout(r, 20));
    expect(s.parent.all().filter((e) => e.attrs['aria-labelledby'] === 'fact-book-title')).toHaveLength(1);
  });
});

describe('a panel that throws while it opens (T-2099)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const PANELS = [
    { button: 'Settings', title: 'settings-title' },
    { button: 'Fact book', title: 'fact-book-title' },
  ];

  const dialog = (s: { parent: FakeEl }, title: string): FakeEl | undefined =>
    s.parent.all().find((e) => e.attrs['aria-labelledby'] === title);

  /**
   * Opens the Menu and makes the panel's own first focus() throw. That is its last step, so its
   * overlay and its key handler are already in place.
   */
  function broken(panel: (typeof PANELS)[number]) {
    const s = setup();
    s.btn('Menu').dispatch('click');
    const button = s.btn(panel.button);
    button.focus();
    const error = new Error('open failed');
    const focus = vi.spyOn(FakeEl.prototype, 'focus').mockImplementation(function (this: FakeEl) {
      if (dialog(s, panel.title)?.contains(this)) throw error;
      // As in a browser, nothing inside an inert dialog takes the focus.
      const pause = dialog(s, 'pause-title');
      if (pause?.attrs.inert !== undefined && pause.contains(this)) return;
      this.doc.activeElement = this;
    });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    return { s, button, error, focus, log };
  }

  it.each(PANELS)('$button: the Menu is usable again, and a second press tries again', async (panel) => {
    const { s, button, error, focus, log } = broken(panel);
    const listeners = s.doc.count();
    const nodes = [...s.parent.kids];
    button.dispatch('click');
    s.doc.activeElement = null; // a browser drops the focus from an inert dialog
    await vi.waitFor(() => expect(log).toHaveBeenCalledWith(expect.any(String), error), WAIT);
    expect(log).toHaveBeenCalledTimes(1);
    expect(dialog(s, 'pause-title')?.attrs.inert).toBeUndefined();
    expect(dialog(s, 'pause-title')?.attrs['aria-hidden']).toBeUndefined();
    expect(s.doc.activeElement).toBe(button);
    // Nothing left behind: no overlay over the Menu, and no key handler trapping Tab.
    expect(s.parent.kids).toEqual(nodes);
    expect(s.doc.count()).toBe(listeners);
    expect(s.director.resume).not.toHaveBeenCalled();

    focus.mockRestore();
    button.dispatch('click');
    await vi.waitFor(() => expect(dialog(s, panel.title)).toBeDefined(), WAIT);
    expect(dialog(s, 'pause-title')?.attrs.inert).toBe('');
    s.shell.destroy();
    expect(s.doc.count()).toBe(0);
  });

  it.each(PANELS)('$button: Tab and Escape work in the Menu afterwards', async (panel) => {
    const { s, button, log } = broken(panel);
    button.dispatch('click');
    s.doc.activeElement = null;
    await vi.waitFor(() => expect(log).toHaveBeenCalled(), WAIT);
    s.btn('Exit to title').focus();
    s.doc.dispatch('keydown', { key: 'Tab' });
    expect(s.doc.activeElement).toBe(s.btn('Resume'));
    s.doc.dispatch('keydown', { key: 'Tab', shiftKey: true });
    expect(s.doc.activeElement).toBe(s.btn('Exit to title'));
    s.doc.dispatch('keydown', { key: 'Escape' });
    expect(dialog(s, 'pause-title')).toBeUndefined();
    expect(s.director.resume).toHaveBeenCalledTimes(1);
  });

  it.each(PANELS)('$button: nothing happens if the Menu was closed first', async (panel) => {
    const { s, button, log } = broken(panel);
    button.dispatch('click');
    s.btn('Resume').dispatch('click');
    s.btn('Menu').focus();
    await new Promise((r) => setTimeout(r, 20));
    expect(s.doc.activeElement).toBe(s.btn('Menu'));
    expect(dialog(s, panel.title)).toBeUndefined();
    expect(log).not.toHaveBeenCalled();
  });

  it.each(PANELS)('$button: nothing happens if the shell was destroyed first', async (panel) => {
    const { s, button, log } = broken(panel);
    button.dispatch('click');
    s.shell.destroy();
    s.doc.activeElement = null;
    await new Promise((r) => setTimeout(r, 20));
    expect(s.doc.activeElement).toBeNull();
    expect(s.parent.kids).toHaveLength(0);
    expect(s.doc.count()).toBe(0);
    expect(log).not.toHaveBeenCalled();
  });
});

describe('panel overlay styles in index.html', () => {
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  const rule = /\[role="dialog"\],\s*\[role="alertdialog"\]\s*\{([^}]*)\}/.exec(html)?.[1] ?? '';
  it('makes dialogs fixed, centred, scrollable, column, above the dialogue box', () => {
    expect(rule).toContain('position: fixed');
    expect(rule).toContain('translate(-50%, -50%)');
    expect(rule).toContain('flex-direction: column');
    expect(rule).toContain('overflow-y: auto');
    expect(rule).toMatch(/max-height: calc\(100d?vh - 2rem\)/);
    expect(Number(/z-index: (\d+)/.exec(rule)?.[1])).toBeGreaterThan(3);
  });
});

describe('Big Bang Skip never sits under the Menu button (T-0197)', () => {
  const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), 'utf8');
  it('Menu is anchored right and Skip is anchored left, so they cannot overlap', () => {
    const menu = read('./ui/PauseMenu.ts');
    const skip = read('./scenes/setpieces/BigBangScene.ts');
    const skipStyle = /skip\.style,\s*\{([^}]*)\}/.exec(skip)?.[1] ?? '';
    expect(menu).toContain("menuButton.style.right");
    expect(skipStyle).toMatch(/left: '[^']*16px/);
    expect(skipStyle).not.toContain('right:');
  });
});
