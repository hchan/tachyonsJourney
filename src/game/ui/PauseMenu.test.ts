import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountPauseMenu, type PauseMenuOptions } from './PauseMenu';

// Minimal fake DOM: vitest runs in node here and jsdom is not a dependency.
type Fn = (e: unknown) => void;

class FakeEl {
  attrs: Record<string, string> = {};
  style: Record<string, string> = {};
  kids: FakeEl[] = [];
  parent: FakeEl | null = null;
  listeners = new Map<string, Set<Fn>>();
  type = '';
  hidden = false;
  isConnected = true;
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
  defaultView = new FakeEl('window', this);
  constructor() {
    super('#document', null as unknown as FakeDoc);
    this.doc = this;
  }
  createElement(tag: string): FakeEl {
    return new FakeEl(tag, this);
  }
}

function setup(withRoot = false, extra: Partial<PauseMenuOptions> = {}) {
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  const uiRoot = doc.createElement('div');
  uiRoot.attrs.class = 'ui-root';
  const opts = { onPause: vi.fn(), onResume: vi.fn(), onOpenSettings: vi.fn(), onOpenFactBook: vi.fn(), onExitToTitle: vi.fn() };
  const h = mountPauseMenu(doc as unknown as Document, host as unknown as HTMLElement, {
    ...opts,
    ...(withRoot ? { buttonHost: uiRoot as unknown as HTMLElement } : {}),
    ...extra,
  });
  const find = (t: string): FakeEl | undefined => [...host.all(), ...uiRoot.all()].find((e) => e.tag === 'button' && e.own === t);
  const btn = (t: string): FakeEl => {
    const b = find(t);
    if (!b) throw new Error(t);
    return b;
  };
  const dialogs = (): FakeEl[] => host.all().filter((e) => e.attrs.role === 'dialog');
  return { doc, host, uiRoot, opts, h, find, btn, dialogs };
}

describe('mountPauseMenu on the ui root', () => {
  it('mounts the Menu button in the ui root, absolute and clickable; dialogs stay in the host', () => {
    const { uiRoot, host, btn, dialogs, h } = setup(true);
    const m = btn('Menu');
    expect(m.parent).toBe(uiRoot);
    expect(m.style.position).toBe('absolute');
    expect(m.style.pointerEvents).toBe('auto');
    expect(m.style.top).toBe('max(0.5rem, env(safe-area-inset-top))');
    expect(m.style.right).toBe('max(0.5rem, env(safe-area-inset-right))');
    m.dispatch('click');
    expect(dialogs()[0]?.parent).toBe(host);
    h.destroy();
    expect(uiRoot.kids).toHaveLength(0);
  });
});

describe('mountPauseMenu mission line', () => {
  const open = (getMission?: () => string | null) => {
    const doc = new FakeDoc();
    const host = doc.createElement('div');
    mountPauseMenu(doc as unknown as Document, host as unknown as HTMLElement, {
      onPause() {},
      onResume() {},
      onOpenSettings() {},
      onOpenFactBook() {},
      onExitToTitle() {},
      ...(getMission ? { getMission } : {}),
    });
    host.all().find((e) => e.tag === 'button' && e.own === 'Menu')?.dispatch('click');
    return host.all().find((e) => e.attrs.role === 'dialog')?.textContent ?? '';
  };
  it('shows the mission when getMission returns text', () => {
    expect(open(() => 'Spin with the Girl Tachyon.')).toContain('Your mission: Spin with the Girl Tachyon.');
  });
  it('shows nothing for null or when the option is absent', () => {
    expect(open(() => null)).not.toContain('Your mission');
    expect(open()).not.toContain('Your mission');
  });
});

