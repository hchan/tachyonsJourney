import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../../story/types';
import type { FakeNode } from '../testing/sceneHarness';

vi.mock('../winSparkle', () => ({ winSparkle: vi.fn() }));
vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());

const { createSceneHarness, FakeEmitter } = await import('../testing/sceneHarness');
const { winSparkle } = await import('../winSparkle');
const { FossilLayersGame } = await import('./FossilLayersGame');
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

describe('FossilLayersGame', () => {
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
