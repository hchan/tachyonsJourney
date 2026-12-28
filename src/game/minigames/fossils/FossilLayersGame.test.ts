import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as Rng from '../../../core/rng';
import type { MiniGameInit, MiniGameSpec } from '../../../story/types';

vi.mock('../winSparkle', () => ({ winSparkle: vi.fn() }));
/** Shifts every seeded sequence, so a test can try many scatterings of the rock's marks. */
const rng = vi.hoisted(() => ({ shift: 0 }));
vi.mock('../../../core/rng', async (load) => {
  const real = await load<typeof Rng>();
  return { ...real, mulberry32: (seed: number) => real.mulberry32(seed + rng.shift) };
});
vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());

const { createSceneHarness, FakeEmitter, FakeNode } = await import('../testing/sceneHarness');
type FakeNode = InstanceType<typeof FakeNode>;
const { winSparkle } = await import('../winSparkle');
const { FossilLayersGame, fitPaintedLayers, MIN_LAYER_PX, PIT_TONES, PLAIN_PIT_TONES } =
  await import('./FossilLayersGame');
const { FOSSILS, GENTLE_FOSSIL_COUNT, FULL_FOSSIL_COUNT, dealFossils } =
  await import('../../../core/fossilLayers');

const spec: MiniGameSpec = {
  id: 'ch08.fossils',
  family: 'tap-sync',
  mission: 'Stack the fossils',
  howToPlay: 'Pick a fossil, then a layer',
  hint: 'Older fossils sit lower',
};
const mk = (over: Partial<MiniGameInit> = {}): MiniGameInit =>
  ({
    chapterId: 'ch08-fossils',
    spec,
    difficulty: 'normal',
    reducedMotion: false,
    seed: 4,
    ...over,
  }) as MiniGameInit;

let h: ReturnType<typeof createSceneHarness<InstanceType<typeof FossilLayersGame>>> | undefined;
afterEach(() => {
  h?.restore();
  h = undefined;
});

type Doc = { document: { body: FakeNode; activeElement?: FakeNode } };
const doc = (): Doc['document'] => (globalThis as unknown as Doc).document;
const nodes = (): FakeNode[] => doc().body.all();
const card = (name: string): FakeNode | undefined =>
  nodes().find((n) => n.tag === 'button' && n.attrs['aria-label'] === `Fossil: ${name}`);
const layers = (): FakeNode[] =>
  nodes()
    .filter((n) => n.tag === 'button' && n.attrs['data-fossil-layer'] !== undefined)
    .sort((a, b) => Number(b.attrs['data-fossil-layer']) - Number(a.attrs['data-fossil-layer']));
const layer = (slot: number): FakeNode =>
  layers().find((n) => n.attrs['data-fossil-layer'] === String(slot))!;
type Priv = {
  input: { keyboard: InstanceType<typeof FakeEmitter> };
  registry: { events?: unknown };
};
const priv = (): Priv => h?.scene as unknown as Priv;

function start(init: MiniGameInit = mk(), reg = false): NonNullable<typeof h> {
  h = createSceneHarness(FossilLayersGame, { init });
  if (reg) priv().registry.events = new FakeEmitter();
  h.create();
  return h;
}
const place = (name: string, slot: number): void => {
  h!.click(card(name));
  h!.click(layer(slot));
};
const count = (init: MiniGameInit): number =>
  dealFossils(init.seed as number, init.difficulty === 'gentle' ? 'gentle' : 'full').length;
const byAge = (init: MiniGameInit): string[] =>
  dealFossils(init.seed as number, init.difficulty === 'gentle' ? 'gentle' : 'full')
    .sort((a, b) => b.mya - a.mya)
    .map((f) => f.name);
function solve(init: MiniGameInit = mk()): void {
  byAge(init).forEach((name, i) => place(name, i));
}
function wrong(init: MiniGameInit = mk()): void {
  [...byAge(init)].reverse().forEach((name, i) => place(name, i));
}
/** Lifts the bottom fossil and puts it back: the full stack is judged again (still wrong). */
function missAgain(): void {
  const bottom = [...byAge(mk())].reverse()[0]!;
  h!.click(layer(0));
  place(bottom, 0);
}
const runTimers = (): void => {
  for (let i = 0; i < h!.timers.length; i++) {
    const t = h!.timers[i]!;
    if (t.removed) continue;
    t.removed = true;
    ((t.config as unknown[])[1] as () => void)();
  }
};
const status = (): string =>
  (h!.scene as unknown as { status: { textContent: string } }).status.textContent;

/** A placed card is faded inside; the button itself is not, so its focus ring stays bright. */
function expectPlacedLook(b: FakeNode): void {
  expect(b.style['opacity'] ?? '1').toBe('1');
  expect(b.children.map((c) => c.style['opacity'])).toEqual(['0.4', '0.4']);
  expect(b.style['border']).toBe('2px solid rgba(255,255,255,0.4)');
  expect(b.style['background']).toBe('rgba(27,27,58,0.4)');
}
function expectFreshLook(b: FakeNode): void {
  expect(b.style['opacity'] ?? '1').toBe('1');
  expect(b.children.map((c) => c.style['opacity'] ?? '1')).toEqual(['1', '1']);
  expect(b.style['border']).toBe('2px solid #fff');
  expect(b.style['background'] ?? '#1b1b3a').toBe('#1b1b3a');
}

