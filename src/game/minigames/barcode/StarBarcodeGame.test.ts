import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../../story/types';
import type { FakeEmitter, FakeNode } from '../testing/sceneHarness';

vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());

vi.mock('../winSparkle', () => ({ winSparkle: vi.fn() }));
const { winSparkle } = await import('../winSparkle');
const { createSceneHarness, FakeEmitter: FakeEmitterCtor } =
  await import('../testing/sceneHarness');
const { StarBarcodeGame, layoutLines, DOUBLET_GAP_PX } = await import('./StarBarcodeGame');
const { createSoundCaption, CAPTION_CLEAR } = await import('../../ui/SoundCaption');
const { ELEMENT_IDS, ELEMENT_LINES_NM, makeRound } = await import('../../../core/spectralLines');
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
