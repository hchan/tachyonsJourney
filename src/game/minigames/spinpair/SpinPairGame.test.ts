import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../../story/types';
import type { FakeEmitter, FakeNode } from '../testing/sceneHarness';

vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());

vi.mock('../winSparkle', () => ({ winSparkle: vi.fn() }));
const { winSparkle } = await import('../winSparkle');
const { createSceneHarness } = await import('../testing/sceneHarness');
const { HIT_CSS } = await import('../../../core/uiScale');
const { SpinPairGame, ruleLine } = await import('./SpinPairGame');
const { linkedSpin, roundRule, ROUND_LENGTHS, highlightsPerSecond } =
  await import('../../../core/spinPair');
type Spin = 'up' | 'down' | 'left' | 'right';

const spec: MiniGameSpec = {
  id: 'ch01.spin',
  family: 'spin-pair',
  mission: 'Match the spin',
  howToPlay: 'Give the linked spin',
  hint: 'Watch again',
  tip: { id: 'tip', title: 'Entangled pairs', body: 'Linked spins.', tag: 'best-idea' },
};
const mk = (over: Partial<MiniGameInit> = {}, s: MiniGameSpec = spec): MiniGameInit =>
  ({
    chapterId: 'ch01-she-said-yes',
    spec: s,
    difficulty: 'normal',
    reducedMotion: false,
    seed: 3,
    ...over,
  }) as MiniGameInit;

let h: ReturnType<typeof createSceneHarness<InstanceType<typeof SpinPairGame>>> | undefined;
afterEach(() => {
  vi.mocked(winSparkle).mockClear();
  h?.restore();
  h = undefined;
});

type Priv = {
  state: {
    round: number;
    sequence: Spin[];
    rule: 'copy' | 'mirror';
    phase: string;
    replayUsed: boolean;
  };
  input: { keyboard: FakeEmitter };
};
const priv = (): Priv => h?.scene as unknown as Priv;

/** Fires every pending recorded timer in creation order, until playback reaches input. */
let fired = 0;
function play(hh: NonNullable<typeof h>): void {
  while (fired < hh.timers.length) {
    const t = hh.timers[fired++]!;
    if (t.removed) continue;
    const cfg = t.config as unknown[];
    (cfg[1] as () => void)();
    if (priv().state.phase === 'input') return;
  }
}
function start(init: MiniGameInit = mk()): NonNullable<typeof h> {
  fired = 0;
  h = createSceneHarness(SpinPairGame, { init });
  h.create();
  play(h);
  return h;
}
const wantAt = (i: number): Spin => linkedSpin(priv().state.sequence[i]!, priv().state.rule);
function key(dir: Spin): void {
  priv().input.keyboard.emit(`keydown-${dir.toUpperCase()}`);
}
function answerRound(): void {
  const n = priv().state.sequence.length;
  for (let i = 0; i < n; i++) key(wantAt(i));
}
function button(label: string): FakeNode | undefined {
  return h?.panelButton(label);
}
function allButtons(): FakeNode[] {
  const out: FakeNode[] = [];
  const walk = (n: FakeNode): void => {
    if (n.tag === 'button') out.push(n);
    n.children.forEach(walk);
  };
  const body = (globalThis as unknown as { document: { body: FakeNode } }).document.body;
  walk(body);
  return out;
}

