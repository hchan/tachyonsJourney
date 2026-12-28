import { describe, expect, it, vi } from 'vitest';
import { COSMIC_FUTURE } from '../../story/cosmicCalendar';
import type { FactBookChapter } from '../../core/factBook';
import {
  DEFAULT_LOADERS,
  EXPLORE_TEXT,
  type ExploreLoaders,
  openExplorePanel,
} from './ExplorePanel';

const calendarOpen = vi.hoisted(() => vi.fn(() => ({ close() {} })));
vi.mock('./CosmicCalendarPanel', () => ({ openCosmicCalendarPanel: calendarOpen }));

type Fn = (e: unknown) => void;

class FakeEl {
  attrs: Record<string, string> = {};
  style: Record<string, string> = {};
  kids: FakeEl[] = [];
  parent: FakeEl | null = null;
  listeners = new Map<string, Set<Fn>>();
  type = '';
  value = '';
  htmlFor = '';
  isConnected = true;
  own = '';
  constructor(
    public tag: string,
    public doc: FakeDoc,
  ) {}
  get textContent(): string {
    return this.own + this.kids.map((k) => k.textContent).join('');
  }
  set textContent(v: string) {
    this.own = v;
    this.kids = [];
  }
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  appendChild(c: FakeEl): FakeEl {
    c.parent = this;
    this.kids.push(c);
    return c;
  }
  replaceChildren(...c: FakeEl[]): void {
    this.kids = [];
    for (const k of c) this.appendChild(k);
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
    for (const f of [...(this.listeners.get(t) ?? [])])
      f({ preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {}, ...e });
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
  constructor() {
    super('#document', null as unknown as FakeDoc);
    this.doc = this;
  }
  createElement(tag: string): FakeEl {
    return new FakeEl(tag, this);
  }
}

type Opener = (doc: unknown, host: unknown, onClose: () => void) => { close(): void };

function groupsOf(n: number): FactBookChapter[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `ch${i}`,
    title: `Chapter ${i}`,
    number: i + 1,
    cards: [{ id: `f${i}`, title: `Fact ${i}` }],
  })) as unknown as FactBookChapter[];
}

function setup(
  recapGroups?: readonly FactBookChapter[],
  bonus?: { completed: readonly string[]; onPlay(id: string): void },
  friendsCompleted?: readonly string[],
) {
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  const opener = doc.createElement('button');
  opener.focus();
  const subs: Array<{ onClose: () => void; close: ReturnType<typeof vi.fn> }> = [];
  const open: Opener = (_d, _h, onClose) => {
    const close = vi.fn(() => onClose());
    subs.push({ onClose, close });
    return { close };
  };
  const loaders: ExploreLoaders = {
    calendar: vi.fn(() => Promise.resolve(open as never)),
    discoveries: vi.fn(() => Promise.resolve(open as never)),
    words: vi.fn(() => Promise.resolve(open as never)),
    recap: vi.fn(() => Promise.resolve(open as never)),
    bonus: vi.fn(() => Promise.resolve(open as never)),
    friends: vi.fn(() => Promise.resolve(open as never)),
  };
  const onClose = vi.fn();
  const h = openExplorePanel(doc as unknown as Document, host as unknown as HTMLElement, {
    onClose,
    loaders,
    ...(recapGroups ? { recapGroups } : {}),
    ...(bonus ? { bonus: bonus as never } : {}),
    ...(friendsCompleted ? { friendsCompleted: friendsCompleted as never } : {}),
  });
  const root = h.root as unknown as FakeEl;
  const buttons = () => root.all().filter((e) => e.tag === 'button');
  const byText = (t: string) => buttons().find((b) => b.textContent.startsWith(t)) as FakeEl;
  const flush = () => new Promise<void>((r) => setTimeout(r, 0));
  return { doc, host, opener, onClose, h, root, loaders, subs, buttons, byText, flush };
}

