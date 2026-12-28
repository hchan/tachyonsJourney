import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../../story/types';
import type { FakeEmitter, FakeNode } from '../testing/sceneHarness';

vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());

vi.mock('../winSparkle', () => ({ winSparkle: vi.fn() }));
const { winSparkle } = await import('../winSparkle');
const { createSceneHarness, FakeEmitter: FakeEmitterCtor } =
  await import('../testing/sceneHarness');
const { StarBarcodeGame, layoutLines, DOUBLET_GAP_PX, INK } = await import('./StarBarcodeGame');
const { spectrumColour } = await import('../spectrum');
const { createSoundCaption, CAPTION_CLEAR } = await import('../../ui/SoundCaption');
const { ELEMENT_IDS, ELEMENT_LINES_NM, makeRound, mysteryLines } =
  await import('../../../core/spectralLines');
type ElementId = (typeof ELEMENT_IDS)[number];

const spec: MiniGameSpec = {
  id: 'ch04.barcode',
  family: 'tap-sync',
  mission: 'Read the starlight',
  howToPlay: 'Pick the elements',
  hint: 'Look at where the dark lines sit',
};
const mk = (over: Partial<MiniGameInit> = {}): MiniGameInit =>
  ({
    chapterId: 'ch04-starlight',
    spec,
    difficulty: 'normal',
    reducedMotion: false,
    seed: 5,
    ...over,
  }) as MiniGameInit;

let h: ReturnType<typeof createSceneHarness<InstanceType<typeof StarBarcodeGame>>> | undefined;
/** Stand-ins for the browser's ResizeObserver and animation frames. */
class FakeObserver {
  static all: FakeObserver[] = [];
  readonly nodes: FakeNode[] = [];
  live = true;
  constructor(readonly fire: () => void) {
    FakeObserver.all.push(this);
  }
  observe(n: FakeNode): void {
    this.nodes.push(n);
  }
  disconnect(): void {
    this.live = false;
  }
}
const frames = new Map<number, () => void>();
let frameId = 0;
function stubFrames(): void {
  FakeObserver.all = [];
  frames.clear();
  vi.stubGlobal('ResizeObserver', FakeObserver);
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
    frames.set(++frameId, fn);
    return frameId;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => void frames.delete(id));
}
const flushFrames = (): void => {
  const due = [...frames.values()];
  frames.clear();
  for (const fn of due) fn();
};

afterEach(() => {
  vi.mocked(winSparkle).mockClear();
  h?.restore();
  h = undefined;
  vi.unstubAllGlobals();
});

interface Priv {
  round: { elements: ElementId[] };
  picked: ElementId[];
  input: { keyboard: FakeEmitter };
  miniInit: { reducedMotion: boolean };
}
const priv = (): Priv => h?.scene as unknown as Priv;
let bus: FakeEmitter;
const registryEvents = (): FakeEmitter => bus;
function start(init: MiniGameInit = mk()): NonNullable<typeof h> {
  h = createSceneHarness(StarBarcodeGame, { init, browserButtons: true });
  bus = new FakeEmitterCtor();
  (h.scene as unknown as { registry: { events: unknown } }).registry.events = bus;
  h.create();
  return h;
}
const NAMES = ['ONE', 'TWO', 'THREE', 'FOUR'];
const keyFor = (e: ElementId): string => `keydown-${NAMES[ELEMENT_IDS.indexOf(e)]}`;
const emit = (ev: string): void => void priv().input.keyboard.emit(ev);
const all = (): FakeNode[] =>
  (globalThis as unknown as { document: { body: FakeNode } }).document.body.all();
const elementButton = (e: ElementId): FakeNode | undefined =>
  all().find((n) => n.attrs['data-element'] === e);
const wrongElement = (): ElementId => ELEMENT_IDS.find((e) => !priv().round.elements.includes(e))!;

const byAttr = (attr: string): FakeNode => all().find((n) => n.attrs[attr] !== undefined)!;
const cssOf = (n: FakeNode | undefined): string => n?.style['cssText'] ?? '';
const byText = (text: string): FakeNode => all().find((n) => n.textContent.startsWith(text))!;
/** The value in px of a CSS size on a window `w` by `ht` (16:9 canvas), at a text size. */
const px = (css: string, w: number, ht: number, textScale = 1): number => {
  const ui = Math.min(3, Math.max(0.75, w / 1280));
  let v = css;
  const vars = /var\((--barcode-[a-z-]+)\)/g;
  const root = cssOf(byAttr('data-barcode-ui'));
  v = v.replace(vars, (_, name: string) => new RegExp(`${name}:([^;]+);`).exec(root)![1]!);
  v = v
    .replace(/env\([^)]*\)/g, '0px')
    .replace(/([\d.]+)%/g, (_, n: string) => String((Number(n) / 100) * w))
    .replace(/var\(--ui-scale,1\)/g, String(ui))
    .replace(/var\(--stage-w,1280px\)/g, `${w}px`)
    .replace(/var\(--stage-h,720px\)/g, `${ht}px`)
    .replace(/([\d.]+)rem/g, (_, n: string) => String(Number(n) * 16 * textScale))
    .replace(/px|calc/g, '')
    .replace(/min|max/g, 'Math.$&');
  const clamp = (lo: number, x: number, hi: number): number => Math.max(lo, Math.min(x, hi));
  return Number(new Function('clamp', `return ${v};`)(clamp));
};

