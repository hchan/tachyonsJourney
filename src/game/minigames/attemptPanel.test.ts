import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameSpec } from '../../story/types';
import { HIT_CSS } from '../../core/uiScale';
import { CAPTION_CLEAR } from '../ui/SoundCaption';
import { button, buildAttemptPanel, panelState } from './attemptPanel';
import type { FakeEmitter, FakeNode } from './testing/sceneHarness';

vi.mock('phaser', async () => (await import('./testing/sceneHarness')).phaserMock());
vi.mock('./winSparkle', () => ({ winSparkle: vi.fn() }));
const { createSceneHarness, FakeEmitter: FakeEmitterCtor } = await import('./testing/sceneHarness');
const { StarBarcodeGame } = await import('./barcode/StarBarcodeGame');
const { ELEMENT_IDS } = await import('../../core/spectralLines');

const spec: MiniGameSpec = {
  id: 'demo',
  family: 'tap-sync',
  mission: 'Do the thing',
  howToPlay: 'Tap it',
  hint: 'Gently',
};

describe('panelState', () => {
  it('shows nothing before a miss', () => {
    expect(panelState(0, false)).toEqual({
      showHint: false,
      showRetry: false,
      showSkip: false,
      showEasier: false,
    });
  });
  it('shows hint and retry after one miss', () => {
    expect(panelState(1, false)).toEqual({
      showHint: true,
      showRetry: true,
      showSkip: false,
      showEasier: true,
    });
  });
  it('adds skip from two misses', () => {
    expect(panelState(2, false)).toEqual({
      showHint: true,
      showRetry: true,
      showSkip: true,
      showEasier: true,
    });
    expect(panelState(3, false).showSkip).toBe(true);
  });
  it('asked before any miss shows only the hint and tip, no buttons', () => {
    expect(panelState(0, false, { asked: true })).toEqual({
      showHint: true,
      showRetry: false,
      showSkip: false,
      showEasier: false,
    });
    expect(panelState(0, true, { asked: true }).showHint).toBe(false);
    expect(panelState(2, false, { asked: true })).toEqual(panelState(0, false, { asked: true }));
  });
  it('hides everything once finished', () => {
    expect(panelState(3, true)).toEqual({
      showHint: false,
      showRetry: false,
      showSkip: false,
      showEasier: false,
    });
  });
});

interface Fake {
  tag: string;
  textContent: string;
  hidden: boolean;
  type?: string;
  style: Record<string, string>;
  kids: Fake[];
  click?: () => void;
  keydown?: (e: KeyboardEvent) => void;
  attrs?: Record<string, string>;
  setAttribute(k: string, v: string): void;
  appendChild(c: Fake): void;
  addEventListener(type: string, f: (e: never) => void): void;
}

/** The words block: the panel's first child. The button row is the second. */
const wordsOf = (panel: { root: HTMLElement }): Fake =>
  (panel.root as unknown as Fake).kids[0] as Fake;