describe('SpinPairGame', () => {
  it('shows the howToPlay line as visible text', () => {
    start();
    expect(h!.screenText()).toContain('Give the linked spin');
  });

  it('a held arrow (auto-repeat) counts as one answer', () => {
    start();
    const d = wantAt(0);
    const kb = priv().input.keyboard;
    kb.emit(`keydown-${d.toUpperCase()}`, { repeat: false });
    kb.emit(`keydown-${d.toUpperCase()}`, { repeat: true });
    kb.emit(`keydown-${d.toUpperCase()}`, { repeat: true });
    expect((h!.scene as unknown as { state: { progress: number } }).state.progress).toBe(1);
    expect(h!.cues.filter((c) => /fail|wrong/i.test(String(c)))).toHaveLength(0);
    expect(priv().state.replayUsed).toBe(false);
  });

  it('each Spin button names its arrow key in aria-keyshortcuts', () => {
    start();
    const got = Object.fromEntries(
      allButtons()
        .filter((b) => b.attrs['aria-label']?.startsWith('Spin '))
        .map((b) => [b.attrs['aria-label'], b.attrs['aria-keyshortcuts']]),
    );
    expect(got).toEqual({
      'Spin up': 'ArrowUp',
      'Spin down': 'ArrowDown',
      'Spin left': 'ArrowLeft',
      'Spin right': 'ArrowRight',
    });
  });

  it('a wrong move gives one free replay, then the kind panel', () => {
    start();
    const wrong = (['up', 'down', 'left', 'right'] as Spin[]).find(
      (d) => d !== linkedSpin(priv().state.sequence[0]!, 'copy'),
    )!;
    key(wrong);
    expect(priv().state.phase).toBe('playing');
    expect(priv().state.replayUsed).toBe(true);
    expect(button('Try again')).toBeUndefined();
    play(h!);
    key(wrong);
    expect(button('Try again')?.hidden).toBe(false);
    expect(h!.results).toHaveLength(0);
  });

  it('keyboard and the four labelled buttons give the same answers', () => {
    start();
    const buttons = allButtons().filter((b) => b.attrs['aria-label']?.startsWith('Spin '));
    expect(buttons.map((b) => b.attrs['aria-label'])).toEqual([
      'Spin up',
      'Spin down',
      'Spin left',
      'Spin right',
    ]);
    expect(buttons.every((b) => (b.style['cssText'] ?? '').includes('min-height:max(44px'))).toBe(
      true,
    );
    const first = linkedSpin(priv().state.sequence[0]!, 'copy');
    h!.click(buttons.find((b) => b.attrs['aria-label'] === `Spin ${first}`));
    const afterButton = (h!.scene as unknown as { state: { progress: number } }).state.progress;
    expect(afterButton).toBe(1);
    key(linkedSpin(priv().state.sequence[1]!, 'copy'));
    expect((h!.scene as unknown as { state: { progress: number } }).state.progress).toBe(2);
  });

  it('uses no tween with reduced motion, and a tween without', () => {
    for (const [reducedMotion, expected] of [
      [true, 0],
      [false, 1],
    ] as const) {
      start(mk({ reducedMotion }));
      // fire every playback timer, so each move is shown
      while (fired < h!.timers.length)
        ((h!.timers[fired++]!.config as unknown[])[1] as () => void)();
      if (reducedMotion) expect(h!.tweens).toHaveLength(expected);
      else expect(h!.tweens.length).toBeGreaterThanOrEqual(expected);
      h!.shutdown();
      h!.restore();
    }
  });

  it('shows the spec tip once per attempt, through the shared panel only', () => {
    const tipCount = (): number =>
      (globalThis as unknown as { document: { body: FakeNode } }).document.body
        .all()
        .filter((n) => n.textContent === 'Entangled pairs').length;
    start();
    answerRound();
    // a finished round shows no tip of its own and needs no Got it button
    expect(button('Got it')).toBeUndefined();
    expect(tipCount()).toBe(0);
    play(h!);
    expect(priv().state.round).toBe(2);
    const wrong = (['up', 'down', 'left', 'right'] as Spin[]).find((d) => d !== wantAt(0))!;
    key(wrong);
    play(h!);
    key(wrong);
    expect(button('Try again')?.hidden).toBe(false);
    // the shared panel carries the tip, exactly once
    expect(tipCount()).toBe(1);
  });

  it('three rounds call win() once, with no fails', () => {
    start();
    for (let r = 1; r <= 3; r++) {
      answerRound();
      if (r < 3) play(h!);
      if (r < 3) play(h!);
    }
    expect(h!.results).toHaveLength(1);
    expect(h!.results[0]).toMatchObject({ outcome: 'won', failedAttempts: 0 });
  });

  it.each([false, true])('sparkles once on win (reduced motion %s)', (reduced) => {
    start(mk({ reducedMotion: reduced }));
    for (let r = 1; r <= 3; r++) {
      answerRound();
      if (r < 3) {
        play(h!);
        play(h!);
      }
    }
    expect(h!.results).toHaveLength(1);
    expect(winSparkle).toHaveBeenCalledTimes(1);
    expect(vi.mocked(winSparkle).mock.calls[0]?.[3]).toBe(reduced);
  });

  it('Try it easier uses the gentle round lengths and slower playback', () => {
    start();
    const wrong = (d: Spin): Spin => (d === 'up' ? 'down' : 'up');
    key(wrong(linkedSpin(priv().state.sequence[0]!, 'copy')));
    play(h!);
    key(wrong(linkedSpin(priv().state.sequence[0]!, 'copy')));
    h!.click(button('Try it easier'));
    expect(priv().state.sequence).toHaveLength(ROUND_LENGTHS.gentle[0]!);
    expect(highlightsPerSecond('gentle')).toBeLessThanOrEqual(3);
  });

  it('Try it easier from round 2 rebuilds round 2 at the gentle level, and Try again keeps it', () => {
    start();
    const wrongFor = (): Spin =>
      (['up', 'down', 'left', 'right'] as Spin[]).find((d) => d !== wantAt(0))!;
    answerRound();
    play(h!);
    play(h!);
    expect(priv().state.round).toBe(2);
    key(wrongFor());
    play(h!);
    key(wrongFor());
    h!.click(button('Try it easier'));
    expect(priv().state.round).toBe(2);
    expect(priv().state.rule).toBe(roundRule(2));
    expect(priv().state.sequence).toHaveLength(ROUND_LENGTHS.gentle[1]!);
    play(h!);
    const seq = [...priv().state.sequence];
    key(wrongFor());
    play(h!);
    key(wrongFor());
    h!.click(button('Try again'));
    expect(priv().state.round).toBe(2);
    expect(priv().state.sequence).toEqual(seq);
  });

  it('mirror wording says "found", never "you answer her"', () => {
    expect(roundRule(2)).toBe('mirror');
    expect(ruleLine(2)).toContain('yours is found down');
    expect(ruleLine(1) + ruleLine(2)).not.toMatch(/you answer her/i);
  });

  it('leaves no DOM, listeners or live timers after shutdown', () => {
    start();
    h!.shutdown();
    expect(h!.liveDomNodes()).toBe(0);
    expect(h!.sceneListeners()).toBe(0);
    expect(priv().input.keyboard.listenerCount()).toBe(0);
    expect(h!.timers.every((t) => t.removed)).toBe(true);
  });

  it('a restarted scene does not accumulate listeners or DOM', () => {
    fired = 0;
    h = createSceneHarness(SpinPairGame, { init: mk() });
    const scene = h.scene as unknown as { init(d: unknown): void; create(): void };
    const data = { init: mk(), onFinish: () => {} };
    h.create();
    play(h);
    answerRound();
    expect(button('Got it')).toBeUndefined();
    h.shutdown();
    const counts: number[][] = [];
    for (let run = 0; run < 2; run++) {
      scene.init(data);
      scene.create();
      play(h);
      answerRound();
      expect(button('Got it')).toBeUndefined();
      counts.push([priv().input.keyboard.listenerCount(), h.sceneListeners(), h.liveDomNodes()]);
      h.shutdown();
    }
    expect(counts[0]![0]).toBeLessThanOrEqual(4);
    expect(counts[1]).toEqual(counts[0]);
  });

  it('keys after a miss change nothing while the retry panel is open', () => {
    start();
    const wrong = (['up', 'down', 'left', 'right'] as Spin[]).find((d) => d !== wantAt(0))!;
    key(wrong);
    play(h!);
    key(wrong);
    expect(button('Try again')?.hidden).toBe(false);
    const before = JSON.stringify(priv().state);
    for (const d of ['up', 'down', 'left', 'right'] as Spin[]) key(d);
    expect(JSON.stringify(priv().state)).toBe(before);
    expect(h!.results).toHaveLength(0);
    h!.click(button('Try again'));
    play(h!);
    key(wantAt(0));
    expect((priv().state as unknown as { progress: number }).progress).toBe(1);
  });

  it('keeps the replay message, drops fired timers and focuses a spin button when input starts', () => {
    start();
    const wrong = (['up', 'down', 'left', 'right'] as Spin[]).find((d) => d !== wantAt(0))!;
    key(wrong);
    const status = (): string =>
      (h!.scene as unknown as { status: { textContent: string } }).status.textContent;
    expect(status()).toMatch(/^Not quite/);
    play(h!);
    expect((h!.scene as unknown as { pending: unknown[] }).pending).toHaveLength(0);
    const doc = (globalThis as unknown as { document: { activeElement?: FakeNode } }).document;
    expect(doc.activeElement?.attrs['aria-label']).toBe('Spin up');
  });
});