describe('FossilLayersGame', () => {
  it('fades a placed card without fading its focus ring, and undoes it on lift (T-1917)', () => {
    start();
    const [first, second] = byAge(mk());
    expectFreshLook(card(first!)!);
    place(first!, 0);
    expectPlacedLook(card(first!)!);
    expectFreshLook(card(second!)!);
    h!.click(layer(0));
    expectFreshLook(card(first!)!);
  });

  it('shows the data intro and the howToPlay line as static text', () => {
    start(mk({ spec: { ...spec, intro: 'Data intro here', howToPlay: 'Data how to play' } }));
    const intro = nodes().find((n) => n.attrs['data-fossil-intro'] !== undefined)!;
    const how = nodes().find((n) => n.attrs['data-fossil-howto'] !== undefined)!;
    expect(intro.textContent).toBe('Data intro here');
    expect(how.textContent).toBe('Data how to play');
    expect(how.attrs['aria-live']).toBeUndefined();
  });

  it.each(['Enter', ' '])('swallows a repeated %j keydown on cards and layers', (key) => {
    start();
    const buttons = [
      ...layers(),
      ...nodes().filter((n) => n.attrs['aria-label']?.startsWith('Fossil: ')),
    ];
    expect(buttons.length).toBeGreaterThan(0);
    for (const b of buttons) {
      let prevented = 0;
      for (const fn of b.listeners['keydown'] ?? [])
        (fn as (e: unknown) => void)({ key, repeat: true, preventDefault: () => prevented++ });
      expect(prevented).toBe(1);
      for (const fn of b.listeners['keydown'] ?? [])
        (fn as (e: unknown) => void)({ key, repeat: false, preventDefault: () => prevented++ });
      expect(prevented).toBe(1);
    }
  });

  it.each([false, true])('win sparkles once (reduced motion %s)', (reducedMotion) => {
    vi.mocked(winSparkle).mockClear();
    start(mk({ reducedMotion }));
    solve();
    runTimers();
    expect(winSparkle).toHaveBeenCalledTimes(1);
    expect(vi.mocked(winSparkle).mock.calls[0]![3]).toBe(reducedMotion);
  });

  it('shows a card with a name for every fossil and one layer button per fossil', () => {
    start();
    for (const f of dealFossils(4, 'full')) expect(card(f.name)).toBeDefined();
    expect(layers()).toHaveLength(FULL_FOSSIL_COUNT);
    expect(FOSSILS.length).toBe(FULL_FOSSIL_COUNT);
  });

  it('gentle difficulty uses fewer fossils', () => {
    start(mk({ difficulty: 'gentle' }));
    expect(layers()).toHaveLength(GENTLE_FOSSIL_COUNT);
  });

  it('pointer: pick then place fills the layer, and a correct stack wins once', () => {
    start();
    solve();
    runTimers();
    expect(h!.results).toHaveLength(1);
    expect(h!.results[0]).toMatchObject({ outcome: 'won', failedAttempts: 0 });
    const fact = nodes().find((n) => n.attrs['data-fossil-fact'] !== undefined);
    expect(fact?.hidden).toBe(false);
    expect(fact?.textContent).toMatch(/^Lower rock layers.*\(established science\)$/);
    expect(layer(0).textContent).toContain('million years ago');
  });

  it('describes Keep going by the win line and the science fact, over a restart (T-1865)', () => {
    h = createSceneHarness(FossilLayersGame, { init: mk(), holdWin: true });
    for (const run of ['first', 'restart']) {
      h.create();
      solve();
      runTimers();
      const keep = nodes().find((n) => n.attrs['data-keep-going'] !== undefined)!;
      const byId = (id: string): FakeNode[] => nodes().filter((n) => n.attrs['id'] === id);
      const described = (keep.attrs['aria-describedby'] ?? '').split(' ').flatMap(byId);
      expect(
        described.map((n) => Object.keys(n.attrs).join()),
        run,
      ).toHaveLength(2);
      expect(described[0]?.attrs['aria-live'], run).toBe('polite');
      expect(described[1]?.attrs['data-fossil-fact'], run).toBeDefined();
      expect(described[1]?.textContent, run).toMatch(/\(established science\)$/);
      expect(described[1]?.hidden, run).toBe(false);
      // The fact is read through the button only: still one live region.
      expect(
        nodes().filter((n) => n.attrs['aria-live'] !== undefined),
        run,
      ).toHaveLength(1);
      h.shutdown();
    }
  });

  it('a wrong full stack calls missed() once and the hint says try again', () => {
    start();
    wrong();
    missAgain();
    expect(h!.results).toHaveLength(0);
    expect(h!.panelButton('Try again')?.hidden).toBe(false);
    expect(status().toLowerCase()).toContain('try again');
    expect((h!.scene as unknown as { failedAttempts: number }).failedAttempts).toBe(1);
  });

  it('the first wrong stack is free: hint only, stack kept, no panel, no missed()', () => {
    start();
    wrong();
    expect(status()).toMatch(
      /^Not quite\. Lower rock layers are usually older, so .* a new layer\. Pick a layer to lift its fossil back to the cards\.$/,
    );
    expect(status().toLowerCase()).not.toContain('try again');
    expect(h!.panelButton('Try again')?.hidden ?? true).toBe(true);
    expect(h!.cues).not.toContain('fail');
    expect((h!.scene as unknown as { failedAttempts: number }).failedAttempts).toBe(0);
    expect(layers().every((l) => l.textContent.includes('Layer'))).toBe(true);
    expect(layer(0).textContent).toContain([...byAge(mk())].reverse()[0]!);
    missAgain();
    expect((h!.scene as unknown as { failedAttempts: number }).failedAttempts).toBe(1);
    expect(h!.panelButton('Try again')?.hidden).toBe(false);
  });

  it('the free try returns after Try again and after a restart', () => {
    start();
    const failed = (): number => (h!.scene as unknown as { failedAttempts: number }).failedAttempts;
    wrong();
    missAgain();
    h!.click(h!.panelButton('Try again'));
    wrong();
    expect(failed()).toBe(1);
    expect(h!.panelButton('Try again')?.hidden ?? true).toBe(true);
    h!.shutdown();
    h!.create();
    wrong();
    expect(failed()).toBe(0);
    expect(h!.panelButton('Try again')?.hidden ?? true).toBe(true);
    missAgain();
    expect(failed()).toBe(1);
  });

  it('keyboard: arrows move focus through cards then layers, Enter is left to the button', () => {
    start();
    const kb = priv().input.keyboard;
    kb.emit('keydown-DOWN');
    const first = doc().activeElement;
    expect(first?.attrs['aria-label']).toMatch(/^Fossil: /);
    kb.emit('keydown-DOWN');
    expect(doc().activeElement).not.toBe(first);
    // Window-level Enter or Space would double a focused button's click.
    expect(kb.emit('keydown-ENTER')).toBe(false);
    expect(kb.emit('keydown-SPACE')).toBe(false);
    h!.click(doc().activeElement);
    expect(doc().activeElement?.attrs['data-fossil-layer']).toBeDefined();
    kb.emit('keydown-UP');
    expect(doc().activeElement?.attrs['data-fossil-layer']).toBeDefined();
  });

  it('after the free miss every fossil is placed and arrows still move through the layers', () => {
    start();
    wrong();
    const kb = priv().input.keyboard;
    kb.emit('keydown-DOWN');
    const first = doc().activeElement;
    expect(first?.attrs['data-fossil-layer']).toBeDefined();
    kb.emit('keydown-DOWN');
    expect(doc().activeElement).not.toBe(first);
    expect(doc().activeElement?.attrs['data-fossil-layer']).toBeDefined();
  });

  const LIFT = 'Pick a layer to lift its fossil back to the cards.';
  const sentences = (t: string): number => (t.match(/[.!?](\s|$)/g) ?? []).length;

  it('the free miss status carries the lift hint (announced) in three sentences or fewer', () => {
    start();
    expect(status()).not.toContain(LIFT);
    wrong();
    expect(status()).toContain(LIFT);
    expect(sentences(status())).toBeLessThanOrEqual(3);
    expect(nodes().some((n) => n.attrs['data-fossil-lift-hint'] !== undefined)).toBe(false);
  });

  it('the lift hint is gone after the second miss, a retry and Try it easier', () => {
    start();
    wrong();
    missAgain();
    expect(status()).not.toContain(LIFT);
    h!.click(h!.panelButton('Try again'));
    expect(status()).not.toContain(LIFT);
    wrong();
    missAgain();
    h!.click(h!.panelButton('Try it easier'));
    expect(status()).not.toContain(LIFT);
  });

  it('the lift hint is not shown during the dig of a correct stack', () => {
    start();
    solve();
    expect(status()).not.toContain(LIFT);
  });

  it('dropping a fossil on a full layer says which one went back', () => {
    start();
    const order = byAge(mk());
    place(order[0]!, 0);
    place(order[1]!, 0);
    expect(status()).toContain(`${order[0]!} is back with the cards.`);
    expect(status()).toContain(`${order[1]!} is in layer 1.`);
    expect(sentences(status())).toBeLessThanOrEqual(3);
  });

  it('keyboard-only play can finish the stack', () => {
    start();
    const first = byAge(mk())[0]!;
    h!.click(card(first));
    expect(card(first)!.attrs['aria-pressed']).toBe('true');
    h!.click(layer(0));
    expect(layer(0).textContent).toContain(first);
    expect(card(first)!.attrs['aria-pressed']).toBe('false');
  });

  it('retry clears the stack and puts focus back on a game control', () => {
    start();
    wrong();
    missAgain();
    h!.click(h!.panelButton('Try again'));
    expect(layers().every((l) => !l.textContent.includes('Fossil'))).toBe(true);
    for (const f of dealFossils(4, 'full'))
      expect(card(f.name)!.attrs['aria-disabled']).toBe('false');
    expect(doc().activeElement?.attrs['aria-label']).toMatch(/^Fossil: /);
    solve();
    runTimers();
    expect(h!.results[0]).toMatchObject({ outcome: 'won', failedAttempts: 1 });
  });

  it('Try it easier redeals three fossils', () => {
    start();
    wrong();
    missAgain();
    h!.click(h!.panelButton('Try it easier'));
    expect(layers()).toHaveLength(count(mk({ difficulty: 'gentle' })));
  });

  it('reduced motion: no tween on the dig, and a tween without it', () => {
    for (const [reducedMotion, expectTween] of [
      [true, false],
      [false, true],
    ] as const) {
      start(mk({ reducedMotion }));
      solve();
      expect(h!.tweens.length > 0).toBe(expectTween);
      h!.shutdown();
      h!.restore();
    }
  });

  it('reads reduced motion live through the registry changedata path', () => {
    start(mk(), true);
    const bus = priv().registry.events as InstanceType<typeof FakeEmitter>;
    bus.emit('changedata-reducedMotion', undefined, true);
    solve();
    expect(h!.tweens).toHaveLength(0);
    expect(h!.results).toHaveLength(1);
  });

  it('turning reduced motion on mid-dig finishes the dig at once, winning once', () => {
    start(mk(), true);
    solve();
    expect(h!.results).toHaveLength(0);
    const bus = priv().registry.events as InstanceType<typeof FakeEmitter>;
    bus.emit('changedata-reducedMotion', undefined, true);
    expect(h!.results).toHaveLength(1);
    expect(h!.results[0]).toMatchObject({ outcome: 'won' });
    expect(layer(0).textContent).toContain('million years ago');
    expect(h!.timers.every((t) => t.removed)).toBe(true);
    runTimers();
    expect(h!.results).toHaveLength(1);
  });

  it('pictures are sensible and the layer note explains rock layers', () => {
    start();
    const pics = nodes()
      .filter((n) => n.style['cssText']?.includes('display:block;font-size'))
      .map((n) => n.textContent);
    expect(pics.join('')).not.toMatch(/🪲|🦎|🦕/);
    const note = nodes().find((n) => n.attrs['data-fossil-layer-note'] !== undefined);
    expect(note?.textContent).toBe('Rock layers are stacked like a sandwich.');
  });

  it('arrow keys prevent the page from scrolling', () => {
    start();
    const e = { preventDefault: vi.fn() };
    priv().input.keyboard.emit('keydown-DOWN', e);
    expect(e.preventDefault).toHaveBeenCalledTimes(1);
  });

  it('uses no px font sizes', () => {
    start();
    for (const n of nodes()) {
      const css = n.style['cssText'] ?? '';
      expect(css).not.toMatch(/font(-size)?:[^;]*\d+px/);
    }
  });

  it('leaves no DOM, listeners or live timers after shutdown', () => {
    start(mk(), true);
    solve();
    h!.shutdown();
    expect(h!.liveDomNodes()).toBe(0);
    expect(h!.sceneListeners()).toBe(0);
    expect(priv().input.keyboard.listenerCount()).toBe(0);
    expect((priv().registry.events as InstanceType<typeof FakeEmitter>).listenerCount()).toBe(0);
    expect(h!.timers.every((t) => t.removed)).toBe(true);
  });

  it('a restarted scene starts fresh and does not accumulate listeners or DOM', () => {
    h = createSceneHarness(FossilLayersGame, { init: mk() });
    const scene = h.scene as unknown as { init(d: unknown): void; create(): void };
    h.create();
    place(dealFossils(4, 'full')[0]!.name, 0);
    h.shutdown();
    const counts: number[][] = [];
    for (let run = 0; run < 2; run++) {
      scene.init({ init: mk(), onFinish: () => {} });
      scene.create();
      expect(layers().every((l) => !l.textContent.includes('Fossil'))).toBe(true);
      counts.push([priv().input.keyboard.listenerCount(), h.sceneListeners(), h.liveDomNodes()]);
      h.shutdown();
    }
    expect(counts[1]).toEqual(counts[0]);
  });
});

describe('FossilLayersGame high contrast', () => {
  let layerCount = 0;
  type Call = { m: string; a: unknown[] };
  function frame(hc: boolean): Call[] {
    const calls: Call[] = [];
    const proxy: unknown = new Proxy(() => proxy, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: unknown[]) => {
              calls.push({ m: String(m), a });
              return proxy;
            },
    });
    h = createSceneHarness(FossilLayersGame, { init: mk() });
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    (h.scene as unknown as { add: Record<string, unknown> }).add.graphics = () => proxy;
    h.create();
    h.update(1);
    layerCount = (h.scene as unknown as { stack: unknown[] }).stack.length;
    h.shutdown();
    return calls;
  }

  it('outlines every layer in white at alpha 1 when on', () => {
    const calls = frame(true);
    const strokes = calls.filter((c) => c.m === 'strokeRect');
    expect(layerCount).toBeGreaterThan(0);
    expect(strokes.length).toBe(layerCount);
    const styles = calls.filter((c) => c.m === 'lineStyle' && c.a[1] === 0xffffff);
    expect(styles.length).toBe(strokes.length);
    for (const s of styles) {
      expect(s.a[0]).toBeGreaterThanOrEqual(3);
      expect(s.a[2]).toBe(1);
    }
  });

  it('draws no outlines when off', () => {
    const calls = frame(false);
    expect(calls.filter((c) => c.m === 'strokeRect').length).toBe(0);
  });
});

