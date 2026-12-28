import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit } from '../../../story/types';
import type { FakeDocument, FakeNode } from '../testing/sceneHarness';

vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());
vi.mock('../winSparkle', () => ({ winSparkle: vi.fn() }));

const { winSparkle } = await import('../winSparkle');

const { createSceneHarness } = await import('../testing/sceneHarness');
const { ColourPickGame } = await import('./ColourPickGame');
const { wavelengthToHex } = await import('../../../core/colourpick');

const init = {
  chapterId: 'ch04-escape-into-the-vacuum',
  spec: {
    id: 'ch04.game',
    family: 'colour-pick',
    mission: 'Find Garry',
    howToPlay: 'Pick',
    hint: 'Look for the star.',
  },
  difficulty: 'normal',
  reducedMotion: false,
  seed: 3,
} as MiniGameInit;

let h: ReturnType<typeof createSceneHarness<InstanceType<typeof ColourPickGame>>>;
afterEach(() => {
  h?.restore();
  vi.mocked(winSparkle).mockClear();
});

function root(): InstanceType<typeof FakeNode> {
  const doc = (globalThis as unknown as { document: InstanceType<typeof FakeDocument> }).document;
  return doc.body.all().find((n) => n.attrs['data-colourpick'] !== undefined) as InstanceType<
    typeof FakeNode
  >;
}

function particles(): InstanceType<typeof FakeNode>[] {
  const grid = root()
    .all()
    .find((n) => n.attrs['aria-label'] === 'Particles');
  return grid ? [...grid.children] : [];
}

/** A wrong pick: click each particle until the shared panel appears (Garry may be any of them). */
function wrongPick(): void {
  const s = h.scene as unknown as { round: { candidates: { id: number; shape: string }[] } };
  const idx = s.round.candidates.findIndex((c) => c.shape !== 'star');
  h.click(particles()[idx]);
}

function rightPick(): void {
  const s = h.scene as unknown as { round: { candidates: { id: number; shape: string }[] } };
  const idx = s.round.candidates.findIndex((c) => c.shape === 'star');
  h.click(particles()[idx]);
}

function liveText(): string {
  const regions = root()
    .all()
    .filter((n) => n.attrs['aria-live'] !== undefined);
  expect(regions).toHaveLength(1);
  return regions[0]?.textContent ?? '';
}

