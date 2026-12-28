import { describe, expect, it, vi } from 'vitest';
import {
  BONUS_PANEL_TEXT,
  type BonusPanelEntry,
  lockedText,
  openBonusGamesPanel,
} from './BonusGamesPanel';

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

const entries: BonusPanelEntry[] = [
  { id: 'g1', mission: 'Game One', chapterNumber: 1, chapterTitle: 'Alpha', unlocked: true },
  { id: 'g2', mission: 'Game Two', chapterNumber: 3, chapterTitle: 'Gamma', unlocked: false },
];

function setup() {
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  const opener = doc.createElement('button');
  opener.focus();
  const onPlay = vi.fn();
  const onClose = vi.fn();
  const h = openBonusGamesPanel(doc as unknown as Document, host as unknown as HTMLElement, {
    entries,
    onPlay,
    onClose,
  });
  const root = h.root as unknown as FakeEl;
  const buttons = () => root.all().filter((e) => e.tag === 'button');
  return { doc, host, opener, onPlay, onClose, h, root, buttons };
}

describe('openBonusGamesPanel', () => {
  it.each(['append', 'focus'] as const)(
    'takes its overlay and listeners back when the %s throws, without calling onClose (T-2103)',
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
        openBonusGamesPanel(doc as unknown as Document, host as unknown as HTMLElement, {
          entries,
          onPlay: vi.fn(),
          onClose,
        });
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

  it('is a labelled modal dialog with focus on non-button content', () => {
    const { root, doc, host } = setup();
    expect(root.attrs.role).toBe('dialog');
    expect(root.attrs['aria-modal']).toBe('true');
    expect(host.kids).toContain(root);
    expect(root.all().find((e) => e.attrs.id === root.attrs['aria-labelledby'])?.textContent).toBe(
      BONUS_PANEL_TEXT.title,
    );
    expect((doc.activeElement as FakeEl).tag).not.toBe('button');
  });

  it('gives an unlocked game a Play button and a locked game plain text, no button', () => {
    const { buttons, root } = setup();
    const names = buttons().map((b) => b.textContent);
    expect(names).toEqual([BONUS_PANEL_TEXT.play, BONUS_PANEL_TEXT.close]);
    expect(buttons()[0]?.style.minHeight).toBeTruthy();
    expect(root.textContent).toContain('Unlocks when you finish Chapter 3');
    expect(lockedText(3)).toBe('Unlocks when you finish Chapter 3');
    expect(buttons()[0]?.attrs['aria-label']).toBe('Play Game One');
  });

  it('shows no empty list when there are no entries', () => {
    const doc = new FakeDoc();
    const host = doc.createElement('div');
    const h = openBonusGamesPanel(doc as unknown as Document, host as unknown as HTMLElement, {
      entries: [],
      onPlay: vi.fn(),
      onClose: vi.fn(),
    });
    const root = h.root as unknown as FakeEl;
    expect(root.textContent).toContain(BONUS_PANEL_TEXT.empty);
    expect(root.all().some((e) => e.tag === 'ul')).toBe(false);
  });

  it('Play calls onPlay once with the id and removes every node and listener', () => {
    const { buttons, onPlay, onClose, host, root, doc } = setup();
    buttons()[0]?.dispatch('click');
    buttons()[0]?.dispatch('click');
    expect(onPlay).toHaveBeenCalledOnce();
    expect(onPlay).toHaveBeenCalledWith('g1');
    expect(onClose).not.toHaveBeenCalled();
    expect(host.kids).not.toContain(root);
    expect(doc.count()).toBe(0);
    expect(root.all().reduce((n, e) => n + e.count(), 0)).toBe(0);
  });

  it('Escape closes once, returns focus and removes listeners', () => {
    const { doc, onClose, onPlay, opener, host, root } = setup();
    doc.dispatch('keydown', { key: 'Escape' });
    doc.dispatch('keydown', { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
    expect(onPlay).not.toHaveBeenCalled();
    expect(host.kids).not.toContain(root);
    expect(doc.activeElement).toBe(opener);
    expect(doc.count()).toBe(0);
  });

  it('traps Tab inside the panel', () => {
    const { doc, buttons } = setup();
    (buttons().at(-1) as FakeEl).focus();
    doc.dispatch('keydown', { key: 'Tab' });
    expect((doc.activeElement as FakeEl).attrs.tabindex).toBe('-1');
  });

  it('Close button calls onClose once, returns focus and removes the keydown listener', () => {
    const { doc, buttons, onClose, onPlay, opener, host, root } = setup();
    const close = buttons().at(-1) as FakeEl;
    close.dispatch('click');
    close.dispatch('click');
    expect(onClose).toHaveBeenCalledOnce();
    expect(onPlay).not.toHaveBeenCalled();
    expect(host.kids).not.toContain(root);
    expect(doc.activeElement).toBe(opener);
    expect(doc.listeners.get('keydown')?.size ?? 0).toBe(0);
    expect(doc.count()).toBe(0);
  });

  it('close() after Play does not call onClose', () => {
    const { buttons, onPlay, onClose, h } = setup();
    buttons()[0]?.dispatch('click');
    h.close();
    expect(onPlay).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('Shift+Tab on the content element wraps to the last button', () => {
    const { doc, buttons, root } = setup();
    const content = root.all().find((e) => e.attrs.tabindex === '-1') as FakeEl;
    content.focus();
    doc.dispatch('keydown', { key: 'Tab', shiftKey: true });
    expect(doc.activeElement).toBe(buttons().at(-1));
  });

  it('Tab from outside the panel moves focus to the first button', () => {
    const { doc, buttons, opener } = setup();
    opener.focus();
    doc.dispatch('keydown', { key: 'Tab' });
    expect(doc.activeElement).toBe(buttons()[0]);
  });
});