describe('buildAttemptPanel', () => {
  const made: Fake[] = [];
  const doc = {
    createElement: (tag: string) => {
      const el: Fake = {
        tag,
        textContent: '',
        hidden: false,
        style: {},
        kids: [],
        attrs: {},
        setAttribute(k, v) {
          (el.attrs ??= {})[k] = v;
        },
        appendChild(c) {
          el.kids.push(c);
        },
        addEventListener(type, f) {
          if (type === 'click') el.click = f as () => void;
          if (type === 'keydown') el.keydown = f as (e: KeyboardEvent) => void;
        },
      };
      made.push(el);
      return el;
    },
  } as unknown as Document;

  it('root is a plain labelled group, not a live region, and Try again is the first focus target', () => {
    const panel = buildAttemptPanel(doc, spec, {
      onRetry: vi.fn(),
      onSkip: vi.fn(),
      onEasier: vi.fn(),
    });
    const attrs = (panel.root as unknown as Fake).attrs ?? {};
    expect(attrs.role).toBe('group');
    expect(attrs['aria-label']).toBe('Nearly! Have another go.');
    expect(attrs['aria-live']).toBeUndefined();
    expect(attrs.role).not.toBe('status');
    panel.update(1, false);
    expect(panel.retry.hidden).toBe(false);
    expect(panel.focusTarget()).toBe(panel.retry);
  });

  it('stops below the sound caption, however tall its words, and scrolls inside that', () => {
    const panel = buildAttemptPanel(doc, spec, {
      onRetry: vi.fn(),
      onSkip: vi.fn(),
      onEasier: vi.fn(),
    });
    const css = (panel.root as unknown as { style: { cssText: string } }).style.cssText;
    expect(css).toContain(`max-height:calc(100% - ${CAPTION_CLEAR});`);
    expect(css).toContain('bottom:0;');
    expect(css).toContain('overflow:auto;');
  });

  it('has a solid dark blue backing, so no words of the game show through it', () => {
    const panel = buildAttemptPanel(doc, spec, {
      onRetry: vi.fn(),
      onSkip: vi.fn(),
      onEasier: vi.fn(),
    });
    const css = (panel.root as unknown as { style: { cssText: string } }).style.cssText;
    expect(css).toContain('background:rgb(20,30,60);');
    expect(css).not.toContain('opacity:');
  });

  it('sizes retry, skip and easier to the HIT_CSS minimum', () => {
    const panel = buildAttemptPanel(doc, spec, {
      onRetry: vi.fn(),
      onSkip: vi.fn(),
      onEasier: vi.fn(),
    });
    for (const b of [panel.retry, panel.skip, panel.easier]) {
      expect(b.style.minHeight).toBe(HIT_CSS);
      expect(b.style.minWidth).toBe(HIT_CSS);
    }
  });

  it('builds kind DOM text, wires buttons and reveals parts by attempts', () => {
    const onRetry = vi.fn();
    const onSkip = vi.fn();
    const onEasier = vi.fn();
    const panel = buildAttemptPanel(doc, spec, { onRetry, onSkip, onEasier });
    const texts = made.map((m) => m.textContent);
    expect(texts).toContain('Nearly! Have another go.');
    expect(texts).toContain('Gently');
    expect(texts).toContain('Try again');
    expect(texts).toContain('Skip for now');
    expect(texts).toContain('Try it easier');
    expect(texts.join(' ')).not.toMatch(/fail|\blose\b|game over/i);

    panel.update(0, false);
    expect(panel.easier.hidden).toBe(true);
    panel.update(1, false);
    expect(panel.easier.hidden).toBe(false);
    panel.setGentle(true);
    panel.update(1, false);
    expect(panel.easier.hidden).toBe(true);
    panel.setGentle(false);
    panel.update(1, false);
    expect(panel.retry.hidden).toBe(false);
    expect(panel.skip.hidden).toBe(true);
    panel.update(2, false);
    expect(panel.skip.hidden).toBe(false);
    panel.update(2, true);
    expect(panel.root.hidden).toBe(true);

    (panel.retry as unknown as Fake).click?.();
    (panel.skip as unknown as Fake).click?.();
    (panel.easier as unknown as Fake).click?.();
    expect(onEasier).toHaveBeenCalledOnce();
    expect(onRetry).toHaveBeenCalledOnce();
    expect(onSkip).toHaveBeenCalledOnce();
  });

  it('shows a spec tip with its tag label beside the hint, and adds no node without one', () => {
    const none: Fake[] = [];
    const mk = (sink: Fake[]): Document =>
      ({
        createElement: (tag: string) => {
          const el: Fake = {
            tag,
            textContent: '',
            hidden: false,
            style: {},
            kids: [],
            setAttribute() {},
            appendChild(c) {
              el.kids.push(c);
            },
            addEventListener() {},
          };
          sink.push(el);
          return el;
        },
      }) as unknown as Document;
    const handlers = { onRetry: vi.fn(), onSkip: vi.fn(), onEasier: vi.fn() };
    buildAttemptPanel(mk(none), spec, handlers);
    const withTip: Fake[] = [];
    const tipSpec: MiniGameSpec = {
      ...spec,
      tip: { id: 't', title: 'Tip title', body: 'Tip body', tag: 'best-idea' },
    };
    const panel = buildAttemptPanel(mk(withTip), tipSpec, handlers);
    const texts = withTip.map((m) => m.textContent);
    expect(texts).toContain('Tip title');
    expect(texts).toContain('Tip body');
    expect(texts).toContain('Best idea');
    expect(withTip.length).toBe(none.length + 4);
    const tipBox = withTip.find((m) => m.kids.some((k) => k.textContent === 'Tip title'));
    expect(tipBox).toBeDefined();
    panel.update(0, false);
    expect(tipBox?.hidden).toBe(true);
    panel.update(1, false);
    expect(tipBox?.hidden).toBe(false);
    expect(wordsOf(panel).kids).toContain(tipBox);
    panel.update(1, true);
    expect(tipBox?.hidden).toBe(true);
  });

  it('nudges toward the easier button from the second miss, and not once gentle', () => {
    const els: Fake[] = [];
    const focused: string[] = [];
    const d = {
      createElement: (tag: string) => {
        const el: Fake & { focus?: () => void } = {
          tag,
          textContent: '',
          hidden: false,
          style: {},
          kids: [],
          setAttribute() {},
          appendChild(c) {
            el.kids.push(c);
          },
          addEventListener() {},
        };
        el.focus = () => focused.push(el.textContent);
        els.push(el);
        return el;
      },
    } as unknown as Document;
    const panel = buildAttemptPanel(d, spec, {
      onRetry: vi.fn(),
      onSkip: vi.fn(),
      onEasier: vi.fn(),
    });
    const line = els.find((e) => e.textContent === "Want a gentler go? Press 'Try it easier'.");
    expect(line).toBeDefined();
    expect(line?.textContent).not.toMatch(/fail|lose|wrong|bad|game over/i);
    panel.update(1, false);
    expect(line?.hidden).toBe(true);
    expect(panel.focusTarget()).toBe(panel.retry);
    panel.update(2, false);
    expect(line?.hidden).toBe(false);
    expect(panel.focusTarget()).toBe(panel.easier);
    panel.update(0, false);
    panel.update(3, false);
    expect(panel.focusTarget()).toBe(panel.retry);
    expect(focused).toEqual([]);
    panel.setGentle(true);
    panel.update(3, false);
    expect(line?.hidden).toBe(true);
  });

  it('hides the nudge line in the hint-only view', () => {
    const els: Fake[] = [];
    const d = {
      createElement: (tag: string) => {
        const el: Fake = {
          tag,
          textContent: '',
          hidden: false,
          style: {},
          kids: [],
          setAttribute() {},
          appendChild(c) {
            el.kids.push(c);
          },
          addEventListener() {},
        };
        els.push(el);
        return el;
      },
    } as unknown as Document;
    const panel = buildAttemptPanel(d, spec, {
      onRetry: vi.fn(),
      onSkip: vi.fn(),
      onEasier: vi.fn(),
    });
    const line = els.find((e) => e.textContent === "Want a gentler go? Press 'Try it easier'.");
    panel.update(2, false, true);
    expect(line?.hidden).toBe(true);
    panel.update(2, false);
    expect(line?.hidden).toBe(false);
  });

  it('labels the hint-only panel Hint, not as a miss, and restores the kind line after a miss', () => {
    const panel = buildAttemptPanel(doc, spec, {
      onRetry: vi.fn(),
      onSkip: vi.fn(),
      onEasier: vi.fn(),
    });
    const attrs = (panel.root as unknown as Fake).attrs ?? {};
    panel.update(0, false, true);
    expect(attrs['aria-label']).toBe('Hint');
    expect(attrs['aria-label']).not.toContain('Nearly');
    panel.update(1, false);
    expect(attrs['aria-label']).toBe('Nearly! Have another go.');
  });

  it('shows Close only in the hint-only view, hidden after a miss or once finished', () => {
    const panel = buildAttemptPanel(doc, spec, {
      onRetry: vi.fn(),
      onSkip: vi.fn(),
      onEasier: vi.fn(),
    });
    panel.update(0, false, true);
    expect(panel.root.hidden).toBe(false);
    expect(panel.close.hidden).toBe(false);
    panel.update(1, false);
    expect(panel.close.hidden).toBe(true);
    panel.update(0, true, true);
    expect(panel.close.hidden).toBe(true);
  });

  it('gives each hint a unique id that the focusable buttons point at', () => {
    const mk = (): { id: string; panel: ReturnType<typeof buildAttemptPanel> } => {
      const panel = buildAttemptPanel(doc, spec, {
        onRetry: vi.fn(),
        onSkip: vi.fn(),
        onEasier: vi.fn(),
      });
      const kids = wordsOf(panel).kids;
      return { id: kids.find((k) => k.textContent === 'Gently')?.attrs?.id ?? '', panel };
    };
    const first = mk();
    const second = mk();
    expect(first.id).not.toBe('');
    expect(second.id).not.toBe('');
    expect(second.id).not.toBe(first.id);
    for (const { id, panel } of [first, second])
      for (const b of [panel.retry, panel.easier, panel.close])
        expect((b as unknown as Fake).attrs?.['aria-describedby']).toBe(id);
  });

  it('button() prevents held Enter and Space repeats but not a first press, and click works', () => {
    const onClick = vi.fn();
    const b = button(doc, 'Hint', onClick) as unknown as Fake;
    const key = (k: string, repeat: boolean) => {
      const e = {
        key: k,
        repeat,
        defaultPrevented: false,
        preventDefault() {
          e.defaultPrevented = true;
        },
      };
      b.keydown?.(e as unknown as KeyboardEvent);
      return e.defaultPrevented;
    };
    expect(key('Enter', true)).toBe(true);
    expect(key(' ', true)).toBe(true);
    expect(key('Enter', false)).toBe(false);
    expect(key('a', true)).toBe(false);
    b.click?.();
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

type Rect = { left: number; right: number; top: number; bottom: number };

interface Node2 {
  textContent: string;
  hidden: boolean;
  style: { cssText: string; marginLeft: string; marginRight: string };
  kids: Node2[];
  attrs: Record<string, string>;
  on: Record<string, (e?: unknown) => void>;
  scrollHeight: number;
  clientHeight: number;
  scrollTop: number;
  isConnected: boolean;
  getBoundingClientRect(): { left: number; right: number; top: number; bottom: number };
}

/** A fake document whose nodes can be measured, scrolled, focused, watched and removed. */
function sizedDoc(): {
  doc: Document;
  active: { el: unknown };
  page: {
    link: Rect | null;
    corners: { sel: string; rect: Rect }[];
    maxScroll: number;
    liftRoom: number;
  };
  frames: Map<number, () => void>;
} {
  const frames = new Map<number, () => void>();
  let nextFrame = 0;
  const active: { el: unknown } = { el: null };
  const page = {
    link: null as Rect | null,
    corners: [] as { sel: string; rect: Rect }[],
    // How far the words can scroll with no side margin, to mimic the browser clamping on measure.
    maxScroll: Infinity,
    // How far a bottom margin can really move an element up; a short panel has little room above.
    liftRoom: Infinity,
  };
  const doc = {
    querySelectorAll: (selector: string) => {
      const wanted = selector.split(',').map((s) => s.trim());
      return page.corners
        .filter((c) => wanted.includes(c.sel))
        .map((c) => ({ getBoundingClientRect: () => c.rect }));
    },
    getElementById: (id: string) => {
      const rect = page.link;
      return id === 'privacy-link' && rect ? { getBoundingClientRect: () => rect } : null;
    },
    defaultView: {
      ResizeObserver: FakeResizeObserver,
      requestAnimationFrame: (f: () => void) => {
        frames.set(++nextFrame, f);
        return nextFrame;
      },
      cancelAnimationFrame: (id: number) => frames.delete(id),
    },
    get activeElement() {
      return active.el;
    },
    createElement: () => {
      const el = {
        textContent: '',
        hidden: false,
        style: { cssText: '', marginBottom: '', marginLeft: '', marginRight: '' },
        getBoundingClientRect: () => {
          const { marginLeft, marginRight, marginBottom } = el.style;
          const lift = Math.min(parseInt(marginBottom, 10) || 0, page.liftRoom);
          if (!marginLeft && !marginRight) el.scrollTop = Math.min(el.scrollTop, page.maxScroll);
          return {
            left: 46 + (parseInt(marginLeft, 10) || 0),
            right: 594 - (parseInt(marginRight, 10) || 0),
            top: 278 - lift,
            bottom: 344 - lift,
          };
        },
        kids: [] as Node2[],
        attrs: {} as Record<string, string>,
        on: {} as Record<string, (e?: unknown) => void>,
        scrollHeight: 100,
        clientHeight: 100,
        scrollTop: 0,
        isConnected: true,
        setAttribute(k: string, v: string) {
          el.attrs[k] = v;
        },
        removeAttribute(k: string) {
          delete el.attrs[k];
        },
        appendChild(c: Node2) {
          el.kids.push(c);
        },
        addEventListener(type: string, f: (e?: unknown) => void) {
          el.on[type] = f;
        },
      };
      return el;
    },
  } as unknown as Document;
  return { doc, active, page, frames };
}

class FakeResizeObserver {
  static all: FakeResizeObserver[] = [];
  static live(): number {
    return FakeResizeObserver.all.filter((o) => o.seen.length > 0).length;
  }
  seen: unknown[] = [];
  constructor(readonly fire: () => void) {
    FakeResizeObserver.all.push(this);
  }
  observe(el: unknown): void {
    this.seen.push(el);
  }
  disconnect(): void {
    this.seen = [];
  }
}

describe('attempt panel: words scroll, buttons stay in view', () => {
  const handlers = { onRetry: vi.fn(), onSkip: vi.fn(), onEasier: vi.fn() };
  const build = (of: MiniGameSpec = spec) => {
    const { doc, active, page, frames } = sizedDoc();
    const panel = buildAttemptPanel(doc, of, handlers);
    const root = panel.root as unknown as Node2;
    const [words, row] = root.kids as [Node2, Node2];
    const runFrames = (): void => {
      for (const [id, f] of [...frames]) {
        frames.delete(id);
        f();
      }
    };
    return { panel, root, words, row, active, page, frames, runFrames };
  };

  afterEach(() => {
    FakeResizeObserver.all = [];
  });

  it('keeps the words in their own scrolling block and the buttons in a row that never shrinks', () => {
    const { panel, root, words, row } = build();
    expect(root.kids).toHaveLength(2);
    expect(words.style.cssText).toContain('overflow:auto;');
    expect(words.style.cssText).toContain('flex:0 1 auto;');
    expect(words.kids.map((k) => k.textContent)).toContain('Nearly! Have another go.');
    expect(words.kids.map((k) => k.textContent)).toContain('Gently');
    expect(row.style.cssText).toContain('flex-wrap:wrap;');
    expect(row.style.cssText).toContain('flex-shrink:0;');
    expect(row.kids).toEqual([panel.retry, panel.easier, panel.skip, panel.close]);
  });

  it('opens at the first words, even if they were scrolled before', () => {
    const { panel, root, words } = build();
    words.scrollTop = 80;
    root.scrollTop = 40;
    panel.update(2, false);
    expect(words.scrollTop).toBe(0);
    expect(root.scrollTop).toBe(0);
  });

  it('gives the paragraphs no margins of their own, so the short panel wastes no room', () => {
    const { words } = build();
    expect(words.kids.map((k) => k.style.cssText)).toEqual(['margin:0;', 'margin:0;', 'margin:0;']);
  });

  it('names the stop for the hint and the tip when there is a tip', () => {
    const tip = { id: 'tip', title: 'Tip', body: 'Body', tag: 'established' as const };
    const { panel, words } = build({ ...spec, tip });
    words.scrollHeight = 300;
    panel.update(1, false);
    expect(words.attrs['aria-label']).toBe('Hint and tip');
  });

  it('makes the words a named keyboard stop only while they do not fit', () => {
    const { panel, words, active } = build();
    panel.update(1, false);
    expect(words.attrs.tabindex).toBeUndefined();
    expect(words.attrs['aria-label']).toBeUndefined();

    words.scrollHeight = 300;
    panel.update(2, false);
    expect(words.attrs.tabindex).toBe('0');
    expect(words.attrs.role).toBe('group');
    expect(words.attrs['aria-label']).toBe('Hint');

    // Never taken away from under the keyboard: that would drop focus.
    active.el = words;
    words.scrollHeight = 100;
    panel.update(2, false);
    expect(words.attrs.tabindex).toBe('0');
    active.el = null;
    words.on.blur?.();
    expect(words.attrs.tabindex).toBeUndefined();
    expect(words.attrs.role).toBeUndefined();
    expect(words.attrs['aria-label']).toBeUndefined();
  });

  it('keeps scroll keys and Enter on the words from reaching the game, and passes others on', () => {
    const { words } = build();
    const stopped = (key: string): boolean => {
      const stopPropagation = vi.fn();
      words.on.keydown?.({ key, stopPropagation });
      return stopPropagation.mock.calls.length > 0;
    };
    for (const key of ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Enter'])
      expect(stopped(key)).toBe(true);
    for (const key of ['Escape', 'Tab', 'p']) expect(stopped(key)).toBe(false);
  });

  it('lifts the button row clear of the Privacy link, only when it would be under it', () => {
    const { panel, words, row, page } = build();
    const margin = (): string => (row.style as { marginBottom?: string }).marginBottom ?? '';
    page.link = { left: 550, right: 632, top: 308, bottom: 352 };
    panel.update(2, false);
    expect(margin()).toBe('42px'); // 344 - 308, and 6px: the 5px focus ring stays off the link
    words.scrollTop = 30;
    page.link = { left: 700, right: 782, top: 308, bottom: 352 }; // beside the row, not over it
    panel.update(2, false);
    expect(margin()).toBe('');
    page.link = { left: 550, right: 632, top: 400, bottom: 444 }; // below the row
    panel.update(2, false);
    expect(margin()).toBe('');
  });

  it('lifts a row that ends too close above the link for its focus ring (T-1924)', () => {
    const { panel, row, page } = build();
    const margin = (): string => (row.style as { marginBottom?: string }).marginBottom ?? '';
    // The row ends at 344: 4px above the link.
    page.link = { left: 550, right: 632, top: 348, bottom: 392 };
    panel.update(2, false);
    expect(margin()).toBe('2px');
    page.link = { left: 550, right: 632, top: 350, bottom: 394 }; // 6px is room enough
    panel.update(2, false);
    expect(margin()).toBe('');
  });

  const rowStyle = (row: Node2): string[] => {
    const s = row.style as { marginBottom?: string; marginRight?: string; alignSelf?: string };
    return [s.marginBottom ?? '', s.alignSelf ?? '', s.marginRight ?? ''];
  };

  it('ends the button row left of the link when there is no room to lift it (T-1922)', () => {
    const { panel, row, page, runFrames } = build();
    page.link = { left: 550, right: 632, top: 308, bottom: 352 };
    page.liftRoom = 10; // lifted 10px of the 36px it is under by
    panel.update(2, false);
    // 594 - 550, and 6px: the 5px focus ring stays off the link.
    expect(rowStyle(row)).toEqual(['', 'stretch', '50px']);
    FakeResizeObserver.all[0]?.fire();
    runFrames();
    expect(rowStyle(row)).toEqual(['', 'stretch', '50px']);
    // Room again (a taller window): back to lifting, with nothing left over.
    page.liftRoom = Infinity;
    panel.update(2, false);
    expect(rowStyle(row)).toEqual(['42px', '', '']);
    page.link = null;
    panel.update(2, false);
    expect(rowStyle(row)).toEqual(['', '', '']);
  });

  it('keeps the panel scrolled where the child left it when it measures again', () => {
    const { panel, root, row, page, runFrames } = build();
    page.link = { left: 550, right: 632, top: 308, bottom: 352 };
    page.liftRoom = 10;
    panel.update(2, false);
    // Reset margins can leave less to scroll, and the browser then clamps the position.
    const measure = row.getBoundingClientRect.bind(row);
    row.getBoundingClientRect = () => {
      root.scrollTop = 0;
      return measure();
    };
    root.scrollTop = 30;
    FakeResizeObserver.all[0]?.fire();
    runFrames();
    expect(root.scrollTop).toBe(30);
  });

  // The fake words block spans x 46 to 594 and y 278 to 344.
  const corner = (sel: string, left: number, right: number, top = 260, bottom = 320) => ({
    sel,
    rect: { left, right, top, bottom },
  });
  const sides = (words: Node2): string[] => [words.style.marginLeft, words.style.marginRight];

  it.each(['[data-hint-button]', '[data-keep-going]', '[aria-haspopup="dialog"]'])(
    'keeps the words clear of %s on either side',
    (sel) => {
      const { panel, words, page } = build();
      page.corners = [corner(sel, 500, 590)];
      panel.update(0, false, true);
      expect(sides(words)).toEqual(['', '98px']); // 594 - 500, and 4px for the focus ring
      page.corners = [corner(sel, 50, 140)];
      panel.update(0, false, true);
      expect(sides(words)).toEqual(['98px', '']);
      page.corners = [corner(sel, 50, 140), corner('[data-hint-button]', 500, 590)];
      panel.update(0, false, true);
      expect(sides(words)).toEqual(['98px', '98px']);
    },
  );

  it('leaves the words alone when no button is over them', () => {
    const { panel, words, page } = build();
    page.corners = [
      corner('[data-hint-button]', 500, 590, 200, 270), // above
      corner('[data-keep-going]', 600, 690), // beside
      corner('[aria-haspopup="dialog"]', 0, 0, 0, 0), // hidden
    ];
    panel.update(0, false, true);
    expect(sides(words)).toEqual(['', '']);
  });

  it('measures without its own margin: it stays put, keeps the scroll, and goes with the button', () => {
    const { panel, words, page, runFrames } = build();
    page.corners = [corner('[data-hint-button]', 500, 590)];
    panel.update(1, false);
    words.scrollTop = 30;
    page.maxScroll = 10;
    const refit = (): void => {
      FakeResizeObserver.all[0]?.fire();
      runFrames();
    };
    refit();
    refit();
    expect(sides(words)).toEqual(['', '98px']);
    expect(words.scrollTop).toBe(30);
    // The scene hides the Hint button after a miss, once the panel has already measured it.
    page.corners = [];
    refit();
    expect(sides(words)).toEqual(['', '']);
  });

  it('keeps the scroll position when it measures again', () => {
    const { panel, words, page, runFrames } = build();
    page.link = { left: 550, right: 632, top: 308, bottom: 352 };
    panel.update(1, false);
    words.scrollTop = 30;
    FakeResizeObserver.all[0]?.fire();
    runFrames();
    expect(words.scrollTop).toBe(30);
  });

  it('refits once, on the next frame, when its size changes while open', () => {
    const { panel, words, frames, runFrames } = build();
    panel.update(1, false);
    words.scrollHeight = 300;
    FakeResizeObserver.all[0]?.fire();
    FakeResizeObserver.all[0]?.fire();
    expect(frames.size).toBe(1);
    expect(words.attrs.tabindex).toBeUndefined();
    runFrames();
    expect(words.attrs.tabindex).toBe('0');
  });

  it('dispose() stops watching and drops its frame at once, and is safe twice (T-1878)', () => {
    const { panel, frames } = build();
    // Nothing to release yet.
    expect(() => panel.dispose()).not.toThrow();
    panel.update(1, false);
    FakeResizeObserver.all[0]?.fire();
    expect(FakeResizeObserver.live()).toBe(1);
    expect(frames.size).toBe(1);
    panel.dispose();
    expect(FakeResizeObserver.live()).toBe(0);
    expect(frames.size).toBe(0);
    expect(() => panel.dispose()).not.toThrow();
  });

  it('stops watching and drops its frame on close and on teardown, across two restarts', () => {
    for (let run = 0; run < 3; run++) {
      const { panel, root, frames } = build();
      const fire = (): void => {
        for (const o of FakeResizeObserver.all) if (o.seen.length > 0) o.fire();
      };
      panel.update(1, false);
      panel.update(2, false);
      expect(FakeResizeObserver.live()).toBe(1);
      // Try again closes it, with a refit still waiting.
      fire();
      expect(frames.size).toBe(1);
      panel.update(0, false);
      expect(FakeResizeObserver.live()).toBe(0);
      expect(frames.size).toBe(0);
      panel.update(0, false, true);
      expect(FakeResizeObserver.live()).toBe(1);
      // Shutdown removes the open panel without telling it; removal resizes it to nothing.
      fire();
      root.isConnected = false;
      fire();
      expect(FakeResizeObserver.live()).toBe(0);
      expect(frames.size).toBe(0);
    }
  });
});

describe('attempt panel: Enter on the words does not play the game behind the hint', () => {
  let h: ReturnType<typeof createSceneHarness<InstanceType<typeof StarBarcodeGame>>> | undefined;
  afterEach(() => {
    h?.restore();
    h = undefined;
  });

  interface Priv {
    round: { elements: string[] };
    picked: string[];
    hintOpen: boolean;
    flow: { failedAttempts: number };
    input: { keyboard: FakeEmitter };
  }

  it('barcode: no check, no miss, the hint stays open', () => {
    const barcode: MiniGameSpec = { ...spec, id: 'ch04.barcode' };
    h = createSceneHarness(StarBarcodeGame, {
      init: {
        chapterId: 'ch04-escape-into-the-vacuum',
        spec: barcode,
        difficulty: 'normal',
        reducedMotion: false,
        seed: 5,
      },
      browserButtons: true,
    });
    (h.scene as unknown as { registry: { events: unknown } }).registry.events =
      new FakeEmitterCtor();
    h.create();
    const scene = h.scene as unknown as Priv;
    const doc = (globalThis as unknown as { document: { body: FakeNode } }).document;
    const find = (attr: string): FakeNode => doc.body.all().find((n) => n.attrs[attr] === '')!;
    // A wrong pick, so that a check would count as a miss.
    const wrong = ELEMENT_IDS.findIndex((e) => !scene.round.elements.includes(e));
    scene.input.keyboard.emit(`keydown-${['ONE', 'TWO', 'THREE', 'FOUR'][wrong]}`);
    expect(scene.picked).toHaveLength(1);
    h.click(find('data-hint-button'));
    const words = find('data-attempt-words');
    words.focus();

    // The harness's own press() ignores stopPropagation, so walk the bubble here: Phaser listens
    // on window, which the event only reaches if nothing on the way stopped it.
    let stopped = false;
    const event = {
      key: 'Enter',
      repeat: false,
      target: words,
      preventDefault: () => {},
      stopPropagation: () => {
        stopped = true;
      },
    };
    for (let n: FakeNode | undefined = words; n && !stopped; n = n.parent)
      for (const fn of n.listeners.keydown ?? []) fn(event);
    if (!stopped) scene.input.keyboard.emit('keydown-ENTER', event);

    expect(scene.flow.failedAttempts).toBe(0);
    expect(scene.hintOpen).toBe(true);
  });
});