interface Picture {
  key: string;
  x: number;
  y: number;
  scale: number;
  angle: number;
  visible: boolean;
}

/** Records the pictures the game shows and how each was last placed. Call it before create(). */
function pictures(hh: NonNullable<typeof h>) {
  const all: Picture[] = [];
  (hh.scene as unknown as { add: { image: unknown } }).add.image = (
    _x: number,
    _y: number,
    key: string,
  ) => {
    const one: Picture = { key, x: 0, y: 0, scale: 1, angle: 0, visible: true };
    all.push(one);
    const set = (change: Partial<Picture>) => {
      Object.assign(one, change);
      return node;
    };
    const node = {
      setPosition: (x: number, y: number) => set({ x, y }),
      setScale: (scale: number) => set({ scale }),
      setAngle: (angle: number) => set({ angle }),
      setVisible: (visible: boolean) => set({ visible }),
      setDisplayOrigin: () => node,
      destroy: () => {
        const at = all.indexOf(one);
        if (at !== -1) all.splice(at, 1);
      },
    };
    return node;
  };
  const named = (name: string): Picture[] => all.filter((p) => p.key === `still::${name}`);
  return {
    all,
    her: (): Picture => named('spin-her')[0]!,
    you: (): Picture => named('spin-you')[0]!,
    herArrows: (): Picture => named('spin-arrows')[0]!,
    yourArrows: (): Picture => named('spin-arrows')[1]!,
  };
}

describe('SpinPairGame Girl Tachyon and Tachyon', () => {
  const press: Record<Spin, string> = {
    up: 'keydown-UP',
    down: 'keydown-DOWN',
    left: 'keydown-LEFT',
    right: 'keydown-RIGHT',
  };
  const turns: Record<Spin, number> = { up: 0, right: 90, down: 180, left: -90 };

  function game(over: Partial<MiniGameInit> = {}) {
    fired = 0;
    h = createSceneHarness(SpinPairGame, { init: mk(over) });
    const pics = pictures(h);
    h.create();
    const scene = h.scene as unknown as { lit: Spin | null; draw(): void };
    const light = (dir: Spin | null): void => {
      scene.lit = dir;
      scene.draw();
    };
    return { pics, light };
  }

  it('draws her in the ring and Tachyon beside it, both upright and bare at rest', () => {
    const { pics, light } = game();
    light(null);
    expect([pics.her().x, pics.her().y, pics.her().angle]).toEqual([640, 230, 0]);
    expect(pics.you().x).toBeGreaterThan(640 + 110);
    expect(pics.you().angle).toBe(0);
    expect(pics.herArrows().visible).toBe(false);
    expect(pics.yourArrows().visible).toBe(false);
  });

  it.each(['up', 'down', 'left', 'right'] as Spin[])(
    'shows her %s spin by turned arrows, a lean and a tilt, not by colour',
    (dir) => {
      const { pics, light } = game({ reducedMotion: true });
      light(dir);
      expect(pics.herArrows().visible).toBe(true);
      expect(pics.herArrows().angle).toBe(turns[dir]);
      const dx = pics.her().x - 640;
      const dy = pics.her().y - 230;
      expect([Math.sign(dx), Math.sign(dy)]).toEqual(
        { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir],
      );
      expect(Math.sign(pics.her().angle)).toBe(Math.sign(dx));
      light(null);
      expect([pics.her().x, pics.her().y, pics.her().angle]).toEqual([640, 230, 0]);
      expect(pics.herArrows().visible).toBe(false);
    },
  );

  it('gives Tachyon the spin of a right answer until her next turn', () => {
    const { pics } = game();
    play(h!);
    const first = priv().state.sequence[0]!;
    const answer = linkedSpin(first, priv().state.rule);
    priv().input.keyboard.emit(press[answer]);
    expect(pics.yourArrows().visible).toBe(true);
    expect(pics.yourArrows().angle).toBe(turns[answer]);
    const rest = priv().state.sequence.slice(1);
    for (const spin of rest) priv().input.keyboard.emit(press[linkedSpin(spin, priv().state.rule)]);
    // The round is won: her next turn starts, and Tachyon waits bare.
    play(h!);
    expect(pics.yourArrows().visible).toBe(false);
    expect(pics.you().angle).toBe(0);
  });

  it('leaves none of the pictures behind after a restart', () => {
    const { pics } = game();
    for (let round = 0; round < 2; round += 1) {
      expect(pics.all).toHaveLength(4);
      h!.shutdown();
      expect(pics.all).toHaveLength(0);
      expect(h!.sceneListeners()).toBe(0);
      h!.create();
    }
  });
});