describe('StarBarcodeGame', () => {
  it('shows the howToPlay line as visible text', () => {
    start();
    expect(h!.screenText()).toContain('Pick the elements');
  });

  it.each([false, true])('sparkles once on win (reduced motion %s)', (reduced) => {
    start(mk({ reducedMotion: reduced, difficulty: 'gentle' }));
    for (const e of priv().round.elements) emit(keyFor(e));
    emit('keydown-ENTER');
    emit('keydown-ENTER');
    expect(h!.results).toHaveLength(1);
    expect(winSparkle).toHaveBeenCalledTimes(1);
    expect(vi.mocked(winSparkle).mock.calls[0]?.[3]).toBe(reduced);
  });

  it('keys 1-4 toggle and Enter checks; the right picks win once', () => {
    start(mk({ difficulty: 'gentle' }));
    for (const e of priv().round.elements) emit(keyFor(e));
    expect([...priv().picked].sort()).toEqual([...priv().round.elements].sort());
    emit('keydown-ENTER');
    expect(h!.results).toHaveLength(1);
    expect(h!.results[0]).toMatchObject({ outcome: 'won', failedAttempts: 0 });
    emit('keydown-ENTER');
    expect(h!.results).toHaveLength(1);
  });

  it('element buttons name keys 1-4 and Check names Enter in aria-keyshortcuts', () => {
    start();
    ELEMENT_IDS.forEach((e, i) =>
      expect(elementButton(e)?.attrs['aria-keyshortcuts']).toBe(String(i + 1)),
    );
    const check = all().find((n) => n.tag === 'button' && n.textContent === 'Check');
    expect(check?.attrs['aria-keyshortcuts']).toBe('Enter');
  });

  it('pressing a key twice un-picks the element', () => {
    start();
    emit('keydown-ONE');
    expect(priv().picked).toEqual(['hydrogen']);
    emit('keydown-ONE');
    expect(priv().picked).toEqual([]);
  });

  it('a held number key or Enter (repeat events) acts once', () => {
    start();
    emit('keydown-ONE');
    priv().input.keyboard.emit('keydown-ONE', { repeat: true });
    expect(priv().picked).toEqual(['hydrogen']);
    const check = vi.spyOn(h!.scene as unknown as { check(): void }, 'check');
    priv().input.keyboard.emit('keydown-ENTER', { repeat: false });
    priv().input.keyboard.emit('keydown-ENTER', { repeat: true });
    expect(check).toHaveBeenCalledTimes(1);
  });

  it('buttons toggle with aria-pressed and a Check button wins', () => {
    start(mk({ difficulty: 'gentle' }));
    expect(ELEMENT_IDS.every((e) => elementButton(e)?.attrs['aria-pressed'] === 'false')).toBe(
      true,
    );
    for (const e of priv().round.elements) h!.click(elementButton(e));
    expect(elementButton(priv().round.elements[0]!)?.attrs['aria-pressed']).toBe('true');
    h!.click(h!.panelButton('Check'));
    expect(h!.results[0]).toMatchObject({ outcome: 'won' });
  });

  it('a wrong answer calls missed() once and shows a kind hint', () => {
    start();
    emit(keyFor(wrongElement()));
    emit('keydown-ENTER');
    expect(h!.cues.filter((c) => c === 'fail')).toHaveLength(1);
    expect(h!.panelButton('Try again')?.hidden).toBe(false);
    expect(h!.results).toHaveLength(0);
    const status = all().find((n) => n.attrs['data-barcode-status'] !== undefined)!;
    expect(status.textContent).toMatch(/not quite/i);
    // keys are ignored while the retry panel is open
    emit('keydown-ENTER');
    expect(h!.cues.filter((c) => c === 'fail')).toHaveLength(1);
    h!.click(h!.panelButton('Try again'));
    expect(priv().picked).toEqual([]);
  });

  it('Enter on a focused element button toggles it once and does not check', () => {
    start();
    const [first, last] = priv().round.elements as [ElementId, ElementId];
    emit(keyFor(first));
    const b = elementButton(last)!;
    b.focus();
    // Phaser's window-level key handler runs first; then the browser clicks the button.
    priv().input.keyboard.emit('keydown-ENTER', { target: b });
    expect(h!.cues.filter((c) => c === 'fail')).toHaveLength(0);
    h!.click(b);
    expect(priv().picked).toEqual([first, last]);
    expect(h!.results).toHaveLength(0);
  });

  it.each(['Hint', 'Close'])('Enter on the %s button checks nothing and is no miss', (label) => {
    start();
    emit(keyFor(wrongElement()));
    h!.click(h!.panelButton('Hint'));
    const target = h!.panelButton(label);
    expect(target).toBeDefined();
    const check = vi.spyOn(h!.scene as unknown as { check(): void }, 'check');
    priv().input.keyboard.emit('keydown-ENTER', { target });
    expect(check).not.toHaveBeenCalled();
    expect(h!.cues.filter((c) => c === 'fail')).toHaveLength(0);
  });

  it('a bare Enter, with the page body as its target, still checks once', () => {
    start();
    emit(keyFor(wrongElement()));
    const check = vi.spyOn(h!.scene as unknown as { check(): void }, 'check');
    priv().input.keyboard.emit('keydown-ENTER', { target: document.body });
    expect(check).toHaveBeenCalledTimes(1);
    expect(h!.cues.filter((c) => c === 'fail')).toHaveLength(1);
  });

  it('Retry puts focus on the first element button', () => {
    start();
    emit(keyFor(wrongElement()));
    emit('keydown-ENTER');
    h!.click(h!.panelButton('Try again'));
    const doc = (globalThis as unknown as { document: { activeElement?: FakeNode } }).document;
    expect(doc.activeElement?.attrs['data-element']).toBe('hydrogen');
  });

  it('Enter with nothing picked asks for a pick and is not a miss', () => {
    start();
    emit('keydown-ENTER');
    expect(h!.cues.filter((c) => c === 'fail')).toHaveLength(0);
  });

  it('sodium 589.0 and 589.6 are drawn as one doublet with a visible gap', () => {
    const marks = layoutLines([...ELEMENT_LINES_NM.sodium]);
    const doublets = marks.filter((m) => m.nm.length === 2);
    expect(doublets).toHaveLength(1);
    expect(doublets[0]!.nm).toEqual([589.0, 589.6]);
    expect(doublets[0]!.xs[1]! - doublets[0]!.xs[0]!).toBeGreaterThanOrEqual(DOUBLET_GAP_PX);
    expect(marks).toHaveLength(3);
    expect(layoutLines([...ELEMENT_LINES_NM.hydrogen]).every((m) => m.nm.length === 1)).toBe(true);
  });

  it('keeps every line in place and brackets only one element, whatever the star holds', () => {
    for (let mask = 1; mask < 1 << ELEMENT_IDS.length; mask++) {
      const held = ELEMENT_IDS.filter((_, i) => mask & (1 << i));
      const marks = layoutLines(held.flatMap((e) => [...ELEMENT_LINES_NM[e]]));
      const xs = marks.flatMap((m) => [...m.xs]);
      for (const e of held) {
        const own = layoutLines(ELEMENT_LINES_NM[e]).flatMap((m) => [...m.xs]);
        expect(xs, held.join()).toEqual(expect.arrayContaining(own));
      }
      const doublets = marks.filter((m) => m.nm.length === 2).map((m) => m.nm);
      expect(doublets, held.join()).toEqual(held.includes('sodium') ? [[589.0, 589.6]] : []);
    }
  });

  it('shows ruler numbers, row labels and the doublet label as DOM text', () => {
    start();
    const texts = all().map((n) => n.textContent);
    expect(texts).toContain('500');
    expect(texts).toContain('600');
    expect(texts.some((t) => t.includes('589.0') && t.includes('589.6'))).toBe(true);
    expect(texts.some((t) => t.includes('Sodium'))).toBe(true);
  });

  it('animates with a tween only when reduced motion is off, read live', () => {
    start(mk({ reducedMotion: true }));
    emit('keydown-ONE');
    expect(h!.tweens).toHaveLength(0);
    h!.shutdown();
    h!.restore();

    start(mk({ reducedMotion: false }));
    emit('keydown-ONE');
    expect(h!.tweens).toHaveLength(1);
    // turned on mid-scene through the registry: no new motion
    registryEvents().emit('changedata-reducedMotion', undefined, true);
    emit('keydown-TWO');
    expect(h!.tweens).toHaveLength(1);
  });

  /** The mission line's top edge and font size in px; `em` in its `top` is its own font size. */
  const missionAt = (w: number, ht: number, scale: number): { top: number; size: number } => {
    const { fontSize, top } = byAttr('data-mission').style;
    const size = px(fontSize!, w, ht, scale);
    const emless = top!.replace(/([\d.]+)em/g, (_, n: string) => `${Number(n) * size}px`);
    return { top: px(emless, w, ht, scale), size };
  };
  const capPx = (name: string, w = 1280, ht = 720): number => px(`var(${name})`, w, ht);
  const fontOf = (n: FakeNode): string =>
    /font(?:-size)?:(.*?)(?: sans-serif)?;/.exec(cssOf(n))![1]!;

  it('caps the text squeezed beside the strips, so two name lines fit one row at any size', () => {
    start();
    const cap = capPx('--barcode-name-cap');
    // Rows are 40 design px apart and a strip name may take two lines of line-height 1.1.
    expect(2 * 1.1 * cap).toBeLessThanOrEqual(40);
    // Never below the normal size (0.85rem of 16px).
    expect(cap).toBeGreaterThanOrEqual(0.85 * 16);
    // Under 960px wide --ui-scale stops shrinking, so the names follow the canvas itself.
    for (const [w, ht] of [
      [640, 360],
      [800, 450],
    ] as const) {
      expect(2 * 1.1 * capPx('--barcode-name-cap', w, ht)).toBeLessThanOrEqual((40 * ht) / 720);
    }
    expect(capPx('--barcode-name-cap', 960, 540)).toBe(17 * 0.75);
    const squeezed = [
      ...ELEMENT_IDS.map((e) => all().find((n) => n.attrs['data-barcode-row'] === e)),
      byText('The mystery star'),
      byText('nanometres (nm)'),
    ];
    for (const n of squeezed) expect(cssOf(n)).toContain('var(--barcode-name-cap))');
  });

  it('keeps the round line above the star and so off the ruler numbers', () => {
    start();
    const css = cssOf(byAttr('data-barcode-round'));
    // The star starts a quarter of the way down; the line ends above it, however big the text.
    expect(css).toMatch(/top:min\([^;]*8rem[^;]*, calc\(25\.00% - 1\.25em\)\);/);
    expect(css).toContain('var(--barcode-round-cap))');
    expect(capPx('--barcode-round-cap')).toBeGreaterThanOrEqual(1.25 * 16);
  });

  it('keeps the bottom text under the strips, scrolling above buttons that stay put', () => {
    start();
    const text = byAttr('data-barcode-text');
    const controls = text.parentElement!;
    // The strips end 430 of 720 design px down: 290 are left, less the 12px offset and a gap.
    expect(cssOf(controls)).toContain('max-height:calc(40.28% - 14px);');
    expect(cssOf(text)).toContain('overflow-y:auto;');
    expect(text.all()).toContain(byAttr('data-barcode-how'));
    expect(text.all()).toContain(byAttr('data-barcode-status'));
    expect(text.all()).not.toContain(elementButton('hydrogen'));
    expect(cssOf(elementButton('hydrogen')!.parentElement!)).toContain('flex:none;');
  });

  it.each([
    ['the whole message, keeping the how-to above it', 74, 140, 0],
    ['no further than the message needs', 74, 100, 40],
    ['the start of a message taller than the block', 200, 100, 66],
  ])('scrolls a new message into view: %s', (_, offsetHeight, clientHeight, scrollTop) => {
    start();
    Object.assign(byAttr('data-barcode-status'), { offsetTop: 66, offsetHeight });
    Object.assign(byAttr('data-barcode-text'), { clientHeight });
    emit('keydown-ENTER');
    expect(byAttr('data-barcode-text')).toHaveProperty('scrollTop', scrollTop);
  });

  it('shrinks the largest text only in a window under 960px wide', () => {
    start();
    const root = byAttr('data-barcode-ui');
    const rootFont = /font:(.*?) sans-serif;/.exec(cssOf(root))![1]!;
    for (const [w, ht] of [
      [960, 540],
      [1280, 720],
      [1920, 1080],
    ] as const) {
      const ui = w / 1280;
      expect(px(rootFont, w, ht, 2)).toBeCloseTo(1.25 * 32 * ui);
      expect(px(fontOf(byAttr('data-barcode-how')), w, ht, 2)).toBeCloseTo(32 * ui);
      expect(px(fontOf(byAttr('data-barcode-round')), w, ht, 2)).toBeCloseTo(
        Math.min(1.25 * 32 * ui, 32 * ui),
      );
    }
    expect(px(rootFont, 640, 360, 2)).toBeCloseTo(16);
    // Normal text is never made smaller.
    expect(px(rootFont, 640, 360)).toBeCloseTo(1.25 * 16 * 0.75);
    // The ruler numbers end above the first strip, 50 design px below them.
    const number = byText('400');
    expect(1.1 * px(fontOf(number), 640, 360, 2)).toBeLessThanOrEqual((32 * 360) / 720);
    expect(px(fontOf(number), 1280, 720)).toBeCloseTo(0.85 * 16);
  });

  it('keeps the mission line above the star in a small window at the largest text', () => {
    start();
    const roundFont = fontOf(byAttr('data-barcode-round'));
    // Mission bottom is above the round line, whose bottom is the top of the star.
    const small = missionAt(640, 360, 2);
    const bottom = small.top + 1.1 * small.size;
    expect(bottom).toBeLessThanOrEqual(90 - 1.1 * px(roundFont, 640, 360, 2));
    for (const [w, ht, scale] of [
      [960, 540, 2],
      [1280, 720, 1],
      [1280, 720, 2],
    ] as const) {
      const ui = w / 1280;
      expect(missionAt(w, ht, scale).top).toBeCloseTo(3 * 16 * scale * ui);
      expect(missionAt(w, ht, scale).size).toBeCloseTo(1.1 * 16 * scale * ui);
    }
  });

  /** The sound caption's top and bottom edges in px, from the real caption's own style. */
  const captionEdges = (w: number, ht: number, scale: number): [number, number] => {
    const node = { style: { cssText: '', opacity: '' }, setAttribute() {}, remove() {} };
    createSoundCaption({
      doc: { createElement: () => node },
      parent: { append() {} },
      synth: { onCue: () => () => {} },
    }).destroy();
    const top = /top:(.*?);/.exec(node.style.cssText)![1]!;
    // CAPTION_CLEAR is the caption's bottom edge and a gap of one 0.25rem padding.
    return [px(top, w, ht, scale), px(`calc(${CAPTION_CLEAR} - 0.25rem)`, w, ht, scale)];
  };

  it.each([
    [640, 360, 1],
    [640, 360, 2],
    [900, 506, 1],
    [900, 506, 2],
  ])('keeps the mission line clear of the sound caption at %ix%i, text x%i', (w, ht, scale) => {
    start();
    const [captionTop, captionBottom] = captionEdges(w, ht, scale);
    const { top, size } = missionAt(w, ht, scale);
    // A line box is 1.2 font sizes high at most. 0.01 for the float sums.
    const clear = top + 1.2 * size <= captionTop + 0.01 || top >= captionBottom - 0.01;
    expect(clear).toBe(true);
    expect(top).toBeGreaterThanOrEqual(0);
  });

  it('leaves the mission line where it was where the caption does not reach it', () => {
    start();
    for (const [w, ht, scale] of [
      [640, 360, 1],
      [900, 506, 1],
      [1024, 576, 1],
      [1024, 576, 2],
    ] as const) {
      const ui = Math.max(0.75, w / 1280);
      expect(missionAt(w, ht, scale).top).toBeCloseTo(
        Math.min(3 * 16 * scale * ui, (96 * ht) / 720),
      );
    }
  });

  it('starts the unit label right of Hint and Keep going, top left in small windows', () => {
    start(mk({ difficulty: 'gentle' }));
    for (const e of priv().round.elements) emit(keyFor(e));
    emit('keydown-ENTER');
    // Keep going takes Hint's place and is the wider of the two: its offset and widest width.
    const keep = cssOf(all().find((n) => n.attrs['data-keep-going'] !== undefined));
    const reach = `calc(.5rem + ${/max-width:([^;]+);/.exec(keep)![1]!})`;
    const left = /left:([^;]+);/.exec(cssOf(byText('nanometres (nm)')))![1]!;
    expect(px(left, 640, 360, 2)).toBeGreaterThanOrEqual(px(reach, 640, 360, 2));
    // Elsewhere it stays over the start of the star band.
    for (const [w, ht, scale] of [
      [640, 360, 1],
      [1024, 576, 1],
      [1024, 576, 2],
      [1280, 720, 1],
      [1280, 720, 2],
    ] as const)
      expect(px(left, w, ht, scale)).toBeCloseTo(w / 8);
  });

  /**
   * Where the star's label, its unit and the round line sit, in px. A top's % is of the height, a
   * left's of the width; `shift` is the unit label's translateX in % of its own width.
   */
  const starText = (w: number, ht: number, scale: number) => {
    const value = (n: FakeNode, prop: string, of: number, em = 0): number => {
      const v = new RegExp(`(?:^|;)${prop}:([^;]+);`).exec(cssOf(n))?.[1] ?? '0px';
      return px(
        v
          .replace(/([\d.]+)%/g, (_, p: string) => `${(Number(p) / 100) * of}px`)
          .replace(/([\d.]+)em/g, (_, p: string) => `${Number(p) * em}px`),
        w,
        ht,
        scale,
      );
    };
    const round = byAttr('data-barcode-round');
    const size = px(fontOf(round), w, ht, scale);
    const unit = byText('nanometres (nm)');
    const shift = (/translateX\((.*)\);/.exec(cssOf(unit))?.[1] ?? '0px').replace(/%/g, 'px');
    return {
      // The line's own top (the lower of its two bounds is the star's) and what is added to it.
      roundTop:
        Math.min(8 * 16 * scale * Math.max(0.75, w / 1280), ht / 4 - 1.25 * size) +
        value(round, 'margin-top', ht, size),
      roundLeft: value(round, 'left', w),
      nameTop: value(byText('The mystery star'), 'top', ht),
      nameSize: px(fontOf(byText('The mystery star')), w, ht, scale),
      unitTop: value(unit, 'top', ht),
      unitLeft: value(unit, 'left', w),
      shift: px(shift, w, ht, scale),
      lastShift: px(
        (/translateX\((.*)\);/.exec(cssOf(byText('700')))?.[1] ?? '0px').replace(/%/g, 'px'),
        w,
        ht,
        scale,
      ),
    };
  };

  it.each([
    [480, 270],
    [560, 315],
    [600, 338],
  ])('moves the star text clear of buttons and caption at %ix%i, largest text', (w, ht) => {
    start();
    const at = starText(w, ht, 2);
    const [, captionBottom] = captionEdges(w, ht, 2);
    // Hint, Keep going and Menu there: .5rem down, 2.75rem tall, and a focus ring 5px out.
    const buttons = px('calc(.5rem + 2.75rem * var(--ui-scale,1))', w, ht, 2) + 5;
    const under = Math.max(captionBottom, buttons);
    const d = w / 1280;
    // The round line is right of the star's frame and rows, narrow here (T-2019), under Menu.
    expect(at.roundLeft).toBeGreaterThanOrEqual(1016 * d - 0.01);
    expect(at.roundTop).toBeGreaterThanOrEqual(under);
    // The label and then the unit, both ending left of the star, above the first strip name.
    expect(at.nameTop).toBeGreaterThanOrEqual(under);
    expect(at.unitTop).toBeGreaterThanOrEqual(at.nameTop + 1.1 * at.nameSize);
    expect(at.unitTop + 1.1 * at.nameSize).toBeLessThanOrEqual(280 * d);
    expect(at.unitLeft).toBeCloseTo(340 * d, 1);
    expect(at.shift).toBe(-100);
    // 700 ends at its tick, so it does not run into the round line.
    expect(at.lastShift).toBe(-100);
  });

  it.each([
    [480, 270, 1],
    [640, 360, 2],
    [960, 540, 1],
    [960, 540, 2],
    [1280, 720, 1],
    [1280, 720, 2],
  ])('leaves the star text where it was at %ix%i, text x%i', (w, ht, scale) => {
    start();
    const at = starText(w, ht, scale);
    const size = px(fontOf(byAttr('data-barcode-round')), w, ht, scale);
    expect(at.roundLeft).toBe(0);
    expect(at.roundTop).toBeCloseTo(
      Math.min(8 * 16 * scale * Math.max(0.75, w / 1280), ht / 4 - 1.25 * size),
    );
    expect(at.nameTop).toBeCloseTo((198 / 720) * ht, 0);
    expect(at.unitTop).toBeCloseTo((152 / 720) * ht, 0);
    expect(at.unitLeft).toBeCloseTo(Math.max(w / 8, 4 * 16 * scale));
    expect(at.shift).toBe(0);
    expect(at.lastShift).toBe(-50);
  });

  it('keeps the unit label clear of Keep going at 480x270, huge text', () => {
    start(mk({ difficulty: 'gentle' }));
    for (const e of priv().round.elements) emit(keyFor(e));
    emit('keydown-ENTER');
    const keep = cssOf(all().find((n) => n.attrs['data-keep-going'] !== undefined));
    const right = px(`calc(.5rem + ${/max-width:([^;]+);/.exec(keep)![1]!})`, 480, 270, 1.5);
    // .5rem down, and 50px of button for its two lines there (measured).
    const bottom = 0.5 * 16 * 1.5 + 50;
    const at = starText(480, 270, 1.5);
    // Where the label starts and ends; `shift` -100 hangs it left of its `left`.
    const starts = at.shift === 0 ? at.unitLeft : 0;
    expect(starts >= right || at.unitTop >= bottom).toBe(true);
    // Left of the strips, under the star's frame and the star's label, above the first strip name.
    const d = 480 / 1280;
    expect(at.shift).toBe(-100);
    expect(at.unitLeft).toBeCloseTo(150 * d, 1);
    expect(at.unitTop).toBeGreaterThanOrEqual(246 * d);
    expect(at.unitTop).toBeGreaterThanOrEqual(at.nameTop + 1.1 * at.nameSize);
    expect(at.unitTop + 1.1 * at.nameSize).toBeLessThanOrEqual(280 * d);
    // The strips and the rest of the star text stay as they were.
    expect(at.roundLeft).toBe(0);
    expect(at.nameTop).toBeCloseTo(198 * d, 0);
    expect(at.lastShift).toBe(-50);
  });

  it.each([
    [480, 270, 1.25],
    [560, 315, 1.5],
    [640, 360, 1.5],
    [960, 540, 1.5],
    [1280, 720, 1.5],
  ])('leaves the unit label over the star at %ix%i, text x%f', (w, ht, scale) => {
    start();
    const at = starText(w, ht, scale);
    expect(at.unitTop).toBeCloseTo((152 / 720) * ht, 0);
    expect(at.unitLeft).toBeCloseTo(Math.max(w / 8, 4 * 16 * scale));
    expect(at.shift).toBe(0);
  });

  const statusAt = (offsetHeight: number, clientHeight: number): void => {
    Object.assign(byAttr('data-barcode-status'), { offsetTop: 66, offsetHeight });
    Object.assign(byAttr('data-barcode-text'), { clientHeight, scrollTop: 0 });
  };

  it('brings the current message back into view after a resize', () => {
    stubFrames();
    start();
    statusAt(74, 100);
    scaleBus().emit('resize');
    flushFrames();
    expect(byAttr('data-barcode-text')).toHaveProperty('scrollTop', 40);
  });

  it('brings the current message back into view after a text size change', () => {
    stubFrames();
    start();
    const watch = FakeObserver.all[0]!;
    // A text size change resizes the text itself.
    expect(watch.nodes).toContain(byAttr('data-barcode-status'));
    expect(watch.nodes).toContain(byAttr('data-barcode-how'));
    expect(watch.nodes).toContain(byAttr('data-barcode-text'));
    statusAt(74, 100);
    watch.fire();
    flushFrames();
    expect(byAttr('data-barcode-text')).toHaveProperty('scrollTop', 40);
  });

  /** The Privacy link at the bottom right, and buttons in one row ending at `right`. */
  const placeLink = (right: number): FakeNode => {
    Object.assign(document, {
      getElementById: (id: string) =>
        id === 'privacy-link'
          ? { getBoundingClientRect: () => ({ left: 870, right: 952, top: 488, bottom: 532 }) }
          : null,
    });
    const pad = elementButton('hydrogen')!.parentElement!;
    pad.getBoundingClientRect = () => ({ left: 0, top: 458, width: 960, height: 74, right: 960 });
    for (const b of pad.children)
      b.getBoundingClientRect = () => ({
        left: right - 120,
        right,
        top: 458,
        bottom: 524,
        width: 120,
        height: 66,
      });
    return pad;
  };

  it.each([
    [895, '94px'],
    [860, ''],
  ])('keeps the buttons left of the Privacy link (row ends at %i)', (right, padding) => {
    stubFrames();
    start();
    const pad = placeLink(right);
    scaleBus().emit('resize');
    flushFrames();
    expect(pad.style['paddingRight']).toBe(padding);
  });

  /**
   * The row as a browser wraps it in a window `width` px wide, with the Privacy link at its bottom
   * right. The label widths are those Chrome drew at 480x270, each button with a 2px border.
   */
  // Label widths and the Privacy link's distance from the right edge, as measured at 480x270.
  const layRow = (width: number, inset = 61): { pad: FakeNode; rows: () => number } => {
    const linkLeft = width - inset;
    Object.assign(document, {
      getElementById: () => ({
        getBoundingClientRect: () => ({ left: linkLeft, right: width - 8, top: 218, bottom: 262 }),
      }),
    });
    const pad = elementButton('hydrogen')!.parentElement!;
    pad.getBoundingClientRect = () => ({ left: 0, top: 210, width, height: 48, right: width });
    const side = (b: FakeNode): number => parseFloat(b.style['margin']?.split(' ').at(-1) ?? '4');
    const need = (): number =>
      pad.children.reduce(
        (sum, b, i) =>
          sum +
          [77.6, 59.2, 63.4, 66.7, 42.5][i]! +
          4 +
          2 * parseFloat(b.style['paddingLeft'] || '16') +
          2 * side(b),
        0,
      );
    const room = (): number => width - parseFloat(pad.style['paddingRight'] || '0');
    pad.children.forEach((b, i) => {
      Object.defineProperty(b, 'offsetTop', { get: () => (need() > room() && i === 4 ? 1 : 0) });
      b.getBoundingClientRect = () => ({
        left: (room() - need()) / 2,
        right: (room() + need()) / 2,
        top: 214,
        bottom: 258,
        width: 60,
        height: 44,
      });
    });
    return { pad, rows: () => (need() > room() ? 2 : 1) };
  };
  const fitAt = (width: number, inset?: number): ReturnType<typeof layRow> => {
    stubFrames();
    start();
    const row = layRow(width, inset);
    scaleBus().emit('resize');
    flushFrames();
    return row;
  };

  it.each([
    ['with the usual text size', 61, '65px'],
    ['with the largest text, where the Privacy link is wider', 90.6, '95px'],
  ])('keeps the buttons in one row at 480x270 %s', (_, inset, keptClear) => {
    const { pad, rows } = fitAt(480, inset);
    expect(rows()).toBe(1);
    expect(pad.style['paddingRight']).toBe(keptClear);
    // The block's least height and the buttons, with their margins, fit under the strips.
    const controls = byAttr('data-barcode-text').parentElement!;
    const room = px(/max-height:([^;]+);/.exec(cssOf(controls))![1]!, 480, 270);
    const font = px(/font:(.*?) sans-serif;/.exec(cssOf(byAttr('data-barcode-ui')))![1]!, 480, 270);
    const margin = parseFloat(pad.children[0]!.style['margin']!.split(' ')[0]!);
    expect(3 * font + 44 + 2 * margin).toBeLessThanOrEqual(room);
  });

  it.each([
    ['where the row fits as it is', 640],
    ['where no tighter row fits either', 300],
  ])('leaves the buttons their usual sides and margin %s', (_, width) => {
    const { pad } = fitAt(width);
    for (const b of pad.children) {
      expect(b.style['paddingLeft']).toBe('16px');
      expect(b.style['paddingRight']).toBe('16px');
      expect(b.style['margin']).toBe('4px');
    }
  });

  it('makes buttons smaller in a small window, but never under 44px', () => {
    start();
    const css = cssOf(elementButton('hydrogen'));
    for (const side of ['min-width', 'min-height']) {
      const size = new RegExp(`${side}:([^;]+);`).exec(css)![1]!;
      expect(px(size, 640, 360, 2)).toBe(44);
      expect(px(size, 1280, 720, 2)).toBeCloseTo(88);
    }
  });

  const block = (): FakeNode => byAttr('data-barcode-text');
  const overflow = (scrollHeight: number): void => {
    const el = block();
    Object.assign(el, {
      scrollHeight,
      clientHeight: 100,
      removeAttribute: (name: string) => void delete el.attrs[name],
    });
    scaleBus().emit('resize');
    flushFrames();
  };

  it('names the text block as a Tab stop only while it scrolls', () => {
    stubFrames();
    start();
    overflow(100);
    expect(block().attrs['tabindex']).toBeUndefined();
    overflow(180);
    expect(block().attrs).toMatchObject({
      tabindex: '0',
      role: 'group',
      'aria-label': 'Instructions and messages',
    });
    overflow(100);
    expect(block().attrs['tabindex']).toBeUndefined();
    expect(block().attrs['role']).toBeUndefined();
    expect(block().attrs['aria-label']).toBeUndefined();
  });

  it('Enter on the scrolling text block does not check', () => {
    start();
    emit(keyFor(wrongElement()));
    priv().input.keyboard.emit('keydown-ENTER', { target: block() });
    expect(h!.cues.filter((c) => c === 'fail')).toHaveLength(0);
  });

  it.each([
    ['an empty side', true, 20, 1],
    ['the scrollbar', true, 310, 0],
    ['a line of text', false, 20, 0],
  ])('a press on %s of the block keeps focus: %s', (_, onBlock, offsetX, prevented) => {
    start();
    Object.assign(block(), { clientWidth: 300 });
    const preventDefault = vi.fn();
    const target = onBlock ? block() : byAttr('data-barcode-how');
    for (const fn of block().listeners['pointerdown'] ?? [])
      fn({ target, offsetX, preventDefault });
    expect(preventDefault).toHaveBeenCalledTimes(prevented);
  });

  it('uses no px font sizes', () => {
    start();
    const css = all().map((n) => n.style['cssText'] ?? '');
    expect(css.some((c) => c.includes('font'))).toBe(true);
    expect(css.some((c) => /font(-size)?:[^;]*\d\s*px/.test(c))).toBe(false);
  });

  it('leaves no DOM, listeners, timers or tweens after shutdown', () => {
    start();
    emit('keydown-ONE');
    h!.shutdown();
    expect(h!.liveDomNodes()).toBe(0);
    expect(h!.sceneListeners()).toBe(0);
    expect(priv().input.keyboard.listenerCount()).toBe(0);
    expect(h!.windowListeners()).toBe(0);
    expect(h!.tweens.every((t) => t.removed)).toBe(true);
  });

  const scaleBus = (): FakeEmitter =>
    (h!.scene as unknown as { game: { scale: FakeEmitter } }).game.scale;

  it('a scene restarted twice leaves no DOM, listener, observer or frame after any shutdown', () => {
    stubFrames();
    start();
    for (let run = 0; run < 3; run++) {
      if (run > 0) h!.create();
      expect(priv().picked).toEqual([]);
      expect(priv().input.keyboard.listenerCount()).toBe(5);
      expect(FakeObserver.all.filter((o) => o.live)).toHaveLength(1);
      emit('keydown-ONE');
      // A frame is left pending, so teardown has one to cancel.
      scaleBus().emit('resize');
      expect(frames.size).toBe(1);
      h!.shutdown();
      expect(h!.liveDomNodes()).toBe(0);
      expect(h!.sceneListeners()).toBe(0);
      expect(h!.windowListeners()).toBe(0);
      expect(scaleBus().listenerCount()).toBe(0);
      expect(priv().input.keyboard.listenerCount()).toBe(0);
      expect(FakeObserver.all.filter((o) => o.live)).toHaveLength(0);
      expect(frames.size).toBe(0);
    }
  });

  const roundLine = (): string =>
    all().find((n) => n.attrs['data-barcode-round'] !== undefined)?.textContent ?? '';
  const solve = (): void => {
    for (const e of priv().round.elements) emit(keyFor(e));
    emit('keydown-ENTER');
  };

  it('normal: round 1 starts round 2 (3 elements) and only round 2 wins, sparkling once', () => {
    start();
    expect(roundLine()).toBe('Round 1 of 2');
    solve();
    expect(h!.results).toHaveLength(0);
    expect(winSparkle).not.toHaveBeenCalled();
    expect(priv().round.elements).toEqual(makeRound(5, 'normal', 2).elements);
    expect(priv().round.elements).toHaveLength(3);
    expect(priv().picked).toEqual([]);
    expect(roundLine()).toBe('Round 2 of 2: a busier star');
    const status = all().find((n) => n.attrs['data-barcode-status'] !== undefined)!;
    expect(status.textContent).toBe(
      'Well done! Round 2 has a busier star, made of 3 elements. Pick its matches, then press Check.',
    );
    for (const e of priv().round.elements) emit(keyFor(e));
    emit('keydown-ENTER');
    priv().input.keyboard.emit('keydown-ENTER', { repeat: true });
    expect(h!.results).toHaveLength(1);
    expect(h!.results[0]).toMatchObject({ outcome: 'won', failedAttempts: 0 });
    expect(winSparkle).toHaveBeenCalledTimes(1);
  });

  it('round 2 keeps aria-keyshortcuts 1-4 on the elements and Enter on Check', () => {
    start();
    solve();
    expect(roundLine()).toBe('Round 2 of 2: a busier star');
    ELEMENT_IDS.forEach((e, i) =>
      expect(elementButton(e)?.attrs['aria-keyshortcuts']).toBe(String(i + 1)),
    );
    const check = all().find((n) => n.tag === 'button' && n.textContent === 'Check');
    expect(check?.attrs['aria-keyshortcuts']).toBe('Enter');
  });

  it('a held Enter does not skip through round 1', () => {
    start();
    for (const e of priv().round.elements) emit(keyFor(e));
    priv().input.keyboard.emit('keydown-ENTER', { repeat: false });
    priv().input.keyboard.emit('keydown-ENTER', { repeat: true });
    expect(priv().round.elements).toHaveLength(3);
    expect(priv().picked).toEqual([]);
    expect(h!.results).toHaveLength(0);
  });

  it('retry in round 2 keeps round 2 (round 1 stays won)', () => {
    start();
    solve();
    emit(keyFor(wrongElement()));
    emit('keydown-ENTER');
    h!.click(h!.panelButton('Try again'));
    expect(priv().round.elements).toHaveLength(3);
    expect(roundLine()).toBe('Round 2 of 2: a busier star');
    expect(priv().picked).toEqual([]);
  });

  it('gentle wins after one round and shows no round line', () => {
    start(mk({ difficulty: 'gentle' }));
    expect(roundLine()).toBe('');
    solve();
    expect(h!.results).toHaveLength(1);
    expect(winSparkle).toHaveBeenCalledTimes(1);
  });

  it('gentle mode has a one-element star and normal has two', () => {
    start(mk({ difficulty: 'gentle' }));
    expect(priv().round.elements).toHaveLength(1);
    expect(priv().round.elements).toEqual(makeRound(5, 'gentle').elements);
    h!.shutdown();
    h!.restore();
    start();
    expect(priv().round.elements).toHaveLength(2);
  });

  const statusText = (): string =>
    all().find((n) => n.attrs['data-barcode-status'] !== undefined)?.textContent ?? '';

  it('Try it easier from round 2 goes back to round 1 with a one-element star that wins at once', () => {
    start();
    solve();
    expect(roundLine()).toBe('Round 2 of 2: a busier star');
    emit(keyFor(wrongElement()));
    emit('keydown-ENTER');
    h!.click(h!.panelButton('Try it easier'));
    expect(priv().round.elements).toHaveLength(1);
    expect(priv().round.elements).toEqual(makeRound(5, 'gentle').elements);
    expect(roundLine()).toBe('');
    expect(priv().picked).toEqual([]);
    solve();
    expect(h!.results).toHaveLength(1);
    expect(h!.results[0]).toMatchObject({ outcome: 'won' });
  });

  it('a miss with an extra pick says one pick adds a line the star does not have', () => {
    start();
    const have = priv().round.elements;
    for (const e of [...have, wrongElement()]) emit(keyFor(e));
    emit('keydown-ENTER');
    expect(statusText()).toContain('adds a line the star does not have');
    expect(statusText()).not.toContain('Look near');
  });

  it('a miss with a missing pick says where to look in nm', () => {
    start();
    const [first, second] = priv().round.elements as [ElementId, ElementId];
    emit(keyFor(first));
    emit('keydown-ENTER');
    expect(statusText()).not.toContain('adds a line');
    const m = /Look near (\d+) nm/.exec(statusText());
    expect(m).not.toBeNull();
    expect(ELEMENT_LINES_NM[second].map((nm) => Math.round(nm))).toContain(Number(m![1]));
  });

  it('a held Enter on a focused element button toggles it once', () => {
    start();
    const first = ELEMENT_IDS[0]!;
    h!.press('Enter', 5);
    expect(priv().picked).toEqual([first]);
  });
});