describe('ColourPickGame', () => {
  it('opens the shared panel after 3 wrong picks in round 2; Retry stays in round 2', () => {
    h = createSceneHarness(ColourPickGame, { init });
    h.create();
    rightPick();
    expect(liveText()).toContain('Round 2 of 3');
    wrongPick();
    wrongPick();
    expect(h.panelButton('Try again')).toBeUndefined();
    wrongPick();
    expect(h.panelButton('Try again')?.hidden).toBe(false);
    h.click(h.panelButton('Try again'));
    expect(liveText()).toContain('Round 2 of 3');
    wrongPick();
    wrongPick();
    wrongPick();
    expect(h.panelButton('Try again')?.hidden).toBe(false);
    expect(h.panelButton('Skip for now')?.hidden).toBe(false);
    h.click(h.panelButton('Skip for now'));
    expect(h.results.at(-1)?.outcome).toBe('skipped');
    h.shutdown();
    expect(h.liveDomNodes()).toBe(0);
  });

  it('ignores picks while the retry panel is open, and works again after Retry', () => {
    h = createSceneHarness(ColourPickGame, { init });
    h.create();
    wrongPick();
    wrongPick();
    wrongPick();
    const failed = (): number => (h.scene as unknown as { failedAttempts: number }).failedAttempts;
    expect(failed()).toBe(1);
    wrongPick();
    expect(failed()).toBe(1);
    const skip = h.panelButton('Skip for now');
    expect(skip).toBeTruthy();
    expect(skip?.hidden).toBe(true);
    rightPick();
    expect((h.scene as unknown as { roundIndex: number }).roundIndex).toBe(0);
    expect(h.results).toHaveLength(0);
    h.click(h.panelButton('Try again'));
    rightPick();
    expect(liveText()).toContain('Round 2 of 3');
  });

  it('a scene restart while the panel is open lets picks register again', () => {
    h = createSceneHarness(ColourPickGame, { init });
    h.create();
    wrongPick();
    wrongPick();
    wrongPick();
    expect(h.panelButton('Try again')?.hidden).toBe(false);
    h.shutdown();
    h.create();
    rightPick();
    expect(liveText()).toContain('Round 2 of 3');
  });

  it('after Skip, a further pick reports no second result', () => {
    h = createSceneHarness(ColourPickGame, { init });
    h.create();
    wrongPick();
    wrongPick();
    wrongPick();
    h.click(h.panelButton('Try again'));
    wrongPick();
    wrongPick();
    wrongPick();
    h.click(h.panelButton('Skip for now'));
    expect(h.results).toHaveLength(1);
    rightPick();
    wrongPick();
    expect(h.results).toHaveLength(1);
  });

  it('number keys pick the particle in that position: the right key wins, repeats and the panel are ignored', () => {
    h = createSceneHarness(ColourPickGame, { init });
    h.create();
    const round = (): { candidates: { shape: string }[] } =>
      (h.scene as unknown as { round: { candidates: { shape: string }[] } }).round;
    particles().forEach((b, i) => {
      expect(b.attrs['aria-keyshortcuts']).toBe(String(i + 1));
      expect(b.attrs['aria-label']).toMatch(/^Particle \d, \w+ shape$/);
      const num = b.children.find((c) => c.attrs['aria-hidden'] === 'true' && c.tag === 'span');
      expect(num?.textContent).toBe(String(i + 1));
    });
    for (let r = 0; r < 3; r++) {
      const idx = round().candidates.findIndex((c) => c.shape === 'star');
      h.press(String(idx + 1));
    }
    expect(h.results.filter((x) => x.outcome === 'won')).toHaveLength(1);
    h.shutdown();
    expect(h.listenedKeys()).toEqual([]);
    h.create();
    // Open the panel with three wrong keys; a right key (and a repeat) then does nothing.
    const wrongKey = (): string =>
      String(round().candidates.findIndex((c) => c.shape !== 'star') + 1);
    h.press(wrongKey());
    h.press(wrongKey(), 2);
    expect((h.scene as unknown as { wrongInRound: number }).wrongInRound).toBe(2);
    h.press(wrongKey());
    expect(h.panelButton('Try again')?.hidden).toBe(false);
    h.press(String(round().candidates.findIndex((c) => c.shape === 'star') + 1));
    expect((h.scene as unknown as { roundIndex: number }).roundIndex).toBe(0);
  });

  it('a scene restart starts again at round 1', () => {
    h = createSceneHarness(ColourPickGame, { init });
    h.create();
    rightPick();
    h.shutdown();
    h.create();
    expect(liveText()).toContain('Round 1 of 3');
  });

  it('a scene restart clears the free wrong picks: 2 + 2 wrong picks do not open the panel', () => {
    h = createSceneHarness(ColourPickGame, { init });
    h.create();
    wrongPick();
    wrongPick();
    expect(h.panelButton('Try again')).toBeUndefined();
    h.shutdown();
    h.create();
    wrongPick();
    wrongPick();
    const retry = h.panelButton('Try again');
    expect(retry === undefined || retry.hidden === true).toBe(true);
    wrongPick();
    expect(h.panelButton('Try again')?.hidden).toBe(false);
  });

  it('takes three correct picks to win, announcing the round, and keeps the round on a wrong pick', () => {
    h = createSceneHarness(ColourPickGame, { init });
    h.create();
    expect(liveText()).toContain('Round 1 of 3');
    wrongPick();
    wrongPick();
    expect(liveText()).toContain('star');
    expect(liveText()).not.toContain('Round 2');
    expect(h.panelButton('Try again')).toBeUndefined();
    expect(h.results).toHaveLength(0);
    rightPick();
    expect(liveText()).toContain('Round 2 of 3');
    wrongPick();
    expect(h.results).toHaveLength(0);
    rightPick();
    expect(liveText()).toContain('Round 3 of 3');
    expect(h.results).toHaveLength(0);
    expect(winSparkle).not.toHaveBeenCalled();
    rightPick();
    expect(h.results.filter((r) => r.outcome === 'won')).toHaveLength(1);
    expect(winSparkle).toHaveBeenCalledTimes(1);
    expect(vi.mocked(winSparkle).mock.calls[0]?.[3]).toBe(false);
    // The centre of the 1280x720 world.
    expect(vi.mocked(winSparkle).mock.calls[0]?.slice(1, 3)).toEqual([640, 360]);
    h.shutdown();
    expect(h.liveDomNodes()).toBe(0);
    expect(h.windowListeners()).toBe(0);
  });

  it('scrolls on a child that takes pointer events, not on the click-through root', () => {
    h = createSceneHarness(ColourPickGame, { init });
    h.create();
    const r = root();
    expect(r.style.cssText).toContain('pointer-events:none');
    expect(r.style.cssText).not.toContain('overflow');
    const scroller = r.all().find((n) => n.attrs['data-colourpick-scroll'] !== undefined);
    expect(scroller?.style.cssText).toContain('overflow:auto');
    expect(scroller?.style.cssText).toContain('pointer-events:auto');
  });
});

type RoundView = { round: { candidates: { id: number }[] }; roundIndex: number };

describe('ColourPickGame gentle level and retry reseed', () => {
  it('a gentle init deals 4 particle buttons', () => {
    h = createSceneHarness(ColourPickGame, { init: { ...init, difficulty: 'gentle' } });
    h.create();
    expect(particles()).toHaveLength(4);
  });

  it('Try it easier from round 2 keeps round 2 and shows 4 particles', () => {
    h = createSceneHarness(ColourPickGame, { init });
    h.create();
    expect(particles()).toHaveLength(6);
    rightPick();
    expect(liveText()).toContain('Round 2 of 3');
    wrongPick();
    wrongPick();
    wrongPick();
    const easier = h.panelButton('Try it easier');
    expect(easier).toBeTruthy();
    h.click(easier);
    expect(liveText()).toContain('Round 2 of 3');
    expect((h.scene as unknown as RoundView).roundIndex).toBe(1);
    expect(particles()).toHaveLength(4);
  });

  it('Retry deals a different round at the same round index', () => {
    h = createSceneHarness(ColourPickGame, { init });
    h.create();
    rightPick();
    const view = h.scene as unknown as RoundView;
    const before = view.round;
    wrongPick();
    wrongPick();
    wrongPick();
    h.click(h.panelButton('Try again'));
    expect(view.roundIndex).toBe(1);
    expect(liveText()).toContain('Round 2 of 3');
    expect(view.round).not.toEqual(before);
  });
});