describe('FossilLayersGame high contrast switched in the pause menu (T-1996)', () => {
  type Call = { m: string; a: unknown[] };
  let bakes: Call[][] = [];
  let images: Call[][] = [];
  let textures = new Set<string>();

  function open(hc: boolean): NonNullable<typeof h> {
    h?.restore();
    bakes = [];
    images = [];
    textures = new Set();
    const fake = (calls: Call[]): unknown => {
      const proxy: unknown = new Proxy(() => proxy, {
        get: (_t, m) =>
          m === 'then'
            ? undefined
            : (...a: unknown[]) => {
                calls.push({ m: String(m), a });
                if (m === 'generateTexture') textures.add(a[0] as string);
                return proxy;
              },
      });
      return proxy;
    };
    h = createSceneHarness(FossilLayersGame, { init: mk() });
    if (hc)
      (document as unknown as { documentElement: unknown }).documentElement = {
        getAttribute: (k: string) => (k === 'data-high-contrast' ? 'true' : null),
      };
    const scene = h.scene as unknown as { add: Record<string, unknown>; textures: unknown };
    scene.textures = {
      exists: (key: string) => textures.has(key),
      remove: (key: string) => textures.delete(key),
    };
    scene.add['graphics'] = () => {
      const calls: Call[] = [];
      bakes.push(calls);
      return fake(calls);
    };
    scene.add['image'] = () => {
      const calls: Call[] = [];
      images.push(calls);
      return fake(calls);
    };
    h.create();
    return h;
  }
  /** The latest painting of the layers. */
  const picture = (): string => JSON.stringify(bakes.at(-1));
  /** The menu's switch, as MiniGameScene calls it; no update() runs while the menu is open. */
  const contrast = (on: boolean): void =>
    (h!.scene as unknown as { onHighContrastChange(on: boolean): void }).onHighContrastChange(on);
  /** What a switch must leave alone. */
  const kept = (): unknown[] => [
    h!.domSnapshot(),
    status(),
    doc().activeElement,
    images.map((i) =>
      i.map((c) => c.m).filter((m) => m !== 'setTexture' && m !== 'setDisplayOrigin'),
    ),
    h!.liveDomNodes(),
    h!.sceneListeners(),
    h!.windowListeners(),
    h!.timers.length,
    h!.tweens.length,
    h!.results.length,
  ];
  const dig = (): void => {
    (h!.scene as unknown as { dig: { k: number } }).dig.k = 1;
    runTimers();
  };
  const stages: [string, () => void][] = [
    ['before the first pick', () => {}],
    [
      'after two placed fossils',
      () => {
        byAge(mk())
          .slice(0, 2)
          .forEach((name, i) => place(name, i));
      },
    ],
    ['with the hint showing', () => wrong()],
    [
      'with the Try again panel open',
      () => {
        wrong();
        missAgain();
      },
    ],
    [
      'after the win',
      () => {
        solve();
        dig();
      },
    ],
  ];

  it.each(stages)('matches a fresh build in each mode %s', (_name, play) => {
    const built = [false, true].map((hc) => {
      open(hc);
      play();
      return picture();
    });
    expect(built[1]).not.toBe(built[0]);
    for (const from of [false, true]) {
      open(from);
      play();
      const before = kept();
      contrast(!from);
      expect(picture()).toBe(built[from ? 0 : 1]);
      expect(kept()).toEqual(before);
      contrast(from);
      expect(picture()).toBe(built[from ? 1 : 0]);
      expect(kept()).toEqual(before);
    }
  });

  it('keeps the new look when the layers are painted again', () => {
    open(true);
    solve();
    dig();
    const want = picture();
    open(false);
    contrast(true);
    solve();
    dig();
    expect(picture()).toBe(want);
  });

  it('adds no picture or texture however often it switches, and shutdown takes all', () => {
    open(false);
    solve();
    dig();
    const count = () => [
      images.length,
      textures.size,
      h!.liveDomNodes(),
      h!.sceneListeners(),
      h!.windowListeners(),
    ];
    const before = count();
    expect(before.slice(0, 2)).toEqual([1, 1]);
    for (let i = 0; i < 6; i++) contrast(i % 2 === 0);
    expect(count()).toEqual(before);
    h!.shutdown();
    expect(textures.size).toBe(0);
    expect(images[0]!.map((c) => c.m)).toContain('destroy');
    expect([h!.liveDomNodes(), h!.sceneListeners(), h!.windowListeners()]).toEqual([0, 0, 0]);
  });
});

describe('FossilLayersGame placed cards in high contrast (T-2006)', () => {
  function begin(highContrast: boolean): void {
    h?.restore();
    h = createSceneHarness(FossilLayersGame, { init: mk() });
    if (highContrast)
      (document as unknown as { documentElement: unknown }).documentElement = {
        getAttribute: (k: string) => (k === 'data-high-contrast' ? 'true' : null),
      };
    h.create();
  }
  const contrast = (on: boolean): void =>
    (h!.scene as unknown as { onHighContrastChange(on: boolean): void }).onHighContrastChange(on);
  /** The button's own strength, then its picture's and its name's. */
  const strengths = (name: string): string[] => {
    const b = card(name)!;
    return [b.style['opacity'] ?? '1', ...b.children.map((c) => c.style['opacity'] ?? '1')];
  };
  const FULL = ['1', '1', '1'];

  it('does not fade the name and picture of a placed card', () => {
    begin(true);
    const first = byAge(mk())[0]!;
    place(first, 0);
    expect(card(first)!.attrs['aria-disabled']).toBe('true');
    expect(card(first)!.children[1]!.textContent).toBe(`${first} (placed)`);
    expect(strengths(first)).toEqual(FULL);
  });

  const stages: [string, number, () => void][] = [
    [
      'mid-game',
      2,
      () => {
        byAge(mk())
          .slice(0, 2)
          .forEach((name, i) => place(name, i));
      },
    ],
    [
      'after the win',
      byAge(mk()).length,
      () => {
        solve();
        (h!.scene as unknown as { dig: { k: number } }).dig.k = 1;
        runTimers();
        expect(h!.results.length).toBe(1);
      },
    ],
  ];

  /** Every fossil card as it stands: attributes, styles and words. A style never set is full. */
  const cardsNow = () =>
    byAge(mk()).map((name) => {
      const b = card(name)!;
      return {
        name,
        attrs: { ...b.attrs },
        style: { opacity: '1', ...b.style },
        parts: b.children.map((c) => ({
          style: { opacity: '1', ...c.style },
          text: c.textContent,
        })),
      };
    });

  it.each([false, true])(
    'leaves the cards as in a fresh game after a switch and a retry, from high contrast %s',
    (from) => {
      begin(!from);
      const fresh = cardsNow();
      begin(from);
      byAge(mk())
        .slice(0, 2)
        .forEach((name, i) => place(name, i));
      wrong();
      missAgain();
      contrast(!from);
      h!.click(h!.panelButton('Try again'));
      expect(cardsNow()).toEqual(fresh);
    },
  );

  it.each(stages)('updates cards already placed at each switch, %s', (_name, placed, play) => {
    const names = byAge(mk()).slice(0, placed);
    for (const from of [false, true]) {
      begin(from);
      play();
      for (const on of [!from, from, !from]) {
        contrast(on);
        for (const name of names) {
          if (on) expect(strengths(name)).toEqual(FULL);
          else expectPlacedLook(card(name)!);
        }
      }
    }
  });
});

