import { describe, expect, it } from 'vitest';
import { bodyFontStack } from './fonts';
import { CAPTION_CLEAR, CAPTION_HOLD_MS, createSoundCaption } from './SoundCaption';

function setup(textSize?: string) {
  const root = { textSize: textSize ?? null };
  const el = {
    textContent: '' as string | null,
    className: '',
    style: { cssText: '', opacity: '' },
    attrs: {} as Record<string, string>,
    removed: false,
    setAttribute(k: string, v: string) {
      this.attrs[k] = v;
    },
    remove() {
      this.removed = true;
    },
  };
  const appended: unknown[] = [];
  const listeners = new Set<(r: { caption: string }) => void>();
  let t = 0;
  const timers: { fn: () => void; cleared: boolean }[] = [];
  const cap = createSoundCaption({
    doc: {
      createElement: () => el,
      documentElement: {
        getAttribute: (name) => (name === 'data-text-size' ? root.textSize : null),
      },
    },
    parent: { append: (...n) => appended.push(...n) },
    synth: {
      onCue: (fn) => {
        listeners.add(fn);
        return () => listeners.delete(fn);
      },
    },
    now: () => t,
    setTimer: (fn) => {
      timers.push({ fn, cleared: false });
      return timers.length - 1;
    },
    clearTimer: (h) => {
      const t = timers[h as number];
      if (t) t.cleared = true;
    },
  });
  const cue = (caption: string) => listeners.forEach((f) => f({ caption }));
  return {
    el,
    root,
    appended,
    listeners,
    cap,
    cue,
    advance: (ms: number) => (t += ms),
    fire: () => timers.filter((t) => !t.cleared).at(-1)?.fn(),
    fireLive: () => timers.filter((t) => !t.cleared).forEach((t) => t.fn()),
    live: () => timers.filter((t) => !t.cleared).length,
  };
}