describe('ColourPickGame win sparkle position', () => {
  it('puts the win sparkle mid-world, not mid-buffer, on a 2560x1440 scale', () => {
    h = createSceneHarness(ColourPickGame, { init });
    (h.scene as unknown as { scale: unknown }).scale = { width: 2560, height: 1440 };
    h.create();
    rightPick();
    rightPick();
    rightPick();
    expect(vi.mocked(winSparkle).mock.calls[0]?.slice(1, 3)).toEqual([640, 360]);
  });
});

describe('ColourPickGame win line on screen', () => {
  type Box = InstanceType<typeof FakeNode> & { offsetTop: number; scrollTop: number };

  /** Fake layout: the scroller is 720 tall and was scrolled; the line's top is `msgTop`. */
  function winWithLineAt(msgTop: number): { scroller: Box; msg: Box } {
    h = createSceneHarness(ColourPickGame, { init });
    h.create();
    const all = root().all();
    const scroller = all.find((n) => n.attrs['data-colourpick-scroll'] !== undefined) as Box;
    const msg = all.find((n) => n.attrs['aria-live'] !== undefined) as Box;
    Object.assign(scroller, { clientHeight: 720, scrollTop: 40 });
    Object.assign(msg, { offsetTop: msgTop, offsetHeight: 46 });
    rightPick();
    rightPick();
    expect(msg.style.order).toBe('');
    rightPick();
    expect(msg.textContent).toBe('You found Garry!');
    return { scroller, msg };
  }

  it('shows a line that is below the fold first, without moving it in the DOM', () => {
    const { scroller, msg } = winWithLineAt(747);
    expect(msg.style.order).toBe('-1');
    expect(scroller.scrollTop).toBe(0);
    // Moving a live region can lose the announcement: only its CSS order changes.
    expect(scroller.children.at(-1)).toBe(msg);
  });

  it('leaves the order alone when the line already fits, and scrolls back to the top', () => {
    const { scroller, msg } = winWithLineAt(396);
    expect(msg.style.order).toBe('');
    expect(scroller.scrollTop).toBe(0);
  });
});