describe('mountPauseMenu', () => {
  it('mounts a labelled Menu button at least 44px with aria-haspopup', () => {
    const { btn } = setup();
    const m = btn('Menu');
    expect(m.attrs['aria-haspopup']).toBe('dialog');
    expect(m.style.minHeight).toContain('44px');
    expect(m.style.minWidth).toContain('var(--ui-scale');
    expect(m.style.position).toBe('absolute');
  });

  it('click Menu pauses once and shows the dialog with named buttons', () => {
    const { btn, opts, dialogs, h, doc } = setup();
    btn('Menu').dispatch('click');
    expect(opts.onPause).toHaveBeenCalledTimes(1);
    expect(h.isOpen()).toBe(true);
    const d = dialogs();
    expect(d).toHaveLength(1);
    expect(d[0]?.all().find((e) => e.tag === 'h2')?.own).toBe('Paused');
    expect(doc.activeElement).toBe(btn('Resume'));
    for (const t of ['Resume', 'Settings', 'Fact book', 'Exit to title']) expect(btn(t).own).toBe(t);
  });

  it('the menu panel scrolls inside a short frame', () => {
    const { btn, dialogs } = setup();
    btn('Menu').dispatch('click');
    const d = dialogs()[0];
    expect(d?.style.maxHeight ?? '').toBe('');
    expect(d?.style.overflowY).toBe('auto');
  });

  it('Escape resumes once and returns focus to the Menu button', () => {
    const { btn, doc, opts, dialogs, h } = setup();
    btn('Menu').focus();
    btn('Menu').dispatch('click');
    doc.dispatch('keydown', { key: 'Escape' });
    doc.dispatch('keydown', { key: 'Escape' }); // closed: opens again, then not resumed
    expect(opts.onResume).toHaveBeenCalledTimes(1);
    expect(h.isOpen()).toBe(true);
    expect(dialogs()).toHaveLength(1);
  });

  it('repeated Escape keydowns are ignored: no flicker open/closed', () => {
    const { btn, doc, opts, h } = setup();
    doc.dispatch('keydown', { key: 'Escape' });
    doc.dispatch('keydown', { key: 'Escape', repeat: true });
    doc.dispatch('keydown', { key: 'Escape', repeat: true });
    expect(h.isOpen()).toBe(true);
    expect(opts.onPause).toHaveBeenCalledTimes(1);
    expect(opts.onResume).toHaveBeenCalledTimes(0);
    // A new real press after keyup still closes it.
    doc.dispatch('keydown', { key: 'Escape' });
    expect(h.isOpen()).toBe(false);
    expect(opts.onResume).toHaveBeenCalledTimes(1);
    // A repeat while closed does not open it.
    doc.dispatch('keydown', { key: 'Escape', repeat: true });
    expect(h.isOpen()).toBe(false);
    expect(btn('Menu')).toBeDefined();
  });

  it('a repeated Enter or Space keydown on a focused dialog button is default-prevented', () => {
    const { btn, doc } = setup();
    btn('Menu').dispatch('click');
    expect(doc.activeElement).toBe(btn('Resume'));
    for (const key of ['Enter', ' ']) {
      const prevent = vi.fn();
      btn('Resume').dispatch('keydown', { key, repeat: true, preventDefault: prevent });
      expect(prevent).toHaveBeenCalledTimes(1);
    }
    const fresh = vi.fn();
    btn('Resume').dispatch('keydown', { key: 'Enter', repeat: false, preventDefault: fresh });
    expect(fresh).not.toHaveBeenCalled();
  });

  it('close leaves focus alone when it moved to an outside element', () => {
    const { btn, doc, h } = setup();
    btn('Menu').focus();
    btn('Menu').dispatch('click');
    const other = doc.createElement('button');
    other.focus();
    const spy = vi.spyOn(btn('Menu'), 'focus');
    h.close({ resume: false });
    expect(spy).not.toHaveBeenCalled();
    expect(doc.activeElement).toBe(other);
  });

  it('close does not refocus an opener that is no longer connected', () => {
    const { btn, h } = setup();
    btn('Menu').focus();
    btn('Menu').dispatch('click');
    (btn('Menu') as unknown as { isConnected: boolean }).isConnected = false;
    const spy = vi.spyOn(btn('Menu'), 'focus');
    h.close({ resume: false });
    expect(spy).not.toHaveBeenCalled();
  });

  it('Escape closes the menu when focus fell to the body after a click on the dialog; the dialog is focusable', () => {
    const { btn, doc, opts, h, dialogs } = setup();
    btn('Menu').dispatch('click');
    expect((dialogs()[0] as unknown as { tabIndex: number }).tabIndex).toBe(-1);
    doc.activeElement = null; // a click on the heading or padding sends focus to the body
    doc.dispatch('keydown', { key: 'Escape' });
    expect(h.isOpen()).toBe(false);
    expect(opts.onResume).toHaveBeenCalledTimes(1);
  });

  it('Escape with body focus does not close an inert menu (Settings open on top)', () => {
    const { btn, doc, opts, h } = setup();
    btn('Menu').dispatch('click');
    h.setInert(true);
    doc.activeElement = null;
    doc.dispatch('keydown', { key: 'Escape' });
    expect(h.isOpen()).toBe(true);
    expect(opts.onResume).not.toHaveBeenCalled();
  });

  it('Escape with body focus only cancels the Exit confirm; the menu stays open and does not resume', () => {
    const { btn, doc, opts, h } = setup();
    btn('Menu').dispatch('click');
    btn('Exit to title').dispatch('click');
    doc.activeElement = null;
    doc.dispatch('keydown', { key: 'Escape' });
    expect(h.isOpen()).toBe(true);
    expect(opts.onResume).not.toHaveBeenCalled();
  });

  it('Pause is inert behind the Exit confirm; No clears it and focuses Exit', () => {
    const { btn, h, dialogs, doc } = setup();
    btn('Menu').dispatch('click');
    btn('Exit to title').dispatch('click');
    expect(dialogs()[0]?.attrs.inert).toBe('');
    expect(dialogs()[0]?.attrs['aria-hidden']).toBe('true');
    btn('No, stay').dispatch('click');
    expect(h.isOpen()).toBe(true);
    expect(dialogs()[0]?.attrs.inert).toBeUndefined();
    expect(dialogs()[0]?.attrs['aria-hidden']).toBeUndefined();
    expect(doc.activeElement).toBe(btn('Exit to title'));
  });

  it('Resume button resumes', () => {
    const { btn, opts, h } = setup();
    btn('Menu').dispatch('click');
    btn('Resume').dispatch('click');
    expect(opts.onResume).toHaveBeenCalledTimes(1);
    expect(h.isOpen()).toBe(false);
  });

  it('P and Escape open the menu', () => {
    const { doc, opts, h } = setup();
    doc.dispatch('keydown', { key: 'p' });
    expect(h.isOpen()).toBe(true);
    expect(opts.onPause).toHaveBeenCalledTimes(1);
  });

  it('ignores keys while focus is in a text input', () => {
    const { doc, opts, h } = setup();
    const input = doc.createElement('input');
    input.focus();
    doc.dispatch('keydown', { key: 'p' });
    doc.dispatch('keydown', { key: 'Escape' });
    expect(h.isOpen()).toBe(false);
    expect(opts.onPause).not.toHaveBeenCalled();
  });

  it('Settings calls onOpenSettings and keys in the settings dialog do not close the menu', () => {
    const { btn, opts, doc, h } = setup();
    btn('Menu').dispatch('click');
    btn('Settings').dispatch('click');
    expect(opts.onOpenSettings).toHaveBeenCalledTimes(1);
    doc.activeElement = doc.createElement('button'); // focus is in the panel opened over the menu
    doc.dispatch('keydown', { key: 'Escape' });
    expect(h.isOpen()).toBe(true);
    expect(opts.onResume).not.toHaveBeenCalled();
  });

  it('Fact book calls onOpenFactBook and keys in the panel on top do not close the menu', () => {
    const { btn, opts, doc, h } = setup();
    btn('Menu').dispatch('click');
    btn('Fact book').dispatch('click');
    expect(opts.onOpenFactBook).toHaveBeenCalledTimes(1);
    doc.activeElement = doc.createElement('button');
    doc.dispatch('keydown', { key: 'Escape' });
    expect(h.isOpen()).toBe(true);
    expect(opts.onResume).not.toHaveBeenCalled();
  });

  it('focus returns to the Menu button after Escape closes a menu that opened the Fact book', () => {
    const { btn, doc, h } = setup();
    btn('Menu').focus();
    btn('Menu').dispatch('click');
    btn('Fact book').dispatch('click');
    h.close({ resume: true }); // what shell does once the Fact book closes
    expect(doc.activeElement).toBe(btn('Menu'));
    btn('Menu').dispatch('click');
    doc.dispatch('keydown', { key: 'Escape' });
    expect(doc.activeElement).toBe(btn('Menu'));
  });

  it('Exit then Yes calls onExitToTitle and not onResume', () => {
    const { btn, opts, h, host } = setup();
    btn('Menu').dispatch('click');
    btn('Exit to title').dispatch('click');
    expect(host.all().some((e) => e.attrs.role === 'alertdialog')).toBe(true);
    btn('Yes, go back').dispatch('click');
    expect(opts.onExitToTitle).toHaveBeenCalledTimes(1);
    expect(opts.onResume).not.toHaveBeenCalled();
    expect(h.isOpen()).toBe(false);
  });

  it('Exit then No (or Escape) keeps the menu open', () => {
    const { btn, opts, h, doc, dialogs } = setup();
    btn('Menu').dispatch('click');
    btn('Exit to title').dispatch('click');
    btn('No, stay').dispatch('click');
    expect(h.isOpen()).toBe(true);
    expect(dialogs()).toHaveLength(1);
    btn('Exit to title').dispatch('click');
    doc.dispatch('keydown', { key: 'Escape' });
    expect(h.isOpen()).toBe(true);
    expect(opts.onResume).not.toHaveBeenCalled();
    expect(opts.onExitToTitle).not.toHaveBeenCalled();
  });

  it('setVisible(false) hides the button and closes an open menu with onResume', () => {
    const { btn, opts, h, doc } = setup();
    btn('Menu').dispatch('click');
    h.setVisible(false);
    expect(btn('Menu').hidden).toBe(true);
    expect(h.isOpen()).toBe(false);
    expect(opts.onResume).toHaveBeenCalledTimes(1);
    doc.dispatch('keydown', { key: 'p' });
    expect(h.isOpen()).toBe(false);
    h.setVisible(true);
    expect(btn('Menu').hidden).toBe(false);
  });

  it('close({resume}) closes the dialog and resumes only when asked', () => {
    const { btn, opts, h, dialogs } = setup();
    h.close({ resume: true });
    expect(opts.onResume).not.toHaveBeenCalled();
    btn('Menu').dispatch('click');
    h.close({ resume: false });
    expect(h.isOpen()).toBe(false);
    expect(dialogs()).toHaveLength(0);
    expect(opts.onResume).not.toHaveBeenCalled();
    expect(btn('Menu').hidden).toBe(false);
    btn('Menu').dispatch('click');
    h.close({ resume: true });
    expect(dialogs()).toHaveLength(0);
    expect(opts.onResume).toHaveBeenCalledTimes(1);
  });

  it('setInert toggles inert and aria-hidden on the dialog, and reopening starts clean', () => {
    const { btn, h, dialogs } = setup();
    h.setInert(true);
    btn('Menu').dispatch('click');
    expect(dialogs()[0]?.attrs.inert).toBeUndefined();
    h.setInert(true);
    expect(dialogs()[0]?.attrs.inert).toBe('');
    expect(dialogs()[0]?.attrs['aria-hidden']).toBe('true');
    h.setInert(false);
    expect(dialogs()[0]?.attrs.inert).toBeUndefined();
    expect(dialogs()[0]?.attrs['aria-hidden']).toBeUndefined();
    h.setInert(true);
    h.close({ resume: false });
    btn('Menu').dispatch('click');
    expect(dialogs()[0]?.attrs.inert).toBeUndefined();
  });

  it('destroy removes all nodes and listeners; Escape and P do nothing', () => {
    const { btn, opts, h, doc, host } = setup();
    const m = btn('Menu');
    btn('Menu').dispatch('click');
    btn('Exit to title').dispatch('click');
    h.destroy();
    expect(host.kids).toHaveLength(0);
    expect(doc.count()).toBe(0);
    expect(m.count()).toBe(0);
    doc.dispatch('keydown', { key: 'Escape' });
    doc.dispatch('keydown', { key: 'p' });
    expect(opts.onPause).toHaveBeenCalledTimes(1);
    expect(opts.onResume).not.toHaveBeenCalled();
    expect(host.kids).toHaveLength(0);
  });
});

