import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameResult, MiniGameSpec } from '../../story/types';
import type { FakeNode } from './testing/sceneHarness';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));

vi.mock('../ui/stageFrame', () => ({
  createStageFrame: () => ({ el: { append: () => {} }, destroy: () => {} }),
}));

const { MiniGameFlow, MiniGameScene } = await import('./MiniGameScene');
const { mountPauseMenu } = await import('../ui/PauseMenu');
const { createWinMoment, WIN_HOLD_MS, WIN_KICK_MS } = await import('../ui/WinMoment');
const { SOUND_CUE_EVENT } = await import('../../core/audio/cueEvents');

const spec: MiniGameSpec = {
  id: 'demo',
  family: 'tap-sync',
  mission: 'Do the thing',
  howToPlay: 'Tap it',
  hint: 'Gently',
};
const init = {
  chapterId: 'ch02-lost-and-alone',
  spec,
  difficulty: 'normal',
  reducedMotion: false,
  seed: 1,
} as MiniGameInit;

function make() {
  const results: MiniGameResult[] = [];
  return { results, flow: new MiniGameFlow(init, (r) => results.push(r)) };
}

describe('MiniGameFlow', () => {
  it('finishes exactly once', () => {
    const { flow, results } = make();
    expect(flow.win()).toBe(true);
    expect(flow.win()).toBe(false);
    flow.fail();
    flow.fail();
    expect(flow.skip()).toBe(false);
    expect(flow.unavailable()).toBe(false);
    // The win is held until it is released, and released once.
    expect(results).toHaveLength(0);
    expect(flow.release()).toBe(true);
    expect(flow.release()).toBe(false);
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ outcome: 'won', miniGameId: 'demo', failedAttempts: 0 });
  });

  it('offers skip only after 2 fails and refuses it earlier', () => {
    const { flow, results } = make();
    flow.fail();
    expect(flow.skipAvailable).toBe(false);
    expect(flow.skip()).toBe(false);
    flow.fail();
    expect(flow.skipAvailable).toBe(true);
    expect(flow.skip()).toBe(true);
    expect(results).toEqual([
      {
        chapterId: 'ch02-lost-and-alone',
        miniGameId: 'demo',
        outcome: 'skipped',
        failedAttempts: 2,
      },
    ]);
  });

  it('has no losing outcome: many fails still allow a win', () => {
    const { flow, results } = make();
    for (let i = 0; i < 10; i++) flow.fail();
    expect(flow.finished).toBe(false);
    flow.win();
    flow.release();
    expect(results[0]).toMatchObject({ outcome: 'won', failedAttempts: 10 });
  });

  it('a dropped win is never reported', () => {
    const { flow, results } = make();
    flow.win();
    flow.drop();
    expect(flow.release()).toBe(false);
    expect(flow.finished).toBe(true);
    expect(results).toHaveLength(0);
  });

  it('release does nothing without a held win: before, after a skip and after unavailable', () => {
    const a = make();
    expect(a.flow.release()).toBe(false);
    a.flow.fail();
    a.flow.fail();
    a.flow.skip();
    expect(a.results).toHaveLength(1);
    expect(a.flow.release()).toBe(false);
    expect(a.results).toHaveLength(1);
    const b = make();
    b.flow.unavailable();
    expect(b.results).toHaveLength(1);
    expect(b.flow.release()).toBe(false);
    expect(b.results).toHaveLength(1);
  });
});