describe('ColourPickGame line kept on screen at large text', () => {
  type Box = InstanceType<typeof FakeNode> & { offsetTop: number; scrollTop: number };
  /** Fake layout: where the line's top is with the roomy margins and with them dropped. */
  const layout = { roomy: 0, tight: 0 };
  class FakeObserver {
    static all: FakeObserver[] = [];
    live = true;
    readonly seen: unknown[] = [];
    constructor(readonly fire: () => void) {
      FakeObserver.all.push(this);
    }
    observe(node: unknown): void {
      this.seen.push(node);
    }
    disconnect(): void {
      this.live = false;
    }
  }
  const frames = new Map<number, () => void>();
  let frameId = 0;
  const flush = (): void => {
    const due = [...frames.values()];
    frames.clear();
    for (const fn of due) fn();
  };

  beforeEach(() => {
    FakeObserver.all = [];
    frames.clear();
    vi.stubGlobal('ResizeObserver', FakeObserver);
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
      frames.set(++frameId, fn);
      return frameId;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => void frames.delete(id));
  });
  afterEach(() => void vi.unstubAllGlobals());

  /** A 720 tall scroller; the line is 46 tall. */
  function start(roomy: number, tight: number): { scroller: Box; how: Box; msg: Box } {
    h = createSceneHarness(ColourPickGame, { init });
    h.create();
    const all = root().all();
    const scroller = all.find((n) => n.attrs['data-colourpick-scroll'] !== undefined) as Box;
    const how = all.find((n) => n.tag === 'p' && n.textContent === 'Pick') as Box;
    const msg = all.find((n) => n.attrs['aria-live'] !== undefined) as Box;
    Object.assign(layout, { roomy, tight });
    Object.assign(scroller, { clientHeight: 720, scrollTop: 0 });
    Object.assign(msg, { offsetHeight: 46 });
    Object.defineProperty(msg, 'offsetTop', {
      get: () => (how.style.margin === '0' ? layout.tight : layout.roomy),
    });
    return { scroller, how, msg };
  }

  const resizes = (): number =>
    (
      h.scene as unknown as { game: { scale: { listenerCount(e: string): number } } }
    ).game.scale.listenerCount('resize');

  it('drops the paragraph margins so the round line and the hint fit, in their usual place', () => {
    const { how, msg } = start(747, 627);
    rightPick();
    expect(msg.textContent).toContain('Round 2 of 3');
    expect([how.style.margin, msg.style.margin, msg.style.order]).toEqual(['0', '0', '']);
    wrongPick();
    expect(msg.textContent).toContain('star');
    expect([how.style.margin, msg.style.margin, msg.style.order]).toEqual(['0', '0', '']);
  });

  it('leaves the roomy layout when the line fits, and gives it back when it fits again', () => {
    // It ends 14 above the fold, closer than the bottom padding: not cut off, so no scrolling.
    const { scroller, how, msg } = start(660, 300);
    wrongPick();
    expect([how.style.margin, msg.style.margin]).toEqual(['', '']);
    expect(scroller.scrollTop).toBe(0);
    layout.roomy = 747;
    layout.tight = 627;
    FakeObserver.all[0]?.fire();
    flush();
    expect([how.style.margin, msg.style.margin]).toEqual(['0', '0']);
    layout.roomy = 396;
    FakeObserver.all[0]?.fire();
    flush();
    expect([how.style.margin, msg.style.margin]).toEqual(['', '']);
  });

  it('keeps the line under the buttons in a tiny window and scrolls to it only when cut off', () => {
    const { scroller, msg } = start(900, 780);
    scroller.scrollTop = 40;
    wrongPick();
    expect(msg.style.order).toBe('');
    // The line ends at 780 + 46 in a 720 tall view; 24 more is the padding below it.
    expect(scroller.scrollTop).toBe(130);
    scroller.scrollTop = 200;
    wrongPick();
    expect(scroller.scrollTop).toBe(200);
  });

  it('gives a line below the fold its full padding, even when it is already in view', () => {
    const { scroller } = start(900, 780);
    // 106 shows the whole line, with nothing under it: the Privacy link would be on top of it.
    scroller.scrollTop = 115;
    wrongPick();
    expect(scroller.scrollTop).toBe(130);
  });

  it('brings a wrong-pick hint back after text or window size changes, not a round line', () => {
    const { scroller } = start(396, 300);
    const change = (roomy: number, tight: number): void => {
      Object.assign(layout, { roomy, tight });
      scroller.scrollTop = 0;
      FakeObserver.all[0]?.fire();
      flush();
    };
    // A round line stays put: the focused button must not be scrolled away from.
    change(900, 780);
    expect(scroller.scrollTop).toBe(0);
    change(396, 300);
    wrongPick();
    change(900, 780);
    expect(scroller.scrollTop).toBe(130);
  });

  it('places the win line again when text or window size changes after the win', () => {
    const { scroller, msg } = start(396, 300);
    rightPick();
    rightPick();
    rightPick();
    flush();
    expect(msg.style.order).toBe('');
    layout.roomy = 900;
    layout.tight = 780;
    scroller.scrollTop = 40;
    FakeObserver.all[0]?.fire();
    flush();
    expect(msg.style.order).toBe('-1');
    expect(scroller.scrollTop).toBe(0);
    layout.roomy = 396;
    // A moved canvas changes no size, so the scale manager's event must be heard too.
    (h.scene as unknown as { game: { scale: { emit(e: string): void } } }).game.scale.emit(
      'resize',
    );
    flush();
    expect(msg.style.order).toBe('');
  });

  type Measured = InstanceType<typeof FakeNode> & { offsetTop: number; offsetHeight: number };

  /** Fake layout: a mission line ending at 72 + `mission`, a frame `frame` tall, 105 tall buttons. */
  function placed(mission: number, frame = 360, intro?: string) {
    const spec = intro === undefined ? init.spec : { ...init.spec, intro };
    h = createSceneHarness(ColourPickGame, { init: { ...init, spec } });
    h.create();
    const line = (root().parentElement as InstanceType<typeof FakeNode>).querySelectorAll(
      '[data-mission]',
    )[0] as Measured;
    Object.assign(line, { offsetTop: 72, offsetHeight: mission });
    Object.assign(root(), { clientHeight: frame });
    for (const b of particles()) Object.assign(b, { offsetHeight: 105 });
    const grid = root()
      .all()
      .find((n) => n.attrs['aria-label'] === 'Particles') as Measured;
    // One row of them.
    Object.assign(grid, { offsetHeight: 105 });
    const scroller = root()
      .all()
      .find((n) => n.attrs['data-colourpick-scroll'] !== undefined) as InstanceType<typeof FakeNode>;
    return { line, scroller, grid };
  }

  /**
   * Fake layout: upright buttons wrap to two rows, 226 tall, or 202 with the cramped padding (three
   * rows, 347, while the group is still narrowed or closed up to miss the link). Sideways ones are
   * one row, 44 tall.
   */
  function twoRows(mission: number, frame: number) {
    const laid = placed(mission, frame);
    const sideways = (): boolean => particles()[0]?.style.minHeight === '44px';
    for (const b of particles()) {
      Object.defineProperty(b, 'offsetHeight', { get: () => (sideways() ? 44 : 105) });
    }
    Object.defineProperty(laid.grid, 'offsetHeight', {
      get: () => {
        if (sideways()) return 44;
        const { maxWidth, columnGap } = laid.grid.style;
        if (maxWidth || columnGap === '8px') return 347;
        return particles()[0]?.style.padding === '2px 8px' ? 202 : 226;
      },
    });
    return laid;
  }

  const minHeights = (): unknown[] => particles().map((b) => b.style.minHeight);

  it('turns the buttons sideways when only the first upright row fits under the line (T-2092)', () => {
    // 480x270 at the largest text: the line ends at 142, one row fits in the 128 left, two do not.
    const { scroller } = twoRows(70, 270);
    wrongPick();
    expect(minHeights()).toEqual(Array(6).fill('44px'));
    expect(scroller.style.top).toBe('142px');
    // The same answer the next time, not back and forth.
    wrongPick();
    expect(minHeights()).toEqual(Array(6).fill('44px'));
  });

  it('keeps the buttons upright when all their rows fit, whatever the link moved last time', () => {
    // 226 left under the line, just enough for both rows.
    const { grid } = twoRows(62, 360);
    wrongPick();
    expect(minHeights()).toEqual(Array(6).fill('72px'));
    // As keepOffLink leaves them: the next fit must not count these.
    Object.assign(grid.style, { maxWidth: '300px', columnGap: '8px' });
    wrongPick();
    expect(minHeights()).toEqual(Array(6).fill('72px'));
  });

  it('keeps the buttons upright, tighter, when only the tighter rows fit (T-2092)', () => {
    // 216 left under the line: the rows fit with the cramped padding (202), not with the usual (226).
    twoRows(62, 350);
    const paddings = (): unknown[] => particles().map((b) => b.style.padding);
    wrongPick();
    expect(minHeights()).toEqual(Array(6).fill('72px'));
    expect(paddings()).toEqual(Array(6).fill('2px 8px'));
    // The same answer the next time.
    wrongPick();
    expect(minHeights()).toEqual(Array(6).fill('72px'));
    expect(paddings()).toEqual(Array(6).fill('2px 8px'));
  });

  it('starts the scrolling box at the mission line, with the content where it was', () => {
    const { scroller } = placed(90);
    wrongPick();
    expect(scroller.style.top).toBe('162px');
    expect(scroller.style.paddingTop).toBe(
      'max(0px, calc(calc(5rem * var(--ui-scale,1)) - 162px))',
    );
    h.shutdown();
    const withIntro = placed(90, 360, 'Light travels in waves.');
    wrongPick();
    expect(withIntro.scroller.style.paddingTop).toBe(
      'max(0px, calc(calc(8rem * var(--ui-scale,1)) - 162px))',
    );
  });

  it('keeps room for a row of buttons under a mission line taller than the window', () => {
    const { scroller } = placed(300, 180);
    wrongPick();
    expect(scroller.style.top).toBe('75px');
  });

  it('turns the buttons sideways when none fits upright under the mission line, and back', () => {
    // 480x270 at the largest text: the mission line ends at 222 of 270.
    const { line, scroller } = placed(150, 270);
    for (const b of particles()) {
      Object.defineProperty(b, 'offsetHeight', {
        get: () => (b.style.minHeight === '44px' ? 44 : 105),
      });
    }
    const all = root().all();
    const grid = all.find((n) => n.attrs['aria-label'] === 'Particles') as Measured;
    const msg = all.find((n) => n.attrs['aria-live'] !== undefined) as Measured;
    Object.assign(grid, { offsetTop: 300 });
    Object.assign(msg, { offsetTop: 400, offsetHeight: 150 });
    Object.assign(scroller, { clientHeight: 48, scrollTop: 0 });
    // Inline and important, to beat the high-contrast ring rule too. An empty value takes it away.
    const ring: string[] = [];
    for (const b of particles()) {
      Object.assign(b.style, {
        setProperty: (name: string, value: string, priority: string) =>
          void ring.push(`${name}:${value}:${priority}`),
      });
    }
    const looks = (): unknown[][] =>
      particles().map((b) => [
        b.style.display,
        b.style.minWidth,
        b.style.minHeight,
        b.style.padding,
        b.children.find((c) => c.tag === 'svg')?.attrs.height,
      ]);
    wrongPick();
    // The box starts at the mission line, not above it.
    expect(scroller.style.top).toBe('222px');
    // Closing up the gaps must not widen them again.
    expect(scroller.style.gap).toBe('8px');
    expect(looks()).toEqual(Array(6).fill(['flex', '44px', '44px', '0 1px', '32']));
    // 44px buttons leave 2px each side of a 48px strip: the focus ring goes inside them.
    expect(ring.splice(0).slice(-6)).toEqual(Array(6).fill('outline-offset:-3px:important'));
    // At the end of the scroll the last line is whole, not cut off by the strip's top.
    expect(scroller.style.paddingBottom).toBe('4px');
    // The hint is read from its first words, not scrolled past them.
    expect((scroller as unknown as { scrollTop: number }).scrollTop).toBe(400);
    line.offsetHeight = 30;
    FakeObserver.all.at(-1)?.fire();
    flush();
    expect(looks().map((l) => [l[0], l[1], l[2], l[4]])).toEqual(
      Array(6).fill(['', '72px', '72px', '56']),
    );
    expect(particles()[0]?.style.padding).not.toBe('0 1px');
    expect(ring.slice(-6)).toEqual(Array(6).fill('outline-offset::'));
    expect(scroller.style.paddingBottom).toBe('24px');
    expect(scroller.style.top).toBe('102px');
  });

  it('moves the box when the mission line or the window changes, on each of two restarts', () => {
    for (let i = 0; i < 2; i++) {
      const { line, scroller } = placed(90);
      const observer = FakeObserver.all.at(-1) as FakeObserver;
      expect(observer.seen).toContain(line);
      line.offsetHeight = 60;
      observer.fire();
      flush();
      expect(scroller.style.top).toBe('132px');
      line.offsetHeight = 30;
      (h.scene as unknown as { game: { scale: { emit(e: string): void } } }).game.scale.emit(
        'resize',
      );
      flush();
      expect(scroller.style.top).toBe('102px');
      h.shutdown();
    }
  });

  it('closes up the gaps when the buttons and the line cannot be seen together', () => {
    const { scroller, msg } = start(900, 780);
    const grid = root()
      .all()
      .find((n) => n.attrs['aria-label'] === 'Particles') as Measured;
    const look = (): unknown[] => [scroller.style.gap, particles()[0]?.style.padding];
    // From the top of the buttons to the padding under the line: 780 + 46 + 24 - 660 = 190.
    Object.assign(grid, { offsetTop: 660 });
    Object.assign(scroller, { clientHeight: 189 });
    wrongPick();
    expect(look()).toEqual(['8px', '2px 8px']);
    Object.assign(scroller, { clientHeight: 190 });
    wrongPick();
    expect(look()).toEqual(['16px', '8px']);
    // A won game puts its line first instead: nothing to close up.
    Object.assign(scroller, { clientHeight: 189 });
    rightPick();
    rightPick();
    rightPick();
    expect(msg.style.order).toBe('-1');
    expect(look()).toEqual(['16px', '8px']);
  });

  type Rect = { left: number; top: number; right: number; bottom: number };
  type Laid = Omit<Box, 'getBoundingClientRect'> & { getBoundingClientRect: () => Rect };

  /**
   * Fake layout: a 625 wide scroller centred on 312.5 and the link as at 640x360 and the largest
   * text. A line is as wide as `wide`, or its width limit, and ends at `bottom`.
   */
  function withLink(intro = '') {
    const link = { left: 549, top: 308, right: 632, bottom: 352 };
    const node = { getBoundingClientRect: () => link };
    const spec = { ...init.spec, intro };
    h = createSceneHarness(ColourPickGame, { init: { ...init, spec } });
    Object.assign(document, {
      getElementById: (id: string) => (id === 'privacy-link' ? node : null),
      createRange: () => {
        let line: Laid;
        return {
          selectNodeContents: (n: Laid) => (line = n),
          getClientRects: () => [line.getBoundingClientRect()],
        };
      },
    });
    h.create();
    const all = root().all();
    const scroller = all.find((n) => n.attrs['data-colourpick-scroll'] !== undefined) as Box;
    const grid = all.find((n) => n.attrs['aria-label'] === 'Particles') as unknown as Laid;
    Object.assign(scroller, { scrollTop: 0 });
    const line = (el: Laid, wide: number, bottom: number) => {
      const size = { wide, bottom };
      el.getBoundingClientRect = () => {
        const limit = parseFloat(el.style.maxWidth ?? '') || size.wide;
        const half = Math.min(size.wide, limit) / 2;
        const at = size.bottom - scroller.scrollTop;
        const mid = 312.5 + (parseFloat(el.style.left ?? '') || 0);
        return { left: mid - half, right: mid + half, top: at - 40, bottom: at };
      };
      return size;
    };
    const msg = all.find((n) => n.attrs['aria-live'] !== undefined) as unknown as Laid;
    const how = all.find((n) => n.tag === 'p' && n.textContent === 'Pick') as unknown as Laid;
    const introP = all.find((n) => n.attrs['data-mini-intro'] !== undefined) as unknown as Laid | undefined;
    /** Six 76 wide buttons in one centred row, ending at `buttons.bottom`. */
    const buttons = { bottom: 400 };
    const row = (): Rect => {
      const half = (6 * 76 + 5 * parseFloat(grid.style.columnGap ?? '16')) / 2;
      const mid = 312.5 + (parseFloat(grid.style.left ?? '') || 0);
      const at = buttons.bottom - scroller.scrollTop;
      return { left: mid - half, right: mid + half, top: at - 90, bottom: at };
    };
    grid.getBoundingClientRect = row;
    particles().forEach((b, i) => {
      (b as unknown as Laid).getBoundingClientRect = () => {
        const left = row().left + i * (76 + parseFloat(grid.style.columnGap ?? '16'));
        return { ...row(), left, right: left + 76 };
      };
    });
    const again = (): void => {
      FakeObserver.all.at(-1)?.fire();
      flush();
    };
    return { link, node, scroller, grid, line, msg, how, introP, buttons, again };
  }

  it('narrows the lines that would be under the Privacy link and steps the buttons left of it', () => {
    const { link, node, grid, line, msg, how, introP, again } = withLink('Light is a wave.');
    line(introP as unknown as Laid, 577, 200);
    line(how, 577, 500);
    line(msg, 577, 420);
    again();
    expect(FakeObserver.all.at(-1)?.seen).toContain(node);
    expect(FakeObserver.all.at(-1)?.seen).toContain(introP);
    // 465 about the centre ends 4 left of the link. The intro ends above the link: left alone.
    expect([introP?.style.maxWidth, how.style.maxWidth, msg.style.maxWidth]).toEqual([
      '',
      '465px',
      '465px',
    ]);
    // The row closes up, then steps left by what it still reaches over.
    expect([grid.style.columnGap, grid.style.left]).toEqual(['8px', '-16px']);
    expect((particles()[5] as unknown as Laid).getBoundingClientRect().right).toBeLessThanOrEqual(545);
    // A larger window: the link is out of the way and the layout is the usual one.
    link.left = 1180;
    link.right = 1260;
    again();
    expect([how.style.maxWidth, msg.style.maxWidth]).toEqual(['', '']);
    expect([grid.style.columnGap, grid.style.left]).toEqual(['16px', '']);
  });

  it('steps a line left, at its own width, when there is room for that', () => {
    const { line, msg, again } = withLink();
    line(msg, 520, 420);
    again();
    // It ended at 572.5: 28 left, with its left end still inside the side padding.
    expect([msg.style.left, msg.style.maxWidth]).toEqual(['-28px', '']);
    again();
    expect(msg.style.left).toBe('-28px');
  });

  it('measures again after closing up: the roomy layout had a scrollbar, the tight one none', () => {
    const { scroller, line, msg, how, again } = withLink();
    line(msg, 520, 420);
    const rect = msg.getBoundingClientRect;
    // While the margins are roomy a scrollbar takes 15px, so the centred line is 7.5 further left.
    msg.getBoundingClientRect = () => {
      const r = rect();
      const bar = how.style.margin === '0' ? 0 : 7.5;
      return { ...r, left: r.left - bar, right: r.right - bar };
    };
    Object.assign(scroller, { clientHeight: 198 });
    Object.assign(msg, { offsetTop: 400, offsetHeight: 46 });
    again();
    expect(how.style.margin).toBe('0');
    expect(msg.style.left).toBe('-28px');
  });

  it('leaves a short line alone, and keeps the scroll place while it measures', () => {
    const { scroller, grid, line, msg, how, buttons, again } = withLink();
    // Ends above the link only because the box is scrolled: scrolled back it would be under it.
    line(how, 577, 320);
    line(msg, 300, 420);
    buttons.bottom = 200;
    scroller.scrollTop = 40;
    again();
    expect([how.style.maxWidth, msg.style.maxWidth]).toEqual(['465px', '']);
    expect([grid.style.columnGap, grid.style.left]).toEqual(['16px', '']);
    expect(scroller.scrollTop).toBe(40);
  });

  it('stops watching and cancels the pending frame on each of two restarts', () => {
    start(396, 300);
    for (let i = 0; i < 2; i++) {
      expect(FakeObserver.all.filter((o) => o.live)).toHaveLength(1);
      // The stage frame's listener and the game's own.
      expect(resizes()).toBe(2);
      FakeObserver.all.at(-1)?.fire();
      expect(frames.size).toBe(1);
      h.shutdown();
      expect(FakeObserver.all.filter((o) => o.live)).toHaveLength(0);
      expect(resizes()).toBe(0);
      expect(frames.size).toBe(0);
      h.create();
    }
  });
});