describe('createSoundCaption', () => {
  it('adds a polite status line to the parent', () => {
    const s = setup();
    expect(s.appended).toEqual([s.el]);
    expect(s.el.attrs.role).toBe('status');
    expect(s.el.attrs['aria-live']).toBe('polite');
  });

  it('a newer caption clears the older hold timer so it cannot blank the new text', () => {
    const s = setup();
    s.cue('one');
    s.advance(1000);
    s.cue('two');
    expect(s.live()).toBe(1);
    s.fireLive();
    expect(s.el.textContent).toBe('');
  });

  it('sits top-centre above the dialogue box and scales with the UI at normal text size', () => {
    const css = setup().el.style.cssText;
    expect(css).toContain('top:max(0.75rem, env(safe-area-inset-top))');
    expect(css).not.toContain('bottom:');
    expect(css).toContain('left:50%');
    expect(css).toContain('translateX(-50%)');
    expect(css).toContain('max-width:90%');
    expect(css).toContain('pointer-events:none');
    const z = Number(/z-index:(\d+)/.exec(css)?.[1]);
    expect(z).toBeGreaterThanOrEqual(4);
    expect(z).toBeLessThan(20);
    expect(css).toContain('font-size:calc(1rem * var(--ui-scale,1))');
    expect(css).toContain(`font-family:${bodyFontStack()}`);
  });

  it('stays on one line, and CAPTION_CLEAR is built from that line it has to clear', () => {
    const css = setup().el.style.cssText;
    // Without max-content, left:50% caps the box at half the stage and a long caption wraps.
    expect(css).toContain('width:max-content');
    const value = (name: string) => new RegExp(`(?:^|;)${name}:([^;]+)`).exec(css)?.[1] ?? '';
    const pad = value('padding').split(' ')[0];
    expect(CAPTION_CLEAR.startsWith(`calc(${value('top')} + `)).toBe(true);
    expect(CAPTION_CLEAR).toContain(`+ ${value('font-size')} * ${value('line-height')} +`);
    // Top and bottom padding, then a gap below the box.
    expect(CAPTION_CLEAR).toContain(`+ ${pad} * 2 +`);
    expect(CAPTION_CLEAR.endsWith(`+ ${pad})`)).toBe(true);
  });

  it('at the largest text size ends beside the Menu button, not over the middle of the top', () => {
    const s = setup('max');
    s.cue('A soft, gentle sigh. Try again!');
    const css = s.el.style.cssText;
    expect(css).not.toContain('left:50%');
    expect(css).not.toContain('translateX');
    expect(css).toContain('right:calc(calc(3rem * var(--ui-scale,1)) + 1rem);');
    expect(css).toContain('top:max(0.75rem, env(safe-area-inset-top));');
    expect(css).toContain('width:max-content');
    // Never bigger than the size CAPTION_CLEAR counts; smaller only in a short frame, 16px at least.
    expect(css).toContain(
      'font-size:min(calc(1rem * var(--ui-scale,1)), max(16px, calc(var(--stage-h, 100vh) / 9 - 24px)));',
    );
    expect(css).toContain('padding:0.25rem min(0.75rem, 0.5em);');
    expect(s.el.style.opacity).toBe('1');
  });

  it('stays centred at every smaller text size', () => {
    for (const size of [undefined, 'normal', 'large', 'huge']) {
      const s = setup(size);
      s.cue('A soft click');
      const css = s.el.style.cssText;
      expect(css).toContain('left:50%;transform:translateX(-50%);');
      expect(css).not.toContain('right:');
      expect(css).toContain('padding:0.25rem 0.75rem;');
      expect(css).toContain('font-size:calc(1rem * var(--ui-scale,1));');
    }
  });

  it('follows a change of text size at the next caption', () => {
    const s = setup('normal');
    s.cue('one');
    s.root.textSize = 'max';
    s.advance(1000);
    s.cue('two');
    expect(s.el.style.cssText).not.toContain('left:50%');
    s.root.textSize = 'normal';
    s.advance(1000);
    s.cue('three');
    expect(s.el.style.cssText).toContain('left:50%');
    expect(s.el.style.cssText).not.toContain('right:');
  });

  it('shows the caption and clears it after a while', () => {
    const s = setup();
    s.cue('A soft click');
    expect(s.el.textContent).toBe('A soft click');
    expect(CAPTION_HOLD_MS).toBeGreaterThan(0);
    s.fire();
    expect(s.el.textContent).toBe('');
  });

  it('draws nothing while it has no words: before the first caption and after it clears', () => {
    const s = setup();
    expect(s.el.style.opacity).toBe('0');
    s.cue('A soft click');
    expect(s.el.style.opacity).toBe('1');
    s.fire();
    expect(s.el.style.opacity).toBe('0');
    s.advance(1000);
    s.cue('A second click');
    expect(s.el.style.opacity).toBe('1');
  });

  it('never hides the live region from screen readers', () => {
    const s = setup();
    s.cue('A soft click');
    s.fire();
    expect(s.el.style.cssText).not.toMatch(/display:\s*none|visibility:/);
    expect(s.el.attrs).not.toHaveProperty('hidden');
    expect(s.el.attrs).not.toHaveProperty('aria-hidden');
  });

  it('allows one caption per second', () => {
    const s = setup();
    s.cue('one');
    s.advance(999);
    s.cue('two');
    expect(s.el.textContent).toBe('one');
  });

  it('lets a newer caption replace the older after the gap', () => {
    const s = setup();
    s.cue('one');
    s.advance(1000);
    s.cue('two');
    expect(s.el.textContent).toBe('two');
  });

  it('unsubscribes and removes the node on destroy, twice safely', () => {
    const s = setup();
    s.cue('one');
    s.cap.destroy();
    s.cap.destroy();
    expect(s.listeners.size).toBe(0);
    expect(s.el.removed).toBe(true);
    expect(s.fire()).toBeUndefined();
  });
});