describe('StarBarcodeGame high contrast', () => {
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
    h = createSceneHarness(StarBarcodeGame, { init: mk() });
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    (h.scene as unknown as { add: Record<string, unknown> }).add.graphics = () => proxy;
    h.create();
    h.update(1);
    h.shutdown();
    return calls;
  }

  it('outlines every unpicked row in white at alpha 1 when on', () => {
    const calls = frame(true);
    const strokes = calls.filter((c) => c.m === 'strokeRect');
    expect(strokes.length).toBe(ELEMENT_IDS.length);
    const styles = calls.filter((c) => c.m === 'lineStyle' && c.a[1] === 0xffffff);
    expect(styles.length).toBe(strokes.length);
    for (const s of styles) {
      expect(s.a[0]).toBeGreaterThanOrEqual(2);
      expect(s.a[2]).toBe(1);
    }
  });

  it('draws no outlines when off', () => {
    const calls = frame(false);
    expect(calls.filter((c) => c.m === 'strokeRect').length).toBe(0);
  });
});

describe('StarBarcodeGame starlight', () => {
  const rgb = (c: number): [number, number, number] => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
  /** Relative luminance, as in WCAG. */
  const luminance = (c: number): number => {
    const [r, g, b] = rgb(c).map((v) =>
      v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
    ) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const hue = (c: number): number => {
    const [r, g, b] = rgb(c);
    const max = Math.max(r, g, b);
    const d = max - Math.min(r, g, b);
    const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return (h * 60 + 360) % 360;
  };

  it.each([
    [400, 250, 280],
    [470, 200, 240],
    [495, 175, 200],
    [530, 100, 140],
    [580, 45, 65],
    [605, 25, 40],
    [650, 5, 20],
    [700, 0, 10],
  ])('light of %i nm has the hue of that place on the scale (%i to %i)', (nm, lo, hi) => {
    expect(hue(spectrumColour(nm))).toBeGreaterThanOrEqual(lo);
    expect(hue(spectrumColour(nm))).toBeLessThanOrEqual(hi);
  });

  it('keeps every colour light enough for the dark lines, with no strong red', () => {
    for (let nm = 380; nm <= 700; nm += 0.5) {
      const colour = spectrumColour(nm);
      expect((luminance(colour) + 0.05) / (luminance(INK) + 0.05)).toBeGreaterThan(5);
      const [r, g, b] = rgb(colour);
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const saturation = (max - min) / (255 - Math.abs(max + min - 255));
      if (hue(colour) <= 20 || hue(colour) >= 345) expect(saturation).toBeLessThan(0.7);
    }
  });

  interface Picture {
    key: string;
    fills: { colour: number; x: number; width: number }[];
    lines: [number, number, number, number][];
  }
  interface Shown {
    key: string;
    visible: boolean;
    alpha: number;
    destroyed: boolean;
  }
  /** A scene that records what is baked into each picture and what is then shown. */
  function starlight(init: MiniGameInit, highContrast = false) {
    const baked: Picture[] = [];
    const images: Shown[] = [];
    const textures = new Set<string>();
    const drawn: Picture[] = [];
    h = createSceneHarness(StarBarcodeGame, { init, browserButtons: true });
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && highContrast ? 'true' : null),
    };
    const scene = h.scene as unknown as {
      add: { graphics: () => unknown; image: (x: number, y: number, key: string) => unknown };
      textures: unknown;
    };
    const chain = <T extends object>(t: T): T => {
      const proxy: T = new Proxy(t, {
        get: (o, k) => (k in o ? (o as never)[k] : k === 'then' ? undefined : () => proxy),
      });
      return proxy;
    };
    scene.textures = {
      exists: (key: string) => textures.has(key),
      remove: (key: string) => textures.delete(key),
    };
    scene.add.graphics = () => {
      const picture: Picture = { key: '', fills: [], lines: [] };
      drawn.push(picture);
      let colour = 0;
      const g: unknown = chain({
        fillStyle: (c: number) => ((colour = c), g),
        fillRect: (x: number, _y: number, width: number) => (
          picture.fills.push({ colour, x, width }),
          g
        ),
        lineBetween: (...a: [number, number, number, number]) => (picture.lines.push(a), g),
        generateTexture: (key: string) => {
          textures.add(key);
          baked.push({ ...picture, key });
          return g;
        },
      });
      return g;
    };
    scene.add.image = (_x, _y, key) => {
      const shown: Shown = { key, visible: true, alpha: 1, destroyed: false };
      images.push(shown);
      const image: unknown = chain({
        setVisible: (v: boolean) => ((shown.visible = v), image),
        setAlpha: (a: number) => ((shown.alpha = a), image),
        destroy: () => (shown.destroyed = true),
      });
      return image;
    };
    h.create();
    const picture = (name: string): Picture => baked.filter((p) => p.key.endsWith(name)).at(-1)!;
    const image = (name: string): Shown =>
      images.filter((i) => i.key.endsWith(name) && !i.destroyed).at(-1)!;
    return { baked, drawn, images, textures, picture, image };
  }
  /** x of every full dark line (not a doublet bracket) in a picture, ascending. */
  const darkXs = (p: Picture): number[] =>
    p.lines
      .filter(([x1, , x2]) => x1 === x2)
      .map(([x]) => x)
      .sort((a, b) => a - b);
  const xsOf = (nms: readonly number[]): number[] => layoutLines(nms).flatMap((m) => [...m.xs]);

  it('bakes the star as a rainbow on the scale, its dark lines at the same places', () => {
    const s = starlight(mk());
    const stage = s.picture('barcode-stage');
    for (const nm of [400, 470, 530, 580, 650]) {
      // Design x of a wavelength: 3 px for each nm, 160 at 380 nm.
      const x = 160 + (nm - 380) * 3;
      const column = stage.fills.find((f) => f.width === 1 && f.x === x)!;
      expect(column.colour).toBe(spectrumColour(nm + 1 / 6));
    }
    expect(darkXs(stage)).toEqual(xsOf(mysteryLines(priv().round as never)));
  });

  /** The ends of every doublet bracket in the lines of a picture. */
  const brackets = (lines: Picture['lines']): [number, number][] =>
    lines.filter(([x1, , x2]) => x1 !== x2).map(([x1, , x2]) => [x1, x2]);

  it('draws each line of a helium and sodium star where its element row draws it', () => {
    const s = starlight(mk({ seed: 4 }));
    expect([...(priv().round.elements as ElementId[])].sort()).toEqual(['helium', 'sodium']);
    const stage = s.picture('barcode-stage');
    for (const e of ['helium', 'sodium'] as const) {
      const row = darkXs(s.picture(`barcode-row-${e}`));
      expect(darkXs(stage)).toEqual(expect.arrayContaining(row));
    }
    // One bracket, under sodium's own pair.
    expect(brackets(stage.lines)).toEqual(brackets(s.picture('barcode-row-sodium').lines));
    expect(brackets(stage.lines)).toHaveLength(1);
  });

  it('does the same in high contrast', () => {
    const s = starlight(mk({ seed: 4 }), true);
    emit('keydown-TWO');
    emit('keydown-THREE');
    const lines = s.drawn[0]!.lines;
    // The top of each strip: the star, then the helium and sodium rows.
    const at = (y: number): Picture => ({
      key: '',
      fills: [],
      lines: lines.filter(([, y1]) => y1 === y),
    });
    const star = darkXs(at(180));
    for (const y of [320, 360]) {
      expect(darkXs(at(y)).length).toBeGreaterThan(0);
      expect(star).toEqual(expect.arrayContaining(darkXs(at(y))));
    }
  });

  it('bakes one row for each element, shown only while it is picked', () => {
    const s = starlight(mk({ reducedMotion: true }));
    for (const e of ELEMENT_IDS) {
      expect(darkXs(s.picture(`barcode-row-${e}`))).toEqual(xsOf(ELEMENT_LINES_NM[e]));
      expect(s.image(`barcode-row-${e}`).visible).toBe(false);
    }
    emit('keydown-TWO');
    expect(s.image('barcode-row-helium')).toMatchObject({ visible: true, alpha: 1 });
    expect(s.image('barcode-row-sodium').visible).toBe(false);
    emit('keydown-TWO');
    expect(s.image('barcode-row-helium').visible).toBe(false);
    // Picking never paints anything again.
    expect(s.baked).toHaveLength(1 + ELEMENT_IDS.length);
  });

  it('fades a picked row in, and shows it whole when reduced motion comes on', () => {
    const s = starlight(mk());
    emit('keydown-ONE');
    expect(s.image('barcode-row-hydrogen')).toMatchObject({ visible: true, alpha: 0 });
    (h!.scene as unknown as { onReducedMotionChange(on: boolean): void }).onReducedMotionChange(
      true,
    );
    expect(s.image('barcode-row-hydrogen').alpha).toBe(1);
  });

  it('paints the new star for round 2 and removes every picture on shutdown', () => {
    const s = starlight(mk());
    const first = darkXs(s.picture('barcode-stage'));
    for (const e of priv().round.elements) emit(keyFor(e));
    emit('keydown-ENTER');
    const second = darkXs(s.picture('barcode-stage'));
    expect(second).toEqual(xsOf(mysteryLines(priv().round as never)));
    expect(second).not.toEqual(first);
    expect(s.images.filter((i) => !i.destroyed)).toHaveLength(1 + ELEMENT_IDS.length);
    expect(s.textures.size).toBe(1 + ELEMENT_IDS.length);
    h!.shutdown();
    expect(s.images.filter((i) => !i.destroyed)).toHaveLength(0);
    expect(s.textures.size).toBe(0);
  });

  it('in high contrast draws plain shapes and no pictures', () => {
    const s = starlight(mk(), true);
    emit('keydown-ONE');
    expect(s.images).toHaveLength(0);
    expect(s.baked).toHaveLength(0);
    expect(s.drawn).toHaveLength(1);
  });

  /**
   * A window of this size, as the browser would lay it out: the probe takes its CSS width, and the
   * game hears of the resize.
   */
  const windowOf = (w: number, ht: number, scale: number): void => {
    const probe = byAttr('data-barcode-crowded');
    const width = /(?:^|;)width:([^;]+);/.exec(cssOf(probe))![1]!;
    Object.assign(probe, { offsetWidth: px(width, w, ht, scale) });
    (h!.scene as unknown as { game: { scale: FakeEmitter } }).game.scale.emit('resize');
    flushFrames();
  };
  /** From the left edge of the strip's columns to the right edge of the last one, in design px. */
  const extent = (fills: Picture['fills']): [number, number] => {
    const xs = fills.filter((f) => f.width === 1).map((f) => f.x);
    return [Math.min(...xs), Math.max(...xs) + 1];
  };
  /** Design x of the ruler's ticks, one for each number. */
  const ticks = (stage: Picture): number[] =>
    stage.fills.filter((f) => f.width === 2).map((f) => f.x + 1);
  const RULER = [400, 450, 500, 550, 600, 650, 700];
  /** Where the ruler's numbers are anchored, in design px. */
  const numbers = (w: number, ht: number, scale: number): number[] =>
    RULER.map((nm) => {
      const left = /(?:^|;)left:([^;]+);/.exec(cssOf(byText(String(nm))))![1]!;
      const inPx = left.replace(/([\d.]+)%/g, (_, p: string) => `${(Number(p) / 100) * w}px`);
      return px(inPx, w, ht, scale) / (w / 1280);
    });

  it.each([
    [480, 270],
    [560, 315],
    [600, 338],
  ])('passes every strip between the corner buttons at %ix%i, largest text', (w, ht) => {
    stubFrames();
    const s = starlight(mk({ difficulty: 'gentle' }));
    for (const e of priv().round.elements) emit(keyFor(e));
    emit('keydown-ENTER');
    windowOf(w, ht, 2);
    // Keep going is the widest button on the left: .5rem in, with a focus ring 5px out.
    const keep = cssOf(all().find((n) => n.attrs['data-keep-going'] !== undefined));
    const most = /max-width:([^;]+);/.exec(keep)![1]!;
    const left = px(`calc(.5rem + ${most})`, w, ht, 2) + 5;
    // Menu, top right: 76px wide and .5rem in (measured), and its focus ring.
    const right = w - 16 - 76 - 5;
    const d = w / 1280;
    for (const name of ['barcode-stage', ...ELEMENT_IDS.map((e) => `barcode-row-${e}`)]) {
      const [from, to] = extent(s.picture(name).fills);
      // The star's frame is 6px wider than its light on each side.
      expect((from - 6) * d).toBeGreaterThan(left);
      expect((to + 6) * d).toBeLessThan(right);
    }
  });

  it('keeps the dark lines, ticks and ruler numbers level when the strips narrow and widen', () => {
    stubFrames();
    const s = starlight(mk({ seed: 4 }));
    const names = ['barcode-stage', ...ELEMENT_IDS.map((e) => `barcode-row-${e}`)];
    const wide = names.map((n) => s.picture(n));
    windowOf(480, 270, 2);
    const stage = s.picture('barcode-stage');
    const [from, to] = extent(stage.fills);
    expect(to - from).toBeLessThan(960);
    const xAt = (nm: number): number => from + ((nm - 380) / 320) * (to - from);
    ticks(stage).forEach((x, i) => expect(x).toBeCloseTo(xAt(RULER[i]!)));
    numbers(480, 270, 2).forEach((x, i) => expect(x).toBeCloseTo(xAt(RULER[i]!), 0));
    for (const e of ELEMENT_IDS) {
      const row = s.picture(`barcode-row-${e}`);
      expect(extent(row.fills)).toEqual([from, to]);
      // A single line stands at its wavelength; a pair stands round it, as far apart as ever.
      const marks = layoutLines(ELEMENT_LINES_NM[e]);
      const want = marks.flatMap((m) => {
        const mid = (m.xs[0]! + m.xs.at(-1)!) / 2;
        const nm = 380 + (mid - 160) / 3;
        return m.xs.map((x) => xAt(nm) + (x - mid));
      });
      darkXs(row).forEach((x, i) => expect(x).toBeCloseTo(want[i]!));
      expect(darkXs(row)).toHaveLength(want.length);
    }
    for (const e of ['helium', 'sodium'] as const)
      expect(darkXs(stage)).toEqual(expect.arrayContaining(darkXs(s.picture(`barcode-row-${e}`))));
    expect(brackets(stage.lines)).toEqual(brackets(s.picture('barcode-row-sodium').lines));
    expect(stage.fills.find((f) => f.width === 1 && f.x === from)!.colour).toBe(
      spectrumColour(380 + (0.5 * 320) / (to - from)),
    );

    windowOf(960, 540, 2);
    expect(names.map((n) => s.picture(n))).toEqual(wide);
    numbers(960, 540, 2).forEach((x, i) => expect(x).toBeCloseTo(160 + (RULER[i]! - 380) * 3, 0));
  });

  it('narrows the high contrast strips too, and pictures baked after the switch', () => {
    stubFrames();
    const s = starlight(mk({ seed: 4 }), true);
    const plain = s.drawn[0]!;
    const before = plain.fills.length;
    windowOf(480, 270, 2);
    const fills = plain.fills.slice(before);
    // The star's band and the four rows.
    expect(fills.map((f) => [f.x, f.width])).toEqual(Array(5).fill([350, 660]));
    (h!.scene as unknown as { onHighContrastChange(on: boolean): void }).onHighContrastChange(
      false,
    );
    for (const name of ['barcode-stage', 'barcode-row-sodium'])
      expect(extent(s.picture(name).fills)).toEqual([350, 1010]);
  });

  it('keeps five pictures through narrow, wide and high contrast switches, none after', () => {
    stubFrames();
    const s = starlight(mk());
    const contrast = (on: boolean): void =>
      (h!.scene as unknown as { onHighContrastChange(on: boolean): void }).onHighContrastChange(on);
    for (let i = 0; i < 3; i += 1) {
      windowOf(480, 270, 2);
      contrast(true);
      windowOf(960, 540, 2);
      contrast(false);
      windowOf(480, 270, 2);
      windowOf(960, 540, 2);
    }
    expect(s.textures.size).toBe(5);
    expect(s.images.filter((i) => !i.destroyed)).toHaveLength(5);
    h!.shutdown();
    expect(s.textures.size).toBe(0);
    expect(s.images.filter((i) => !i.destroyed)).toHaveLength(0);
  });

  it.each([
    [480, 270, 1],
    [640, 360, 2],
    [960, 540, 2],
    [1280, 720, 2],
  ])('leaves the strips wide at %ix%i, text x%i', (w, ht, scale) => {
    stubFrames();
    const s = starlight(mk());
    windowOf(w, ht, scale);
    expect(extent(s.picture('barcode-stage').fills)).toEqual([160, 1120]);
    expect(s.baked).toHaveLength(1 + ELEMENT_IDS.length);
  });

  it('in high contrast keeps the star lines inside the band, with room for a pair bracket', () => {
    const s = starlight(mk(), true);
    const star = s.drawn[0]!.lines.filter(([, y1]) => y1 === 180);
    expect(star.length).toBeGreaterThan(0);
    // The band ends at 240; a bracket needs the last 6 px.
    for (const [, , , y2] of star) expect(y2).toBe(234);
  });
});