describe('SpinPairGame high contrast', () => {
  type Call = { m: string; a: unknown[] };
  function frame(hc: boolean): Call[] {
    const calls: Call[] = [];
    fired = 0;
    h = createSceneHarness(SpinPairGame, { init: mk() });
    // The harness's fake document has no <html>; give it one carrying the flag.
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    h.create();
    const proxy: unknown = new Proxy(() => proxy, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: unknown[]) => {
              calls.push({ m: String(m), a });
              return proxy;
            },
    });
    const s = h.scene as unknown as { gfx: unknown; lit: string | null; draw: () => void };
    s.gfx = proxy;
    s.lit = 'up';
    s.draw();
    return calls;
  }

  it('draws the ring and the lit dot in opaque white, at least 3 px wide', () => {
    const styles = frame(true)
      .filter((c) => c.m === 'lineStyle')
      .map((c) => c.a as number[]);
    expect(styles.length).toBeGreaterThanOrEqual(2);
    for (const [w, colour, alpha] of styles) {
      expect(w).toBeGreaterThanOrEqual(3);
      expect(colour).toBe(0xffffff);
      expect(alpha).toBe(1);
    }
  });

  it('keeps the grey ring and no extra stroke without the attribute', () => {
    const styles = frame(false)
      .filter((c) => c.m === 'lineStyle')
      .map((c) => c.a);
    expect(styles).toEqual([[4, 0x8a8aa8, 1]]);
  });

  it('shows spec.intro above the howToPlay line, and no intro node when the spec has none', () => {
    const all = (): FakeNode[] =>
      (globalThis as unknown as { document: { body: FakeNode } }).document.body.all();
    start(mk({}, { ...spec, intro: 'Data intro here' }));
    const intro = all().find((n) => n.attrs['data-spin-intro'] !== undefined);
    expect(intro?.textContent).toBe('Data intro here');
    const order = all();
    const how = order.find((n) => n.attrs['data-spin-how'] !== undefined);
    expect(how).toBeDefined();
    expect(order.indexOf(intro!)).toBeLessThan(order.indexOf(how!));
    h?.restore();
    h = undefined;
    start();
    expect(all().some((n) => n.attrs['data-spin-intro'] !== undefined)).toBe(false);
  });
});

describe('SpinPairGame at the largest text size', () => {
  const find = (attr: string): FakeNode | undefined =>
    (globalThis as unknown as { document: { body: FakeNode } }).document.body
      .all()
      .find((n) => n.attrs[attr] !== undefined);
  const css = (n: FakeNode | undefined): string => n?.style['cssText'] ?? '';
  const withIntro = (): MiniGameInit => mk({}, { ...spec, intro: 'Data intro here' });
  const textLines = ['intro', 'how', 'rule', 'move', 'status'].map((x) => `data-spin-${x}`);

  it('stops below the mission line, and only the text scrolls so the buttons stay put', () => {
    start(withIntro());
    expect(css(find('data-spin-ui'))).toContain(
      'max-height:calc(100% - 12px - calc(6rem * var(--ui-scale,1)))',
    );
    const text = find('data-spin-text');
    expect(css(text)).toContain('overflow-y:auto');
    expect(css(text)).toContain('min-height:0');
    expect(css(text)).toContain('pointer-events:auto');
    const inside = text?.all() ?? [];
    for (const attr of textLines) expect(inside, attr).toContain(find(attr));
    expect(inside.filter((n) => n.tag === 'button')).toHaveLength(0);
    const pad = find('data-spin-ui')?.children.at(-1);
    expect(pad?.children.filter((n) => n.tag === 'button')).toHaveLength(4);
    expect(css(pad)).toContain('flex:none');
  });

  it('lets the lines widen with the text size, and caps the arrow glyph', () => {
    start(withIntro());
    for (const attr of ['data-spin-how', 'data-spin-rule', 'data-spin-move', 'data-spin-status'])
      expect(css(find(attr)), attr).toContain('max-width:max(720px,45rem)');
    expect(find('data-spin-intro')?.style['maxWidth']).toBe('max(720px,45rem)');
    expect(css(find('data-spin-glyph'))).toContain(
      'font-size:min(calc(3rem * var(--ui-scale,1)), calc(48px * var(--ui-scale,1)))',
    );
  });

  it('scrolls the newest line into view when the text does not all fit', () => {
    fired = 0;
    h = createSceneHarness(SpinPairGame, { init: mk() });
    h.create();
    const text = find('data-spin-text') as unknown as { scrollTop: number };
    const at = (attr: string, top: number): void => {
      (find(attr) as unknown as { offsetTop: number }).offsetTop = top;
    };
    at('data-spin-rule', 100);
    at('data-spin-move', 200);
    at('data-spin-status', 300);
    const nextTimer = (): void => ((h!.timers[fired++]!.config as unknown[])[1] as () => void)();
    nextTimer(); // her first move
    expect(text.scrollTop).toBe(200);
    play(h);
    expect(text.scrollTop).toBe(300); // "your turn"
    key((['up', 'down', 'left', 'right'] as Spin[]).find((d) => d !== wantAt(0))!);
    expect(text.scrollTop).toBe(300); // the free replay keeps "not quite" in view
  });

  it('a new round shows its rule line first', () => {
    start();
    const text = find('data-spin-text') as unknown as { scrollTop: number };
    (find('data-spin-rule') as unknown as { offsetTop: number }).offsetTop = 100;
    (find('data-spin-status') as unknown as { offsetTop: number }).offsetTop = 300;
    answerRound();
    expect(text.scrollTop).toBe(300);
    ((h!.timers[fired++]!.config as unknown[])[1] as () => void)(); // the pause ends
    expect(priv().state.round).toBe(2);
    expect(text.scrollTop).toBe(100);
  });
});