describe('ColourPickGame live reduced motion', () => {
  it('has no motion to stop: a live switch adds no tweens and keeps the game playable', async () => {
    const { FakeEmitter } = await import('../testing/sceneHarness');
    h = createSceneHarness(ColourPickGame, { init });
    const bus = new FakeEmitter();
    (h.scene as unknown as { registry: Record<string, unknown> }).registry.events = bus;
    h.create();
    bus.emit('changedata-reducedMotion', undefined, true);
    bus.emit('changedata-reducedMotion', undefined, false);
    expect(h.tweens).toHaveLength(0);
    expect(h.timers).toHaveLength(0);
    expect(root().attrs['data-colourpick']).toBeDefined();
  });
});

describe('ColourPickGame reduced-motion listener across restart', () => {
  it('leaves exactly one registry listener after shutdown, init and create again', async () => {
    const { FakeEmitter } = await import('../testing/sceneHarness');
    h = createSceneHarness(ColourPickGame, { init });
    const bus = new FakeEmitter();
    (h.scene as unknown as { registry: Record<string, unknown> }).registry.events = bus;
    h.create();
    expect(bus.listenerCount()).toBe(1);
    h.shutdown();
    expect(bus.listenerCount()).toBe(0);
    h.create();
    expect(bus.listenerCount()).toBe(1);
  });
});