describe('StarBarcodeGame follows high contrast mid-game (T-1997)', () => {
  type Live = Record<string, unknown>;
  type Game = Priv & {
    roundNo: number;
    awaitingRetry: boolean;
    lastToggled: ElementId | null;
    fade: { k: number };
    buttons: Map<ElementId, { disabled?: boolean }>;
    checkButton: { disabled?: boolean };
    onHighContrastChange(on: boolean): void;
  };

  /**
   * Builds the game in a mode. What is on screen is kept: what each texture was painted with, every
   * live picture with its place, and every live Graphics with its paint since the last clear.
   */
  function open(hc: boolean, init: MiniGameInit) {
    h = createSceneHarness(StarBarcodeGame, { init, browserButtons: true });
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    const textures = new Map<string, unknown[]>();
    const images = new Set<Live>();
    const layers = new Set<{ depth: number; calls: unknown[] }>();
    const scene = h.scene as unknown as { textures: unknown; add: Live };
    scene.textures = {
      exists: (key: string) => textures.has(key),
      remove: (key: string) => void textures.delete(key),
    };
    scene.add.graphics = () => {
      const layer = { depth: 0, calls: [] as unknown[] };
      layers.add(layer);
      const g: unknown = new Proxy(() => g, {
        get: (_t, m) =>
          m === 'then'
            ? undefined
            : (...a: unknown[]) => {
                if (m === 'generateTexture')
                  textures.set(String(a[0]), [...layer.calls, a.slice(1)]);
                else if (m === 'destroy') layers.delete(layer);
                else if (m === 'clear') layer.calls.length = 0;
                else if (m === 'setDepth') layer.depth = a[0] as number;
                else layer.calls.push([m, ...a]);
                return g;
              },
      });
      return g;
    };
    scene.add.image = (_x: number, _y: number, key: string) => {
      const one: Live = { key };
      images.add(one);
      const node: unknown = new Proxy(
        {},
        {
          get: (_t, m) =>
            m === 'then' || m === 'once'
              ? undefined
              : (...a: unknown[]) => {
                  if (m === 'destroy') images.delete(one);
                  // A repaint re-sets the texture the picture already shows.
                  else if (m === 'setTexture') one.key = a[0];
                  else one[String(m)] = a;
                  return node;
                },
        },
      );
      return node;
    };
    bus = new FakeEmitterCtor();
    (h.scene as unknown as { registry: { events: unknown } }).registry.events = bus;
    h.create();
    const game = h.scene as unknown as Game;
    const snapshot = () =>
      structuredClone({
        textures: Object.fromEntries([...textures].sort(([a], [b]) => a.localeCompare(b))),
        images: [...images],
        layers: [...layers],
        // Each baked picture listens for the scene's end, so this too depends on the mode.
        listeners: h!.sceneListeners(),
      });
    return { game, textures, images, layers, snapshot };
  }

  const solve = (): void => {
    for (const e of priv().round.elements) emit(keyFor(e));
    emit('keydown-ENTER');
  };
  const miss = (): void => {
    emit(keyFor(wrongElement()));
    emit('keydown-ENTER');
    expect(h!.panelButton('Try again')?.hidden).toBe(false);
  };
  const stages: [string, () => void][] = [
    ['before the first pick', () => {}],
    [
      'with two picks',
      () => {
        emit('keydown-ONE');
        emit('keydown-THREE');
      },
    ],
    [
      'with the hint open',
      () => {
        emit('keydown-TWO');
        h!.click(h!.panelButton('Hint'));
      },
    ],
    [
      'in round 2 with a pick',
      () => {
        solve();
        emit('keydown-FOUR');
      },
    ],
    ['with the Try again panel open', miss],
    [
      'after Try again',
      () => {
        miss();
        h!.click(h!.panelButton('Try again'));
      },
    ],
    [
      'after the win',
      () => {
        solve();
        solve();
        expect(h!.results).toHaveLength(1);
      },
    ],
  ];

  const untouched = (g: Game) =>
    structuredClone({
      round: g.round,
      picked: g.picked,
      rest: [g.roundNo, g.awaitingRetry, g.lastToggled, g.fade.k],
      off: [...g.buttons.values(), g.checkButton].map((b) => b.disabled ?? false),
      dom: h!.domSnapshot(),
      focus: (document as unknown as { activeElement?: FakeNode }).activeElement?.textContent,
      nodes: h!.liveDomNodes(),
      timers: h!.timers.length,
      tweens: h!.tweens.length,
      cues: h!.cues,
    });

  describe.each([false, true])('reducedMotion %s', (reducedMotion) => {
    it.each(stages)('paints as a fresh build of either mode, %s', (_name, play) => {
      const fresh = [false, true].map((hc) => {
        const one = open(hc, mk({ reducedMotion }));
        play();
        const got = one.snapshot();
        h!.shutdown();
        h!.restore();
        return got;
      });
      expect(fresh[0]!.images).toHaveLength(1 + ELEMENT_IDS.length);
      expect(fresh[0]!.layers).toHaveLength(0);
      expect(fresh[1]!.images).toHaveLength(0);
      expect(fresh[1]!.layers).toHaveLength(1);
      // Under the win sparkle (depth 10).
      expect(fresh[1]!.layers[0]!.depth).toBeLessThan(10);

      for (const startedHigh of [false, true]) {
        const live = open(startedHigh, mk({ reducedMotion }));
        play();
        const before = untouched(live.game);
        for (const on of [!startedHigh, startedHigh]) {
          live.game.onHighContrastChange(on);
          expect(live.snapshot()).toEqual(fresh[on ? 1 : 0]);
          expect(untouched(live.game)).toEqual(before);
        }
        h!.shutdown();
        h!.restore();
      }
    });
  });

  it('adds nothing however often it switches after a win, and shutdown removes all', () => {
    const live = open(false, mk());
    solve();
    solve();
    const counts = (): number[] => [
      live.images.size,
      live.textures.size,
      live.layers.size,
      h!.liveDomNodes(),
      h!.windowListeners(),
      h!.sceneListeners(),
      h!.timers.length,
      h!.tweens.length,
    ];
    const before = counts();
    for (let i = 0; i < 8; i += 1) live.game.onHighContrastChange(i % 2 === 0);
    expect(counts()).toEqual(before);
    for (const on of [true, false, true]) live.game.onHighContrastChange(on);
    h!.shutdown();
    expect(live.images.size).toBe(0);
    expect(live.textures.size).toBe(0);
    expect(live.layers.size).toBe(0);
    expect(h!.liveDomNodes()).toBe(0);
    expect(h!.windowListeners()).toBe(0);
    expect(h!.sceneListeners()).toBe(0);
  });
});
