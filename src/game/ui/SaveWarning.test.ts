import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HIT_CSS } from '../../core/uiScale';
import { SAVE_WARNING_TEXT, saveWarningGetter, showSaveWarning, warnOnSaveFailure } from './SaveWarning';

type Fn = () => void;
class El {
  attrs: Record<string, string> = {};
  style: Record<string, string> = {};
  kids: El[] = [];
  parent: El | null = null;
  listeners: Fn[] = [];
  type = '';
  private _text = '';
  static textSetAttached: boolean[] = [];
  static warningAttached: boolean[] = [];
  static active: El | null = null;
  focused = 0;
  connected = true;
  get isConnected(): boolean {
    return this.connected;
  }
  get textContent(): string {
    return this._text;
  }
  set textContent(v: string) {
    let top: El = this.parent ?? this;
    while (top.parent) top = top.parent;
    El.textSetAttached.push(top.tag === 'host');
    if (v === SAVE_WARNING_TEXT) El.warningAttached.push(top.tag === 'host');
    this._text = v;
  }
  contains(o: El | null): boolean {
    return o !== null && this.all().includes(o);
  }
  focus(): void {
    this.focused++;
    El.active = this;
  }
  constructor(public tag: string) {}
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  appendChild(c: El): El {
    this.kids.push(c);
    c.parent = this;
    return c;
  }
  addEventListener(_t: string, f: Fn): void {
    this.listeners.push(f);
  }
  remove(): void {
    this.parent?.kids.splice(this.parent.kids.indexOf(this), 1);
    this.parent = null;
    this.connected = false;
  }
  all(): El[] {
    return [this, ...this.kids.flatMap((k) => k.all())];
  }
}
const doc = {
  createElement: (t: string) => new El(t),
  get activeElement() {
    return El.active;
  },
} as unknown as Document;

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function setup(failing: boolean) {
  const host = new El('div');
  const real = {
    getItem: () => null,
    setItem: () => {
      if (failing) throw new Error('full');
    },
    removeItem: () => undefined,
  };
  const store = warnOnSaveFailure(real, () => showSaveWarning(doc, host as unknown as HTMLElement));
  return { host, store };
}

describe('save warning a11y', () => {
  it('marks the status element as a polite live region', () => {
    const host = new El('host');
    const root = showSaveWarning(doc, host as unknown as HTMLElement).root as unknown as El;
    expect(root.attrs.role).toBe('status');
    expect(root.attrs['aria-live']).toBe('polite');
  });

  it('sets the text only after the status element is in the page', () => {
    El.warningAttached = [];
    const host = new El('host');
    showSaveWarning(doc, host as unknown as HTMLElement);
    vi.advanceTimersByTime(100);
    expect(El.warningAttached).toEqual([true]);
  });

  it('leaves the text empty straight after show and fills it after about 100 ms', () => {
    const host = new El('host');
    const root = showSaveWarning(doc, host as unknown as HTMLElement).root as unknown as El;
    const span = root.kids[0]!;
    expect(span.textContent).toBe('');
    vi.advanceTimersByTime(99);
    expect(span.textContent).toBe('');
    vi.advanceTimersByTime(1);
    expect(span.textContent).toBe(SAVE_WARNING_TEXT);
  });

  it('dispose before the delay clears the timer so no text is set', () => {
    const host = new El('host');
    const h = showSaveWarning(doc, host as unknown as HTMLElement);
    const span = (h.root as unknown as El).kids[0]!;
    h.dispose();
    vi.advanceTimersByTime(500);
    expect(span.textContent).toBe('');
  });

  it('returns focus to the element focused just before the button (focusin relatedTarget)', () => {
    const host = new El('host');
    const earlier = new El('input');
    const justBefore = new El('a');
    earlier.focus();
    const h = showSaveWarning(doc, host as unknown as HTMLElement);
    const root = h.root as unknown as El;
    const button = root.all().find((e) => e.tag === 'button')!;
    justBefore.focus();
    justBefore.focused = 0;
    earlier.focused = 0;
    button.focus();
    (root.listeners[0] as unknown as (e: object) => void)({ target: button, relatedTarget: justBefore });
    button.listeners[0]!();
    expect(justBefore.focused).toBe(1);
    expect(earlier.focused).toBe(0);
  });

  it('regression guard: does not refocus an element that has left the page', () => {
    const host = new El('host');
    const earlier = new El('input');
    earlier.focus();
    earlier.focused = 0;
    const h = showSaveWarning(doc, host as unknown as HTMLElement);
    const button = (h.root as unknown as El).all().find((e) => e.tag === 'button')!;
    button.focus();
    earlier.connected = false;
    button.listeners[0]!();
    expect(earlier.focused).toBe(0);
  });

  it('does not refocus an element whose isConnected is undefined', () => {
    const host = new El('host');
    const earlier = new El('input');
    earlier.focus();
    earlier.focused = 0;
    Object.defineProperty(earlier, 'isConnected', { get: () => undefined });
    const h = showSaveWarning(doc, host as unknown as HTMLElement);
    const button = (h.root as unknown as El).all().find((e) => e.tag === 'button')!;
    button.focus();
    button.listeners[0]!();
    expect(earlier.focused).toBe(0);
  });

  it('returns focus to the earlier element when dismissed with the button focused', () => {
    const host = new El('host');
    const earlier = new El('input');
    earlier.focus();
    earlier.focused = 0;
    const h = showSaveWarning(doc, host as unknown as HTMLElement);
    const button = (h.root as unknown as El).all().find((e) => e.tag === 'button')!;
    button.focus();
    button.listeners[0]!();
    expect(earlier.focused).toBe(1);
    expect(El.active).toBe(earlier);
  });

  it('does not steal focus when the button was not focused', () => {
    const host = new El('host');
    const earlier = new El('input');
    const other = new El('a');
    earlier.focus();
    earlier.focused = 0;
    const h = showSaveWarning(doc, host as unknown as HTMLElement);
    other.focus();
    h.dispose();
    expect(earlier.focused).toBe(0);
  });
});