function missionLines(): number {
  const doc = (globalThis as unknown as { document: InstanceType<typeof FakeDocument> }).document;
  return doc.body.all().filter((n) => n.attrs['data-mission'] !== undefined).length;
}

describe('ColourPickGame full teardown', () => {
  it('leaves no DOM (mission line included), listeners, timers or tweens after shutdown', async () => {
    const { FakeEmitter } = await import('../testing/sceneHarness');
    h = createSceneHarness(ColourPickGame, { init });
    const bus = new FakeEmitter();
    (h.scene as unknown as { registry: Record<string, unknown> }).registry.events = bus;
    h.create();
    wrongPick();
    expect(missionLines()).toBe(1);
    expect(h.liveDomNodes()).toBeGreaterThan(0);
    h.shutdown();
    expect(missionLines()).toBe(0);
    expect(h.liveDomNodes()).toBe(0);
    expect(h.windowListeners()).toBe(0);
    expect(h.sceneListeners()).toBe(0);
    expect(bus.listenerCount()).toBe(0);
    expect(h.timers.every((t) => t.removed)).toBe(true);
    expect(h.tweens.every((t) => t.removed)).toBe(true);
  });

  it('does not pile up DOM or listeners across restarts', async () => {
    const { FakeEmitter } = await import('../testing/sceneHarness');
    h = createSceneHarness(ColourPickGame, { init });
    const bus = new FakeEmitter();
    (h.scene as unknown as { registry: Record<string, unknown> }).registry.events = bus;
    h.create();
    const nodes = h.liveDomNodes();
    h.shutdown();
    h.create();
    const sceneListeners = h.sceneListeners();
    expect(sceneListeners).toBeLessThanOrEqual(3);
    for (let i = 0; i < 3; i++) {
      h.shutdown();
      h.create();
    }
    expect(missionLines()).toBe(1);
    expect(h.liveDomNodes()).toBe(nodes);
    expect(h.sceneListeners()).toBe(sceneListeners);
    expect(h.windowListeners()).toBeLessThanOrEqual(1);
    expect(bus.listenerCount()).toBe(1);
    h.shutdown();
    expect(h.liveDomNodes()).toBe(0);
    expect(missionLines()).toBe(0);
  });

  it('a held Enter on a focused particle button picks once', () => {
    h = createSceneHarness(ColourPickGame, { init });
    h.create();
    const s = h.scene as unknown as { pick(id: number): void };
    const pick = vi.spyOn(s, 'pick');
    h.press('Enter', 5);
    expect(pick).toHaveBeenCalledTimes(1);
  });
});