describe('FossilLayersGame at large text (T-1805)', () => {
  /** Where the fake browser puts the mission line, and the top of the one-column game. */
  let screen = { width: 1280, missionBottom: 69, columnTop: 247 };
  let resized: () => void = () => {};
  const disconnect = vi.fn();

  beforeEach(() => {
    screen = { width: 1280, missionBottom: 69, columnTop: 247 };
    disconnect.mockClear();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(fn: () => void) {
          resized = fn;
        }
        observe(): void {}
        disconnect = disconnect;
      },
    );
    vi.spyOn(FakeNode.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: FakeNode,
    ) {
      const rect = (top: number, bottom: number) =>
        ({ left: 0, top, bottom, width: screen.width, height: 720 }) as ReturnType<
          FakeNode['getBoundingClientRect']
        >;
      if (this.attrs['data-mission'] !== undefined) return rect(0, screen.missionBottom);
      if (this.attrs['data-fossil-ui'] !== undefined) return rect(screen.columnTop, 708);
      return rect(0, 720);
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const atLargest = (): void => {
    screen = { width: 1280, missionBottom: 136, columnTop: -196 };
  };
  const css = (n: FakeNode | undefined): string => n?.style['cssText'] ?? '';
  const ui = (): FakeNode => nodes().find((n) => n.attrs['data-fossil-ui'] !== undefined)!;
  const twoColumns = (): boolean => css(ui()).includes('display:grid');
  const pictures = (): string[] =>
    nodes()
      .filter((n) => n.attrs['aria-label']?.startsWith('Fossil: '))
      .map((b) => css(b.firstElementChild!));

  it('stays one column on the bottom edge when it fits under the mission line', () => {
    start();
    expect(twoColumns()).toBe(false);
    expect(css(ui())).toContain('bottom:12px');
    expect(css(layer(0))).toContain('width:520px');
    expect(pictures().every((p) => p.startsWith('display:block'))).toBe(true);
  });

  it('uses two columns below the mission line when one column would cover it', () => {
    atLargest();
    start();
    expect(twoColumns()).toBe(true);
    expect(css(ui())).toContain('top:140px;bottom:12px');
    expect(layers()).toHaveLength(FULL_FOSSIL_COUNT);
    for (const b of layers()) {
      expect(css(b)).toContain('min-height:44px');
      expect(css(b)).toContain('width:100%');
    }
    expect(pictures().every((p) => p.startsWith('display:inline'))).toBe(true);
    // The story text scrolls in its own box, with what just happened shown first.
    const line = nodes().find((n) => n.attrs['data-fossil-status'] !== undefined)!;
    expect(css(line.parentElement!)).toContain('overflow:hidden auto');
    expect(line.style['order']).toBe('-2');
  });

  it('keeps the picked and placed card marks through a layout change', () => {
    atLargest();
    start();
    const [first, second] = byAge(mk());
    place(first!, 0);
    h!.click(card(second!));
    expectPlacedLook(card(first!)!);
    expect(card(second!)!.style['border']).toContain('#ffee88');
  });

  it('holds two columns during play and returns to one when the screen changes', () => {
    atLargest();
    start();
    screen = { ...screen, columnTop: 300 };
    place(byAge(mk())[0]!, 0);
    expect(twoColumns()).toBe(true);
    screen = { width: 1920, missionBottom: 102, columnTop: 400 };
    resized();
    expect(twoColumns()).toBe(false);
    expect(css(layer(0))).toContain('width:520px');
  });

  it('switches when the text size grows mid-game, and stops watching on shutdown', () => {
    start();
    atLargest();
    resized();
    expect(twoColumns()).toBe(true);
    h!.shutdown();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it('decides again for the three fossils of Try it easier', () => {
    atLargest();
    start();
    wrong();
    missAgain();
    screen = { ...screen, columnTop: 300 };
    h!.click(h!.panelButton('Try it easier'));
    expect(layers()).toHaveLength(GENTLE_FOSSIL_COUNT);
    expect(twoColumns()).toBe(false);
  });
});

describe('FossilLayersGame cards in a very short window (T-1907)', () => {
  /** Heights as Chrome measured them at 640x360 and the largest text. */
  const ONE_LINE = 44;
  const TWO_LINES = 67;
  const DECK_BESIDE_NOTE = 59;
  const DECK_WITHOUT_NOTE = 121;
  let room = DECK_BESIDE_NOTE;
  let bare = DECK_WITHOUT_NOTE;
  let resized: () => void = () => {};
  let missionBottom = 132;
  let columnTop = -196;
  /** The height of the layers' own box. 0 (not measured) unless a test sets it. */
  let layersView = 0;
  type Patched = {
    clientHeight?: number;
    insertBefore?: (n: FakeNode, ref: FakeNode) => void;
    matches?: (selector: string) => boolean;
    scrollIntoView?: (to?: { block: string }) => void;
  };
  const proto = FakeNode.prototype as unknown as Patched;
  const scrolled: string[] = [];
  const blocks: string[] = [];
  const ofLabel = (label: string): FakeNode =>
    nodes().find((n) => n.attrs['aria-label'] === label)!;
  const deck = (): FakeNode => ofLabel('Fossil cards');
  const ui = (): FakeNode => nodes().find((n) => n.attrs['data-fossil-ui'] !== undefined)!;
  const note = (): FakeNode =>
    nodes().find((n) => n.attrs['data-fossil-layer-note'] !== undefined)!;
  const textBox = (): FakeNode =>
    nodes().find((n) => n.attrs['data-fossil-status'] !== undefined)!.parentElement!;
  const cards = (): FakeNode[] =>
    nodes().filter((n) => n.attrs['aria-label']?.startsWith('Fossil: '));
  const names = (): string[] => cards().map((b) => b.children[1]!.textContent);

  beforeEach(() => {
    room = DECK_BESIDE_NOTE;
    bare = DECK_WITHOUT_NOTE;
    missionBottom = 132;
    columnTop = -196;
    layersView = 0;
    scrolled.length = 0;
    blocks.length = 0;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(fn: () => void) {
          resized = fn;
        }
        observe(): void {}
        disconnect(): void {}
      },
    );
    vi.spyOn(FakeNode.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: FakeNode,
    ) {
      const rect = (top: number, bottom: number) =>
        ({ left: 0, top, bottom, width: 640, height: bottom - top }) as ReturnType<
          FakeNode['getBoundingClientRect']
        >;
      if (this.attrs['data-mission'] !== undefined) return rect(0, missionBottom);
      if (this.attrs['data-fossil-ui'] !== undefined) return rect(columnTop, 348);
      if (this.attrs['data-fossil-layer'] !== undefined && layersView > 0) {
        // As Chrome measured them at 480x270: beside the words 102px wide, else the whole width.
        if (!this.parentElement!.style['cssText']!.includes('sticky')) return rect(0, 67);
        const text = this.textContent;
        return rect(0, text.includes('million') ? 205 : text.includes('mammoth') ? 150 : 95);
      }
      if (this.attrs['aria-label']?.startsWith('Fossil: ')) {
        const long = /(mammoth|Stegosaurus) \(/.test(this.children[1]!.textContent);
        return rect(0, long ? TWO_LINES : ONE_LINE);
      }
      return rect(0, 360);
    });
    Object.defineProperty(proto, 'clientHeight', {
      configurable: true,
      get(this: FakeNode) {
        if (this.attrs['aria-label'] === 'Rock layers') return layersView;
        if (this.attrs['aria-label'] !== 'Fossil cards') return 0;
        return note().parentElement === this.parentElement ? room : bare;
      },
    });
    proto.insertBefore = function (this: FakeNode, n: FakeNode, ref: FakeNode): void {
      n.remove();
      n.parent = this;
      this.children.splice(this.children.indexOf(ref), 0, n);
    };
    proto.matches = () => true;
    proto.scrollIntoView = function (this: FakeNode, to?: { block: string }): void {
      scrolled.push(this.attrs['aria-label'] ?? '');
      blocks.push(to?.block ?? '');
    };
  });
  afterEach(() => {
    delete proto.clientHeight;
    delete proto.insertBefore;
    delete proto.matches;
    delete proto.scrollIntoView;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('gives the cards the room of the layer note, which joins the scrolling words', () => {
    start();
    expect(note().parentElement).toBe(textBox());
    expect((deck() as unknown as Patched).clientHeight).toBeGreaterThanOrEqual(TWO_LINES + 10);
    // Measuring at their fullest leaves the cards as they were.
    expect(names().join()).not.toContain('(placed)');
    expect(cards().every((b) => b.style['border'] === '2px solid #fff')).toBe(true);
  });

  it('keeps the layout, the words and one live region through play', () => {
    start();
    wrong();
    expect(note().parentElement).toBe(textBox());
    expect(note().textContent).toContain('sandwich');
    expect(names().every((n) => n.endsWith('(placed)'))).toBe(true);
    expect(nodes().filter((n) => n.attrs['aria-live'] !== undefined)).toHaveLength(1);
  });

  it('leaves the note above the cards when they already fit', () => {
    room = 96;
    start();
    expect(note().parentElement).toBe(ui());
  });

  it('puts the note back between the layers and the cards when the window grows', () => {
    start();
    missionBottom = 69;
    columnTop = 200;
    resized();
    const order = ui().children;
    expect(order.indexOf(note())).toBe(order.indexOf(deck()) - 1);
    expect(order.indexOf(note())).toBe(order.indexOf(ofLabel('Rock layers')) + 1);
    expect(deck().style['cssText']).toBe('');
  });

  it('scrolls a card reached by keyboard wholly into view', () => {
    start();
    scrolled.length = 0;
    const last = cards().at(-1)!;
    for (const fn of last.listeners['focus'] ?? []) (fn as () => void)();
    expect(scrolled).toEqual([last.attrs['aria-label']]);
  });

  it('holds over two restarts', () => {
    start();
    for (let run = 0; run < 2; run++) {
      h!.shutdown();
      h!.create();
      expect(note().parentElement).toBe(textBox());
      expect(nodes().filter((n) => n.attrs['data-fossil-layer-note'] !== undefined)).toHaveLength(
        1,
      );
    }
  });

  describe('arrows on the scrolling text column (T-2039)', () => {
    /** Whether the game took the key from the browser. */
    const arrow = (name: string): boolean => {
      let prevented = false;
      priv().input.keyboard.emit(`keydown-${name}`, {
        preventDefault: () => (prevented = true),
      });
      return prevented;
    };

    it.each([
      ['the note joins the words', DECK_BESIDE_NOTE],
      ['the cards already fit', 96],
    ])('leaves them to the browser, which scrolls the column, when %s', (_, height) => {
      room = height;
      start();
      for (const after of [() => {}, () => wrong()]) {
        after();
        textBox().focus();
        for (const name of ['UP', 'DOWN', 'LEFT', 'RIGHT']) expect(arrow(name), name).toBe(false);
        expect(doc().activeElement).toBe(textBox());
      }
    });

    it('still moves the focus with them from a card and from a layer', () => {
      start();
      expect(arrow('DOWN')).toBe(true);
      expect(doc().activeElement).toBe(cards()[1]);
      wrong();
      layers()[0]!.focus();
      expect(arrow('DOWN')).toBe(true);
      expect(doc().activeElement).toBe(layers()[1]);
    });

    it('takes them back once the window has grown and the column no longer scrolls', () => {
      start();
      textBox().focus();
      missionBottom = 69;
      columnTop = 200;
      resized();
      expect(arrow('DOWN')).toBe(true);
      expect(doc().activeElement).toBe(cards()[0]);
    });
  });

  describe('focus ring in the scrolling boxes (T-1916)', () => {
    const rocks = (): FakeNode => ofLabel('Rock layers');
    const focusByKey = (b: FakeNode): void => {
      for (const fn of b.listeners['focus'] ?? []) (fn as () => void)();
    };

    it.each([
      ['the note joins the words', DECK_BESIDE_NOTE],
      ['the cards already fit', 96],
    ])('leaves room for the ring round both boxes when %s', (_, height) => {
      room = height;
      start();
      // The ring reaches 5px; scrolling leaves 6px. A negative margin gives each padding back.
      expect(deck().style['cssText']).toContain('padding:4px;margin:-4px;scroll-padding:6px 0;');
      expect(rocks().style['cssText']).toContain('padding:5px;margin:-1px;scroll-padding:6px 0;');
    });

    it('scrolls every layer button and card reached by keyboard wholly into view', () => {
      room = 96;
      start();
      scrolled.length = 0;
      const all = [...layers(), ...cards()];
      all.forEach(focusByKey);
      expect(scrolled).toEqual(all.map((b) => b.attrs['aria-label']));
    });

    it('does not scroll for a mouse click', () => {
      start();
      proto.matches = () => false;
      scrolled.length = 0;
      [...layers(), ...cards()].forEach(focusByKey);
      expect(scrolled).toEqual([]);
    });

    it('does not scroll in one column', () => {
      missionBottom = 69;
      columnTop = 200;
      start();
      scrolled.length = 0;
      [...layers(), ...cards()].forEach(focusByKey);
      expect(scrolled).toEqual([]);
    });

    it('brings the focused layer button back into view when the window changes', () => {
      room = 96;
      start();
      const bottom = layers().at(-1)!;
      bottom.focus();
      scrolled.length = 0;
      missionBottom = 140;
      resized();
      expect(scrolled).toEqual([bottom.attrs['aria-label']]);
    });
  });

  describe('shorter still: 480x270 at the largest text (T-2002)', () => {
    /** The cards' box as Chrome measured it there, with or without the note beside it. */
    const SLIVER = 9;
    const rocks = (): FakeNode => ofLabel('Rock layers');
    const words = (): FakeNode[] => [...textBox().children];
    const css = (n: FakeNode): string => n.style['cssText'] ?? '';
    const scrollTop = (n: FakeNode): { scrollTop?: number } => n as unknown as { scrollTop: number };
    const focusByKey = (b: FakeNode): void => {
      for (const fn of b.listeners['focus'] ?? []) (fn as () => void)();
    };

    beforeEach(() => {
      room = SLIVER;
      bare = SLIVER;
    });

    it('scrolls the words and the cards as one, so a card gets the whole height', () => {
      start();
      expect(css(ui())).toMatch(/overflow:hidden auto;pointer-events:auto;/);
      expect(css(textBox())).toBe('display:contents;');
      // The cards follow the status line and the fact, ahead of the rest of the words.
      expect(css(deck())).toContain('order:-1;');
      expect(css(deck())).not.toContain('overflow');
      expect(words().map((n) => n.style['gridColumn'])).toEqual(words().map(() => '2'));
      // The layers stay in view beside them.
      expect(css(rocks())).toContain('position:sticky;top:0;');
      expect(css(rocks())).toContain('height:100cqh;');
      // Room enough between cards that the one at the top stands alone.
      expect(cards().every((b) => b.style['margin'] === '4px 2px')).toBe(true);
    });

    it('keeps the Tab order: layers, then cards, and one live region', () => {
      start();
      expect(ui().children).toEqual([textBox(), rocks(), deck()]);
      expect(deck().children).toEqual(cards());
      expect(nodes().filter((n) => n.attrs['aria-live'] !== undefined)).toHaveLength(1);
    });

    it('brings a card reached by keyboard to the top, a layer only as far as needed', () => {
      start();
      scrolled.length = blocks.length = 0;
      focusByKey(cards().at(-1)!);
      focusByKey(layers()[0]!);
      expect(blocks).toEqual(['start', 'nearest']);
    });

    it('shows the focused card again after the window changes', () => {
      start();
      const card = cards()[1]!;
      card.focus();
      scrolled.length = blocks.length = 0;
      missionBottom = 140;
      resized();
      expect(scrolled).toEqual([card.attrs['aria-label']]);
      expect(blocks).toEqual(['start']);
    });

    it('shows new words from the top', () => {
      start();
      scrollTop(ui()).scrollTop = 80;
      (cards()[0]!.listeners['click']![0] as () => void)();
      expect(scrollTop(ui()).scrollTop).toBe(0);
    });

    it('keeps separate scrolling boxes when moving the note is enough', () => {
      bare = TWO_LINES + 10;
      start();
      expect(css(textBox())).toContain('flex-direction:column;');
      expect(css(ui())).not.toContain('overflow');
      expect(css(deck())).toContain('overflow:hidden auto;');
    });

    it('goes back to one column when the window grows', () => {
      start();
      missionBottom = 69;
      columnTop = 200;
      resized();
      expect(css(ui())).not.toContain('overflow');
      expect(css(textBox())).toBe('');
      expect(css(deck())).toBe('');
      expect(css(rocks())).toBe('');
      expect(words().every((n) => !n.style['gridColumn'])).toBe(true);
      expect(ui().children).toEqual([textBox(), rocks(), note(), deck()]);
    });

    it('holds over two restarts', () => {
      start();
      for (let run = 0; run < 2; run++) {
        h!.shutdown();
        h!.create();
        expect(css(textBox())).toBe('display:contents;');
        expect(cards()).toHaveLength(5);
      }
    });
  });

  describe('rock layer names at 480x270 and the largest text (T-2014)', () => {
    /** The height of the layers' box as Chrome measured it there. */
    const VIEW = 100;
    const rocks = (): FakeNode => ofLabel('Rock layers');
    const css = (n: FakeNode): string => n.style['cssText'] ?? '';
    const texts = (): string[] => layers().map((b) => b.textContent);
    const seenWhole = (): boolean =>
      layers().every((b) => b.getBoundingClientRect().height + 10 <= VIEW);

    beforeEach(() => {
      room = bare = 9;
      layersView = VIEW;
    });

    it('gives the layers the whole width, in the one scroll with the cards', () => {
      start();
      expect(seenWhole()).toBe(true);
      expect(css(ui())).toContain('grid-template-columns:minmax(0,1fr);');
      expect(css(ui())).toMatch(/overflow:hidden auto;pointer-events:auto;/);
      // No box or scroll of their own, and room at both sides for the focus ring.
      expect(css(rocks())).toBe('order:-1;padding:5px;');
      // Layers then cards, as Tab goes, after the status line and the fact.
      expect(css(deck())).toBe('order:-1;padding:4px 5px;margin:-4px 0;');
      expect(ui().children).toEqual([textBox(), rocks(), deck()]);
      expect([...textBox().children].every((n) => !n.style['gridColumn'])).toBe(true);
    });

    it('leaves the layers reading as they did after measuring them', () => {
      start();
      expect(texts()).toEqual([
        'Layer 5, top: empty',
        'Layer 4: empty',
        'Layer 3: empty',
        'Layer 2: empty',
        'Layer 1, bottom: empty',
      ]);
    });

    it('keeps the ages when the window changes after the win', () => {
      start(mk({ reducedMotion: true }));
      solve();
      const won = texts();
      expect(won.every((t) => t.includes('million'))).toBe(true);
      missionBottom = 140;
      resized();
      expect(texts()).toEqual(won);
      expect(css(rocks())).toBe('order:-1;padding:5px;');
    });

    it('keeps the layers beside the words where each is seen whole there', () => {
      layersView = 220;
      start();
      expect(css(rocks())).toContain('position:sticky;top:0;');
      expect(css(ui())).toContain('minmax(0,2fr) minmax(0,3fr)');
    });

    it('goes back to one column when the window grows, and holds over two restarts', () => {
      start();
      for (let run = 0; run < 2; run++) {
        h!.shutdown();
        h!.create();
        expect(css(rocks())).toBe('order:-1;padding:5px;');
      }
      missionBottom = 69;
      columnTop = 200;
      resized();
      expect(css(ui())).not.toContain('grid');
      expect(css(rocks())).toBe('');
      expect(css(deck())).toBe('');
    });
  });

  describe('the wrong-stack hint in the one scroll (T-2029)', () => {
    /** The one scroll on screen: its top edge, and about the 100px it shows at 480x270. */
    const TOP = 136;
    let view = 100;
    const realFocus = FakeNode.prototype.focus;
    type Scroller = FakeNode & { scrollTop?: number };
    type Keys = Patched & {
      focus: (this: FakeNode) => void;
      removeAttribute?: (name: string) => void;
      hasAttribute?: (name: string) => boolean;
    };
    const keys = FakeNode.prototype as unknown as Keys;
    const words = (): FakeNode => nodes().find((n) => n.attrs['data-fossil-status'] !== undefined)!;
    const scrollY =(): number => (ui() as Scroller).scrollTop ?? 0;
    const beside = (): boolean => ofLabel('Rock layers').style['cssText']!.includes('sticky');
    /** Where a node is on screen: the hint first, the layers under it unless they stick beside. */
    const place2029 = (n: FakeNode): { top: number; height: number } => {
      const hint = Math.ceil(words().textContent.length / 24) * 28;
      if (n === words()) return { top: TOP - scrollY(), height: hint };
      const i = layers().indexOf(n);
      if (!beside()) return { top: TOP + hint + 6 + i * 71 - scrollY(), height: 67 };
      const height = n.textContent.includes('mammoth') ? 150 : 95;
      // Below the top of their box by the room kept for the focus ring.
      return { top: TOP + 5 + i * 154, height };
    };
    const seen = (n: FakeNode): boolean => {
      const r = n.getBoundingClientRect() as { top: number; height: number };
      return r.top >= TOP && r.top + r.height <= TOP + view;
    };
    /** scrollIntoView({ block: 'nearest' }), or the centring focus() does for one out of sight. */
    const bring = (n: FakeNode, centre = false): void => {
      const { top, height } = place2029(n);
      let by = 0;
      if (centre) by = top - TOP - (view - height) / 2;
      else if (top < TOP) by = top - TOP;
      else if (top + height > TOP + view) by = top + height - TOP - view;
      (ui() as Scroller).scrollTop = Math.max(0, scrollY() + by);
    };

    beforeEach(() => {
      room = bare = 9;
      layersView = 100;
      view = 100;
      vi.spyOn(FakeNode.prototype, 'getBoundingClientRect').mockImplementation(function (
        this: FakeNode,
      ) {
        const rect = (top: number, height: number) =>
          ({ left: 0, top, bottom: top + height, width: 480, height }) as ReturnType<
            FakeNode['getBoundingClientRect']
          >;
        if (this.attrs['data-mission'] !== undefined) return rect(0, missionBottom);
        if (this.attrs['data-fossil-ui'] !== undefined) {
          return this.style['cssText']!.includes(';top:')
            ? rect(TOP, view)
            : rect(columnTop, 348 - columnTop);
        }
        if (this.attrs['data-fossil-status'] !== undefined) {
          const at = place2029(this);
          return rect(at.top, at.height);
        }
        if (this.attrs['data-fossil-layer'] !== undefined) {
          const at = place2029(this);
          return rect(at.top, at.height);
        }
        return rect(0, 44);
      });
      keys.removeAttribute = function (this: FakeNode, name: string): void {
        delete this.attrs[name];
      };
      keys.hasAttribute = function (this: FakeNode, name: string): boolean {
        return name in this.attrs;
      };
      // As Chrome does: nothing for the focused node, and only a node out of sight is scrolled to.
      keys.focus = function (this: FakeNode): void {
        const was = doc().activeElement;
        if (was === this) return;
        realFocus.call(this);
        // The one that had the focus hears of it first.
        for (const fn of was?.listeners['blur'] ?? []) (fn as () => void)();
        if (this.attrs['data-fossil-layer'] !== undefined && !beside()) {
          const { top, height } = place2029(this);
          if (top + height <= TOP || top >= TOP + view) bring(this, true);
        }
        for (const fn of this.listeners['focus'] ?? []) (fn as () => void)();
      };
      keys.scrollIntoView = function (this: FakeNode): void {
        scrolled.push(this.attrs['aria-label'] ?? '');
        if (this.attrs['data-fossil-layer'] !== undefined && !beside()) bring(this);
      };
    });
    afterEach(() => {
      keys.focus = realFocus;
      delete keys.removeAttribute;
      delete keys.hasAttribute;
    });

    const topLayer = (): FakeNode => layers()[0]!;
    /** Places all five wrongly; the last one by key, with `repeats` of a held Enter. */
    const wrongByKey = (repeats = 0): void => {
      const order = [...byAge(mk())].reverse();
      order.slice(0, -1).forEach((name, i) => place(name, i));
      h!.click(card(order.at(-1)!));
      topLayer().focus();
      h!.press('Enter', repeats);
    };
    const arrow = (name: string): boolean => {
      let prevented = false;
      priv().input.keyboard.emit(`keydown-${name}`, {
        preventDefault: () => (prevented = true),
      });
      return prevented;
    };

    it('puts the focus on the hint and starts at its first line, after a mouse miss', () => {
      start();
      proto.matches = () => false;
      wrong();
      expect(doc().activeElement).toBe(words());
      expect(words().attrs['tabindex']).toBe('0');
      expect(scrollY()).toBe(0);
      expect(words().textContent).toContain('Not quite.');
      // Room for the ring inside the scroll's edges, in high contrast too.
      expect(words().style['padding']).toBe('0 5px');
      expect(words().style['cssText']).toContain('outline-offset:-3px!important;');
      expect(nodes().filter((n) => n.attrs['aria-live'] === 'polite')).toEqual([words()]);
    });

    it('does so when the top layer already had the focus, which would be out of sight', () => {
      start();
      wrongByKey();
      expect(doc().activeElement).toBe(words());
      expect(scrollY()).toBe(0);
      expect(seen(topLayer())).toBe(false);
    });

    it.each([
      ['Enter', 'Enter'],
      ['Space', ' '],
    ])('goes on to the top layer, seen whole, with %s and lifts nothing', (_, key) => {
      start();
      wrong();
      h!.press(key);
      expect(doc().activeElement).toBe(topLayer());
      expect(seen(topLayer())).toBe(true);
      expect(cards().every((b) => b.attrs['aria-disabled'] === 'true')).toBe(true);
      // Then keys alone lift a fossil.
      h!.press(key);
      expect(topLayer().textContent).toContain('empty');
      expect(words().attrs['tabindex']).toBeUndefined();
      expect(words().style['padding']).toBe('');
    });

    it('stays on the hint while the Enter that placed the last fossil is held', () => {
      start();
      wrongByKey(4);
      expect(doc().activeElement).toBe(words());
      expect(cards().every((b) => b.attrs['aria-disabled'] === 'true')).toBe(true);
    });

    it('leaves the arrows to the browser, which scrolls the hint', () => {
      start();
      wrong();
      for (const name of ['UP', 'DOWN', 'LEFT', 'RIGHT']) expect(arrow(name)).toBe(false);
      expect(doc().activeElement).toBe(words());
      h!.press('Enter');
      expect(arrow('DOWN')).toBe(true);
      expect(doc().activeElement).toBe(layers()[1]);
    });

    it('moves between buttons with the arrows again once the window has grown', () => {
      start();
      wrong();
      missionBottom = 69;
      columnTop = 200;
      resized();
      expect(arrow('DOWN')).toBe(true);
      expect(doc().activeElement).toBe(topLayer());
    });

    it.each([
      ['the hint and the layer both fit', () => (view = 400)],
      ['the hint fits and the layers stick beside it', () => ((layersView = 220), (view = 250))],
      ['the words have a scroll of their own', () => (room = bare = 96)],
      ['there is one column', () => ((missionBottom = 69), (columnTop = 200))],
    ])('keeps the focus on the top layer where %s', (_, set) => {
      set();
      start();
      wrong();
      expect(doc().activeElement).toBe(topLayer());
      expect(words().attrs['tabindex']).toBeUndefined();
      expect(arrow('DOWN')).toBe(true);
    });

    /** What Tab and Shift+Tab walk, in page order: buttons, and anything with a tabindex of 0. */
    const tabStops = (): FakeNode[] =>
      nodes().filter((n) => (n.attrs['tabindex'] ?? (n.tag === 'button' ? '0' : '')) === '0');

    it('lets Shift+Tab come back from the top layer to the held hint (T-2033)', () => {
      start();
      wrong();
      h!.press('Enter');
      const stops = tabStops();
      expect(stops[stops.indexOf(topLayer()) - 1]).toBe(words());
    });

    it('shows a held hint from its first line when the keys come back to it (T-2033)', () => {
      start();
      wrong();
      h!.press('Enter');
      missionBottom += 40; // the scroll has moved on since the hint was read
      columnTop -= 40;
      const away = scrollY();
      expect(away).toBeGreaterThan(0);
      // A mouse click on the words must not move them from under the pointer.
      proto.matches = () => false;
      words().focus();
      expect(scrollY()).toBe(away);
      topLayer().focus();
      proto.matches = () => true;
      words().focus();
      expect(scrollY()).toBe(0);
    });

    it('makes the hint a Tab stop only while it is held in one scroll (T-2033)', () => {
      start();
      expect(tabStops()).not.toContain(words());
      wrong();
      h!.press('Enter');
      missionBottom = 69;
      columnTop = 200;
      resized();
      expect(tabStops()).not.toContain(words());
      missionBottom = 132;
      columnTop = -196;
      resized();
      expect(tabStops()).toContain(words());
      // Lifting a fossil brings new words.
      h!.press('Enter');
      expect(tabStops()).not.toContain(words());
    });

    it('holds a hint taller than the view, though the layer beside it fits (T-2033)', () => {
      layersView = 220;
      start();
      wrong();
      expect(beside()).toBe(true);
      expect(seen(topLayer())).toBe(true);
      expect(seen(words())).toBe(false);
      expect(doc().activeElement).toBe(words());
      expect(arrow('DOWN')).toBe(false);
      h!.press('Enter');
      expect(doc().activeElement).toBe(topLayer());
    });

    it('leaves a second miss to the Try again panel', () => {
      start();
      wrong();
      missAgain();
      expect(doc().activeElement).toBe(h!.panelButton('Try again'));
      expect(words().attrs['tabindex']).toBeUndefined();
      h!.click(h!.panelButton('Try it easier'));
      expect(doc().activeElement?.attrs['aria-label']).toMatch(/^Fossil: /);
    });

    /** Something outside the game takes the focus, as the Menu does, and gives it back. */
    const menu = (meanwhile: () => void = () => {}): void => {
      const back = doc().activeElement!;
      const resume = (doc() as unknown as { createElement(tag: string): FakeNode }).createElement(
        'button',
      );
      resume.focus();
      meanwhile();
      back.focus();
    };
    const emit = (n: FakeNode, type: string): void => {
      for (const fn of n.listeners[type] ?? []) (fn as () => void)();
    };
    const scrollTo = (y: number): void => {
      (ui() as Scroller).scrollTop = y;
    };

    it('keeps the place in the hint when the Menu gives the focus back (T-2040)', () => {
      start();
      wrong();
      scrollTo(80);
      menu();
      expect(doc().activeElement).toBe(words());
      expect(scrollY()).toBe(80);
      // Even if the browser's own focus scroll has moved it first.
      menu(() => scrollTo(30));
      expect(scrollY()).toBe(80);
    });

    it('keeps the place when the browser tab comes back (T-2040)', () => {
      start();
      wrong();
      scrollTo(80);
      // The focused node stays the same: it only hears that the window left and came back.
      emit(words(), 'blur');
      emit(words(), 'focus');
      expect(scrollY()).toBe(80);
    });

    it('starts at the first line again after a layer, and after new words (T-2040)', () => {
      start();
      wrong();
      scrollTo(80);
      topLayer().focus();
      words().focus();
      expect(scrollY()).toBe(0);
      scrollTo(80);
      menu();
      h!.shutdown();
      h!.create();
      wrong();
      scrollTo(30);
      words().focus(); // already there: nothing happens
      emit(words(), 'focus');
      expect(scrollY()).toBe(0);
    });

    it.each([
      [
        'there was one column',
        () => ((missionBottom = 69), (columnTop = 200)),
        () => ((missionBottom = 132), (columnTop = -196)),
      ],
      ['the hint and the layer both fitted', () => (view = 400), () => (view = 100)],
    ])(
      'makes the hint a Tab stop when the window shrinks after a miss where %s (T-2040)',
      (_, big, small) => {
        big();
        start();
        resized(); // no miss yet: nothing to come back to
        expect(tabStops()).not.toContain(words());
        wrong();
        expect(tabStops()).not.toContain(words());
        small();
        resized();
        expect(doc().activeElement).toBe(topLayer());
        expect(words().attrs['tabindex']).toBe('0');
        expect(words().style['padding']).toBe('0 5px');
        // Shift+Tab goes back to it, from its first line.
        const stops = tabStops();
        expect(stops[stops.indexOf(topLayer()) - 1]).toBe(words());
        scrollTo(50);
        words().focus();
        expect(scrollY()).toBe(0);
        // Lifting a fossil brings new words: no stop, however the window changes.
        topLayer().focus();
        h!.press('Enter');
        resized();
        expect(words().attrs['tabindex']).toBeUndefined();
        expect(words().style['padding']).toBe('');
      },
    );

    it('gives no stop for a resize after the second miss, or a fresh attempt (T-2040)', () => {
      missionBottom = 69;
      columnTop = 200;
      start();
      wrong();
      missAgain();
      missionBottom = 132;
      columnTop = -196;
      resized();
      expect(words().attrs['tabindex']).toBeUndefined();
      h!.click(h!.panelButton('Try again'));
      resized();
      expect(words().attrs['tabindex']).toBeUndefined();
    });

    it('names the text column, with a tabindex only while it has the focus (T-2040)', () => {
      start();
      const column = words().parentElement!;
      expect(column.attrs['role']).toBe('group');
      expect(column.attrs['aria-label']).toBe('Instructions and hints');
      expect(column.attrs['tabindex']).toBeUndefined();
      // The ring rule in index.html needs the attribute; the Tab stop is the browser's own.
      emit(column, 'focus');
      expect(column.attrs['tabindex']).toBe('0');
      emit(column, 'blur');
      expect(column.attrs['tabindex']).toBeUndefined();
    });

    it('holds over two restarts', () => {
      start();
      for (let run = 0; run < 2; run++) {
        h!.shutdown();
        h!.create();
        expect(words().attrs['tabindex']).toBeUndefined();
        wrong();
        expect(doc().activeElement).toBe(words());
        expect(words().listeners['keydown']).toHaveLength(1);
        expect(nodes().filter((n) => n.attrs['tabindex'] !== undefined)).toEqual([words()]);
      }
    });
  });
});

describe('FossilLayersGame and the Privacy link (T-1816)', () => {
  /** Card widths as Chrome measured them: without and with " (placed)". */
  const OPEN = [118, 70, 150, 87, 112];
  const PLACED = [178, 131, 210, 147, 172];
  let width = 960;
  const linkBox = () => ({ left: width - 61, right: width - 8, top: 488, bottom: 532 });
  const css = (n: FakeNode): string => n.style['cssText'] ?? '';
  const cards = (): FakeNode[] =>
    nodes().filter((n) => n.attrs['aria-label']?.startsWith('Fossil: '));
  const deck = (): FakeNode => nodes().find((n) => n.attrs['aria-label'] === 'Fossil cards')!;

  /** The cards as one centred row, narrower and further left when their styles say so. */
  function cardBox(b: FakeNode): { left: number; right: number; top: number; bottom: number } {
    const row = b.parentElement!;
    const widths = row.children.map((c, i) => {
      const placed = c.children.some((s) => s.textContent.includes('(placed)'));
      return (placed ? PLACED : OPEN)[i]! - (css(c).includes('padding-left:8px') ? 16 : 0);
    });
    const at = row.children.indexOf(b);
    const space = width - Number(/padding-right:(\d+)px/.exec(css(row))?.[1] ?? 0);
    const total = widths.reduce((sum, w) => sum + w + 8, 0);
    const left = widths.slice(0, at).reduce((sum, w) => sum + w + 8, (space - total) / 2 + 4);
    return { left, right: left + widths[at]!, top: 453, bottom: 522 };
  }

  const underLink = (): string[] =>
    cards()
      .filter((b) => {
        const r = cardBox(b);
        const link = linkBox();
        return r.right > link.left && r.left < link.right && r.bottom > link.top;
      })
      .map((b) => b.attrs['aria-label']!);

  function startAt(w: number): void {
    width = w;
    h = createSceneHarness(FossilLayersGame, { init: mk() });
    (document as unknown as { getElementById: unknown }).getElementById = (id: string) =>
      id === 'privacy-link' ? { getBoundingClientRect: linkBox } : null;
    h.create();
  }

  beforeEach(() => {
    vi.spyOn(FakeNode.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: FakeNode,
    ) {
      const rect = (box: { left: number; right: number; top: number; bottom: number }) =>
        ({ ...box, width: box.right - box.left, height: box.bottom - box.top }) as ReturnType<
          FakeNode['getBoundingClientRect']
        >;
      const whole = { left: 0, right: width, top: 0, bottom: 540 };
      if (this.attrs['data-mission'] !== undefined) return rect({ ...whole, bottom: 51 });
      if (this.attrs['data-fossil-ui'] !== undefined) return rect({ ...whole, top: 112 });
      if (this.attrs['aria-label']?.startsWith('Fossil: ')) return rect(cardBox(this));
      return rect(whole);
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps a full stack of cards off the link, with the miss panel open too', () => {
    startAt(960);
    wrong();
    expect(underLink()).toEqual([]);
    missAgain();
    expect(h!.panelButton('Try again')?.hidden).toBe(false);
    expect(underLink()).toEqual([]);
    expect(css(deck())).not.toContain('padding-right');
  });

  it('moves the row left as well on a narrower window', () => {
    startAt(880);
    wrong();
    expect(underLink()).toEqual([]);
    expect(css(deck())).toContain('padding-right:61px');
  });

  it.each([
    [960, 'no fossil placed', () => {}],
    [1280, 'a full stack', () => wrong()],
  ])('leaves the cards alone at %ipx wide with %s', (w, _label, play) => {
    startAt(w);
    play();
    for (const b of cards()) expect(css(b)).not.toContain('padding-left');
    expect(css(deck())).not.toContain('padding-right');
  });

  it('gives the cards their usual size back after Try again', () => {
    startAt(960);
    wrong();
    missAgain();
    h!.click(h!.panelButton('Try again'));
    for (const b of cards()) expect(css(b)).not.toContain('padding-left');
  });
});

describe('FossilLayersGame layout watcher teardown (T-1816)', () => {
  let resized: () => void = () => {};
  /** How many times each observer was disconnected, in the order they were made. */
  let disconnects: number[] = [];

  beforeEach(() => {
    disconnects = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        private readonly n = disconnects.push(0) - 1;
        constructor(fn: () => void) {
          resized = fn;
        }
        observe(): void {}
        disconnect(): void {
          disconnects[this.n]! += 1;
        }
      },
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('cancels a pending layout frame on shutdown', () => {
    const cancel = vi.fn();
    vi.stubGlobal(
      'requestAnimationFrame',
      vi.fn(() => 7),
    );
    vi.stubGlobal('cancelAnimationFrame', cancel);
    start();
    resized();
    cancel.mockClear();
    h!.shutdown();
    expect(cancel).toHaveBeenCalledWith(7);
  });

  it('disconnects one observer per create over two restarts', () => {
    start();
    for (let run = 0; run < 2; run++) {
      h!.shutdown();
      h!.create();
    }
    h!.shutdown();
    expect(disconnects).toEqual([1, 1, 1]);
  });
});

describe('fitPaintedLayers (T-1839)', () => {
  /** Bottom of the lowest painted layer: the last seam is not painted. */
  const bottom = (f: { top: number; layerH: number }, n: number): number =>
    f.top + n * f.layerH - 4;

  it('keeps the usual size and place when there is room', () => {
    expect(fitPaintedLayers(5, 60, 600, 1)).toEqual({ top: 70, layerH: 56 });
  });

  it('slides a full-size stack to stay between the mission line and the words', () => {
    expect(fitPaintedLayers(3, 90, 600, 1)).toEqual({ top: 94, layerH: 56 });
    const up = fitPaintedLayers(3, 20, 200, 1)!;
    expect(up).toEqual({ top: 28, layerH: 56 });
    expect(bottom(up, 3)).toBeLessThanOrEqual(196);
  });

  it.each([
    ['1280x720', 69, 247, 1],
    ['1024x768', 54, 148, 0.8],
    ['960x540', 51, 134, 0.75],
  ])('shrinks into the gap as measured at %s', (_size, mission, words, scale) => {
    const fit = fitPaintedLayers(5, mission, words, scale)!;
    expect(fit.layerH).toBeLessThan(56);
    expect(fit.layerH * scale).toBeGreaterThanOrEqual(MIN_LAYER_PX);
    expect(fit.top * scale).toBeGreaterThan(mission);
    expect(bottom(fit, 5) * scale).toBeLessThan(words);
  });

  it('gives up only below the smallest layer worth showing', () => {
    const gap = (layer: number): number => 4 + 5 * layer + 4;
    expect(fitPaintedLayers(5, 0, gap(MIN_LAYER_PX), 1)?.layerH).toBe(MIN_LAYER_PX);
    expect(fitPaintedLayers(5, 0, gap(MIN_LAYER_PX - 0.1), 1)).toBeNull();
    expect(fitPaintedLayers(5, 300, 100, 1)).toBeNull();
  });
});

describe('FossilLayersGame painted layers fit above the words (T-1839)', () => {
  type Box = { top: number; bottom: number };
  /** 1280x720 as Chrome measured it: the mission line's bottom and the first words' top. */
  let measured = { missionBottom: 69, wordsTop: 247 };
  /** Full-width bars of the last drawing, then the opened (cream) parts. */
  let bars: Box[] = [];
  let opened: Box[] = [];
  let shown = true;

  beforeEach(() => {
    measured = { missionBottom: 69, wordsTop: 247 };
    bars = [];
    opened = [];
    shown = true;
    vi.mocked(winSparkle).mockClear();
    vi.spyOn(FakeNode.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: FakeNode,
    ) {
      const rect = (top: number, bottom: number) =>
        ({ left: 0, top, bottom, width: 1280, height: bottom - top }) as ReturnType<
          FakeNode['getBoundingClientRect']
        >;
      if (this.attrs['data-mission'] !== undefined) return rect(0, measured.missionBottom);
      if (this.attrs['data-fossil-ui'] !== undefined) return rect(measured.wordsTop, 708);
      return rect(0, 720);
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function begin(init: MiniGameInit = mk()): void {
    const gfx: unknown = new Proxy(
      {},
      {
        get: (_t, m) =>
          m === 'then'
            ? undefined
            : (...a: number[]) => {
                // Every bake of the layers' picture starts with this.
                if (m === 'translateCanvas') [bars, opened] = [[], []];
                if (m === 'setVisible') shown = Boolean(a[0]);
                if (m === 'fillRect')
                  (a[2] === 520 ? bars : opened).push({ top: a[1]!, bottom: a[1]! + a[3]! });
                return gfx;
              },
      },
    );
    h = createSceneHarness(FossilLayersGame, { init });
    const add = (h.scene as unknown as { add: Record<string, unknown> }).add;
    // The picture's Image stands in too, so showing and hiding it is seen.
    add.graphics = add.image = () => gfx;
    h.create();
  }
  const scale = (): InstanceType<typeof FakeEmitter> =>
    (h!.scene as unknown as { game: { scale: InstanceType<typeof FakeEmitter> } }).game.scale;
  const top = (): number => Math.min(...bars.map((b) => b.top));
  const bottom = (): number => Math.max(...bars.map((b) => b.bottom));
  const between = (count: number): void => {
    expect(shown).toBe(true);
    expect(bars).toHaveLength(count);
    expect(top()).toBeGreaterThan(measured.missionBottom);
    expect(bottom()).toBeLessThan(measured.wordsTop);
  };

  it('draws every layer between the mission line and the words', () => {
    begin();
    between(FULL_FOSSIL_COUNT);
  });

  it('digs and sparkles inside the fitted stack, following words that move mid-dig', () => {
    begin();
    solve();
    const before = bottom();
    measured.wordsTop = 180;
    scale().emit('resize');
    between(FULL_FOSSIL_COUNT);
    expect(bottom()).toBeLessThan(before);
    (h!.scene as unknown as { dig: { k: number } }).dig.k = 1;
    runTimers();
    expect(opened).toHaveLength(FULL_FOSSIL_COUNT);
    opened.forEach((cream, i) => {
      expect(cream.top).toBeGreaterThan(bars[i]!.top);
      expect(cream.bottom).toBeGreaterThan(cream.top);
      expect(cream.bottom).toBeLessThan(bars[i]!.bottom);
    });
    expect(vi.mocked(winSparkle).mock.calls[0]![2]).toBeCloseTo((top() + bottom() + 4) / 2);
  });

  it('hides the layers when the gap is too small, and draws them again when it grows', () => {
    begin();
    measured.wordsTop = 100;
    scale().emit('resize');
    expect(shown).toBe(false);
    measured.wordsTop = 247;
    scale().emit('resize');
    between(FULL_FOSSIL_COUNT);
  });

  it('redraws fitted layers after a spell in two columns', () => {
    begin();
    measured = { missionBottom: 136, wordsTop: -196 };
    scale().emit('resize');
    expect(shown).toBe(false);
    measured = { missionBottom: 69, wordsTop: 247 };
    scale().emit('resize');
    between(FULL_FOSSIL_COUNT);
  });

  it('fits the three layers of Try it easier', () => {
    begin();
    const five = bars[0]!.bottom - bars[0]!.top;
    wrong();
    missAgain();
    h!.click(h!.panelButton('Try it easier'));
    between(GENTLE_FOSSIL_COUNT);
    expect(bars[0]!.bottom - bars[0]!.top).toBeGreaterThan(five);
  });

  it('listens for one scale resize per run and none after shutdown, over two restarts', () => {
    begin();
    const first = scale().listenerCount('resize');
    for (let run = 0; run < 2; run++) {
      h!.shutdown();
      expect(scale().listenerCount('resize')).toBe(0);
      h!.create();
      expect(scale().listenerCount('resize')).toBe(first);
      between(FULL_FOSSIL_COUNT);
    }
    h!.shutdown();
    expect(scale().listenerCount()).toBe(0);
  });
});

describe('FossilLayersGame rock art (T-1956)', () => {
  type Call = { m: string; a: unknown[] };
  let calls: Call[] = [];

  /** Records every call on the baking Graphics and on the picture's Image. */
  function begin(init: MiniGameInit = mk()): void {
    calls = [];
    const recorder = (who: string): unknown => {
      const proxy: unknown = new Proxy(
        {},
        {
          get: (_t, m) =>
            m === 'then'
              ? undefined
              : (...a: unknown[]) => {
                  calls.push({ m: `${who}.${String(m)}`, a });
                  return proxy;
                },
        },
      );
      return proxy;
    };
    h = createSceneHarness(FossilLayersGame, { init });
    const add = (h.scene as unknown as { add: Record<string, unknown> }).add;
    add.graphics = () => recorder('g');
    add.image = () => recorder('image');
    h.create();
  }
  const made = (m: string): Call[] => calls.filter((c) => c.m === m);

  /** The colour each full-width layer was filled with, bottom layer first. */
  function painted(): number[] {
    let style = 0;
    const colours: number[] = [];
    for (const c of calls) {
      if (c.m === 'g.fillStyle') style = c.a[0] as number;
      if (c.m === 'g.fillRect' && c.a[2] === 520) colours.push(style);
    }
    // Painted from the top of the stack down.
    return colours.reverse();
  }

  function contrastWithWhite(colour: string): number {
    const [r, g, b] = [1, 3, 5].map((at) => {
      const v = parseInt(colour.slice(at, at + 2), 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 1.05 / (0.2126 * r! + 0.7152 * g! + 0.0722 * b! + 0.05);
  }

  it('tints each layer button like its painted layer, with white text at 4.5:1 or better', () => {
    begin();
    const rock = painted();
    expect(rock).toHaveLength(FULL_FOSSIL_COUNT);
    expect(new Set(rock).size).toBe(FULL_FOSSIL_COUNT);
    rock.forEach((colour, slot) => {
      const css = layer(slot).style['cssText']!;
      const base = /repeat-x (#[0-9a-f]{6});border/.exec(css)?.[1];
      expect(base, css).toBe(`#${colour.toString(16).padStart(6, '0')}`);
      // The colour itself and every pebble drawn over it.
      const textures = [...css.matchAll(/url\("data:image\/svg\+xml,([^"]+)"\)/g)];
      const svg = textures.map((found) => decodeURIComponent(found[1]!)).join('');
      const under = [base!, ...svg.match(/(?<=fill=')#[0-9a-f]{6}/g)!];
      expect(under.length).toBeGreaterThan(5);
      for (const one of under) expect(contrastWithWhite(one), one).toBeGreaterThanOrEqual(4.5);
    });
  });

  it('gives the layers wavy edges and pebbles, baked once and repainted only on a change', () => {
    begin();
    const slabs = made('g.fillPoints').map((c) => c.a[0] as { x: number; y: number }[]);
    // A wavy edge has many heights along the layer.
    expect(slabs.some((points) => new Set(points.map((p) => p.y)).size > 20)).toBe(true);
    expect(made('g.fillEllipse').length).toBeGreaterThan(FULL_FOSSIL_COUNT * 10);
    expect(made('g.generateTexture')).toHaveLength(1);
    place(byAge(mk())[0]!, 0);
    h!.update(16);
    expect(made('g.generateTexture')).toHaveLength(1);
    expect(made('image.setTexture')).toHaveLength(0);
  });

  it('repaints as the dig opens the layers', () => {
    begin();
    solve();
    (h!.scene as unknown as { dig: { k: number } }).dig.k = 1;
    runTimers();
    expect(made('g.generateTexture')).toHaveLength(2);
  });

  it('removes its one picture on shutdown, over two restarts', () => {
    begin();
    for (let run = 1; run <= 3; run++) {
      expect(made('image.destroy')).toHaveLength(run - 1);
      h!.shutdown();
      expect(made('image.destroy')).toHaveLength(run);
      expect(h!.sceneListeners()).toBe(0);
      if (run < 3) h!.create();
    }
  });
});

describe('FossilLayersGame fossil pictures (T-1984)', () => {
  const pictureOf = (name: string): FakeNode => card(name)!.firstElementChild!;
  const within = (n: FakeNode): FakeNode[] => n.all();
  const shapes = (n: FakeNode): string =>
    within(n)
      .filter((one) => one.tag === 'path')
      .map((one) => one.attrs['d'])
      .join();

  it('gives each card its own drawing, hidden from screen readers, and keeps the name', () => {
    start();
    const deck = dealFossils(4, 'full');
    for (const f of deck) {
      expect(card(f.name)!.children).toHaveLength(2);
      expect(card(f.name)!.children[1]!.textContent).toBe(f.name);
      const pic = pictureOf(f.name);
      expect(pic.attrs['aria-hidden']).toBe('true');
      const svg = pic.firstElementChild!;
      expect(svg.tag).toBe('svg');
      expect(svg.attrs['aria-hidden']).toBe('true');
      expect(svg.attrs['focusable']).toBe('false');
      expect(svg.attrs['pointer-events']).toBe('none');
      expect(within(pic).map((n) => n.textContent).join('')).toBe('');
      expect(within(svg).filter((n) => n.attrs['id'] !== undefined)).toEqual([]);
      expect(shapes(svg).length).toBeGreaterThan(0);
    }
    expect(new Set(deck.map((f) => shapes(pictureOf(f.name)))).size).toBe(deck.length);
  });

  const drawings = (): number => nodes().filter((n) => n.tag === 'svg').length;

  it('removes the drawings with the cards, and draws one each after a restart', () => {
    start();
    for (let run = 0; run < 2; run++) {
      expect(drawings()).toBe(FULL_FOSSIL_COUNT);
      h!.shutdown();
      expect(drawings()).toBe(0);
      h!.create();
    }
  });

  it('drops the old drawings when Try it easier rebuilds the cards', () => {
    start();
    wrong();
    missAgain();
    h!.click(h!.panelButton('Try it easier'));
    expect(drawings()).toBe(GENTLE_FOSSIL_COUNT);
    h!.shutdown();
    expect(drawings()).toBe(0);
  });
});

describe('FossilLayersGame painted marks (T-1984)', () => {
  type Mark = { colour: number; left: number; right: number; top: number; bottom: number };
  /** The last bake: its marks in design units, the picture's box and its texture's size. */
  let marks: Mark[] = [];
  let box = { x: 0, y: 0, width: 0, height: 0 };
  let highContrast = false;

  afterEach(() => {
    rng.shift = 0;
    highContrast = false;
  });

  function begin(): void {
    let fill = 0;
    let stroke = { width: 0, colour: 0 };
    const add = (colour: number, points: { x: number; y: number }[], out = 0): void => {
      const xs = points.map((p) => p.x);
      const ys = points.map((p) => p.y);
      marks.push({
        colour,
        left: Math.min(...xs) - out,
        right: Math.max(...xs) + out,
        top: Math.min(...ys) - out,
        bottom: Math.max(...ys) + out,
      });
    };
    const round = (x: number, y: number, w: number, hi: number): void =>
      add(fill, [
        { x: x - w / 2, y: y - hi / 2 },
        { x: x + w / 2, y: y + hi / 2 },
      ]);
    const corners = (x: number, y: number, w: number, hi: number): { x: number; y: number }[] => [
      { x, y },
      { x: x + w, y: y + hi },
    ];
    const record: Record<string, (...a: never[]) => void> = {
      translateCanvas: (x: number, y: number) => {
        marks = [];
        box = { ...box, x: -x, y: -y };
      },
      generateTexture: (_key: string, width: number, height: number) => {
        box = { ...box, width, height };
      },
      fillStyle: (colour: number) => (fill = colour),
      lineStyle: (width: number, colour: number) => (stroke = { width, colour }),
      fillRect: (x: number, y: number, w: number, hi: number) => add(fill, corners(x, y, w, hi)),
      strokeRect: (x: number, y: number, w: number, hi: number) =>
        add(stroke.colour, corners(x, y, w, hi), stroke.width / 2),
      fillEllipse: round,
      fillCircle: (x: number, y: number, r: number) => round(x, y, 2 * r, 2 * r),
      fillPoints: (points: { x: number; y: number }[]) => add(fill, points),
      strokePoints: (points: { x: number; y: number }[]) =>
        add(stroke.colour, points, stroke.width / 2),
    };
    const gfx: unknown = new Proxy(
      {},
      {
        get: (_t, m) =>
          m === 'then'
            ? undefined
            : (...a: never[]) => {
                record[String(m)]?.(...a);
                return gfx;
              },
      },
    );
    h = createSceneHarness(FossilLayersGame, { init: mk() });
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) =>
        k === 'data-high-contrast' && highContrast ? 'true' : null,
    };
    (h.scene as unknown as { add: Record<string, unknown> }).add.graphics = () => gfx;
    h.create();
  }
  function dig(): void {
    solve();
    (h!.scene as unknown as { dig: { k: number } }).dig.k = 1;
    runTimers();
  }
  const painted = (): { top: number; layerH: number } =>
    (h!.scene as unknown as { painted: { top: number; layerH: number } }).painted;
  /** Each layer's span, bottom layer first. */
  const layerSpans = (): { top: number; bottom: number }[] => {
    const { top, layerH } = painted();
    return Array.from({ length: FULL_FOSSIL_COUNT }, (_, slot) => {
      const at = top + (FULL_FOSSIL_COUNT - 1 - slot) * layerH;
      return { top: at, bottom: at + layerH - 4 };
    });
  };
  const reaching = (left: number, right: number, top: number, bottom: number): Mark[] =>
    marks.filter((m) => m.left < left || m.right > right || m.top < top || m.bottom > bottom);
  function expectInside(): void {
    const { top, layerH } = painted();
    expect(box.width).toBe(526);
    expect(box.height).toBe(Math.ceil(FULL_FOSSIL_COUNT * layerH) + 6);
    expect(marks.length).toBeGreaterThan(0);
    expect(reaching(box.x, box.x + box.width, box.y, box.y + box.height)).toEqual([]);
    // Nothing of the stack leaves its own span, beyond the outline's half width.
    expect(reaching(378.5, 901.5, top - 1.5, top + FULL_FOSSIL_COUNT * layerH - 4 + 1.5)).toEqual(
      [],
    );
  }

  it.each([false, true])(
    'keeps every outline and mark inside the baked picture (high contrast %s)',
    (hc) => {
      highContrast = hc;
      begin();
      expectInside();
      dig();
      expectInside();
    },
  );

  it('repaints when another fossil lies in an open layer', () => {
    begin();
    dig();
    const bones = (): string =>
      JSON.stringify(marks.filter((m) => m.colour === PIT_TONES.bone));
    const scene = h!.scene as unknown as { stack: string[]; draw(): void };
    const before = bones();
    [scene.stack[0], scene.stack[1]] = [scene.stack[1]!, scene.stack[0]!];
    scene.draw();
    expect(bones()).not.toBe(before);
  });

  it('keeps the rock within its sides however its flakes and cracks are scattered', () => {
    let worst: Mark[] = [];
    for (let shift = 0; shift < 60 && worst.length === 0; shift++) {
      rng.shift = shift * 101;
      begin();
      worst = reaching(380, 900, -Infinity, Infinity);
      h!.restore();
      h = undefined;
    }
    expect(worst).toEqual([]);
  });

  it.each([false, true])(
    'draws each fossil on the floor of its own dug-out (high contrast %s)',
    (hc) => {
      highContrast = hc;
      const bone = hc ? PLAIN_PIT_TONES.bone : PIT_TONES.bone;
      begin();
      const bones = (): Mark[] => marks.filter((m) => m.colour === bone);
      expect(bones()).toHaveLength(0);
      dig();
      const found = layerSpans().map((span) =>
        bones().filter((m) => m.top >= span.top && m.bottom <= span.bottom),
      );
      expect(found.flat()).toHaveLength(bones().length);
      for (const own of found) {
        expect(own.length).toBeGreaterThan(0);
        for (const m of own) {
          expect(m.left).toBeGreaterThan(640 - 40);
          expect(m.right).toBeLessThan(640 + 40);
        }
      }
      const shapes = found.map((own) =>
        own.map((m) => `${(m.right - m.left).toFixed(2)}x${(m.bottom - m.top).toFixed(2)}`).join(),
      );
      expect(new Set(shapes).size).toBe(FULL_FOSSIL_COUNT);
    },
  );
});
