import { describe, expect, it, vi } from 'vitest';
import { bootGame, type BootDeps, type BootGame } from './boot';
import { Director } from './Director';
import { CHAPTERS } from '../story/chapters/index';

// Stub the lazy Fusion scene so its loader resolves in node (the real one needs Phaser and a window).
vi.mock('./minigames/fusion/FusionGame', () => ({ FusionGame: class {} }));

class FakeEl {
  kids: FakeEl[] = [];
  style: Record<string, string> = {};
  attrs: Record<string, string> = {};
  textContent = '';
  type = '';
  isConnected = true;
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  appendChild(c: FakeEl): FakeEl {
    this.kids.push(c);
    return c;
  }
  addEventListener(): void {}
  removeEventListener(): void {}
  focus(): void {}
  getContext(): object {
    return {};
  }
}

function text(el: FakeEl): string {
  return el.textContent + el.kids.map(text).join(' ');
}

function setup(over: { search?: string; dev?: boolean; e2e?: boolean; canRender?: boolean; throwOnCreate?: boolean } = {}) {
  const body = new FakeEl();
  const doc = {
    body,
    createElement: () => new FakeEl(),
  } as unknown as Document;
  if (over.canRender === false) {
    (doc as unknown as { createElement(): FakeEl }).createElement = () => {
      const e = new FakeEl();
      e.getContext = () => null as never;
      return e;
    };
  }
  const handlers = new Map<string, unknown>();
  const win = {
    addEventListener: (t: string, f: unknown) => void handlers.set(t, f),
    removeEventListener: (t: string, f: unknown) => {
      if (handlers.get(t) === f) handlers.delete(t);
    },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { search: over.search ?? '', reload: vi.fn() },
    AudioContext: class {},
  };
  const once = new Map<string, () => void>();
  const registry = new Map<string, unknown>();
  const game = {
    events: { once: (e: string, f: () => void) => void once.set(e, f) },
    registry: { set: (k: string, v: unknown) => registry.set(k, v), get: (k: string) => registry.get(k) },
    scene: {
      getScene: () => null,
      isActive: () => false,
      isPaused: () => false,
      add: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
    },
  } as unknown as BootGame;
  const destroys = { shell: vi.fn(), audio: vi.fn(), win: vi.fn() };
  const install = vi.fn();
  const deps: BootDeps = {
    doc,
    win,
    createGame: () => {
      if (over.throwOnCreate) throw new Error('boom');
      return game;
    },
    dev: over.dev ?? false,
    e2e: over.e2e ?? false,
    parts: {
      createShell: (() => ({ destroy: destroys.shell })) as never,
      connectSynth: (() => ({ destroy: destroys.audio })) as never,
      createWinMoment: (() => ({ destroy: destroys.win })) as never,
      uiRootFor: () => ({ el: new FakeEl() as unknown as HTMLElement }),
    },
    loadProbe: over.e2e ? () => Promise.resolve(install as never) : undefined,
  };
  return { deps, body, handlers, once, registry, destroys, install, win };
}