describe('ColourPickGame friendlier particles', () => {
  type Node = InstanceType<typeof FakeNode>;
  const shapeOf = (b: Node): string => /, (\w+) shape$/.exec(b.attrs['aria-label'] ?? '')?.[1] ?? '';
  const marked = (b: Node, mark: string): Node[] => b.all().filter((n) => n.attrs['class'] === mark);
  const one = (b: Node, mark: string): Node => {
    const found = marked(b, mark);
    expect(found).toHaveLength(1);
    return found[0] as Node;
  };
  const scenery = (): Node[] =>
    root()
      .all()
      .filter((n) => n.attrs['data-colourpick-scenery'] !== undefined);

  function deal(): { b: Node; hex: string; rgb: string }[] {
    h = createSceneHarness(ColourPickGame, { init });
    h.create();
    const s = h.scene as unknown as { round: { candidates: { wavelengthNm: number }[] } };
    return particles().map((b, i) => {
      const n = wavelengthToHex(s.round.candidates[i]!.wavelengthNm);
      const hex = `#${n.toString(16).padStart(6, '0')}`;
      return { b, hex, rgb: `${n >> 16},${(n >> 8) & 0xff},${n & 0xff}` };
    });
  }

  it('shades each particle in its own colour, inside its own outline', () => {
    const outlines = new Map<string, string>();
    const clips = new Set<string>();
    for (const { b, hex } of deal()) {
      const body = one(b, 'cp-body');
      const shade = one(b, 'cp-shade');
      const rim = one(b, 'cp-rim');
      expect(body.attrs['fill']).toBe(hex);
      expect(shade.attrs['fill']).not.toBe(hex);
      // One shape for the outline, the shade and the lit part moved off it.
      expect(shade.attrs['d']).toBe(rim.attrs['d']);
      expect(body.attrs['d']).toBe(rim.attrs['d']);
      expect(body.attrs['transform']).toMatch(/^translate\(-/);
      expect(rim.attrs['fill']).toBe('none');
      expect(rim.attrs['stroke']).toBe('#fff');
      outlines.set(shapeOf(b), rim.attrs['d'] ?? '');
      // The lit part never spills past the outline: it is clipped by this button's own path.
      const clip = b.all().find((n) => n.tag === 'clipPath') as Node;
      expect(clip.children[0]?.attrs['d']).toBe(rim.attrs['d']);
      expect(one(b, 'cp-lit').attrs['clip-path']).toBe(`url(#${clip.attrs['id']})`);
      clips.add(clip.attrs['id'] ?? '');
    }
    expect(clips.size).toBe(particles().length);
    // Each shape keeps its own outline, and only Garry has the star's.
    expect(new Set(outlines.values()).size).toBe(outlines.size);
    expect(particles().filter((b) => shapeOf(b) === 'star')).toHaveLength(1);
  });

  it('gives every particle the same face, so none is singled out by it', () => {
    const faces = deal().map(({ b }) => {
      const face = one(b, 'cp-face');
      expect(face.all().filter((n) => n.attrs['class'] === 'cp-eye')).toHaveLength(2);
      // The same drawing, wherever it sits in the shape.
      return face
        .all()
        .map((n) => [n.tag, n.attrs['r'], n.attrs['cx'], n.attrs['fill'], n.attrs['stroke']].join());
    });
    expect(new Set(faces.map((f) => f.join('|'))).size).toBe(1);
  });

  it('adds a still glow in the particle colour, as a picture that high contrast clears', () => {
    for (const { b, rgb } of deal()) {
      // index.html's high-contrast rule sets the `background` shorthand, which drops the image.
      expect(b.style.cssText).toContain(`background-image:radial-gradient(`);
      expect(b.style.cssText).toContain(`rgba(${rgb},`);
    }
    expect(h.tweens).toHaveLength(0);
  });

  it('draws the star Garry left under the game, hidden from readers, and removes it', () => {
    deal();
    expect(scenery()).toHaveLength(1);
    const art = scenery()[0] as Node;
    expect(art.attrs['aria-hidden']).toBe('true');
    expect(art.style.cssText).toContain('pointer-events:none');
    // Painted under the scrolling box, so it never covers words or buttons.
    const order = root().children;
    const at = order.indexOf(art);
    expect(at).toBeGreaterThan(-1);
    expect(at).toBeLessThan(
      order.findIndex((n) => n.attrs['data-colourpick-scroll'] !== undefined),
    );
    // No star shape in the decoration: the only one on screen is Garry.
    expect(art.all().filter((n) => n.tag === 'path' || n.tag === 'polygon')).toHaveLength(0);
    const rules = root()
      .all()
      .filter((n) => n.tag === 'style')
      .map((n) => n.textContent)
      .join('');
    expect(rules).toContain(
      'html[data-high-contrast="true"] [data-colourpick-scenery]{display:none}',
    );
    // On black the words need no dark edge, which would only blur them.
    expect(rules).toContain(
      'html[data-high-contrast="true"] [data-colourpick-scroll]{text-shadow:none !important}',
    );
    h.shutdown();
    h.create();
    expect(scenery()).toHaveLength(1);
    h.shutdown();
    expect(h.liveDomNodes()).toBe(0);
  });
});