describe('mountPauseMenu feedback', () => {
  const mk = (withFeedback: boolean) => {
    const doc = new FakeDoc();
    const host = doc.createElement('div');
    const mem = new Map<string, string>();
    const store = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
      removeItem: (k: string) => void mem.delete(k),
    };
    const h = mountPauseMenu(doc as unknown as Document, host as unknown as HTMLElement, {
      onPause() {},
      onResume() {},
      onOpenSettings() {},
      onOpenFactBook() {},
      onExitToTitle() {},
      ...(withFeedback
        ? { feedback: { store, chapterIds: ['a'], current: () => ({ chapterId: 'a', stepIndex: 0 }) } }
        : {}),
    });
    const btn = (t: string): FakeEl | undefined =>
      host.all().find((e) => e.tag === 'button' && e.own === t);
    return { doc, host, h, btn };
  };

  it('has no Feedback button unless configured', () => {
    const { btn } = mk(false);
    btn('Menu')?.dispatch('click');
    expect(btn('Feedback')).toBeUndefined();
  });

  it('Feedback opens the panel on top and closing the menu removes it and its listeners', () => {
    const { btn, host, h, doc } = mk(true);
    btn('Menu')?.dispatch('click');
    btn('Feedback')?.dispatch('click');
    expect(host.all().filter((e) => e.attrs.role === 'dialog')).toHaveLength(2);
    h.close({ resume: false });
    expect(host.all().filter((e) => e.attrs.role === 'dialog')).toHaveLength(0);
    h.destroy();
    expect(doc.count()).toBe(0);
  });

  it('Pause is inert while Feedback is open; one Escape leaves Pause open, focused on Feedback', () => {
    const { btn, host, doc } = mk(true);
    btn('Menu')?.dispatch('click');
    const fb = btn('Feedback');
    fb?.focus();
    fb?.dispatch('click');
    const dialogs = (): FakeEl[] => host.all().filter((e) => e.attrs.role === 'dialog');
    const pause = dialogs()[0];
    expect(pause?.attrs.inert).toBe('');
    doc.dispatch('keydown', { key: 'Escape' });
    expect(dialogs()).toEqual([pause]);
    expect(pause?.attrs.inert).toBeUndefined();
    expect(doc.activeElement).toBe(fb);
  });
});

