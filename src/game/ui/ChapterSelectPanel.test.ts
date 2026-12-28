import { describe, expect, it, vi } from 'vitest';
import { chapterChoices, type ChapterChoice } from '../../core/chapterSelect';
import { newSave } from '../../core/contracts';
import { CHAPTERS } from '../../story/chapters/index';
import { DEFAULT_ENDING } from '../../story/types';
import { openChapterSelect } from './ChapterSelectPanel';

// Minimal fake DOM: vitest runs in node here and jsdom is not a dependency.
type Fn = (e: unknown) => void;

class FakeEl {
  attrs: Record<string, string> = {};
  style: Record<string, string> = {};
  kids: FakeEl[] = [];
  parent: FakeEl | null = null;
  listeners = new Map<string, Set<Fn>>();
  type = '';
  isConnected = true;
  disabled = false;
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
  }
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  appendChild(c: FakeEl): FakeEl {
    c.parent = this;
    this.kids.push(c);
    return c;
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
  /** Like a browser: a disabled button gets no click. */
  dispatch(t: string, e: object = {}): void {
    if (t === 'click' && this.disabled) return;
    for (const f of [...(this.listeners.get(t) ?? [])]) f({ preventDefault() {}, ...e });
  }
  focus(): void {
    this.doc.activeElement = this;
  }
  contains(n: FakeEl): boolean {
    return this.all().includes(n);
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

const choices: readonly ChapterChoice[] = [
  { id: 'a', title: 'Alpha', number: 1, state: 'play' },
  { id: 'b', title: 'Beta', number: 2, state: 'locked' },
  { id: 'c', title: 'Gamma', number: 3, state: 'coming-soon' },
] as unknown as readonly ChapterChoice[];

function setup(list: readonly ChapterChoice[] = choices) {
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  const opener = doc.createElement('button');
  opener.focus();
  const onPick = vi.fn();
  const onClose = vi.fn();
  const h = openChapterSelect(doc as unknown as Document, host as unknown as HTMLElement, {
    choices: list,
    onPick,
    onClose,
  });
  const root = h.root as unknown as FakeEl;
  const rows = root.all().filter((e) => e.tag === 'button' && e.textContent !== 'Back');
  const back = root.all().find((e) => e.tag === 'button' && e.textContent === 'Back') as FakeEl;
  return { doc, host, opener, onPick, onClose, h, root, rows, back };
}

describe('openChapterSelect', () => {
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
        openChapterSelect(doc as unknown as Document, host as unknown as HTMLElement, {
          choices,
          onPick: vi.fn(),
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

  it('does not refocus an opener that is no longer connected', () => {
    const { opener, h } = setup();
    opener.isConnected = false;
    const spy = vi.spyOn(opener, 'focus');
    expect(() => h.close()).not.toThrow();
    expect(spy).not.toHaveBeenCalled();
  });

  it('leaves focus alone on close when it moved to an outside element', () => {
    const { doc, opener, h } = setup();
    const other = doc.createElement('button');
    other.focus();
    const spy = vi.spyOn(opener, 'focus');
    h.close();
    expect(spy).not.toHaveBeenCalled();
    expect(doc.activeElement).toBe(other);
  });

  it('is a labelled modal dialog with an ordered list of buttons in order', () => {
    const { root, rows, host } = setup();
    expect(root.attrs.role).toBe('dialog');
    expect(root.attrs['aria-modal']).toBe('true');
    const h2 = root.all().find((e) => e.tag === 'h2');
    expect(h2?.textContent).toBe('Chapters');
    expect(root.attrs['aria-labelledby']).toBe(h2?.attrs.id);
    expect(root.all().some((e) => e.tag === 'ol')).toBe(true);
    expect(host.kids).toContain(root);
    expect(rows).toHaveLength(3);
    expect(rows[0]?.textContent).toBe('Chapter 1: Alpha');
    expect(rows[1]?.textContent).toContain('Chapter 2: Beta');
    expect(rows[2]?.textContent).toContain('Chapter 3: Gamma');
  });

  it('marks disabled rows in words', () => {
    const { rows } = setup();
    expect(rows[0]?.disabled).toBe(false);
    expect(rows[1]?.disabled).toBe(true);
    expect(rows[1]?.textContent).toContain('Not yet');
    expect(rows[2]?.disabled).toBe(true);
    expect(rows[2]?.textContent).toContain('Coming soon');
  });

  it('picking a play row calls onPick once with the id and closes', () => {
    const { rows, onPick, onClose, host } = setup();
    rows[0]?.dispatch('click');
    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onPick).toHaveBeenCalledWith('a');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(host.kids).toHaveLength(0);
  });

  it('a disabled row does nothing', () => {
    const { rows, onPick, onClose } = setup();
    rows[1]?.dispatch('click');
    rows[2]?.dispatch('click');
    expect(onPick).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('Back closes without picking', () => {
    const { back, onPick, onClose } = setup();
    back.dispatch('click');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onPick).not.toHaveBeenCalled();
  });

  it('Escape closes and restores focus; nothing fires after close', () => {
    const { doc, opener, rows, back, onPick, onClose, h } = setup();
    expect(doc.activeElement).toBe(rows[0]);
    doc.dispatch('keydown', { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(doc.activeElement).toBe(opener);
    expect(doc.count()).toBe(0);
    expect(rows[0]?.count()).toBe(0);
    expect(back.count()).toBe(0);
    rows[0]?.dispatch('click');
    doc.dispatch('keydown', { key: 'Escape' });
    h.close();
    expect(onPick).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('traps Tab between the first enabled row and Back', () => {
    const { doc, rows, back } = setup();
    back.focus();
    doc.dispatch('keydown', { key: 'Tab' });
    expect(doc.activeElement).toBe(rows[0]);
    doc.dispatch('keydown', { key: 'Tab', shiftKey: true });
    expect(doc.activeElement).toBe(back);
  });

  it('built from the real CHAPTERS with a finished save, every drafted chapter is open and none says Coming soon', () => {
    const playable = CHAPTERS.filter((c) => c.status !== 'placeholder' && c.steps.length > 0);
    const save = { ...newSave(), completedChapters: playable.map((c) => c.id), ending: DEFAULT_ENDING };
    const { rows } = setup(chapterChoices(CHAPTERS, save));
    expect(rows).toHaveLength(CHAPTERS.length);
    expect(rows[9]?.textContent).toContain('Chapter 10:');
    expect(rows[9]?.textContent).not.toContain('Coming soon');
    expect(rows[9]?.disabled).toBe(false);
    expect(rows[0]?.disabled).toBe(false);
  });
});
