import { describe, expect, it, vi } from 'vitest';
import { HIT_CSS } from '../../core/uiScale';
import { showFatalMessage } from './FatalMessage';

type Fn = (e: unknown) => void;

class FakeEl {
  attrs: Record<string, string> = {};
  style: Record<string, string> = {};
  kids: FakeEl[] = [];
  parent: FakeEl | null = null;
  listeners = new Map<string, Fn[]>();
  type = '';
  textContent = '';
  constructor(
    public tag: string,
    public doc: FakeDoc,
  ) {}
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  appendChild(c: FakeEl): FakeEl {
    this.kids.push(c);
    c.parent = this;
    return c;
  }
  addEventListener(t: string, f: Fn): void {
    this.listeners.set(t, [...(this.listeners.get(t) ?? []), f]);
  }
  get isConnected(): boolean {
    return this.parent !== null;
  }
  remove(): void {
    this.parent?.kids.splice(this.parent.kids.indexOf(this), 1);
    this.parent = null;
  }
  focus(): void {
    this.doc.activeElement = this;
  }
  click(): void {
    for (const f of this.listeners.get('click') ?? []) f({});
  }
  fire(t: string, e: object): void {
    for (const f of this.listeners.get(t) ?? []) f(e);
  }
  all(): FakeEl[] {
    return [this, ...this.kids.flatMap((k) => k.all())];
  }
}
class FakeDoc {
  activeElement: FakeEl | null = null;
  createElement(tag: string): FakeEl {
    return new FakeEl(tag, this);
  }
}

function setup() {
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  const reload = vi.fn();
  const call = () => showFatalMessage(doc as unknown as Document, host as unknown as HTMLElement, { reload });
  return { doc, host, reload, call };
}

describe('showFatalMessage', () => {
  it('renders an alert with a focused Try again button and a browser hint', () => {
    const { doc, host, call } = setup();
    const root = call().root as unknown as FakeEl;
    expect(root.attrs.role).toBe('alert');
    const btn = root.all().find((e) => e.tag === 'button');
    expect(btn?.textContent).toBe('Try again');
    expect(doc.activeElement).toBe(btn);
    expect(root.all().some((e) => /another browser/.test(e.textContent))).toBe(true);
    expect(host.kids).toContain(root);
  });

  it('uses the shared HIT_CSS target size', () => {
    const { call } = setup();
    const root = call().root as unknown as FakeEl;
    expect(root.all().find((e) => e.tag === 'button')?.style.minHeight).toBe(HIT_CSS);
  });

  it('reloads when the button is pressed', () => {
    const { reload, call } = setup();
    const root = call().root as unknown as FakeEl;
    root.all().find((e) => e.tag === 'button')?.click();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('fires reload at most once over two clicks', () => {
    const { reload, call } = setup();
    const btn = (call().root as unknown as FakeEl).all().find((e) => e.tag === 'button');
    btn?.click();
    btn?.click();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('prevents default on a repeat Enter or Space keydown', () => {
    const { reload, call } = setup();
    const btn = (call().root as unknown as FakeEl).all().find((e) => e.tag === 'button');
    const pd = vi.fn();
    btn?.fire('keydown', { key: 'Enter', repeat: true, preventDefault: pd });
    btn?.fire('keydown', { key: ' ', repeat: true, preventDefault: pd });
    expect(reload).toHaveBeenCalledTimes(0);
    expect(pd).toHaveBeenCalledTimes(2);
  });

  it('lets Try again work again after a short wait if the reload did nothing', () => {
    vi.useFakeTimers();
    try {
      const { reload, call } = setup();
      const btn = (call().root as unknown as FakeEl).all().find((e) => e.tag === 'button');
      btn?.click();
      btn?.click();
      expect(reload).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(5000);
      btn?.click();
      expect(reload).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('lets Try again work again at once if reload throws', () => {
    const { doc, host } = setup();
    const reload = vi.fn(() => {
      throw new Error('blocked');
    });
    const root = showFatalMessage(doc as unknown as Document, host as unknown as HTMLElement, { reload }).root as unknown as FakeEl;
    const btn = root.all().find((e) => e.tag === 'button');
    expect(() => btn?.click()).not.toThrow();
    btn?.click();
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('dispose clears the pending timer', () => {
    vi.useFakeTimers();
    try {
      const { call } = setup();
      const h = call();
      (h.root as unknown as FakeEl).all().find((e) => e.tag === 'button')?.click();
      expect(vi.getTimerCount()).toBe(1);
      h.dispose();
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('is idempotent', () => {
    const { host, call } = setup();
    const a = call();
    const b = call();
    expect(b).toBe(a);
    expect(host.kids).toHaveLength(1);
  });

  it('builds a fresh message if the cached root was detached', () => {
    const { host, call } = setup();
    const a = call();
    (a.root as unknown as FakeEl).remove();
    const b = call();
    expect(b).not.toBe(a);
    expect(host.kids).toContain(b.root as unknown as FakeEl);
  });

  it('uses no red', () => {
    const { call } = setup();
    const root = call().root as unknown as FakeEl;
    for (const e of root.all()) {
      expect(JSON.stringify(e.style)).not.toMatch(/red|#f00|#ff0000/i);
    }
  });
});