// What a browser does with a key: the document hears it first (capture), then the focused element,
// and an Enter that nobody cancelled clicks the focused button.
function keyboard(doc: FakeDoc) {
  const down = (key = 'Enter', repeat = false): { prevented: boolean } => {
    const target = doc.activeElement;
    let prevented = false;
    let stopped = false;
    const e = {
      key,
      repeat,
      preventDefault: () => void (prevented = true),
      stopPropagation: () => void (stopped = true),
    };
    doc.dispatch('keydown', e);
    if (!stopped) target?.dispatch('keydown', e);
    if (key === 'Enter' && !prevented && target?.tag === 'button') target.dispatch('click');
    return { prevented };
  };
  const up = (key = 'Enter'): void => doc.dispatch('keyup', { key });
  const hold = (repeats = 3): void => {
    down();
    for (let i = 0; i < repeats; i++) down('Enter', true);
  };
  return { down, up, hold };
}

describe('mountPauseMenu: an Enter held while the Menu closes', () => {
  /** The game's control has the focus; `presses` counts its clicks, `heard` the keydowns that reach it. */
  const game = () => {
    const s = setup();
    const control = s.doc.createElement('button');
    const seen = { presses: 0, heard: 0 };
    control.addEventListener('click', () => void seen.presses++);
    control.addEventListener('keydown', () => void seen.heard++);
    control.focus();
    const keys = keyboard(s.doc);
    const openMenu = (): void => s.doc.dispatch('keydown', { key: 'Escape' });
    return { ...s, control, seen, keys, openMenu };
  };

  it('on Resume presses nothing behind the Menu; a new press after keyup does', () => {
    const { keys, seen, openMenu, h, doc, control } = game();
    openMenu();
    keys.hold();
    expect(h.isOpen()).toBe(false);
    expect(doc.activeElement).toBe(control);
    expect(seen).toEqual({ presses: 0, heard: 0 }); // not even a keydown: a "hold to move" button stays still
    keys.up();
    keys.down();
    expect(seen.presses).toBe(1);
  });

  it.each(['Done', 'Close'])('on %s in a dialog opened from the Menu presses nothing behind', () => {
    const { keys, seen, openMenu, h, doc, host } = game();
    openMenu();
    h.setInert(true);
    const b = host.appendChild(doc.createElement('button'));
    // What the shell does when Settings or the Fact book closes.
    b.addEventListener('click', () => {
      b.remove();
      doc.activeElement = null; // a browser drops the focus of a removed node to the body
      h.setInert(false);
      h.close({ resume: true });
    });
    b.focus();
    keys.hold();
    expect(h.isOpen()).toBe(false);
    expect(seen.presses).toBe(0);
    keys.up();
    keys.down();
    expect(seen.presses).toBe(1);
  });

  it('does not reopen the Menu when the focus goes back to the Menu button', () => {
    const { keys, btn, opts, h } = game();
    btn('Menu').focus();
    btn('Menu').dispatch('click');
    keys.hold();
    expect(h.isOpen()).toBe(false);
    expect(opts.onPause).toHaveBeenCalledTimes(1);
    keys.up();
    keys.down();
    expect(h.isOpen()).toBe(true);
  });

  it('on "Yes, go back" presses nothing on the screen that follows', () => {
    const { keys, seen, openMenu, btn, opts, control } = game();
    opts.onExitToTitle.mockImplementation(() => control.focus());
    openMenu();
    btn('Exit to title').dispatch('click');
    btn('Yes, go back').focus();
    keys.hold();
    expect(opts.onExitToTitle).toHaveBeenCalledTimes(1);
    expect(seen.presses).toBe(0);
  });

  it('leaves repeats alone when no Enter was held as the Menu closed', () => {
    const { keys, seen, openMenu, btn } = game();
    keys.down();
    keys.up();
    openMenu();
    btn('Resume').dispatch('click'); // a mouse click
    keys.hold(2);
    expect(seen).toEqual({ presses: 1 + 1 + 2, heard: 1 + 1 + 2 });
  });

  it.each([
    ['the key is let go', (d: FakeDoc) => d.dispatch('keyup', { key: 'Enter' })],
    ['another key goes down', (d: FakeDoc) => d.dispatch('keydown', { key: 'a' })],
    ['the window loses focus', (d: FakeDoc) => d.defaultView.dispatch('blur')],
    ['the tab is hidden', (d: FakeDoc) => d.defaultView.dispatch('visibilitychange')],
  ])('the guard ends when %s', (_name, end) => {
    const { keys, openMenu, doc } = game();
    openMenu();
    keys.hold(1);
    expect(keys.down('Enter', true).prevented).toBe(true);
    end(doc);
    expect(keys.down('Enter', true).prevented).toBe(false);
  });

  it('a fresh Enter is never swallowed, even when the keyup was lost', () => {
    const { keys, seen, openMenu } = game();
    openMenu();
    keys.hold();
    keys.down();
    expect(seen.presses).toBe(1);
    expect(keys.down('Enter', true).prevented).toBe(false);
  });

  it.each([
    ['the window loses focus', (d: FakeDoc) => d.defaultView.dispatch('blur')],
    ['the tab is hidden', (d: FakeDoc) => d.defaultView.dispatch('visibilitychange')],
  ])('an Enter whose keyup is lost because %s does not start a guard later', (_name, lose) => {
    const { keys, openMenu, btn, doc } = game();
    keys.down();
    lose(doc);
    openMenu();
    btn('Resume').dispatch('click');
    expect(keys.down('Enter', true).prevented).toBe(false);
  });

  it('opening and closing quickly adds no listeners, and destroy removes them all', () => {
    const { keys, openMenu, btn, doc, h } = game();
    const listeners = (): number[] => [doc.count(), doc.defaultView.count()];
    const mounted = listeners();
    keys.down();
    for (let i = 0; i < 5; i++) {
      openMenu();
      btn('Resume').dispatch('click');
    }
    expect(listeners()).toEqual(mounted);
    keys.up();
    expect(keys.down('Enter', true).prevented).toBe(false); // one keyup ends it
    openMenu();
    keys.hold();
    h.destroy();
    expect(listeners()).toEqual([0, 0]);
    expect(keys.down('Enter', true).prevented).toBe(false);
  });
});