describe('SpinPairGame ring clear of the words', () => {
  type Circle = [number, number, number];
  let pics: ReturnType<typeof pictures>;
  let resized: () => void = () => {};
  let disconnected = 0;
  let frames = new Map<number, () => void>();
  let size = 'normal';

  afterEach(() => vi.unstubAllGlobals());

  /** Opens the game at a text size, with observers and animation frames under the test's control. */
  function open(textSize: string): void {
    disconnected = 0;
    frames = new Map();
    size = textSize;
    let next = 0;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(fn: () => void) {
          resized = fn;
        }
        observe(): void {}
        disconnect(): void {
          disconnected += 1;
        }
      },
    );
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
      frames.set(++next, fn);
      return next;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
    fired = 0;
    h = createSceneHarness(SpinPairGame, { init: mk() });
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-text-size' ? size : null),
    };
    pics = pictures(h);
    h.create();
  }
  const runFrames = (): void => {
    const due = [...frames.values()];
    frames.clear();
    for (const fn of due) fn();
  };
  const ui = (): FakeNode =>
    (globalThis as unknown as { document: { body: FakeNode } }).document.body
      .all()
      .find((n) => n.attrs['data-spin-ui'] !== undefined)!;
  /** Where the words and buttons start, in game px (the overlay is 1280 game px wide). */
  const wordsStart = (): number => (parseFloat(ui().style['left'] ?? '0') / 100) * 1280;
  /** The circles drawn with this dot lit: the ring first, the lit dot last. */
  function circles(lit: Spin): Circle[] {
    const calls: Circle[] = [];
    const proxy: unknown = new Proxy(() => proxy, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: number[]) => {
              if (m === 'fillCircle' || m === 'strokeCircle') calls.push(a as Circle);
              return proxy;
            },
    });
    const s = h!.scene as unknown as { gfx: unknown; lit: Spin; draw: () => void };
    s.gfx = proxy;
    s.lit = lit;
    s.draw();
    return calls;
  }
  const ringX = (): number => circles('up')[0]![0];

  it.each(['large', 'huge', 'max'])(
    'draws the ring and each lit dot beside the words at %s text',
    (t) => {
      open(t);
      for (const dir of ['up', 'down', 'left', 'right'] as Spin[]) {
        const drawn = circles(dir);
        // Tachyon and his arrows, and her face, as circles round them.
        const spinners: Circle[] = [pics.her(), pics.you()].map((p) => [p.x, p.y, 44 * p.scale]);
        for (const [x, y, r] of [...drawn, ...spinners]) {
          expect(x - r, dir).toBeGreaterThanOrEqual(0);
          expect(x + r, dir).toBeLessThanOrEqual(wordsStart());
          // Below the mission line and above the buttons.
          expect(y - r, dir).toBeGreaterThan(150);
          expect(y + r, dir).toBeLessThan(600);
        }
        // The lit dot stays much the biggest dot, so it is still easy to see.
        const lit = drawn[drawn.length - 1]![2];
        for (const [, , r] of drawn.slice(1, -1)) expect(lit).toBeGreaterThan(3 * r);
        expect(lit).toBeGreaterThanOrEqual(20);
      }
    },
  );

  it('keeps the ring centred and full size, and the words across the stage, at normal text', () => {
    open('normal');
    const drawn = circles('down');
    expect([drawn[0], drawn[drawn.length - 1]].map((c) => c!.slice(0, 2))).toEqual([
      [640, 230],
      [640, 340],
    ]);
    expect(circles('down')[0]![2]).toBe(110);
    expect(wordsStart()).toBe(0);
  });

  it('keeps each lit dot between the mission line and the words at normal text', () => {
    open('normal');
    // The middle of the pulse, where the lit dot is biggest.
    (h!.scene as unknown as { pulse: { k: number } }).pulse.k = 0.5;
    // Game px, measured in a browser at 1280x720, 1024x768 and 960x540: the mission line ends
    // by 70, and the words (bottom anchored) start no higher than 412.
    for (const dir of ['up', 'down', 'left', 'right'] as Spin[])
      for (const [, y, r] of circles(dir)) {
        expect(y - r, dir).toBeGreaterThan(70);
        expect(y + r, dir).toBeLessThan(412);
      }
  });

  /**
   * Gives the fake elements a layout: the overlay's height, and where the words start in CSS px,
   * spread across the stage and (never higher) in the narrower column beside the ring.
   */
  function layOut(height: number, across: number, column = across): void {
    Object.defineProperty(ui().parent!, 'clientHeight', { configurable: true, value: height });
    Object.defineProperty(ui(), 'offsetTop', {
      configurable: true,
      get: () => (ui().style['left'] === '0' ? across : column),
    });
  }
  const refit = (): void => {
    resized();
    runFrames();
  };

  // Measured in a browser at normal text: in a 640x360 window the words start 138px down.
  it('moves the ring beside the words where a small window brings them up to it', () => {
    open('normal');
    layOut(360, 138);
    refit();
    expect(ringX()).toBe(120);
    for (const dir of ['up', 'down', 'left', 'right'] as Spin[])
      for (const [x, , r] of circles(dir)) expect(x + r, dir).toBeLessThanOrEqual(wordsStart());
  });

  it('goes back to the middle when the window grows again', () => {
    open('normal');
    layOut(360, 138);
    refit();
    layOut(720, 412);
    (h!.scene as unknown as { game: { scale: FakeEmitter } }).game.scale.emit('resize');
    runFrames();
    expect(ringX()).toBe(640);
    expect(wordsStart()).toBe(0);
  });

  it('judges by the words spread across the stage, so it does not swap back and forth', () => {
    open('normal');
    // In the column the words would start low enough for a middle ring; across the stage, not.
    layOut(360, 138, 200);
    for (let i = 0; i < 3; i++) {
      refit();
      expect(ringX()).toBe(120);
      expect(wordsStart()).toBeGreaterThan(200);
    }
  });

  it('leaves room for the move line before her first move, so the ring stays put', () => {
    open('normal');
    const scene = h!.scene as unknown as {
      status: { offsetHeight: number };
      moveLine: { textContent: string };
    };
    scene.status.offsetHeight = 28;
    // Just under the ring as it stands, but not once a line is added above the buttons.
    layOut(720, 380);
    refit();
    expect(ringX()).toBe(120);
    scene.moveLine.textContent = 'Move 1 of 4: UP';
    layOut(720, 352);
    refit();
    expect(ringX()).toBe(120);
  });

  // Measured in a browser at normal text, in an 800x450 window: the words start 251px down with
  // no move line and 228px with one, so the line takes its height (17) and the gap under it (6).
  it('does not jump aside when her first move fills the move line', () => {
    open('normal');
    const scene = h!.scene as unknown as {
      status: { offsetHeight: number };
      moveLine: { textContent: string };
    };
    scene.status.offsetHeight = 17;
    layOut(450, 251);
    refit();
    expect(ringX()).toBe(120);
    scene.moveLine.textContent = 'Move 1 of 4: UP';
    layOut(450, 228);
    refit();
    expect(ringX()).toBe(120);
  });

  /** Gives the shared Hint button a box in CSS px; hidden, it measures as nothing. */
  function placeHint(left: number, top: number, width: number, height: number): FakeNode {
    const hint = ui().parent!.children.find((n) => n.attrs['data-hint-button'] !== undefined)!;
    const box = { offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height };
    for (const [key, value] of Object.entries(box))
      Object.defineProperty(hint, key, {
        configurable: true,
        get: () => (hint.hidden ? 0 : value),
      });
    return hint;
  }
  /** The lit "up" dot's top edge in CSS px, in an overlay of this height. */
  const dotTop = (height: number): number => {
    const [, y, r] = circles('up').at(-1)!;
    return ((y - r) * height) / 720;
  };

  // Measured in a browser: at 480x270 with the largest text, Hint is 16,16 to 103,82.
  it('sets the side ring low enough for its lit up dot to clear the Hint button', () => {
    open('max');
    layOut(270, 0);
    placeHint(16, 16, 87, 66);
    // The middle of the pulse, where the lit dot is biggest.
    (h!.scene as unknown as { pulse: { k: number } }).pulse.k = 0.5;
    refit();
    expect(dotTop(270)).toBeGreaterThan(82);
    // Tachyon moves down with her, and both stay on the stage.
    const ringY = circles('up')[0]![1];
    expect(pics.you().y - ringY).toBeCloseTo(508 - 320);
    expect(pics.you().y + 44 * pics.you().scale).toBeLessThan(720);
  });

  it('keeps the ring there while Hint is hidden, and leaves it hidden', () => {
    open('max');
    layOut(270, 0);
    const hint = placeHint(16, 16, 87, 66);
    refit();
    const low = circles('up')[0]![1];
    expect(low).toBeGreaterThan(320);
    hint.hidden = true; // a miss panel, or the win
    refit();
    expect(circles('up')[0]![1]).toBe(low);
    expect(hint.hidden).toBe(true);
  });

  // Measured in a browser: at 1280x720 with the largest text, Hint is at the top right.
  it('leaves the side ring where it was where Hint is out of its way', () => {
    open('max');
    layOut(270, 0);
    placeHint(16, 16, 87, 66);
    refit();
    layOut(720, 0);
    placeHint(1164, 104, 100, 88);
    refit();
    expect(circles('up')[0]!.slice(0, 2)).toEqual([120, 320]);
    expect(pics.you().y).toBe(508);
  });

  it('keeps the place the text is scrolled to while it measures', () => {
    open('normal');
    const text = ui()
      .all()
      .find((n) => n.attrs['data-spin-text'] !== undefined) as unknown as {
      scrollTop: number;
    };
    layOut(270, 72);
    // As a browser does, spreading the words out leaves less to scroll and drops the place.
    Object.defineProperty(ui(), 'offsetTop', {
      configurable: true,
      get: () => {
        text.scrollTop = 0;
        return 72;
      },
    });
    text.scrollTop = 55;
    refit();
    expect(text.scrollTop).toBe(55);
  });

  it('follows a text size change, from the observer and from the scale resize', () => {
    open('normal');
    const scale = (h!.scene as unknown as { game: { scale: FakeEmitter } }).game.scale;
    size = 'max';
    resized();
    runFrames();
    expect(ringX()).toBeLessThan(200);
    expect(wordsStart()).toBeGreaterThan(200);
    size = 'normal';
    scale.emit('resize');
    runFrames();
    expect(ringX()).toBe(640);
    expect(wordsStart()).toBe(0);
  });

  it.each([
    ['normal', 640, 230],
    ['huge', 120, 320],
    ['max', 120, 320],
  ])('puts the win sparkle on the ring at %s text', (textSize, x, y) => {
    open(textSize);
    play(h!);
    for (let r = 1; r <= 3; r++) {
      answerRound();
      if (r < 3) {
        play(h!);
        play(h!);
      }
    }
    expect(vi.mocked(winSparkle).mock.calls[0]?.slice(1, 3)).toEqual([x, y]);
  });

  /**
   * Lays the buttons out as a browser does in a window `width` px wide (16:9): in the column beside
   * the ring, centred, 66 px wide at the largest text, with the Privacy link over the bottom right.
   * Measured in Chrome at 480x270, where the link is 389,218 to 472,262.
   */
  function layButtons(width: number, inset = 90.6, buttonWidth = 66) {
    const height = (width * 9) / 16;
    const link = { left: width - inset, right: width - 8, top: height - 52, bottom: height - 8 };
    Object.assign(document, {
      getElementById: (id: string) =>
        id === 'privacy-link' ? { getBoundingClientRect: () => link } : null,
    });
    const buttons = ui()
      .all()
      .filter((n) => n.tag === 'button');
    const pad = buttons[0]!.parentElement!;
    const column = (width * 240) / 1280;
    pad.getBoundingClientRect = () => ({ left: column, top: 0, width, height: 74, right: width });
    const margin = (b: FakeNode): number => parseFloat(b.style['margin']?.split(' ').at(-1) ?? '4');
    // Narrower padding lets a button shrink to its least width.
    const wide = (b: FakeNode): number =>
      b.style['padding'] === '10px 4px' ? parseFloat(b.style['minWidth']!) : buttonWidth;
    const need = (): number => buttons.reduce((n, b) => n + wide(b) + 2 * margin(b), 0);
    const room = (): number => width - column - parseFloat(pad.style['paddingRight'] || '0');
    const rows = (): number => (need() > room() ? 2 : 1);
    buttons.forEach((b, i) => {
      Object.defineProperty(b, 'offsetTop', {
        configurable: true,
        get: () => (rows() === 2 && i === 3 ? 74 : 0),
      });
      b.getBoundingClientRect = () => {
        const before = i * (wide(b) + 2 * margin(b));
        const left = column + (room() - need()) / 2 + before + margin(b);
        const box = { left, top: height - 82, width: wide(b), height: 66 };
        return { ...box, right: left + wide(b), bottom: height - 16 };
      };
    });
    /** The gap from the last button to the link, in px. */
    const gap = (): number => {
      const last = buttons[3]!.getBoundingClientRect();
      return link.left - (last.left + last.width);
    };
    return { pad, buttons, rows, gap };
  }

  it('keeps the right arrow button off the Privacy link at 480x270 with the largest text', () => {
    open('max');
    const row = layButtons(480);
    for (let i = 0; i < 2; i++) {
      refit();
      // A focus ring's 5px stays clear too, and the buttons keep their margins and one row.
      expect(row.gap()).toBeGreaterThanOrEqual(5);
      expect(row.pad.style['paddingRight']).toBe('92px');
      expect(row.buttons.map((b) => b.style['margin'])).toEqual(Array(4).fill('4px'));
      expect(row.rows()).toBe(1);
    }
  });

  it('tightens the margins only where the row would wrap left of the link', () => {
    open('max');
    const row = layButtons(468);
    refit();
    expect(row.rows()).toBe(1);
    expect(row.gap()).toBeGreaterThanOrEqual(5);
    expect(row.buttons.map((b) => b.style['margin'])).toEqual(Array(4).fill('4px 1px'));
  });

  // At 440x248 even the tight row is wider than the room, and a second row would leave the window.
  it('narrows the buttons, to no less than 44px, where tight margins are not enough', () => {
    open('max');
    const row = layButtons(440);
    refit();
    expect(row.rows()).toBe(1);
    expect(row.gap()).toBeGreaterThanOrEqual(5);
    expect(row.buttons.map((b) => b.style['minWidth'])).toEqual(Array(4).fill('44px'));
  });

  // At 320x180 no fit keeps one row beside the link, and the fourth button would leave the window.
  it('gives up the room for the link where no fit keeps the buttons on one row', () => {
    open('max');
    const row = layButtons(320);
    refit();
    expect(row.rows()).toBe(1);
    expect(row.pad.style['paddingRight']).toBe('');
    expect(row.buttons.map((b) => b.style['minWidth'])).toEqual(Array(4).fill('44px'));
  });

  it('gives the buttons the whole width back once the link is out of their way', () => {
    open('max');
    layButtons(440);
    refit();
    const row = layButtons(1280, 112.2, 88);
    (h!.scene as unknown as { game: { scale: FakeEmitter } }).game.scale.emit('resize');
    runFrames();
    expect(row.pad.style['paddingRight']).toBe('');
    expect(row.buttons.map((b) => b.style['margin'])).toEqual(Array(4).fill('4px'));
    expect(row.buttons.map((b) => b.style['padding'])).toEqual(Array(4).fill('10px 16px'));
    expect(row.buttons.map((b) => b.style['minWidth'])).toEqual(Array(4).fill(HIT_CSS));
  });

  it('leaves no observer, resize listener or pending frame across two restarts', () => {
    open('max');
    const scene = h!.scene as unknown as {
      init(d: unknown): void;
      create(): void;
      game: { scale: FakeEmitter };
    };
    const listeners: number[] = [];
    for (let run = 0; run < 3; run++) {
      if (run > 0) {
        scene.init({ init: mk(), onFinish: () => {} });
        scene.create();
      }
      resized();
      resized();
      expect(frames.size).toBe(1);
      listeners.push(scene.game.scale.listenerCount('resize'));
      h!.shutdown();
      expect(disconnected).toBe(run + 1);
      expect(frames.size).toBe(0);
      expect(scene.game.scale.listenerCount('resize')).toBe(0);
    }
    expect(listeners).toEqual([listeners[0], listeners[0], listeners[0]]);
  });
});