describe('openExplorePanel', () => {
  it.each(['append', 'focus'] as const)(
    'takes its overlay and listeners back when the %s throws, without calling onClose (T-2102)',
    (step) => {
      const doc = new FakeDoc();
      const host = doc.createElement('div');
      const onClose = vi.fn();
      const error = new Error('open failed');
      let overlay: FakeEl | undefined;
      let atThrow: number[] = [];
      const fail = (): never => {
        overlay = host.kids[0];
        atThrow = [host.kids.length, doc.count()];
        throw error;
      };
      const spy =
        step === 'append'
          ? vi.spyOn(host, 'appendChild').mockImplementation((c) => {
              // Attach first, so the test also proves a half-done append is taken back.
              c.parent = host;
              host.kids.push(c);
              return fail();
            })
          : vi.spyOn(FakeEl.prototype, 'focus').mockImplementation(fail);
      let caught: unknown;
      try {
        openExplorePanel(doc as unknown as Document, host as unknown as HTMLElement, { onClose });
      } catch (e) {
        caught = e;
      } finally {
        spy.mockRestore();
      }
      expect(caught).toBe(error);
      expect(atThrow).toEqual([1, 1]); // the overlay and the key handler were in place
      expect(host.kids).toHaveLength(0);
      expect(doc.count()).toBe(0);
      expect(overlay?.all().every((e) => e.count() === 0)).toBe(true);
      expect(onClose).not.toHaveBeenCalled();
    },
  );

  it('is a labelled modal dialog, focus on non-button content, real buttons', () => {
    const { root, host, doc, buttons } = setup();
    expect(root.attrs.role).toBe('dialog');
    expect(root.attrs['aria-modal']).toBe('true');
    expect(host.kids).toContain(root);
    const title = root.all().find((e) => e.attrs.id === root.attrs['aria-labelledby']);
    expect(title?.textContent).toBe(EXPLORE_TEXT.title);
    const active = doc.activeElement as FakeEl;
    expect(active.tag).not.toBe('button');
    expect(active.attrs.tabindex).toBe('-1');
    expect(buttons().map((b) => b.type)).toEqual(['button', 'button', 'button', 'button']);
  });

  it('gives ids from a counter so two panels never clash', () => {
    const a = setup();
    const b = setup();
    expect(a.root.attrs['aria-labelledby']).not.toBe(b.root.attrs['aria-labelledby']);
  });

  it('loads nothing until a button is clicked', async () => {
    const { loaders, byText, flush } = setup();
    await flush();
    expect(loaders.calendar).not.toHaveBeenCalled();
    expect(loaders.discoveries).not.toHaveBeenCalled();
    expect(loaders.words).not.toHaveBeenCalled();
    byText(EXPLORE_TEXT.calendar).dispatch('click');
    expect(loaders.calendar).toHaveBeenCalledOnce();
    expect(loaders.words).not.toHaveBeenCalled();
    await flush();
  });

  it('opens the chosen panel, hides the hub, and restores it when that panel closes', async () => {
    const { host, root, byText, subs, flush, doc } = setup();
    byText(EXPLORE_TEXT.words).dispatch('click');
    await flush();
    expect(subs).toHaveLength(1);
    expect(host.kids).not.toContain(root);
    subs[0]?.onClose();
    expect(host.kids).toContain(root);
    expect((doc.activeElement as FakeEl).attrs.tabindex).toBe('-1');
  });

  it('does not load twice on a double click', async () => {
    const { loaders, byText, flush, subs } = setup();
    const b = byText(EXPLORE_TEXT.discoveries);
    b.dispatch('click');
    b.dispatch('click');
    await flush();
    expect(loaders.discoveries).toHaveBeenCalledOnce();
    expect(subs).toHaveLength(1);
  });

  it('marks its status element as a polite live region', () => {
    const { root } = setup();
    const status = root.all().find((e) => e.attrs.role === 'status');
    expect(status?.attrs['aria-live']).toBe('polite');
  });

  it('shows a kind message when a panel fails to load, and stays usable', async () => {
    const { loaders, byText, flush, root } = setup();
    (loaders.calendar as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('x'));
    byText(EXPLORE_TEXT.calendar).dispatch('click');
    await flush();
    const status = root.all().find((e) => e.attrs.role === 'status');
    expect(status?.textContent).toBe(EXPLORE_TEXT.loadFailed);
    byText(EXPLORE_TEXT.calendar).dispatch('click');
    await flush();
    expect(loaders.calendar).toHaveBeenCalledTimes(2);
    expect(status?.textContent).toBe('');
  });

  it('closes with Escape or Close, calls onClose once and removes every listener', () => {
    const a = setup();
    a.doc.dispatch('keydown', { key: 'Escape' });
    expect(a.onClose).toHaveBeenCalledOnce();
    expect(a.host.kids).not.toContain(a.root);
    expect(a.doc.count()).toBe(0);
    expect(a.root.all().reduce((n, e) => n + e.count(), 0)).toBe(0);
    a.h.close();
    expect(a.onClose).toHaveBeenCalledOnce();
    const b = setup();
    b.byText(EXPLORE_TEXT.close).dispatch('click');
    expect(b.onClose).toHaveBeenCalledOnce();
    expect(b.doc.activeElement).toBe(b.opener);
  });

  it('close while a sub panel is open closes it too; a late load opens nothing', async () => {
    const a = setup();
    a.byText(EXPLORE_TEXT.words).dispatch('click');
    await a.flush();
    a.h.close();
    expect(a.subs[0]?.close).toHaveBeenCalled();
    expect(a.onClose).toHaveBeenCalledOnce();
    expect(a.host.kids).not.toContain(a.root);
    const b = setup();
    b.byText(EXPLORE_TEXT.words).dispatch('click');
    b.h.close();
    await b.flush();
    expect(b.subs).toHaveLength(0);
  });

  it('shows Loading... while a panel loads', async () => {
    const { byText, root, flush } = setup();
    byText(EXPLORE_TEXT.words).dispatch('click');
    const status = root.all().find((e) => e.attrs.role === 'status');
    expect(status?.textContent).toBe(EXPLORE_TEXT.loading);
    await flush();
    expect(status?.textContent).toBe('');
  });

  it('returns focus to returnFocus on close, even when the opener was not focused', () => {
    const doc = new FakeDoc();
    const host = doc.createElement('div');
    const body = doc.createElement('body');
    body.focus();
    const button = doc.createElement('button');
    const h = openExplorePanel(doc as unknown as Document, host as unknown as HTMLElement, {
      onClose() {},
      returnFocus: button as unknown as HTMLElement,
    });
    h.close();
    expect(doc.activeElement).toBe(button);
  });

  it('restores the hub with a message when a panel throws while opening', async () => {
    const a = setup();
    (a.loaders.words as ReturnType<typeof vi.fn>).mockResolvedValueOnce(() => {
      throw new Error('boom');
    });
    a.byText(EXPLORE_TEXT.words).dispatch('click');
    await a.flush();
    expect(a.host.kids).toContain(a.root);
    const status = a.root.all().find((e) => e.attrs.role === 'status');
    expect(status?.textContent).toBe(EXPLORE_TEXT.loadFailed);
    a.doc.dispatch('keydown', { key: 'Escape' });
    expect(a.onClose).toHaveBeenCalledOnce();
  });

  it('logs a throwing panel once and puts the focus back in the hub (T-2103)', async () => {
    const a = setup();
    const body = a.doc.createElement('body');
    const error = new Error('boom');
    (a.loaders.words as ReturnType<typeof vi.fn>).mockResolvedValueOnce(() => {
      body.focus(); // a real page drops focus to the body once the hub is off it
      throw error;
    });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    a.byText(EXPLORE_TEXT.words).dispatch('click');
    await a.flush();
    expect(log.mock.calls).toEqual([['Explore panel could not open', error]]);
    log.mockRestore();
    expect(a.doc.activeElement).toBe(a.root.all().find((e) => e.attrs.tabindex === '-1'));
  });

  it('logs nothing when a panel fails to load (T-2103)', async () => {
    const a = setup();
    (a.loaders.words as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('x'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    a.byText(EXPLORE_TEXT.words).dispatch('click');
    await a.flush();
    expect(log).not.toHaveBeenCalled();
    log.mockRestore();
  });

  it('traps Tab inside the hub', () => {
    const { doc, byText } = setup();
    const close = byText(EXPLORE_TEXT.close);
    close.focus();
    doc.dispatch('keydown', { key: 'Tab' });
    expect((doc.activeElement as FakeEl).attrs.tabindex).toBe('-1');
  });

  it('Shift+Tab from content wraps to the close button', () => {
    const { doc, byText } = setup();
    const close = byText(EXPLORE_TEXT.close);
    close.focus();
    doc.dispatch('keydown', { key: 'Tab' });
    doc.dispatch('keydown', { key: 'Tab', shiftKey: true });
    expect(doc.activeElement).toBe(close);
  });

  it('Tab and Shift+Tab from outside the panel both enter at the first button', () => {
    const { doc, opener, buttons } = setup();
    for (const shiftKey of [false, true]) {
      opener.focus();
      doc.dispatch('keydown', { key: 'Tab', shiftKey });
      expect(doc.activeElement).toBe(buttons()[0]);
    }
  });
});

describe('recap quiz button', () => {
  it('is hidden without groups or with fewer than 2 finished chapters', () => {
    expect(
      setup()
        .buttons()
        .some((b) => b.textContent.startsWith(EXPLORE_TEXT.recap)),
    ).toBe(false);
    const one = setup(groupsOf(1));
    expect(one.buttons().some((b) => b.textContent.startsWith(EXPLORE_TEXT.recap))).toBe(false);
  });

  it('opens the quiz with those groups, hides the hub and brings it back on close', async () => {
    const groups = groupsOf(2);
    const a = setup(groups);
    a.byText(EXPLORE_TEXT.recap).dispatch('click');
    await a.flush();
    expect(a.loaders.recap).toHaveBeenCalledWith(groups);
    expect(a.subs).toHaveLength(1);
    expect(a.host.kids).not.toContain(a.root);
    a.subs[0]?.onClose();
    expect(a.host.kids).toContain(a.root);
    a.h.close();
    expect(a.doc.count()).toBe(0);
    expect(a.root.all().reduce((n, e) => n + e.count(), 0)).toBe(0);
  });
});

describe('bonus games button', () => {
  it('is hidden without the bonus option', () => {
    expect(
      setup()
        .buttons()
        .some((b) => b.textContent.startsWith(EXPLORE_TEXT.bonus)),
    ).toBe(false);
  });

  it('loads lazily, opens the sub panel, and Escape in it returns to the hub', async () => {
    const a = setup(undefined, { completed: ['a'], onPlay: vi.fn() });
    await a.flush();
    expect(a.loaders.bonus).not.toHaveBeenCalled();
    a.byText(EXPLORE_TEXT.bonus).dispatch('click');
    await a.flush();
    expect(a.loaders.bonus).toHaveBeenCalledOnce();
    expect((a.loaders.bonus as ReturnType<typeof vi.fn>).mock.calls[0]?.[0]).toEqual(['a']);
    expect(a.host.kids).not.toContain(a.root);
    a.subs[0]?.onClose();
    expect(a.host.kids).toContain(a.root);
    expect(a.onClose).not.toHaveBeenCalled();
  });

  it('Play closes the sub panel and the hub, then calls onPlay once', async () => {
    const onPlay = vi.fn();
    const a = setup(undefined, { completed: [], onPlay });
    a.byText(EXPLORE_TEXT.bonus).dispatch('click');
    await a.flush();
    const play = (a.loaders.bonus as ReturnType<typeof vi.fn>).mock.calls[0]?.[1] as (
      id: string,
    ) => void;
    play('g1');
    expect(onPlay).toHaveBeenCalledOnce();
    expect(onPlay).toHaveBeenCalledWith('g1');
    expect(a.subs[0]?.close).toHaveBeenCalled();
    expect(a.onClose).toHaveBeenCalledOnce();
    expect(a.host.kids).not.toContain(a.root);
    expect(a.doc.count()).toBe(0);
  });
});

describe('friends button', () => {
  it('is hidden without the friendsCompleted option', () => {
    expect(
      setup()
        .buttons()
        .some((b) => b.textContent.startsWith(EXPLORE_TEXT.friends)),
    ).toBe(false);
  });

  it('loads lazily with the finished chapters, and closing the sub panel returns to the hub', async () => {
    const a = setup(undefined, undefined, ['a']);
    await a.flush();
    expect(a.loaders.friends).not.toHaveBeenCalled();
    a.byText(EXPLORE_TEXT.friends).dispatch('click');
    await a.flush();
    expect(a.loaders.friends).toHaveBeenCalledWith(['a']);
    expect(a.host.kids).not.toContain(a.root);
    a.subs[0]?.onClose();
    expect(a.host.kids).toContain(a.root);
    expect(a.onClose).not.toHaveBeenCalled();
  });

  it('the default loader lists the cast of a finished chapter', async () => {
    const { CHAPTERS } = await import('../../story/chapters');
    const done = CHAPTERS.filter((c) => c.art?.cast.includes('tera')).map((c) => c.id);
    const open = await DEFAULT_LOADERS.friends(done);
    const doc = new FakeDoc();
    const host = doc.createElement('div');
    const h = open(doc as unknown as Document, host as unknown as HTMLElement, () => {}) as {
      close(): void;
    };
    expect(host.kids[0]?.textContent).toContain('Tera');
    h.close();
  });
});

describe('default calendar loader', () => {
  it('passes the Next year? future card to the calendar panel', async () => {
    const opener = await DEFAULT_LOADERS.calendar();
    opener({} as Document, {} as HTMLElement, () => {});
    const opts = (
      calendarOpen.mock.calls[0] as unknown as [unknown, unknown, { future?: { id: string } }]
    )[2];
    expect(opts.future?.id).toBe(COSMIC_FUTURE[0]?.id);
  });
});