describe('a dialog that throws while it opens (T-2101)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const DIALOGS = [
    { button: 'Feedback', title: /^feedback-title-/ },
    { button: 'Exit to title', title: /^confirm-title-/ },
  ];
  const feedback: NonNullable<PauseMenuOptions['feedback']> = {
    store: { getItem: () => null, setItem() {}, removeItem() {} },
    chapterIds: ['a'],
    current: () => ({ chapterId: 'a', stepIndex: 0 }),
  };

  /**
   * Opens the Menu and makes the dialog's own first focus() throw. That is its last step, so its
   * overlay and its key handler are already in place.
   */
  function broken({ button: label, title }: (typeof DIALOGS)[number]) {
    const s = setup(false, { feedback });
    s.btn('Menu').dispatch('click');
    const panel = (): FakeEl | undefined => s.host.all().find((e) => title.test(e.attrs['aria-labelledby'] ?? ''));
    const pause = s.dialogs()[0] as FakeEl;
    const error = new Error('open failed');
    const focus = vi.spyOn(FakeEl.prototype, 'focus').mockImplementation(function (this: FakeEl) {
      if (panel()?.contains(this)) throw error;
      // As in a browser, nothing inside an inert dialog takes the focus.
      if (pause.attrs.inert !== undefined && pause.contains(this)) return;
      this.doc.activeElement = this;
    });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const button = s.btn(label);
    const listeners = s.doc.count();
    const nodes = [...s.host.kids];
    const press = (): void => {
      s.doc.activeElement = null; // a browser drops the focus from an inert dialog
      button.dispatch('click');
    };
    return { ...s, button, panel, pause, error, focus, log, listeners, nodes, press };
  }

  it.each(DIALOGS)('$button: the Menu is usable again, and a second press tries again', (d) => {
    const s = broken(d);
    s.press();
    expect(s.log).toHaveBeenCalledTimes(1);
    expect(s.log).toHaveBeenCalledWith(expect.any(String), s.error);
    expect(s.pause.attrs.inert).toBeUndefined();
    expect(s.pause.attrs['aria-hidden']).toBeUndefined();
    expect(s.doc.activeElement).toBe(s.button);
    expect(s.host.kids).toEqual(s.nodes);
    expect(s.doc.count()).toBe(s.listeners);

    s.press();
    expect(s.log).toHaveBeenCalledTimes(2);

    s.focus.mockRestore();
    s.press();
    expect(s.panel()).toBeDefined();
    expect(s.pause.attrs.inert).toBe('');
    s.h.destroy();
    expect(s.doc.count()).toBe(0);
  });

  it.each(DIALOGS)('$button: Tab and Escape work in the Menu afterwards', (d) => {
    const s = broken(d);
    s.press();
    s.btn('Exit to title').focus();
    s.doc.dispatch('keydown', { key: 'Tab' });
    expect(s.doc.activeElement).toBe(s.btn('Resume'));
    s.doc.dispatch('keydown', { key: 'Tab', shiftKey: true });
    expect(s.doc.activeElement).toBe(s.btn('Exit to title'));
    s.doc.dispatch('keydown', { key: 'Escape' });
    expect(s.h.isOpen()).toBe(false);
    expect(s.opts.onResume).toHaveBeenCalledTimes(1);
  });
});