describe('mountOverlay pointer-events', () => {
  class Probe extends (MiniGameScene as unknown as new () => Record<string, unknown>) {
    mount(node: unknown): unknown {
      return (this as unknown as { mountOverlay(n: unknown): unknown }).mountOverlay(node);
    }
  }
  it('leaves pointer-events as the caller set it', () => {
    const probe = Object.assign(new Probe(), {
      game: { canvas: {}, scale: {} },
      domNodes: [],
    });
    vi.stubGlobal('document', {});
    vi.stubGlobal('window', {});
    for (const value of ['', 'none', 'auto']) {
      const node = { style: { pointerEvents: value } };
      probe.mount(node);
      expect(node.style.pointerEvents).toBe(value);
    }
    vi.unstubAllGlobals();
  });

  it('full-canvas and strip roots are none; panel buttons are auto', () => {
    const read = (f: string): string => readFileSync(new URL(f, import.meta.url), 'utf8');
    expect(read('./zone/ZoneBandGame.ts')).toMatch(/inset:0;pointer-events:none/);
    expect(read('./dodge/DodgeGame.ts')).toMatch(/bottom:12px;[^']*pointer-events:none/);
    expect(read('./timing/TimingRingGame.ts')).not.toMatch(/style\.pointerEvents/);
    expect(read('./ratio/RatioMixerGame.ts')).not.toMatch(/style\.pointerEvents/);
    const panel = read('./attemptPanel.ts');
    expect(panel.match(/padding:8px 20px;pointer-events:auto/g)).toHaveLength(1);
    expect(panel).toMatch(/overflow:auto/);
    expect(panel).toMatch(/box-sizing:border-box/);
  });
});

describe('sound cue events', () => {
  function cued() {
    const cues: string[] = [];
    const flow = new MiniGameFlow(
      init,
      () => {},
      (id) => cues.push(id),
    );
    return { cues, flow };
  }

  it('emits one cue per outcome and none once finished', () => {
    const a = cued();
    a.flow.fail();
    a.flow.fail();
    a.flow.skip();
    a.flow.skip();
    a.flow.fail();
    a.flow.win();
    expect(a.cues).toEqual(['fail', 'fail', 'skip']);

    const b = cued();
    b.flow.win();
    b.flow.win();
    b.flow.fail();
    expect(b.cues).toEqual(['success']);
  });

  it('is silent for a refused skip and for unavailable()', () => {
    const a = cued();
    a.flow.skip();
    a.flow.fail();
    a.flow.skip();
    expect(a.cues).toEqual(['fail']);
    const b = cued();
    b.flow.unavailable();
    expect(b.cues).toEqual([]);
  });

  it('the scene emits SOUND_CUE_EVENT on game.events', async () => {
    const { SOUND_CUE_EVENT } = await import('../../core/audio/cueEvents');
    const emitted: unknown[][] = [];
    class Probe extends (MiniGameScene as unknown as new () => Record<string, unknown>) {}
    const scene = Object.assign(new Probe(), {
      game: { events: { emit: (...a: unknown[]) => emitted.push(a) } },
      events: { once: () => {}, emit: () => {} },
      registry: { get: () => undefined, events: { on() {}, off() {} } },
    }) as unknown as { init(d: unknown): void; win(): void; fail(): boolean };
    scene.init({ init });
    scene.fail();
    scene.win();
    scene.win();
    expect(emitted).toEqual([
      [SOUND_CUE_EVENT, 'fail'],
      [SOUND_CUE_EVENT, 'success'],
    ]);
  });
});

describe('reduced motion source', () => {
  async function initWith(saved: boolean, registryValue: unknown): Promise<MiniGameInit> {
    class Probe extends (MiniGameScene as unknown as new () => Record<string, unknown>) {}
    const scene = Object.assign(new Probe(), {
      game: { events: { emit: () => {} } },
      events: { once: () => {}, emit: () => {} },
      registry: {
        get: (k: string) => (k === 'reducedMotion' ? registryValue : undefined),
        events: { on() {}, off() {} },
      },
    }) as unknown as { init(d: unknown): void; miniInit: MiniGameInit };
    scene.init({ init: { ...init, reducedMotion: saved } });
    return scene.miniInit;
  }

  it('registry true with saved false gives reducedMotion true', async () => {
    expect((await initWith(false, true)).reducedMotion).toBe(true);
  });
  it('saved true stays true; neither set stays false', async () => {
    expect((await initWith(true, undefined)).reducedMotion).toBe(true);
    expect((await initWith(false, undefined)).reducedMotion).toBe(false);
    expect((await initWith(false, false)).reducedMotion).toBe(false);
  });
  it('the key matches the shell registry key', async () => {
    const { REGISTRY_REDUCED_MOTION } = await import('../shell');
    const { REGISTRY_REDUCED_MOTION_KEY } = await import('./MiniGameScene');
    expect(REGISTRY_REDUCED_MOTION_KEY).toBe(REGISTRY_REDUCED_MOTION);
  });
});

describe('try it easier', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('a miss mounts the panel with the button; clicking it retries on gentle; shutdown removes it', () => {
    const buttons: Record<string, () => void> = {};
    const mk = (tag: string) => {
      const el: Record<string, unknown> = {
        tag,
        hidden: false,
        style: {},
        textContent: '',
        focus: () => {},
        setAttribute() {},
        appendChild() {},
        remove: () => {
          el.removed = true;
        },
      };
      el.addEventListener = (_: string, f: () => void) => {
        buttons[el.textContent as string] = f;
      };
      return el;
    };
    vi.stubGlobal('document', { createElement: mk });
    vi.stubGlobal('window', {});
    const resets: string[] = [];
    let shutdown: (() => void) | undefined;
    class Probe extends (MiniGameScene as unknown as new () => Record<string, unknown>) {
      resetAttempt(): void {
        resets.push((this as unknown as { miniInit: MiniGameInit }).miniInit.difficulty);
      }
    }
    const scene = Object.assign(new Probe(), {
      game: { events: { emit: () => {} }, canvas: {}, scale: {} },
      events: {
        once: (e: string, f: () => void) => {
          if (e === 'shutdown') shutdown = f;
        },
        off: () => {},
        emit: () => {},
      },
      registry: { get: () => undefined, events: { on() {}, off() {} } },
      time: { removeAllEvents: () => {} },
      tweens: { killAll: () => {} },
    }) as unknown as {
      init(d: unknown): void;
      missed(): void;
      miniInit: MiniGameInit;
      panel: { easier: { hidden: boolean; removed?: boolean }; root: { removed?: boolean } };
    };
    scene.init({ init });
    scene.missed();
    expect(scene.panel.easier.hidden).toBe(false);
    buttons['Try it easier']?.();
    expect(scene.miniInit.difficulty).toBe('gentle');
    expect(resets).toEqual(['gentle']);
    expect(scene.panel.easier.hidden).toBe(true);
    const root = scene.panel.root;
    shutdown?.();
    expect(root.removed).toBe(true);
    expect(scene.panel).toBeUndefined();
  });
  it('focuses Try it easier once on the nudge miss, then Retry on later misses', () => {
    const focused: string[] = [];
    const mk = (tag: string) => {
      const el: Record<string, unknown> = {
        tag,
        hidden: false,
        style: {},
        textContent: '',
        setAttribute() {},
        appendChild() {},
        addEventListener() {},
        remove() {},
      };
      el.focus = () => focused.push(el.textContent as string);
      return el;
    };
    vi.stubGlobal('document', { createElement: mk });
    vi.stubGlobal('window', {});
    class Probe extends (MiniGameScene as unknown as new () => Record<string, unknown>) {
      resetAttempt(): void {}
    }
    const scene = Object.assign(new Probe(), {
      game: { events: { emit: () => {} }, canvas: {}, scale: {} },
      events: { once: () => {}, off: () => {}, emit: () => {} },
      registry: { get: () => undefined, events: { on() {}, off() {} } },
      time: { removeAllEvents: () => {} },
      tweens: { killAll: () => {} },
    }) as unknown as { init(d: unknown): void; missed(): void; retry(): void };
    scene.init({ init });
    scene.missed();
    scene.missed();
    expect(focused).toEqual(['Try again', 'Try it easier']);
    scene.retry();
    scene.missed();
    expect(focused).toEqual(['Try again', 'Try it easier', 'Try again']);
  });
});

describe('live reduced-motion hook', () => {
  type Handler = (parent: unknown, value: unknown) => void;
  class Hooked extends (MiniGameScene as unknown as new () => Record<string, unknown>) {
    calls: boolean[] = [];
    onReducedMotionChange(on: boolean): void {
      this.calls.push(on);
    }
  }
  function boot(saved: boolean) {
    const handlers = new Map<string, Handler[]>();
    const bus = (map: Map<string, Handler[]>) => ({
      on: (e: string, f: Handler) => map.set(e, [...(map.get(e) ?? []), f]),
      once: (e: string, f: Handler) => {
        const g: Handler = (p, v) => {
          map.set(
            e,
            (map.get(e) ?? []).filter((h) => h !== g),
          );
          f(p, v);
        };
        map.set(e, [...(map.get(e) ?? []), g]);
      },
      off: (e: string, f?: Handler) =>
        map.set(e, f ? (map.get(e) ?? []).filter((h) => h !== f) : []),
      emit: (e: string, ...a: unknown[]) => (map.get(e) ?? []).forEach((h) => h(undefined, a[0])),
    });
    const registryBus = bus(handlers);
    const sceneBus = bus(new Map());
    const scene = Object.assign(new Hooked(), {
      registry: { get: () => undefined, events: registryBus },
      events: sceneBus,
      game: { events: { emit: () => {} } },
      time: { removeAllEvents: () => {} },
      tweens: { killAll: () => {} },
      domNodes: [],
      cleanups: [],
    });
    const reinit = (): void =>
      (scene as unknown as { init(d: unknown): void }).init({
        init: { ...init, reducedMotion: saved },
      });
    reinit();
    return { scene, handlers, registryBus, sceneBus, reinit };
  }

  it('calls the hook once and updates miniInit', () => {
    const { scene, registryBus } = boot(false);
    registryBus.emit('changedata-reducedMotion', true);
    expect(scene.calls).toEqual([true]);
    expect((scene as unknown as { miniInit: MiniGameInit }).miniInit.reducedMotion).toBe(true);
    registryBus.emit('changedata-reducedMotion', false);
    expect(scene.calls).toEqual([true, false]);
  });

  it('keeps the saved setting on when the registry turns off', () => {
    const { scene, registryBus } = boot(true);
    registryBus.emit('changedata-reducedMotion', false);
    expect(scene.calls).toEqual([true]);
  });

  it('leaves no listener after shutdown', () => {
    const { scene, handlers, sceneBus } = boot(false);
    sceneBus.emit('shutdown');
    expect(handlers.get('changedata-reducedMotion')).toEqual([]);
    expect(scene.calls).toEqual([]);
  });

  it('init, shutdown repeated keeps exactly one listener while live', () => {
    const { scene, handlers, registryBus, sceneBus, reinit } = boot(false);
    const count = (): number => handlers.get('changedata-reducedMotion')?.length ?? 0;
    expect(count()).toBe(1);
    sceneBus.emit('shutdown');
    expect(count()).toBe(0);
    reinit();
    expect(count()).toBe(1);
    sceneBus.emit('shutdown');
    expect(count()).toBe(0);
    reinit();
    expect(count()).toBe(1);
    registryBus.emit('changedata-reducedMotion', true);
    expect(scene.calls).toEqual([true]);
  });

  it('a second init without shutdown does not double-register', () => {
    const { scene, handlers, registryBus, reinit } = boot(false);
    reinit();
    expect(handlers.get('changedata-reducedMotion')).toHaveLength(1);
    registryBus.emit('changedata-reducedMotion', true);
    expect(scene.calls).toEqual([true]);
  });
});

describe('live high-contrast hook (T-1992)', () => {
  afterEach(() => vi.unstubAllGlobals());

  interface Watch {
    target: unknown;
    options: MutationObserverInit;
    fire: () => void;
  }

  interface Scene {
    init(d: unknown): void;
    create(): void;
    win(): void;
    calls: boolean[];
  }

  /** `start` is the attribute as the page has it when the scene starts. */
  function boot(start: string | null, without?: 'MutationObserver' | 'documentElement') {
    const watching = new Set<Watch>();
    const attrs: Record<string, string> = {};
    if (start !== null) attrs['data-high-contrast'] = start;
    // As the real observer: every write of a watched attribute reports, the same value too.
    const root = {
      getAttribute: (k: string): string | null => attrs[k] ?? null,
      setAttribute: (k: string, v: string): void => {
        attrs[k] = v;
        for (const w of [...watching])
          if (w.target === root && w.options.attributeFilter?.includes(k)) w.fire();
      },
    };
    class Observer {
      private watch: Watch | undefined;
      constructor(private readonly fire: () => void) {}
      observe(target: unknown, options: MutationObserverInit): void {
        this.watch = { target, options, fire: this.fire };
        watching.add(this.watch);
      }
      disconnect(): void {
        if (this.watch) watching.delete(this.watch);
      }
    }
    const mk = () => ({
      style: {},
      textContent: '',
      focus() {},
      appendChild() {},
      addEventListener() {},
      setAttribute() {},
      remove() {},
    });
    vi.stubGlobal('document', {
      createElement: mk,
      ...(without === 'documentElement' ? {} : { documentElement: root }),
    });
    vi.stubGlobal('window', {});
    if (without !== 'MutationObserver') vi.stubGlobal('MutationObserver', Observer);
    let shutdown: (() => void) | undefined;
    /** How many observers were up while the game built itself. */
    const atBuild: number[] = [];
    class Probe extends (MiniGameScene as unknown as new () => Record<string, unknown>) {
      calls: boolean[] = [];
      build(): void {
        atBuild.push(watching.size);
      }
      resetAttempt(): void {}
      onHighContrastChange(on: boolean): void {
        this.calls.push(on);
      }
    }
    const scene = Object.assign(new Probe(), {
      game: { events: { emit: () => {} }, canvas: {}, scale: {} },
      events: {
        once: (e: string, f: () => void) => {
          if (e === 'shutdown') shutdown = f;
        },
        off: () => {},
        emit: () => {},
      },
      registry: { get: () => undefined, events: { on() {}, off() {} } },
      time: { removeAllEvents: () => {} },
      tweens: { killAll: () => {} },
    }) as unknown as Scene;
    return {
      scene,
      watching,
      atBuild,
      init: () => scene.init({ init }),
      start: () => {
        scene.init({ init });
        scene.create();
      },
      shutdown: () => shutdown?.(),
      write: (v: 'true' | 'false') => root.setAttribute('data-high-contrast', v),
    };
  }

  it.each([null, 'false', 'true'])(
    'calls the hook once per change and not for a rewrite, starting at %s',
    (start) => {
      const t = boot(start);
      t.start();
      const was = start === 'true';
      t.write(was ? 'true' : 'false');
      expect(t.scene.calls).toEqual([]);
      t.write(was ? 'false' : 'true');
      t.write(was ? 'false' : 'true');
      expect(t.scene.calls).toEqual([!was]);
      t.write(was ? 'true' : 'false');
      t.write(was ? 'true' : 'false');
      expect(t.scene.calls).toEqual([!was, was]);
    },
  );

  it('watches only that attribute, from after build(), and still reports once won', () => {
    const t = boot('false');
    t.start();
    expect(t.atBuild).toEqual([0]);
    expect([...t.watching].map((w) => w.options)).toEqual([
      { attributeFilter: ['data-high-contrast'] },
    ]);
    t.scene.win();
    t.write('true');
    expect(t.scene.calls).toEqual([true]);
  });

  it('leaves no observer after shutdown, and only one after a start again', () => {
    const t = boot('false');
    for (let run = 0; run < 2; run++) {
      t.start();
      expect(t.watching.size).toBe(1);
      t.shutdown();
      expect(t.watching.size).toBe(0);
    }
    // Started again with no shutdown first.
    t.start();
    t.init();
    expect(t.watching.size).toBe(0);
    t.scene.create();
    t.start();
    expect(t.watching.size).toBe(1);
    t.write('true');
    expect(t.scene.calls).toEqual([true]);
    t.shutdown();
    expect(t.watching.size).toBe(0);
  });

  it.each(['MutationObserver', 'documentElement'] as const)('starts without %s', (without) => {
    const t = boot('false', without);
    expect(() => t.start()).not.toThrow();
    expect(t.watching.size).toBe(0);
    expect(() => t.shutdown()).not.toThrow();
  });
});

/** Pixel value of a CSS length built from calc, min, max, env, var(--ui-scale), em, rem and px. */
function cssPx(css: string, scale: number, rem: number, inset: number, em = 0): number {
  const js = css
    .replaceAll('var(--ui-scale,1)', `${scale}`)
    .replaceAll('env(safe-area-inset-top)', `${inset}`)
    .replace(/(\d*\.?\d+)rem/g, `($1*${rem})`)
    .replace(/(\d*\.?\d+)em/g, `($1*${em})`)
    .replace(/(\d)px/g, '$1')
    .replaceAll('calc(', '(')
    .replaceAll('min(', 'Math.min(')
    .replaceAll('max(', 'Math.max(');
  return new Function(`return ${js};`)() as number;
}

/** The mission line's live side padding in CSS px, in a window `width` px wide. */
function missionSide(css: string, width: number, ui: number, rem: number): number {
  // Two-value shorthand: the same padding left and right, so the line stays centred.
  expect(css.match(/padding[-a-z]*:/g)).toEqual(['padding:']);
  const side = /;padding:0 ([^;]+);/.exec(css)?.[1] ?? '';
  const live = side.replaceAll('var(--stage-w,1280px)', `${width}px`);
  return cssPx(live, ui, rem, 0, 1.1 * rem * ui);
}

describe('persistent mission line', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('mounts one [data-mission] node, keeps it after a miss, removes it on shutdown', () => {
    const mk = (tag: string) => {
      const el: Record<string, unknown> = {
        tag,
        hidden: false,
        style: {},
        textContent: '',
        focus: () => {},
        appendChild() {},
        addEventListener() {},
        remove: () => {
          el.removed = true;
        },
      };
      el.setAttribute = (k: string, v: string) => {
        el.attrs = { ...((el.attrs as object) ?? {}), [k]: v };
      };
      created.push(el);
      return el;
    };
    const created: Record<string, unknown>[] = [];
    vi.stubGlobal('document', { createElement: mk });
    vi.stubGlobal('window', {});
    let shutdown: (() => void) | undefined;
    class Probe extends (MiniGameScene as unknown as new () => Record<string, unknown>) {
      build(): void {}
      resetAttempt(): void {}
    }
    const scene = Object.assign(new Probe(), {
      game: { events: { emit: () => {} }, canvas: {}, scale: {} },
      events: {
        once: (e: string, f: () => void) => {
          if (e === 'shutdown') shutdown = f;
        },
        off: () => {},
        emit: () => {},
      },
      registry: { get: () => undefined, events: { on() {}, off() {} } },
      time: { removeAllEvents: () => {} },
      tweens: { killAll: () => {} },
    }) as unknown as { init(d: unknown): void; create(): void; missed(): void };
    const missions = (): Record<string, unknown>[] =>
      created.filter((e) => e.attrs && 'data-mission' in (e.attrs as object));
    scene.init({ init });
    scene.create();
    expect(missions()).toHaveLength(1);
    const line = missions()[0]!;
    expect(line.textContent).toBe('Mission: Do the thing');
    expect((line.attrs as Record<string, string>)['aria-live']).toBeUndefined();
    scene.missed();
    expect(line.removed).toBeUndefined();
    shutdown?.();
    expect(line.removed).toBe(true);
  });

  it('pads both sides past the Menu and Hint buttons, scaling with --ui-scale (T-1800)', () => {
    const created: { textContent: string; style: { cssText?: string } }[] = [];
    const mk = (tag: string) => {
      const el = {
        tag,
        style: {} as { cssText?: string },
        textContent: '',
        setAttribute() {},
        appendChild() {},
        addEventListener() {},
        remove() {},
      };
      created.push(el);
      return el;
    };
    vi.stubGlobal('document', { createElement: mk });
    vi.stubGlobal('window', {});
    class Probe extends (MiniGameScene as unknown as new () => Record<string, unknown>) {
      build(): void {}
    }
    const scene = Object.assign(new Probe(), {
      game: { events: { emit: () => {} }, canvas: {}, scale: {} },
      events: { once: () => {}, off: () => {}, emit: () => {} },
      registry: { get: () => undefined, events: { on() {}, off() {} } },
    }) as unknown as { init(d: unknown): void; create(): void };
    scene.init({ init });
    scene.create();
    const css = created.find((e) => e.textContent.startsWith('Mission:'))?.style.cssText ?? '';
    // [--ui-scale, root font px, px from the right edge to the further button], measured in Chrome.
    const measured: [number, number, number][] = [
      [0.8, 16, 80],
      [0.8, 32, 117],
      [1, 16, 80],
      [1, 32, 117],
      [1.5, 16, 84],
      [1.5, 32, 152],
    ];
    for (const [ui, rem, reach] of measured) {
      const padding = missionSide(css, 1280 * ui, ui, rem);
      expect(padding, `ui ${ui}, rem ${rem}`).toBeGreaterThanOrEqual(reach);
    }
  });

  it('goes under the corner buttons, full width, where they leave it few words (T-2092)', () => {
    const created: { textContent: string; style: { cssText?: string } }[] = [];
    const mk = () => {
      const el = {
        style: {} as { cssText?: string },
        textContent: '',
        setAttribute() {},
        appendChild() {},
        addEventListener() {},
        remove() {},
      };
      created.push(el);
      return el;
    };
    vi.stubGlobal('document', { createElement: mk });
    vi.stubGlobal('window', {});
    class Probe extends (MiniGameScene as unknown as new () => Record<string, unknown>) {
      build(): void {}
    }
    const scene = Object.assign(new Probe(), {
      game: { events: { emit: () => {} }, canvas: {}, scale: {} },
      events: { once: () => {}, off: () => {}, emit: () => {} },
      registry: { get: () => undefined, events: { on() {}, off() {} } },
    }) as unknown as { init(d: unknown): void; create(): void };
    scene.init({ init });
    scene.create();
    const css = created.find((e) => e.textContent.startsWith('Mission:'))?.style.cssText ?? '';
    // The later declaration wins, as in a browser.
    const style: Record<string, string> = {};
    for (const declaration of css.split(';')) {
      const colon = declaration.indexOf(':');
      const name = declaration.slice(0, colon);
      const value = declaration.slice(colon + 1);
      if (name === 'padding') {
        style['padding-left'] = style['padding-right'] = value.slice(value.indexOf(' ') + 1);
      } else style[name] = value;
    }
    /** Where the line's words are, in CSS px, in a window `width` px wide. */
    const at = (width: number, ui: number, rem: number) => {
      const em = 1.1 * rem * ui;
      const px = (value: string): number => {
        const js = value
          .replace(/var\(--stage-w,[\d.]+px\)/g, `${width}px`)
          .replace(/var\(--ui-scale,1\)/g, `${ui}`)
          .replace(/env\([^()]*\)/g, '0px')
          .replace(/([\d.]+)(rem|em|px)/g, (_, n: string, unit: string) =>
            String(Number(n) * (unit === 'rem' ? rem : unit === 'em' ? em : 1)),
          )
          .replace(/(max|min)\(/g, 'Math.$1(')
          .replace(/calc\(/g, '(');
        return Number(new Function(`return ${js};`)());
      };
      const left = px(style['padding-left']!);
      const right = px(style['padding-right']!);
      return { top: px(style.top!), left, right, words: width - left - right };
    };

    // 480x270 with the largest text. Menu and Hint end 16 + 66 px down.
    const squeezed = at(480, 0.75, 32);
    expect(squeezed.words).toBeGreaterThanOrEqual(440);
    expect(squeezed.left).toBe(squeezed.right);
    expect(squeezed.top).toBeGreaterThanOrEqual(16 + 66);

    // Every other size keeps the line beside the buttons, where it was.
    const others: [number, number, number][] = [
      [1280, 1, 16],
      [1280, 1, 32],
      [640, 0.75, 16],
      [640, 0.75, 32],
      [480, 0.75, 16],
      [480, 0.75, 24],
    ];
    for (const [width, ui, rem] of others) {
      const side = Math.max(2.5 * rem + 48, 3 * rem * ui + rem);
      expect(at(width, ui, rem), `${width} wide, rem ${rem}`).toEqual({
        top: 3 * rem * ui,
        left: side,
        right: side,
        words: width - 2 * side,
      });
    }
  });

  it('keeps exactly one mission node across two init+create cycles and a miss+retry', () => {
    const created: Record<string, unknown>[] = [];
    const mk = (tag: string) => {
      const el: Record<string, unknown> = {
        tag,
        style: {},
        textContent: '',
        focus: () => {},
        appendChild() {},
        addEventListener() {},
        remove: () => {
          el.removed = true;
        },
      };
      el.setAttribute = (k: string, v: string) => {
        el.attrs = { ...((el.attrs as object) ?? {}), [k]: v };
      };
      created.push(el);
      return el;
    };
    vi.stubGlobal('document', { createElement: mk });
    vi.stubGlobal('window', {});
    let shutdown: (() => void) | undefined;
    class Probe extends (MiniGameScene as unknown as new () => Record<string, unknown>) {
      build(): void {}
      resetAttempt(): void {}
    }
    const scene = Object.assign(new Probe(), {
      game: { events: { emit: () => {} }, canvas: {}, scale: {} },
      events: {
        once: (e: string, f: () => void) => {
          if (e === 'shutdown') shutdown = f;
        },
        off: () => {},
        emit: () => {},
      },
      registry: { get: () => undefined, events: { on() {}, off() {} } },
      time: { removeAllEvents: () => {} },
      tweens: { killAll: () => {} },
    }) as unknown as { init(d: unknown): void; create(): void; missed(): void; retry(): void };
    const live = (): number =>
      created.filter((e) => e.attrs && 'data-mission' in (e.attrs as object) && !e.removed).length;
    for (let run = 0; run < 2; run++) {
      scene.init({ init });
      scene.create();
      expect(live()).toBe(1);
      scene.missed();
      scene.retry();
      expect(live()).toBe(1);
      shutdown?.();
      expect(live()).toBe(0);
    }
  });
});

describe('Hint button', () => {
  afterEach(() => vi.unstubAllGlobals());

  interface HintScene {
    init(d: unknown): void;
    create(): void;
    missed(): void;
    retry(): void;
    win(): void;
    failedAttempts: number;
    panel: {
      root: FakeEl;
      retry: FakeEl;
      skip: FakeEl;
      close: FakeEl;
    };
  }

  interface FakeEl {
    hidden: boolean;
    textContent: string;
    attrs?: Record<string, string>;
    listeners: Record<string, ((e: unknown) => void)[]>;
  }

  function boot(family = 'tap-sync', play: string | null = null) {
    const clicks: Record<string, () => void> = {};
    const created: Record<string, unknown>[] = [];
    const focused: string[] = [];
    const mk = (tag: string) => {
      const el: Record<string, unknown> = {
        tag,
        hidden: false,
        style: {},
        textContent: '',
        remove: () => {
          el.removed = true;
        },
      };
      el.appendChild = (child: Record<string, unknown>) => {
        child.parentElement = el;
      };
      const listeners: Record<string, ((e: unknown) => void)[]> = {};
      el.listeners = listeners;
      el.focus = () => {
        doc.activeElement = el;
        focused.push(el.textContent as string);
      };
      el.setAttribute = (k: string, v: string) => {
        el.attrs = { ...((el.attrs as object) ?? {}), [k]: v };
      };
      el.addEventListener = (type: string, f: (e?: unknown) => void) => {
        (listeners[type] ??= []).push(f);
        if (type === 'click') clicks[el.textContent as string] = f;
      };
      el.removeEventListener = (type: string, f: (e?: unknown) => void) => {
        listeners[type] = (listeners[type] ?? []).filter((g) => g !== f);
      };
      created.push(el);
      return el;
    };
    const dialog = { open: false };
    const doc = {
      activeElement: null as unknown,
      createElement: mk,
      querySelector: (s: string) => (dialog.open && s === '[aria-modal="true"]' ? {} : null),
    };
    vi.stubGlobal('document', doc);
    const winKeys: { f: (e: unknown) => void; capture: boolean }[] = [];
    vi.stubGlobal('window', {
      addEventListener: (type: string, f: (e: unknown) => void, capture?: boolean) => {
        if (type === 'keydown') winKeys.push({ f, capture: capture === true });
      },
      removeEventListener: (type: string, f: (e: unknown) => void, capture?: boolean) => {
        const i = winKeys.findIndex((l) => l.f === f && l.capture === (capture === true));
        if (type === 'keydown' && i >= 0) winKeys.splice(i, 1);
      },
    });
    let shutdown: (() => void) | undefined;
    class Probe extends (MiniGameScene as unknown as new () => Record<string, unknown>) {
      build(): void {}
      resetAttempt(): void {}
    }
    // A game control outside the hint panel; with `play` set it is also what playFocus() returns.
    const control = mk('button');
    control.textContent = play ?? 'Game control';
    if (play !== null) Object.assign(Probe.prototype, { playFocus: () => control });
    const scene = Object.assign(new Probe(), {
      game: { events: { emit: () => {} }, canvas: {}, scale: {} },
      events: {
        once: (e: string, f: () => void) => {
          if (e === 'shutdown') shutdown = f;
        },
        off: () => {},
        emit: () => {},
      },
      registry: { get: () => undefined, events: { on() {}, off() {} } },
      time: { removeAllEvents: () => {} },
      tweens: { killAll: () => {} },
    }) as unknown as HintScene;
    const data = { init: { ...init, spec: { ...spec, family } as MiniGameSpec } };
    const buttons = (): Record<string, unknown>[] =>
      created.filter((e) => e.attrs && 'data-hint-button' in (e.attrs as object));
    const live = (): number => buttons().filter((e) => !e.removed).length;
    return {
      scene,
      data,
      clicks,
      created,
      focused,
      buttons,
      live,
      dialog,
      winKeys,
      control: control as unknown as { focus(): void },
      shutdown: () => shutdown?.(),
    };
  }

  it('shows the hint before any miss without counting one; Close hides it and refocuses Hint', () => {
    const t = boot();
    t.scene.init(t.data);
    t.scene.create();
    const button = t.buttons()[0];
    expect(button?.textContent).toBe('Hint');
    expect((button?.style as Record<string, string>).cssText).toContain(
      'right:max(.5rem,env(safe-area-inset-right));top:',
    );
    expect((button?.style as Record<string, string>).cssText).toMatch(/z-index:19/);
    expect((button?.attrs as Record<string, string>)['aria-expanded']).toBe('false');
    t.clicks['Hint']?.();
    expect((button?.attrs as Record<string, string>)['aria-expanded']).toBe('true');
    expect(t.scene.panel.root.hidden).toBe(false);
    expect(t.created.some((e) => e.textContent === 'Gently' && !e.hidden)).toBe(true);
    expect(t.scene.panel.retry.hidden).toBe(true);
    expect(t.scene.panel.skip.hidden).toBe(true);
    expect(t.scene.panel.close.hidden).toBe(false);
    expect(t.scene.failedAttempts).toBe(0);
    t.clicks['Close']?.();
    expect(t.scene.panel.root.hidden).toBe(true);
    expect(t.focused).toEqual(['Close', 'Hint']);
    expect((button?.attrs as Record<string, string>)['aria-expanded']).toBe('false');
    t.clicks['Hint']?.();
    t.clicks['Hint']?.();
    expect(t.scene.panel.root.hidden).toBe(true);
    t.shutdown();
    expect(button?.removed).toBe(true);
  });

  /** The inline styles PauseMenu gives the real Menu button. */
  function menuStyle(): Record<string, string> {
    const made: { style: Record<string, string> }[] = [];
    const el = () => ({
      style: {} as Record<string, string>,
      setAttribute: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    });
    const doc = {
      ...el(),
      createElement: () => {
        const node = el();
        made.push(node);
        return node;
      },
    };
    mountPauseMenu(doc as unknown as Document, { appendChild: () => {} } as never, {
      onPause: () => {},
      onResume: () => {},
      onOpenSettings: () => {},
      onOpenFactBook: () => {},
      onExitToTitle: () => {},
    });
    return made[0]!.style;
  }

  it('gives Hint and Keep going the font of the Menu button (T-1852)', () => {
    const t = boot();
    t.scene.init(t.data);
    t.scene.create();
    t.scene.win();
    const menu = menuStyle();
    // Menu names no family and no font shorthand: it has the browser's own button font.
    expect(menu['font']).toBeUndefined();
    expect(menu['fontFamily']).toBeUndefined();
    const keep = t.created.find((e) => (e.attrs as object | undefined) && 'data-keep-going' in (e.attrs as object));
    for (const [name, node] of [['Hint', t.buttons()[0]], ['Keep going', keep]] as const) {
      const css = (node?.style as Record<string, string> | undefined)?.cssText ?? '';
      // The last declaration wins, over the panel buttons' font:inherit.
      const fonts = [...css.matchAll(/(?:^|;)(font(?:-family|-size)?):([^;]+)/g)].map((m) => `${m[1]}:${m[2]}`);
      expect(fonts.slice(-2), name).toEqual(['font:revert', `font-size:${menu['fontSize']}`]);
    }
  });

  /** WCAG contrast ratio of two #rrggbb colours. */
  function contrast(a: string, b: string): number {
    const lum = (hex: string): number => {
      const [r, g, bl] = [1, 3, 5].map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      }) as [number, number, number];
      return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
    };
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
    return (hi + 0.05) / (lo + 0.05);
  }

  it('fills Keep going with an accent that holds in high contrast and under the focus ring (T-1865)', () => {
    const t = boot();
    t.scene.init(t.data);
    t.scene.create();
    t.scene.win();
    const keep = t.created.find((e) => (e.attrs as object | undefined) && 'data-keep-going' in (e.attrs as object));
    const css = (keep?.style as Record<string, string>).cssText ?? '';
    // !important, because the page's high-contrast rule paints every button black with !important.
    const paint = (name: string): string =>
      new RegExp(`(?:^|;)${name}:(?:2px solid )?(#[0-9a-f]{6})!important;`).exec(css)?.[1] ?? '';
    const [fill, text, border] = [paint('background'), paint('color'), paint('border')];
    expect([fill, text, border].every((c) => c !== '')).toBe(true);
    // The page's focus ring colour (index.html); no inline outline may replace it.
    const RING = '#ffe14d';
    expect(css).not.toMatch(/(?:^|;)outline/);
    expect(contrast(text, fill)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(RING, fill)).toBeGreaterThanOrEqual(3);
    expect(contrast(border, fill)).toBeGreaterThanOrEqual(3);
    // An accent, not the black of every other high-contrast button.
    expect(contrast(fill, '#000000')).toBeGreaterThan(1.5);
  });

  it('keeps the wider Hint button clear of the mission line at every UI scale and text size (T-1852)', () => {
    const t = boot();
    t.scene.init(t.data);
    t.scene.create();
    const css = (t.buttons()[0]?.style as Record<string, string>).cssText ?? '';
    const pad = [...css.matchAll(/(?:^|;)padding:8px ([^;]+)/g)].at(-1)?.[1] ?? '';
    const mission = t.created.find((e) => (e.textContent as string).startsWith('Mission:'));
    const line = (mission?.style as Record<string, string>).cssText ?? '';

    for (const scale of [0.75, 1, 1.25, 1.5, 1.6, 2, 3])
      for (const rem of [16, 32]) {
        const em = rem * scale;
        const where = `scale ${scale}, rem ${rem}`;
        const padding = cssPx(pad, scale, rem, 0, em);
        expect(padding, where).toBeGreaterThanOrEqual(6);
        expect(padding, where).toBeLessThanOrEqual(20);
        // "Hint" in Chrome's button font is 1.85em wide; 2px of border a side.
        const width = Math.max(44, 2.75 * em, 1.85 * em + 2 * padding + 4);
        // The stage width of this scale; 0.75 is also every narrower stage down to 640.
        for (const stage of scale === 0.75 ? [640, 960] : [1280 * scale])
          expect(0.5 * rem + width, where).toBeLessThanOrEqual(missionSide(line, stage, scale, rem));
      }
  });

  it('starts the Hint button below the Menu button at every UI scale and text size', () => {
    const t = boot();
    t.scene.init(t.data);
    t.scene.create();
    const hintCss = (t.buttons()[0]?.style as Record<string, string>).cssText ?? '';
    const hintTop = /(?:^|;)top:([^;]+);/.exec(hintCss)?.[1] ?? '';

    // The real Menu button, so this follows PauseMenu if it moves or changes size.
    const menu = menuStyle();

    for (const scale of [0.75, 0.8, 0.99, 1, 1.5, 3])
      for (const rem of [16, 32])
        for (const inset of [0, 47]) {
          const at = (css: string): number => cssPx(css, scale, rem, inset);
          const menuBottom = at(menu['top']!) + at(menu['minHeight']!);
          const where = `scale ${scale}, rem ${rem}, inset ${inset}`;
          expect(at(hintTop), where).toBeGreaterThanOrEqual(menuBottom);
          // From 1280px wide (scale 1) up, with no notch, the button stays where it always was.
          if (scale >= 1 && inset === 0) expect(at(hintTop), where).toBe(3.25 * rem * scale);
        }
  });

  it('draws Hint and Keep going under every dialog and over the picture (T-2073)', () => {
    const t = boot();
    t.scene.init(t.data);
    t.scene.create();
    t.scene.win();
    const page = readFileSync('index.html', 'utf8');
    const pageZ = (rule: RegExp): number => Number(rule.exec(page)?.[1]);
    // A tie is not enough: a game that loads behind the Menu mounts its buttons after the dialog,
    // and the later node is painted on top.
    const dialog = pageZ(/\[role="dialog"\],\s*\[role="alertdialog"\] \{[^}]*?z-index: (\d+);/);
    const alert = pageZ(/\n\s*\[role="alertdialog"\] \{\s*z-index: (\d+);/);
    // The overlay root (story box, Menu button) is the highest thing Hint is meant to be over.
    const overlays = pageZ(/\.ui-root \{[^}]*?z-index: (\d+);/);
    const keep = t.created.find((e) => (e.attrs as object | undefined) && 'data-keep-going' in (e.attrs as object));
    for (const [name, node] of [['Hint', t.buttons()[0]], ['Keep going', keep]] as const) {
      const css = (node?.style as Record<string, string> | undefined)?.cssText ?? '';
      const z = Number(/(?:^|;)z-index:(\d+);/.exec(css)?.[1]);
      expect(z, name).toBeLessThan(Math.min(dialog, alert));
      expect(z, name).toBeGreaterThan(overlays);
    }
  });

  it('ignores a Hint press while a dialog is open, and takes it again once closed (T-2073)', () => {
    const t = boot();
    t.scene.init(t.data);
    t.scene.create();
    const button = t.buttons()[0] as unknown as FakeEl;
    /** A pointer press on Hint: whether its default (moving the focus to the button) was cancelled. */
    const pointerDown = (): boolean => {
      let cancelled = false;
      for (const f of button.listeners['pointerdown'] ?? [])
        f({ preventDefault: () => (cancelled = true) });
      return cancelled;
    };
    t.dialog.open = true;
    expect(pointerDown()).toBe(true);
    t.clicks['Hint']?.();
    expect(t.focused).toEqual([]);
    expect(button.attrs?.['aria-expanded']).toBe('false');
    expect(t.created.some((e) => e.textContent === 'Gently')).toBe(false);
    expect(t.winKeys).toHaveLength(0);
    t.dialog.open = false;
    expect(pointerDown()).toBe(false);
    t.clicks['Hint']?.();
    expect(button.attrs?.['aria-expanded']).toBe('true');
    expect(t.focused).toEqual(['Close']);
    // A dialog over an open hint: Hint does not close it behind the dialog either.
    t.dialog.open = true;
    t.clicks['Hint']?.();
    expect(t.scene.panel.root.hidden).toBe(false);
    expect(t.focused).toEqual(['Close']);
  });

  it('hides after a miss, returns on retry, and hides once finished', () => {
    const t = boot();
    t.scene.init(t.data);
    t.scene.create();
    const button = t.buttons()[0];
    t.scene.missed();
    expect(button?.hidden).toBe(true);
    t.scene.retry();
    expect(button?.hidden).toBe(false);
    t.clicks['Hint']?.();
    expect(t.scene.panel.retry.hidden).toBe(true);
    expect(t.scene.panel.close.hidden).toBe(false);
    t.clicks['Close']?.();
    expect(t.scene.panel.root.hidden).toBe(true);
    t.scene.win();
    expect(button?.hidden).toBe(true);
  });

  it('a win with the hint panel open hides the panel and the button', () => {
    const t = boot();
    t.scene.init(t.data);
    t.scene.create();
    t.clicks['Hint']?.();
    expect(t.scene.panel.root.hidden).toBe(false);
    t.scene.win();
    expect(t.scene.panel.root.hidden).toBe(true);
    expect(t.buttons()[0]?.hidden).toBe(true);
    expect(t.buttons()[0]?.attrs).toMatchObject({ 'aria-expanded': 'false' });
  });

  /**
   * A keydown from anywhere in the game (focus need not be in the panel): only the window
   * listeners see it here. `prevented` is what makes PauseMenu skip it.
   */
  function press(t: ReturnType<typeof boot>, key: string, repeat = false) {
    const seen = { prevented: false, stopped: false };
    const e = {
      key,
      repeat,
      preventDefault: () => (seen.prevented = true),
      stopPropagation: () => (seen.stopped = true),
    };
    for (const l of [...t.winKeys]) l.f(e);
    return seen;
  }

  function openHint(play: string | null = null) {
    const t = boot('tap-sync', play);
    t.scene.init(t.data);
    t.scene.create();
    t.clicks['Hint']?.();
    return t;
  }

  it('Hint focuses Close, which is described by the hint text, with no live region added', () => {
    const t = openHint();
    expect(t.focused).toEqual(['Close']);
    const id = t.scene.panel.close.attrs?.['aria-describedby'];
    expect(id).toBeDefined();
    const described = t.created.find((e) => (e.attrs as Record<string, string>)?.id === id);
    expect(described?.textContent).toBe('Gently');
    expect(described?.hidden).toBe(false);
    for (const e of t.created) {
      expect((e.attrs as Record<string, string>)?.['aria-live']).toBeUndefined();
      expect((e.attrs as Record<string, string>)?.role).not.toBe('status');
    }
  });

  it('Escape from a game button closes the open hint, prevents default and leaves focus there', () => {
    const t = openHint();
    t.control.focus();
    // The listener is on window in the capture phase: ahead of PauseMenu's document listener
    // whichever was added first.
    expect(t.winKeys.map((l) => l.capture)).toEqual([true]);
    // Stopped too, so a game's own Escape (Star Kitchen's put-back) does not fire as well.
    expect(press(t, 'Escape')).toEqual({ prevented: true, stopped: true });
    expect(t.scene.panel.root.hidden).toBe(true);
    expect(t.focused).toEqual(['Close', 'Game control']);
    expect(t.buttons()[0]?.attrs).toMatchObject({ 'aria-expanded': 'false' });
    expect(t.scene.failedAttempts).toBe(0);
    // Closed: nothing listens, so the next Escape is the pause menu's.
    expect(t.winKeys).toHaveLength(0);
    expect(press(t, 'Escape')).toEqual({ prevented: false, stopped: false });
  });

  it('Escape from inside the panel focuses Hint when the game has no playFocus()', () => {
    const t = openHint();
    press(t, 'Escape');
    expect(t.focused).toEqual(['Close', 'Hint']);
  });

  it('Close and Escape from inside the panel focus playFocus()', () => {
    const t = openHint('Play');
    t.clicks['Close']?.();
    expect(t.focused).toEqual(['Close', 'Play']);
    t.clicks['Hint']?.();
    press(t, 'Escape');
    expect(t.focused).toEqual(['Close', 'Play', 'Close', 'Play']);
  });

  it('with no hint open Escape is left alone', () => {
    const t = boot();
    t.scene.init(t.data);
    t.scene.create();
    expect(press(t, 'Escape')).toEqual({ prevented: false, stopped: false });
    expect(t.focused).toEqual([]);
  });

  it('leaves Escape to an open pause menu or settings dialog', () => {
    const t = openHint();
    t.dialog.open = true;
    expect(press(t, 'Escape')).toEqual({ prevented: false, stopped: false });
    expect(t.scene.panel.root.hidden).toBe(false);
    t.dialog.open = false;
    expect(press(t, 'Escape').prevented).toBe(true);
  });

  it('leaves a held Escape and other keys alone', () => {
    const t = openHint();
    expect(press(t, 'Escape', true).prevented).toBe(false);
    expect(press(t, 'p').prevented).toBe(false);
    expect(t.scene.panel.root.hidden).toBe(false);
  });

  it('after a miss Escape is not taken, even if the hint was open', () => {
    const t = openHint();
    t.scene.missed();
    expect(t.winKeys).toHaveLength(0);
    expect(press(t, 'Escape')).toEqual({ prevented: false, stopped: false });
    expect(t.scene.panel.root.hidden).toBe(false);
  });

  it('removes the Escape listener on shutdown and never stacks a second one', () => {
    const t = openHint();
    t.shutdown();
    expect(t.winKeys).toHaveLength(0);
    for (let run = 0; run < 2; run++) {
      // The second run re-inits without a shutdown.
      t.scene.init(t.data);
      t.scene.create();
      t.clicks['Hint']?.();
      expect(t.winKeys).toHaveLength(1);
    }
    t.shutdown();
    expect(t.winKeys).toHaveLength(0);
  });

  it('releases the panel observer and queued frame as shutdown runs, across restarts (T-1878)', () => {
    const t = boot();
    const watching = new Set<Watcher>();
    const frames = new Set<number>();
    let lastFrame = 0;
    class Watcher {
      constructor(readonly fire: () => void) {}
      observe(): void {
        watching.add(this);
      }
      disconnect(): void {
        watching.delete(this);
      }
    }
    Object.assign(document, {
      defaultView: {
        ResizeObserver: Watcher,
        requestAnimationFrame: () => {
          frames.add(++lastFrame);
          return lastFrame;
        },
        cancelAnimationFrame: (id: number) => frames.delete(id),
      },
    });
    // The last two restart in place: init with no shutdown before it resets the UI too.
    for (const leave of ['shutdown', 'shutdown', 're-init', 're-init'] as const) {
      t.scene.init(t.data);
      t.scene.create();
      // The miss panel in one run, the asked-for hint in the next.
      if (lastFrame % 2) t.clicks['Hint']?.();
      else t.scene.missed();
      Object.assign(t.scene.panel.root, { isConnected: true });
      for (const w of [...watching]) w.fire();
      expect(watching.size, leave).toBe(1);
      expect(frames.size, leave).toBe(1);
      if (leave === 'shutdown') t.shutdown();
      else t.scene.init(t.data);
      expect(watching.size, leave).toBe(0);
      expect(frames.size, leave).toBe(0);
    }
    t.shutdown();
  });

  it('mounts for the ratio mixer too (T-0921)', () => {
    const t = boot('ratio-mixer');
    t.scene.init(t.data);
    t.scene.create();
    expect(t.buttons()).toHaveLength(1);
  });

  it('restart leaves exactly one live hint button', () => {
    const t = boot();
    t.scene.init(t.data);
    t.scene.create();
    expect(t.live()).toBe(1);
    t.shutdown();
    expect(t.live()).toBe(0);
    t.scene.init(t.data);
    t.scene.create();
    expect(t.live()).toBe(1);
    t.scene.init(t.data);
    t.scene.create();
    expect(t.live()).toBe(1);
    expect(t.buttons()).toHaveLength(3);
  });

  const hintOpen = (t: ReturnType<typeof boot>): boolean =>
    (t.scene as unknown as { hintOpen: boolean }).hintOpen;

  it.each(['Close', 'Escape', 'Hint', 'a win'])(
    'hintOpen is true while the asked-for hint is up, and %s ends it',
    (how) => {
      const t = boot();
      t.scene.init(t.data);
      t.scene.create();
      expect(hintOpen(t)).toBe(false);
      t.clicks['Hint']?.();
      expect(hintOpen(t)).toBe(true);
      if (how === 'Escape') press(t, 'Escape');
      else if (how === 'a win') t.scene.win();
      else t.clicks[how]?.();
      expect(hintOpen(t)).toBe(false);
    },
  );

  it('hintOpen stays false for the miss panel', () => {
    const t = openHint();
    t.scene.missed();
    expect(t.scene.panel.root.hidden).toBe(false);
    expect(hintOpen(t)).toBe(false);
  });

  it('releases held input when the hint opens, not when it closes or on a miss', () => {
    const t = boot();
    t.scene.init(t.data);
    t.scene.create();
    let released = 0;
    Object.assign(t.scene, { releaseHeldInput: () => (released += 1) });
    t.clicks['Hint']?.();
    expect(released).toBe(1);
    t.clicks['Close']?.();
    t.scene.missed();
    expect(released).toBe(1);
  });
});

describe('the win line goes with the won game (T-1875)', () => {
  type Fn = (payload?: unknown) => void;

  /** A mini-game and the real win line on one `game.events`, with a hand-cranked clock. */
  function boot(reducedMotion: boolean) {
    const listeners = new Map<string, Set<Fn>>();
    const events = {
      on: (e: string, f: Fn) => void listeners.set(e, (listeners.get(e) ?? new Set()).add(f)),
      off: (e: string, f: Fn) => void listeners.get(e)?.delete(f),
      emit: (e: string, p?: unknown) => [...(listeners.get(e) ?? [])].forEach((f) => f(p)),
    };
    const el = { textContent: '', style: {} as Record<string, string>, setAttribute() {}, remove() {} };
    const timers = new Map<number, { at: number; fn: () => void }>();
    let now = 0;
    let nextId = 0;
    createWinMoment({
      doc: { createElement: () => el },
      parent: { append: () => {} },
      events,
      reducedMotion: () => reducedMotion,
      screen: () => null,
      setTimer: (fn, ms) => {
        timers.set(++nextId, { at: now + ms, fn });
        return nextId;
      },
      clearTimer: (h) => void timers.delete(h as number),
    });
    const advance = (ms: number): void => {
      const end = now + ms;
      for (;;) {
        const due = [...timers].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        timers.delete(due[0]);
        now = due[1].at;
        due[1].fn();
      }
      now = end;
    };
    let shutdown: (() => void) | undefined;
    class Probe extends (MiniGameScene as unknown as new () => Record<string, unknown>) {}
    const scene = Object.assign(new Probe(), {
      game: { events },
      events: {
        once: (e: string, f: () => void) => {
          if (e === 'shutdown') shutdown = f;
        },
        off: () => {},
        emit: () => {},
      },
      registry: { get: () => undefined, events: { on() {}, off() {} } },
      time: { removeAllEvents: () => {} },
      tweens: { killAll: () => {} },
    }) as unknown as { init(d: unknown): void; win(): void; keepGoing(): void };
    const count = (): number => [...listeners.values()].reduce((n, set) => n + set.size, 0);
    return { el, events, timers, advance, scene, count, shutdown: () => shutdown?.() };
  }

  // Before the line has appeared, and while it is fully up.
  const moments = [WIN_KICK_MS - 1, WIN_KICK_MS + WIN_HOLD_MS / 2];
  const exits = ['Keep going', 'shutdown (Menu)', 're-init'] as const;

  it.each(exits)('%s hides it at once and nothing comes back, over two restarts', (exit) => {
    for (const calm of [false, true]) {
      const t = boot(calm);
      const baseline = t.count();
      for (const after of [...moments, ...moments]) {
        t.scene.init({ init });
        t.scene.win();
        t.advance(after);
        expect(t.el.textContent).not.toBe('');
        if (exit === 'Keep going') t.scene.keepGoing();
        else if (exit === 're-init') t.scene.init({ init });
        else t.shutdown();
        const where = `calm ${calm}, after ${after}`;
        expect(t.el.textContent, where).toBe('');
        expect(t.el.style.opacity, where).toBe('0');
        expect(t.el.style.transition || 'none', where).toBe('none');
        expect(t.timers.size, where).toBe(0);
        t.advance(WIN_KICK_MS + WIN_HOLD_MS * 2);
        expect(t.el.textContent, where).toBe('');
        t.shutdown();
        expect(t.count(), where).toBe(baseline);
      }
    }
  });

  it('stays up while the won game is on screen', () => {
    const t = boot(false);
    t.scene.init({ init });
    t.scene.win();
    t.scene.win();
    t.advance(WIN_KICK_MS + WIN_HOLD_MS / 2);
    expect(t.el.textContent).not.toBe('');
    expect(t.el.style.opacity).toBe('1');
  });

  it('a Keep going with no held win leaves a showing line alone', () => {
    const t = boot(false);
    t.scene.init({ init });
    t.events.emit(SOUND_CUE_EVENT, 'success');
    t.advance(WIN_KICK_MS);
    t.scene.keepGoing();
    expect(t.el.textContent).not.toBe('');
    expect(t.el.style.opacity).toBe('1');
  });
});

describe('shared sky (T-1941)', () => {
  afterEach(() => vi.unstubAllGlobals());

  interface El {
    attrs: Record<string, string>;
    removed?: boolean;
  }

  function boot(family: string) {
    const body: El[] = [];
    const head: El[] = [];
    const mk = (tag: string) => {
      const el = {
        tag,
        style: {},
        textContent: '',
        attrs: {} as Record<string, string>,
        removed: false,
        focus() {},
        appendChild() {},
        addEventListener() {},
        setAttribute(k: string, v: string) {
          el.attrs[k] = v;
        },
        remove() {
          el.removed = true;
        },
      };
      return el;
    };
    vi.stubGlobal('document', {
      createElement: mk,
      body: { prepend: (n: El) => void body.unshift(n) },
      head: { append: (n: El) => void head.push(n) },
    });
    vi.stubGlobal('window', {});
    let shutdown: (() => void) | undefined;
    /** How many sky nodes were up when the game built itself. */
    const atBuild: number[] = [];
    const live = (): number => body.filter((e) => 'data-mini-sky' in e.attrs && !e.removed).length;
    class Probe extends (MiniGameScene as unknown as new () => Record<string, unknown>) {
      build(): void {
        atBuild.push(live());
      }
      resetAttempt(): void {}
    }
    const scene = Object.assign(new Probe(), {
      game: { events: { emit: () => {} }, canvas: {}, scale: {} },
      events: {
        once: (e: string, f: () => void) => {
          if (e === 'shutdown') shutdown = f;
        },
        off: () => {},
        emit: () => {},
      },
      registry: { get: () => undefined, events: { on() {}, off() {} } },
      time: { removeAllEvents: () => {} },
      tweens: { killAll: () => {} },
    }) as unknown as { init(d: unknown): void; create(): void };
    const data = { init: { ...init, spec: { ...spec, family } as MiniGameSpec } };
    return {
      start: () => {
        scene.init(data);
        scene.create();
      },
      shutdown: () => shutdown?.(),
      live,
      liveStyles: () => head.filter((e) => !e.removed).length,
      body,
      atBuild,
    };
  }

  it('is up before the game builds, and leaves nothing behind across two restarts', () => {
    const t = boot('tap-sync');
    for (let run = 0; run < 3; run++) {
      t.start();
      expect(t.live()).toBe(1);
      expect(t.liveStyles()).toBe(1);
      t.shutdown();
      expect(t.live()).toBe(0);
      expect(t.liveStyles()).toBe(0);
    }
    expect(t.atBuild).toEqual([1, 1, 1]);
  });

  it('does not stack when the scene is re-initialised without a shutdown', () => {
    const t = boot('tap-sync');
    t.start();
    t.start();
    t.start();
    expect(t.live()).toBe(1);
    expect(t.liveStyles()).toBe(1);
    t.shutdown();
    expect(t.live()).toBe(0);
  });

  it.each(['platformer', 'follow-string'])('is left out for %s', (family) => {
    const t = boot(family);
    t.start();
    expect(t.body).toEqual([]);
    expect(t.liveStyles()).toBe(0);
  });
});

describe('created behind an open dialog (T-2036)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  /** The page's elements: `focus()` sits on the prototype, as in a browser. */
  function boot(
    opts: { dialog?: boolean; winsInBuild?: boolean; throws?: boolean; host?: object } = {},
  ) {
    const doc = {
      activeElement: null as unknown,
      createElement: (tag: string): FakeElement => new FakeElement(tag),
      querySelector: (s: string) => (dialog.open && s === '[aria-modal="true"]' ? {} : null),
    };
    const dialog = { open: opts.dialog ?? true };
    /** Every time the focus moved: where to, and with what options. */
    const moves: [string, FocusOptions | undefined][] = [];
    class FakeElement {
      textContent = '';
      hidden = false;
      style: Record<string, string> = {};
      listeners: Record<string, (e: unknown) => void> = {};
      constructor(readonly tag: string) {}
      focus(options?: FocusOptions): void {
        doc.activeElement = this;
        moves.push([this.textContent, options]);
      }
      setAttribute(): void {}
      appendChild(): void {}
      addEventListener(type: string, f: (e: unknown) => void): void {
        this.listeners[type] = f;
      }
      remove(): void {}
    }
    const realFocus = FakeElement.prototype.focus;
    const watching = new Set<() => void>();
    class Observer {
      constructor(private readonly fire: () => void) {}
      observe(): void {
        watching.add(this.fire);
      }
      disconnect(): void {
        watching.delete(this.fire);
      }
    }
    const resume = new FakeElement('button');
    resume.textContent = 'Resume';
    const menu = new FakeElement('button');
    menu.textContent = 'Menu';
    doc.activeElement = dialog.open ? resume : null;
    vi.stubGlobal('document', doc);
    vi.stubGlobal('window', {});
    vi.stubGlobal('HTMLElement', FakeElement);
    vi.stubGlobal('MutationObserver', Observer);
    const made: FakeElement[] = [];
    const results: MiniGameResult[] = [];
    let shutdown: (() => void) | undefined;
    /** Was `focus()` still the page's own while the game built itself? */
    const ownFocus: boolean[] = [];
    class Probe extends (MiniGameScene as unknown as new () => Record<string, unknown>) {
      build(): void {
        ownFocus.push(FakeElement.prototype.focus === realFocus);
        if (opts.throws) throw new Error('broken game');
        const control = new FakeElement('button');
        control.textContent = 'Play';
        control.focus({ preventScroll: true });
        if (opts.winsInBuild) (this as unknown as { win(): void }).win();
      }
      resetAttempt(): void {}
    }
    const scene = Object.assign(new Probe(), {
      game: { events: { emit: () => {} }, canvas: { parentElement: opts.host }, scale: {} },
      events: {
        once: (e: string, f: () => void) => {
          if (e === 'shutdown') shutdown = f;
        },
        off: () => {},
        emit: () => {},
      },
      registry: { get: () => undefined, events: { on() {}, off() {} } },
      time: { removeAllEvents: () => {} },
      tweens: { killAll: () => {} },
      mountOverlay(node: FakeElement): FakeElement {
        made.push(node);
        return node;
      },
    }) as unknown as { init(d: unknown): void; create(): void; win(): void };
    const mutate = (): void => [...watching].forEach((f) => f());
    return {
      scene,
      doc,
      dialog,
      moves,
      watching,
      made,
      results,
      ownFocus,
      restored: (): boolean => FakeElement.prototype.focus === realFocus,
      init: (): void => scene.init({ init, onFinish: (r: MiniGameResult) => results.push(r) }),
      start(): void {
        this.init();
        scene.create();
      },
      shutdown: (): void => shutdown?.(),
      mutate,
      /** As PauseMenu: the dialog goes, its opener gets the focus back, then observers run. */
      close(): void {
        dialog.open = false;
        menu.focus();
        mutate();
      },
      focused: (): string => (doc.activeElement as FakeElement | null)?.textContent ?? '',
    };
  }

  it('leaves the focus in the dialog, then gives it to the game’s control when it closes', () => {
    const t = boot();
    t.start();
    expect(t.moves).toEqual([]);
    expect(t.focused()).toBe('Resume');
    expect(t.restored()).toBe(true);
    // Something else changed while the dialog is still up (a confirm over the Menu).
    t.mutate();
    expect(t.moves).toEqual([]);
    t.close();
    expect(t.focused()).toBe('Play');
    expect(t.moves.at(-1)).toEqual(['Play', { preventScroll: true }]);
    expect(t.watching.size).toBe(0);
  });

  it('leaves no watcher after shutdown with the dialog open, over two restarts', () => {
    const t = boot();
    for (let run = 0; run < 2; run++) {
      t.start();
      expect(t.watching.size).toBe(1);
      t.shutdown();
      expect(t.watching.size).toBe(0);
    }
    // Started again with no shutdown first.
    t.start();
    t.init();
    expect(t.watching.size).toBe(0);
    t.scene.create();
    expect(t.watching.size).toBe(1);
    expect(t.moves).toEqual([]);
    t.close();
    expect(t.focused()).toBe('Play');
    expect(t.watching.size).toBe(0);
  });

  it.each(['after build()', 'inside build()'])(
    'a win %s under the dialog ends on Keep going, which waits from the close',
    (when) => {
      let now = 1000;
      vi.spyOn(performance, 'now').mockImplementation(() => now);
      const t = boot({ winsInBuild: when === 'inside build()' });
      t.start();
      if (when === 'after build()') t.scene.win();
      expect(t.focused()).toBe('Resume');
      expect(t.watching.size).toBe(1);
      now = 5000;
      t.close();
      expect(t.focused()).toBe('Keep going');
      expect(t.watching.size).toBe(0);
      const keep = t.made.find((e) => e.textContent === 'Keep going')!;
      keep.listeners['click']!({ timeStamp: 5799, detail: 0 });
      expect(t.results).toEqual([]);
      keep.listeners['click']!({ timeStamp: 5800, detail: 0 });
      expect(t.results).toHaveLength(1);
    },
  );

  it('gives the page its own focus() back when build() throws', () => {
    const t = boot({ throws: true });
    expect(() => t.start()).toThrow('broken game');
    expect(t.restored()).toBe(true);
    expect(t.watching.size).toBe(0);
  });

  it('shields the game box from presses beside a dialog, once over restarts (T-2077)', () => {
    const marks = new Set<string>();
    const listeners = new Set<unknown>();
    const t = boot({
      dialog: false,
      host: {
        setAttribute: (k: string) => void marks.add(k),
        removeAttribute: (k: string) => void marks.delete(k),
        addEventListener: (_type: string, f: unknown) => void listeners.add(f),
        removeEventListener: (_type: string, f: unknown) => void listeners.delete(f),
        querySelector: () => null,
      },
    });
    for (let run = 0; run < 2; run++) {
      t.start();
      expect([...marks]).toEqual(['data-dialog-shield']);
      expect(listeners.size).toBe(1);
      t.shutdown();
      expect(marks.size).toBe(0);
      expect(listeners.size).toBe(0);
    }
    // Started again with no shutdown first.
    t.start();
    t.start();
    expect(listeners.size).toBe(1);
    t.shutdown();
    expect(listeners.size).toBe(0);
  });

  it('with no dialog open the game takes the focus at once, with focus() untouched', () => {
    const t = boot({ dialog: false });
    t.start();
    expect(t.moves).toEqual([['Play', { preventScroll: true }]]);
    expect(t.ownFocus).toEqual([true]);
    expect(t.watching.size).toBe(0);
  });
});

