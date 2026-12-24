import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameSpec } from '../../story/types';
import { HIT_CSS } from '../../core/uiScale';
import { CAPTION_CLEAR } from '../ui/SoundCaption';
import { button, buildAttemptPanel, panelState } from './attemptPanel';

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

interface Node2 {
  textContent: string;
  hidden: boolean;
  style: { cssText: string };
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
  page: { link: ReturnType<Node2['getBoundingClientRect']> | null };
  frames: Map<number, () => void>;
} {
  const frames = new Map<number, () => void>();
  let nextFrame = 0;
  const active: { el: unknown } = { el: null };
  const page: { link: ReturnType<Node2['getBoundingClientRect']> | null } = { link: null };
  const doc = {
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
        style: { cssText: '', marginBottom: '' },
        getBoundingClientRect: () => ({ left: 46, right: 594, top: 278, bottom: 344 }),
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
  const build = () => {
    const { doc, active, page, frames } = sizedDoc();
    const panel = buildAttemptPanel(doc, spec, handlers);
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

  it('makes the words a named keyboard stop only while they do not fit', () => {
    const { panel, words, active } = build();
    panel.update(1, false);
    expect(words.attrs.tabindex).toBeUndefined();
    expect(words.attrs['aria-label']).toBeUndefined();

    words.scrollHeight = 300;
    panel.update(2, false);
    expect(words.attrs.tabindex).toBe('0');
    expect(words.attrs.role).toBe('group');
    expect(words.attrs['aria-label']).toBe('Read the hint');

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

  it('keeps scroll keys on the words from reaching the game, and passes other keys on', () => {
    const { words } = build();
    const stopped = (key: string): boolean => {
      const stopPropagation = vi.fn();
      words.on.keydown?.({ key, stopPropagation });
      return stopPropagation.mock.calls.length > 0;
    };
    for (const key of ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '])
      expect(stopped(key)).toBe(true);
    for (const key of ['Escape', 'Tab', 'Enter', 'p']) expect(stopped(key)).toBe(false);
  });

  it('lifts the button row clear of the Privacy link, only when it would be under it', () => {
    const { panel, words, row, page } = build();
    const margin = (): string => (row.style as { marginBottom?: string }).marginBottom ?? '';
    page.link = { left: 550, right: 632, top: 308, bottom: 352 };
    panel.update(2, false);
    expect(margin()).toBe('40px'); // 344 - 308, and 4px for the focus ring
    words.scrollTop = 30;
    page.link = { left: 700, right: 782, top: 308, bottom: 352 }; // beside the row, not over it
    panel.update(2, false);
    expect(margin()).toBe('');
    page.link = { left: 550, right: 632, top: 400, bottom: 444 }; // below the row
    panel.update(2, false);
    expect(margin()).toBe('');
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