describe('save warning', () => {
  it('shows a status notice once when setItem throws, and still rethrows', () => {
    const { host, store } = setup(true);
    expect(() => store.setItem('a', 'b')).toThrow();
    expect(() => store.setItem('a', 'b')).toThrow();
    expect(host.kids).toHaveLength(1);
    vi.advanceTimersByTime(100);
    const root = host.kids[0]!;
    expect(root.attrs.role).toBe('status');
    expect(root.all().some((e) => e.textContent === SAVE_WARNING_TEXT)).toBe(true);
  });

  it('uses the friendly wording and a "Got it" button whose name is its visible text', () => {
    const host = new El('div');
    const root = showSaveWarning(doc, host as unknown as HTMLElement).root as unknown as El;
    expect(SAVE_WARNING_TEXT).toBe("Heads up! Your progress can't be saved on this device. You can keep playing.");
    const button = root.all().find((e) => e.tag === 'button')!;
    expect(button.textContent).toBe('Got it');
    expect(button.attrs['aria-label']).toBeUndefined();
  });

  it('shows nothing after a successful write', () => {
    const { host, store } = setup(false);
    store.setItem('a', 'b');
    expect(host.kids).toHaveLength(0);
  });

  it('dispose removes the notice', () => {
    const { host, store } = setup(true);
    expect(() => store.setItem('a', 'b')).toThrow();
    store.dispose();
    expect(host.kids).toHaveLength(0);
  });

  it('the dismiss button removes it and it is not shown again', () => {
    const { host, store } = setup(true);
    expect(() => store.setItem('a', 'b')).toThrow();
    host.kids[0]!.all().find((e) => e.tag === 'button')!.listeners[0]!();
    expect(host.kids).toHaveLength(0);
    expect(() => store.setItem('a', 'b')).toThrow();
    expect(host.kids).toHaveLength(0);
  });

  it('uses the shared HIT_CSS dismiss target and a z-index', () => {
    const host = new El('div');
    const root = showSaveWarning(doc, host as unknown as HTMLElement).root as unknown as El;
    expect(root.style.zIndex).toBe('1000');
    expect(root.all().find((e) => e.tag === 'button')?.style.minHeight).toBe(HIT_CSS);
  });

  it('shows the notice and rethrows when reading the storage throws', () => {
    const host = new El('div');
    const g = saveWarningGetter(
      () => {
        throw new Error('blocked');
      },
      () => showSaveWarning(doc, host as unknown as HTMLElement),
    );
    expect(() => g.get()).toThrow('blocked');
    expect(host.kids).toHaveLength(1);
    g.dispose();
    expect(host.kids).toHaveLength(0);
  });

  it('shows nothing when the storage reads fine, and dispose removes a later notice', () => {
    const host = new El('div');
    const real = {
      getItem: () => null,
      setItem: () => {
        throw new Error('full');
      },
      removeItem: () => undefined,
    };
    const g = saveWarningGetter(() => real, () => showSaveWarning(doc, host as unknown as HTMLElement));
    const s = g.get();
    expect(host.kids).toHaveLength(0);
    expect(() => s.setItem('a', 'b')).toThrow();
    expect(host.kids).toHaveLength(1);
    g.dispose();
    expect(host.kids).toHaveLength(0);
  });

  it('shows one notice and rethrows when getItem or removeItem throws', () => {
    const host = new El('div');
    const boom = (): never => {
      throw new Error('denied');
    };
    const store = warnOnSaveFailure(
      { getItem: boom, setItem: () => undefined, removeItem: boom },
      () => showSaveWarning(doc, host as unknown as HTMLElement),
    );
    expect(() => store.getItem('a')).toThrow('denied');
    expect(() => store.removeItem('a')).toThrow('denied');
    expect(host.kids).toHaveLength(1);
    expect(host.kids[0]!.attrs.role).toBe('status');
  });

  it('mounts the notice when only removeItem fails on a fresh wrapper', () => {
    const host = new El('div');
    const store = warnOnSaveFailure(
      {
        getItem: () => null,
        setItem: () => undefined,
        removeItem: () => {
          throw new Error('denied');
        },
      },
      () => showSaveWarning(doc, host as unknown as HTMLElement),
    );
    expect(() => store.removeItem('a')).toThrow('denied');
    expect(host.kids).toHaveLength(1);
    expect(host.kids[0]!.attrs.role).toBe('status');
  });

  it('mounts one notice when get throws twice', () => {
    const host = new El('div');
    const g = saveWarningGetter(
      () => {
        throw new Error('blocked');
      },
      () => showSaveWarning(doc, host as unknown as HTMLElement),
    );
    expect(() => g.get()).toThrow('blocked');
    expect(() => g.get()).toThrow('blocked');
    expect(host.kids).toHaveLength(1);
    g.dispose();
    expect(host.kids).toHaveLength(0);
  });

  it('dispose frees the notice when two wrappers both failed', () => {
    const host = new El('div');
    const real = {
      getItem: () => null,
      setItem: () => {
        throw new Error('full');
      },
      removeItem: () => undefined,
    };
    const g = saveWarningGetter(() => real, () => showSaveWarning(doc, host as unknown as HTMLElement));
    const a = g.get();
    const b = g.get();
    expect(() => a.setItem('a', 'b')).toThrow();
    expect(() => b.setItem('a', 'b')).toThrow();
    expect(host.kids).toHaveLength(1);
    g.dispose();
    expect(host.kids).toHaveLength(0);
  });
});
