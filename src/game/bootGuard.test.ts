import { describe, expect, it, vi } from 'vitest';
import type { StorageLike } from '../core/save';
import { browserCanRender, createBootGuard, markStartedAfterTitle, onTitleCreated } from './bootGuard';
import { saveWarningGetter, showSaveWarning } from './ui/SaveWarning';

class FakeEl {
  kids: FakeEl[] = [];
  style: Record<string, string> = {};
  attrs: Record<string, string> = {};
  textContent = '';
  type = '';
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  appendChild(c: FakeEl): FakeEl {
    this.kids.push(c);
    return c;
  }
  addEventListener(): void {}
  focus(): void {}
}
const doc = { createElement: () => new FakeEl() } as unknown as Document;

function setup(over: { canRender?: boolean; getStorage?: () => StorageLike } = {}) {
  const handlers = new Map<string, (e: unknown) => void>();
  const host = new FakeEl();
  const log = vi.fn();
  const guard = createBootGuard({
    doc,
    host: host as unknown as HTMLElement,
    win: {
      addEventListener: (t, f) => void handlers.set(t, f),
      removeEventListener: (t, f) => {
        if (handlers.get(t) === f) handlers.delete(t);
      },
    },
    reload: vi.fn(),
    getStorage: over.getStorage ?? (() => ({ getItem: () => null, setItem() {}, removeItem() {} })),
    canRender: () => over.canRender ?? true,
    log,
  });
  const alerts = () => host.kids.filter((k) => k.attrs.role === 'alert').length;
  return { guard, handlers, alerts, log };
}

describe('bootGuard', () => {
  it('a failing getItem gives null from guard.storage and mounts the status notice', () => {
    const noticeHost = new FakeEl();
    const g = saveWarningGetter(
      () => ({
        getItem: () => {
          throw new Error('denied');
        },
        setItem() {},
        removeItem() {},
      }),
      () => showSaveWarning(doc, noticeHost as unknown as HTMLElement),
    );
    const { guard } = setup({ getStorage: () => g.get() });
    expect(guard.storage.getItem('a')).toBeNull();
    expect(noticeHost.kids.filter((k) => k.attrs.role === 'status')).toHaveLength(1);
  });

  it('boots with in-memory storage when localStorage throws', () => {
    const { guard } = setup({
      getStorage: () => {
        throw new Error('blocked');
      },
    });
    guard.storage.setItem('a', '1');
    expect(guard.storage.getItem('a')).toBe('1');
  });

  it('shows the alert once when the game throws on creation', () => {
    const { guard, alerts } = setup();
    expect(
      guard.boot(() => {
        throw new Error('boom');
      }),
    ).toBeNull();
    guard.boot(() => {
      throw new Error('again');
    });
    expect(alerts()).toBe(1);
  });

  it('shows the alert when there is no renderer, without creating the game', () => {
    const { guard, alerts } = setup({ canRender: false });
    const create = vi.fn();
    expect(guard.boot(create)).toBeNull();
    expect(create).not.toHaveBeenCalled();
    expect(alerts()).toBe(1);
  });

  it('returns the game when creation works', () => {
    const { guard, alerts } = setup();
    expect(guard.boot(() => 42)).toBe(42);
    expect(alerts()).toBe(0);
  });

  it('shows the alert for errors before the Title, only logs after', () => {
    const { handlers, alerts, log } = setup();
    handlers.get('unhandledrejection')?.(new Error('early'));
    expect(alerts()).toBe(1);
    const later = setup();
    later.guard.markStarted();
    later.handlers.get('error')?.(new Error('late'));
    expect(later.alerts()).toBe(0);
    expect(later.log).toHaveBeenCalled();
    expect(log).toHaveBeenCalled();
  });

  it('an early error event shows the alert once', () => {
    const { handlers, alerts } = setup();
    handlers.get('error')?.(new Error('early'));
    expect(alerts()).toBe(1);
  });

  it('stops listening on destroy', () => {
    const { guard, handlers } = setup();
    guard.destroy();
    expect(handlers.size).toBe(0);
  });

  it('destroy twice is safe', () => {
    const { guard, handlers } = setup();
    guard.destroy();
    expect(() => guard.destroy()).not.toThrow();
    expect(handlers.size).toBe(0);
  });

  it('shows no second alert when an error follows a failed boot', () => {
    const { guard, handlers, alerts } = setup();
    guard.boot(() => {
      throw new Error('boom');
    });
    handlers.get('error')?.(new Error('later'));
    expect(alerts()).toBe(1);
  });
});

describe('browserCanRender', () => {
  const docWith = (ok: string[]) =>
    ({
      createElement: () => ({ getContext: (k: string) => (ok.includes(k) ? {} : null) }),
    }) as unknown as Document;

  it('is true for webgl2, webgl or 2d', () => {
    expect(browserCanRender(docWith(['webgl2']))).toBe(true);
    expect(browserCanRender(docWith(['webgl']))).toBe(true);
    expect(browserCanRender(docWith(['2d']))).toBe(true);
  });

  it('is false with no context', () => {
    expect(browserCanRender(docWith([]))).toBe(false);
  });

  it('is false when createElement throws', () => {
    const d = {
      createElement: () => {
        throw new Error('no');
      },
    } as unknown as Document;
    expect(browserCanRender(d)).toBe(false);
  });
});

describe('markStartedAfterTitle', () => {
  function fakeGame() {
    const gameFns = new Map<string, () => void>();
    const titleFns = new Map<string, () => void>();
    let registered = false;
    let active = false;
    const game = {
      events: { once: (e: string, f: () => void) => void gameFns.set(e, f) },
      scene: {
        getScene: () =>
          registered
            ? { events: { once: (e: string, f: () => void) => void titleFns.set(e, f) } }
            : null,
        isActive: () => active,
      },
    };
    return {
      game,
      ready: () => {
        registered = true;
        gameFns.get('ready')?.();
      },
      create: () => {
        const f = titleFns.get('create');
        titleFns.delete('create');
        f?.();
      },
      setActive: (v: boolean) => void (active = v),
    };
  }

  it('marks started only after READY and the Title create', () => {
    const f = fakeGame();
    const guard = { markStarted: vi.fn() };
    markStartedAfterTitle(f.game, guard, 'Title');
    f.create();
    expect(guard.markStarted).not.toHaveBeenCalled();
    f.ready();
    expect(guard.markStarted).not.toHaveBeenCalled();
    f.create();
    expect(guard.markStarted).toHaveBeenCalledTimes(1);
  });

  it('marks at once when the Title is already active at READY', () => {
    const f = fakeGame();
    const guard = { markStarted: vi.fn() };
    markStartedAfterTitle(f.game, guard, 'Title');
    f.setActive(true);
    f.ready();
    expect(guard.markStarted).toHaveBeenCalledTimes(1);
  });

  it('onTitleCreated runs fn once, only after READY and the Title create', () => {
    const f = fakeGame();
    const fn = vi.fn();
    onTitleCreated(f.game, 'Title', fn);
    f.create();
    expect(fn).not.toHaveBeenCalled();
    f.ready();
    expect(fn).not.toHaveBeenCalled();
    f.create();
    f.create();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('onTitleCreated runs fn at once when the Title is already active at READY', () => {
    const f = fakeGame();
    const fn = vi.fn();
    onTitleCreated(f.game, 'Title', fn);
    f.setActive(true);
    f.ready();
    expect(fn).toHaveBeenCalledTimes(1);
    f.create();
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