describe('a game that loads behind the real Menu (T-2041)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  type Key = { key: string; repeat: boolean; defaultPrevented: boolean; preventDefault(): void };
  type Listener = (e: Key) => void;

  /** A small page: the real PauseMenu over a game built by the real MiniGameScene. */
  function boot() {
    const watching = new Set<() => void>();
    const docListeners: { type: string; fn: Listener; capture: boolean }[] = [];
    class El {
      type = '';
      textContent = '';
      hidden = false;
      tabIndex = 0;
      parent: El | null = null;
      children: El[] = [];
      attrs: Record<string, string> = {};
      style: Record<string, string> = {};
      listeners: Record<string, Listener[]> = {};
      constructor(readonly tag: string) {}
      setAttribute(k: string, v: string): void {
        this.attrs[k] = v;
      }
      removeAttribute(k: string): void {
        delete this.attrs[k];
      }
      appendChild(c: El): El {
        c.parent = this;
        this.children.push(c);
        return c;
      }
      contains(n: unknown): boolean {
        return n === this || this.children.some((c) => c.contains(n));
      }
      get isConnected(): boolean {
        return body.contains(this);
      }
      remove(): void {
        if (!this.parent) return;
        // As a browser: focus inside a removed node falls to the body, observers hear it later.
        if (this.contains(doc.activeElement)) doc.activeElement = body;
        this.parent.children.splice(this.parent.children.indexOf(this), 1);
        this.parent = null;
        queueMicrotask(() => [...watching].forEach((f) => f()));
      }
      addEventListener(type: string, fn: Listener): void {
        (this.listeners[type] ??= []).push(fn);
      }
      removeEventListener(type: string, fn: Listener): void {
        this.listeners[type] = (this.listeners[type] ?? []).filter((f) => f !== fn);
      }
      focus(): void {
        doc.activeElement = this;
      }
      click(): void {
        for (const fn of this.listeners['click'] ?? []) fn({} as Key);
      }
      all(): El[] {
        return [this, ...this.children.flatMap((c) => c.all())];
      }
    }
    const body = new El('body');
    const doc = {
      body,
      activeElement: body as El,
      createElement: (tag: string) => new El(tag),
      querySelector: (s: string) =>
        (s === '[aria-modal="true"]' && body.all().find((n) => n.attrs['aria-modal'] === 'true')) ||
        null,
      addEventListener(type: string, fn: Listener, capture?: boolean): void {
        docListeners.push({ type, fn, capture: capture === true });
      },
      removeEventListener(type: string, fn: Listener, capture?: boolean): void {
        const at = docListeners.findIndex(
          (l) => l.type === type && l.fn === fn && l.capture === (capture === true),
        );
        if (at >= 0) docListeners.splice(at, 1);
      },
    };
    class Observer {
      constructor(private readonly fire: () => void) {}
      observe(): void {
        watching.add(this.fire);
      }
      disconnect(): void {
        watching.delete(this.fire);
      }
    }
    vi.stubGlobal('document', doc);
    vi.stubGlobal('window', {});
    vi.stubGlobal('HTMLElement', El);
    vi.stubGlobal('MutationObserver', Observer);

    const button = (label: string): El => body.all().find((n) => n.textContent === label)!;
    let presses = 0;
    let shutdown: (() => void) | undefined;
    class Probe extends (MiniGameScene as unknown as new () => object) {
      build(): void {
        const control = new El('button');
        control.textContent = 'Play';
        control.addEventListener('click', () => (presses += 1));
        body.appendChild(control);
        control.focus();
      }
      resetAttempt(): void {}
    }
    const scene = Object.assign(new Probe(), {
      game: { events: { emit: () => {} }, canvas: {}, scale: {} },
      events: {
        once: (e: string, f: () => void) => {
          if (e === 'shutdown') shutdown = f;
        },
        off: () => {},
        emit: () => {},
      },
      registry: { get: () => undefined, events: { on() {}, off() {} } },
      time: { removeAllEvents: () => {} },
      tweens: { killAll: () => {} },
      mountOverlay: (node: El): El => node,
    }) as unknown as { init(d: unknown): void; create(): void };

    const title = new El('button');
    title.textContent = 'New game';
    const menu = mountPauseMenu(doc as unknown as Document, body as unknown as HTMLElement, {
      onPause: () => {},
      onResume: () => {},
      // As shell.ts: Settings lies over the inert Menu, and closing it closes the Menu too.
      onOpenSettings: () => {
        menu.setInert(true);
        const panel = body.appendChild(new El('div'));
        panel.setAttribute('aria-modal', 'true');
        const done = panel.appendChild(new El('button'));
        done.textContent = 'Done';
        done.addEventListener('click', () => {
          panel.remove();
          menu.setInert(false);
          menu.close({ resume: true });
        });
        done.focus();
      },
      onOpenFactBook: () => {},
      onExitToTitle: () => {
        shutdown?.();
        body.appendChild(title);
        title.focus();
      },
    });

    const key = (type: 'keydown' | 'keyup', name: string, repeat = false): void => {
      const target = doc.activeElement;
      const e: Key = {
        key: name,
        repeat,
        defaultPrevented: false,
        preventDefault: () => (e.defaultPrevented = true),
      };
      const on = (capture: boolean): void => {
        for (const l of [...docListeners]) if (l.type === type && l.capture === capture) l.fn(e);
      };
      on(true);
      for (const fn of target.listeners[type] ?? []) fn(e);
      on(false);
      if (type === 'keydown' && name === 'Enter' && !e.defaultPrevented && target.tag === 'button')
        target.click();
    };
    return {
      button,
      key,
      /** The Menu is opened while the game's code is still on its way; then the game starts. */
      startBehindMenu(): void {
        button('Menu').focus();
        button('Menu').click();
        scene.init({ init, onFinish: () => {} });
        scene.create();
      },
      shutdown: (): void => shutdown?.(),
      /** Lets the observers run. */
      settle: (): Promise<void> => Promise.resolve(),
      focused: (): string => doc.activeElement.textContent,
      presses: (): number => presses,
      watchers: (): number => watching.size,
      keyListeners: (): number => docListeners.length,
    };
  }

  const CLOSE = {
    Escape: (t: ReturnType<typeof boot>) => t.key('keydown', 'Escape'),
    Resume: (t: ReturnType<typeof boot>) => t.button('Resume').click(),
    'Settings, then Done': (t: ReturnType<typeof boot>) => {
      t.button('Settings').click();
      t.button('Done').click();
    },
  };

  it.each(Object.keys(CLOSE) as (keyof typeof CLOSE)[])(
    'keeps the focus in the Menu, then gives it to the game’s control after %s',
    async (how) => {
      const t = boot();
      t.startBehindMenu();
      await t.settle();
      expect(t.focused()).toBe('Resume');
      CLOSE[how](t);
      await t.settle();
      expect(t.focused()).toBe('Play');
      expect(t.watchers()).toBe(0);
      expect(t.presses()).toBe(0);
      // The first press afterwards is the player's own.
      t.key('keydown', 'Enter');
      expect(t.presses()).toBe(1);
    },
  );

  it('leaves the title its focus after Exit to title, with no watcher or listener left', async () => {
    const t = boot();
    const before = t.keyListeners();
    t.startBehindMenu();
    t.button('Exit to title').click();
    await t.settle();
    t.button('Yes, go back').click();
    await t.settle();
    expect(t.focused()).toBe('New game');
    expect(t.watchers()).toBe(0);
    expect(t.keyListeners()).toBe(before);
  });

  it.each([
    ['Resume', (t: ReturnType<typeof boot>) => t.button('Resume').focus()],
    [
      'Done',
      (t: ReturnType<typeof boot>) => {
        t.button('Settings').click();
        t.button('Done').focus();
      },
    ],
  ])('an Enter held on %s does not press the game’s control', async (_name, reach) => {
    const t = boot();
    t.startBehindMenu();
    // The scene's own listeners are in; the guard comes only when the dialog has gone.
    const before = t.keyListeners();
    reach(t);
    t.key('keydown', 'Enter');
    await t.settle();
    expect(t.focused()).toBe('Play');
    for (let i = 0; i < 3; i += 1) t.key('keydown', 'Enter', true);
    expect(t.presses()).toBe(0);
    t.key('keyup', 'Enter');
    expect(t.keyListeners()).toBe(before);
    // Let go and pressed again, the key works as always, held or not.
    t.key('keydown', 'Enter');
    t.key('keydown', 'Enter', true);
    expect(t.presses()).toBe(2);
  });

  it('takes the held-key guard away with the scene', async () => {
    const t = boot();
    const before = t.keyListeners();
    t.startBehindMenu();
    t.button('Resume').click();
    await t.settle();
    t.shutdown();
    expect(t.keyListeners()).toBe(before);
  });
});