describe('SpinPairGame high contrast switched mid-game', () => {
  type Art = Record<string, unknown>;
  type Game = {
    onHighContrastChange(on: boolean): void;
    showMove(i: number, dir: Spin): void;
  };

  /**
   * Builds the game in a mode, keeping what each texture was last painted with, every image, and
   * what each live Graphics shows since it was last cleared.
   */
  function open(hc: boolean, reducedMotion = false) {
    fired = 0;
    h = createSceneHarness(SpinPairGame, { init: mk({ reducedMotion }) });
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    const textures = new Map<string, unknown[]>();
    const images: Art[] = [];
    const graphics: unknown[][] = [];
    const scene = h.scene as unknown as Record<string, unknown> & { add: Art };
    scene.textures = {
      exists: (key: string) => textures.has(key),
      remove: (key: string) => void textures.delete(key),
    };
    scene.add.graphics = () => {
      const calls: unknown[] = [];
      graphics.push(calls);
      const g: unknown = new Proxy(() => g, {
        get: (_t, m) => {
          if (m === 'then') return undefined;
          if (m === 'scene') return scene;
          return (...a: unknown[]) => {
            if (m === 'generateTexture') textures.set(String(a[0]), [...calls, a.slice(1)]);
            else if (m === 'destroy') graphics.splice(graphics.indexOf(calls), 1);
            else if (m === 'clear') calls.length = 0;
            else calls.push([m, ...a]);
            return g;
          };
        },
      });
      return g;
    };
    scene.add.image = (_x: number, _y: number, key: string) => {
      const one: Art = { key, x: 0, y: 0, scale: 1, angle: 0, visible: true, origin: [] };
      images.push(one);
      const set = (change: Art) => {
        Object.assign(one, change);
        return node;
      };
      const node = {
        setPosition: (x: number, y: number) => set({ x, y }),
        setScale: (scale: number) => set({ scale }),
        setAngle: (angle: number) => set({ angle }),
        setVisible: (visible: boolean) => set({ visible }),
        setTexture: (next: string) => set({ key: next }),
        setDisplayOrigin: (x: number, y: number) => set({ origin: [x, y] }),
        destroy: () => void images.splice(images.indexOf(one), 1),
      };
      return node;
    };
    h.create();
    const game = h.scene as unknown as Game;
    const snapshot = () =>
      structuredClone({
        textures: Object.fromEntries([...textures].sort(([a], [b]) => a.localeCompare(b))),
        images,
        graphics,
      });
    return { game, textures, images, graphics, snapshot };
  }

  const untouched = () =>
    structuredClone({
      state: priv().state,
      dom: h!.domSnapshot(),
      listeners: h!.sceneListeners(),
      nodes: h!.liveDomNodes(),
      timers: h!.timers.map((t) => t.removed),
      tweens: h!.tweens.length,
      cues: h!.cues,
    });
  const wrong = (): Spin =>
    (['up', 'down', 'left', 'right'] as Spin[]).find((d) => d !== wantAt(0))!;

  const stages: [string, (game: Game) => void][] = [
    ['before her first move', () => {}],
    ['while a move of hers is lit', (g) => g.showMove(0, priv().state.sequence[0]!)],
    [
      'after one right answer',
      () => {
        play(h!);
        key(wantAt(0));
      },
    ],
    [
      'with the Try again panel open',
      () => {
        play(h!);
        key(wrong());
        play(h!);
        key(wrong());
        expect(button('Try again')?.hidden).toBe(false);
      },
    ],
    [
      'after the win',
      () => {
        for (let round = 0; round < ROUND_LENGTHS.normal.length; round += 1) {
          play(h!);
          answerRound();
        }
        expect(priv().state.phase).toBe('won');
      },
    ],
  ];

  describe.each([false, true])('reducedMotion %s', (calm) => {
    it.each(stages)('draws as a fresh build of either mode, %s', (_name, reach) => {
      const fresh = [false, true].map((hc) => {
        const one = open(hc, calm);
        reach(one.game);
        const got = one.snapshot();
        h!.shutdown();
        h!.restore();
        return got;
      });
      expect(fresh[1]!.textures).not.toEqual(fresh[0]!.textures);
      expect(fresh[1]!.graphics).not.toEqual(fresh[0]!.graphics);

      const live = open(false, calm);
      reach(live.game);
      const before = untouched();
      for (const on of [true, false, true, false]) {
        live.game.onHighContrastChange(on);
        expect(live.snapshot()).toEqual(fresh[on ? 1 : 0]);
        expect(untouched()).toEqual(before);
      }
    });
  });

  it('leaves no picture or texture after switching on a won game and shutting down', () => {
    const live = open(false);
    for (let round = 0; round < ROUND_LENGTHS.normal.length; round += 1) {
      play(h!);
      answerRound();
    }
    for (const on of [true, false, true]) live.game.onHighContrastChange(on);
    expect(live.images).toHaveLength(4);
    expect(live.textures.size).toBe(3);
    expect(live.graphics).toHaveLength(1);
    h!.shutdown();
    expect(live.images).toHaveLength(0);
    expect(live.textures.size).toBe(0);
    expect(live.graphics).toHaveLength(0);
    expect(h!.sceneListeners()).toBe(0);
    expect(h!.liveDomNodes()).toBe(0);
    // The handle is dropped and the Graphics gone, so a late switch paints nothing.
    live.game.onHighContrastChange(false);
    expect(live.textures.size).toBe(0);
  });
});