describe('bootGame', () => {
  it('shows a readable message, not a blank screen, when the game cannot start', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const s = setup({ throwOnCreate: true });
    expect(bootGame(s.deps)).toBeNull();
    expect(s.body.kids).toHaveLength(1);
    expect(text(s.body.kids[0]!)).toContain('Oops, the universe hit a bump!');
    expect(s.body.kids[0]!.attrs.role).toBe('alert');
  });

  it('shows the message when nothing can render', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const s = setup({ canRender: false });
    expect(bootGame(s.deps)).toBeNull();
    expect(text(s.body)).toContain('bump');
  });

  it('registers the director and listens for window errors', () => {
    const s = setup();
    const booted = bootGame(s.deps)!;
    expect(s.registry.get('director')).toBe(booted.director);
    expect(s.handlers.has('error')).toBe(true);
    expect(s.handlers.has('unhandledrejection')).toBe(true);
  });

  it('dev ?minigame= waits for READY to jump to that chapter; production ignores it', () => {
    const id = CHAPTERS[0]!.id.slice(0, 4);
    const readyHooks = (dev: boolean): number => {
      const s = setup({ search: `?minigame=${id}`, dev });
      const game = s.deps.createGame();
      let n = 0;
      game.events.once = ((e: string) => void (e === 'ready' && n++)) as never;
      bootGame({ ...s.deps, createGame: () => game });
      return n;
    };
    expect(readyHooks(true)).toBe(readyHooks(false) + 1);
  });

  /** Boots in dev with `?minigame=`; READY callbacks are held until the test fires them, and the Title is active. */
  function bootJump(search: string) {
    const s = setup({ search, dev: true });
    const game = s.deps.createGame();
    const ready: Array<() => void> = [];
    game.events.once = ((e: string, f: () => void) => void (e === 'ready' && ready.push(f))) as never;
    (game.scene as { isActive: (key: string) => boolean }).isActive = () => true;
    const booted = bootGame({ ...s.deps, createGame: () => game })!;
    return { booted, fire: () => ready.forEach((f) => f()) };
  }

  it('dev ?minigame= starts that chapter on the Director only after READY', () => {
    const start = vi.spyOn(Director.prototype, 'startMiniGame').mockReturnValue(true);
    try {
      const chapterId = CHAPTERS[0]!.id;
      const { fire } = bootJump(`?minigame=${chapterId.slice(0, 4)}`);
      expect(start).not.toHaveBeenCalled();
      fire();
      expect(start).toHaveBeenCalledTimes(1);
      expect(start).toHaveBeenCalledWith(chapterId);
    } finally {
      start.mockRestore();
    }
  });

  it('dev ?minigame=<full id> swaps the chapter for its one-step copy in the Director', () => {
    const { booted } = bootJump('?minigame=ch02.kitchen');
    const list = (booted.director as unknown as { chapters: typeof CHAPTERS }).chapters;
    const original = CHAPTERS.find((c) => c.extraMiniGames?.some((g) => g.id === 'ch02.kitchen'))!;
    const swapped = list.find((c) => c.id === original.id)!;
    expect(list).toHaveLength(CHAPTERS.length);
    expect(swapped).not.toBe(original);
    expect(swapped.steps).toEqual([{ kind: 'minigame', miniGameId: 'ch02.kitchen' }]);
    expect(swapped.miniGame.id).toBe('ch02.kitchen');
    // Every other chapter is untouched.
    for (const c of list) if (c.id !== original.id) expect(c).toBe(CHAPTERS.find((x) => x.id === c.id));
  });

  it('dev ?minigame= warns when the chapter has no mini-game to start', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const start = vi.spyOn(Director.prototype, 'startMiniGame').mockReturnValue(false);
    try {
      const chapterId = CHAPTERS[0]!.id;
      bootJump(`?minigame=${chapterId.slice(0, 4)}`).fire();
      expect(warn).toHaveBeenCalledWith(`?minigame: no mini-game to start for ${chapterId}`);
      start.mockReturnValue(true);
      warn.mockClear();
      bootJump(`?minigame=${chapterId.slice(0, 4)}`).fire();
      expect(warn).not.toHaveBeenCalled();
    } finally {
      start.mockRestore();
      warn.mockRestore();
    }
  });

  it('ignores ?scene=fusion in production and in dev: no start scene is forced', async () => {
    for (const dev of [false, true]) {
      const s = setup({ search: '?scene=fusion', dev });
      const booted = bootGame(s.deps)!;
      for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0));
      expect(s.registry.get('startScene')).toBeUndefined();
      expect(s.registry.get('director')).toBe(booted.director);
    }
  });

  it('gives each mini-game start from the Director a fresh seed from the injected random source', async () => {
    const s = setup();
    const values = [0.25, 0.75];
    let i = 0;
    const booted = bootGame({ ...s.deps, random: () => values[i++]! })!;
    const id = CHAPTERS.find((c) => c.status !== 'placeholder' && c.steps.some((x) => x.kind === 'minigame'))!.id;
    const start = booted.game.scene.start as unknown as ReturnType<typeof vi.fn>;
    const seeds: unknown[] = [];
    for (let n = 0; n < 2; n++) {
      start.mockClear();
      // Resolve when the lazy runner calls scene.start: no wall-clock wait, so machine load cannot time it out.
      const started = new Promise<void>((resolve) => start.mockImplementationOnce(() => void resolve()));
      expect(booted.director.startMiniGame(id)).toBe(true);
      await started;
      const call = start.mock.calls.find((c) => (c[1] as { init?: unknown } | undefined)?.init);
      seeds.push((call![1] as { init: { seed: number } }).init.seed);
    }
    expect(seeds[0]).toBe(Math.floor(0.25 * 2 ** 32));
    expect(seeds[1]).toBe(Math.floor(0.75 * 2 ** 32));
    expect(seeds[0]).not.toBe(seeds[1]);
  }, 60_000); // generous: the scene chunk loads lazily and a loaded machine can be slow; the wait itself has no timer

  it('tears everything down on the game DESTROY event', () => {
    const s = setup();
    bootGame(s.deps);
    s.once.get('destroy')!();
    expect(s.destroys.shell).toHaveBeenCalledTimes(1);
    expect(s.destroys.audio).toHaveBeenCalledTimes(1);
    expect(s.destroys.win).toHaveBeenCalledTimes(1);
    expect(s.handlers.size).toBe(0);
  });

  it('installs the QA probe only in an E2E build', async () => {
    const on = setup({ e2e: true });
    const booted = bootGame(on.deps)!;
    await booted.probeReady;
    expect(on.install).toHaveBeenCalledTimes(1);
    expect(on.install.mock.calls[0]![0]).toMatchObject({ enabled: true });
    const off = setup();
    await bootGame(off.deps)!.probeReady;
    expect(off.install).not.toHaveBeenCalled();
  });
});