describe('the dialog shield on the shared harness (T-2084)', () => {
  class Probe extends (MiniGameScene as unknown as new () => object) {
    build(): void {}
    resetAttempt(): void {}
  }

  it('marks the game box on create and leaves nothing on it after shutdown and two restarts', async () => {
    const { createSceneHarness } = await import('./testing/sceneHarness');
    const h = createSceneHarness(Probe, { init });
    try {
      const box = (h.scene as unknown as { game: { canvas: { parentElement: FakeNode } } }).game
        .canvas.parentElement;
      /** A press on the sheet lands on the game box itself; says whether it was cancelled. */
      const press = (): boolean => {
        let cancelled = false;
        const e = { target: box, preventDefault: () => (cancelled = true) };
        for (const fn of box.listeners['pointerdown'] ?? []) fn(e);
        return cancelled;
      };
      const dialog = document.createElement('div') as unknown as FakeNode;
      dialog.setAttribute('aria-modal', 'true');

      for (let run = 0; run < 3; run++) {
        h.create();
        expect(box.attrs['data-dialog-shield']).toBe('');
        expect(box.listeners['pointerdown']).toHaveLength(1);
        expect(press()).toBe(false);
        box.append(dialog);
        expect(press()).toBe(true);
        dialog.hidden = true;
        expect(press()).toBe(false);
        dialog.hidden = false;
        dialog.remove();
        h.shutdown();
        expect(box.attrs['data-dialog-shield']).toBeUndefined();
        expect(box.listeners['pointerdown']).toHaveLength(0);
      }
    } finally {
      h.restore();
    }
  });
});
