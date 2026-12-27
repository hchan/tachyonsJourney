import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { bodyFontStack } from './fonts';
import { askCaptionAside, CAPTION_CLEAR, CAPTION_HOLD_MS, createSoundCaption } from './SoundCaption';

/** Requests still standing: they are module-wide, so each test takes its own back. */
const requests: (() => void)[] = [];
function ask(when: () => boolean = () => true): () => void {
  const release = askCaptionAside(when);
  requests.push(release);
  return release;
}
afterEach(() => requests.splice(0).forEach((release) => release()));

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
  const sheet = {
    textContent: '' as string | null,
    removed: false,
    remove() {
      this.removed = true;
    },
  };
  const appended: unknown[] = [];
  const inHead: unknown[] = [];
  const listeners = new Set<(r: { caption: string }) => void>();
  let t = 0;
  const timers: { fn: () => void; cleared: boolean }[] = [];
  const cap = createSoundCaption({
    doc: {
      createElement: (tag) => (tag === 'style' ? sheet : el),
      head: { append: (...n: unknown[]) => inHead.push(...n) },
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
    sheet,
    inHead,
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

  const SIZES = [undefined, 'normal', 'large', 'huge', 'max'];
  const expectCentred = (css: string): void => {
    expect(css).toContain('left:50%;transform:translateX(-50%);');
    expect(css).not.toContain('right:');
    expect(css).toContain('padding:0.25rem 0.75rem;');
    expect(css).toContain('font-size:calc(1rem * var(--ui-scale,1));');
  };

  it('is centred at every text size when no game asks, the largest included', () => {
    for (const size of SIZES) {
      const s = setup(size);
      s.cue('A soft click');
      expectCentred(s.el.style.cssText);
    }
  });

  it('ends beside the Menu button while a game asks, at every text size', () => {
    ask();
    for (const size of SIZES) {
      const s = setup(size);
      s.cue('A soft, gentle sigh. Try again!');
      const css = s.el.style.cssText;
      expect(css).not.toContain('left:50%');
      expect(css).not.toContain('translateX');
      // 58px: Menu is never narrower than 46px, however small the font.
      expect(css).toContain('right:max(calc(calc(3rem * var(--ui-scale,1)) + 1rem + 3px), 58px);');
      expect(css).toContain('top:max(0.75rem, env(safe-area-inset-top));');
      expect(css).toContain('width:max-content');
      expect(css).toContain('padding:0.25rem min(0.75rem, 0.5em);');
      expect(s.el.style.opacity).toBe('1');
    }
  });

  it('stops the font short beside Menu only at the largest text size', () => {
    ask();
    for (const size of SIZES) {
      const s = setup(size);
      // Never bigger than the size CAPTION_CLEAR counts; smaller only in a short frame, 16px at least.
      expect(s.el.style.cssText).toContain(
        size === 'max'
          ? 'font-size:min(calc(1rem * var(--ui-scale,1)), max(16px, calc(var(--stage-h, 100vh) / 9 - 24px)));'
          : 'font-size:calc(1rem * var(--ui-scale,1));',
      );
    }
  });

  it('asks again at each caption, so a game can change its mind', () => {
    let aside = false;
    ask(() => aside);
    const s = setup();
    s.cue('one');
    expectCentred(s.el.style.cssText);
    aside = true;
    s.advance(1000);
    s.cue('two');
    expect(s.el.style.cssText).toContain('right:');
    aside = false;
    s.advance(1000);
    s.cue('three');
    expectCentred(s.el.style.cssText);
  });

  it('moves a caption already on screen when a game asks, and when it stops', () => {
    const s = setup();
    s.cue('A soft click');
    const release = ask();
    expect(s.el.style.cssText).toContain('right:');
    expect(s.el.style.opacity).toBe('1');
    expect(s.el.textContent).toBe('A soft click');
    release();
    expectCentred(s.el.style.cssText);
    expect(s.el.style.opacity).toBe('1');
    // Once it has cleared, a move leaves it drawing nothing.
    s.fire();
    ask();
    expect(s.el.style.opacity).toBe('0');
  });

  it('taking back an older request, even twice, leaves a newer one standing', () => {
    const s = setup();
    const same = (): boolean => true;
    const older = ask(same);
    const newer = ask(same);
    older();
    older();
    s.cue('one');
    expect(s.el.style.cssText).toContain('right:');
    newer();
    s.advance(1000);
    s.cue('two');
    expectCentred(s.el.style.cssText);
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

describe('over the full-window screens', () => {
  /** Each rule of the sheet: its selector and its declarations. */
  const rules = () =>
    [...(setup().sheet.textContent ?? '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
      selector: m[1]!.trim(),
      body: m[2]!,
    }));
  const SCREENS = ':is(.ending-choice, .ending, section[aria-label="Fact card"])';
  const caption = () => rules().find((r) => r.selector.endsWith('> .sound-caption'))!;
  const screens = () => rules().find((r) => r.selector === `.ui-root > ${SCREENS}`)!;
  const MENU = 'max(calc(calc(3rem * var(--ui-scale,1)) + 1rem + 3px), 58px)';

  it('names the screens as they are built', () => {
    const source = (file: string) => readFileSync(`src/game/scenes/${file}`, 'utf8');
    expect(source('EndingChoiceScene.ts')).toContain("root.className = 'ending-choice';");
    expect(source('EndingScene.ts')).toContain("root.className = 'ending';");
    expect(source('ResultScene.ts')).toContain("root.setAttribute('aria-label', 'Fact card');");
    for (const file of ['EndingChoiceScene.ts', 'EndingScene.ts', 'ResultScene.ts']) {
      expect(source(file)).toContain("zIndex: '9',");
    }
  });

  it('lifts the caption above a screen, under the dialogs, only while one is up', () => {
    const rule = caption();
    expect(rule.selector).toBe(`.ui-root:has(> ${SCREENS}) > .sound-caption`);
    const z = Number(/z-index:(\d+) !important/.exec(rule.body)?.[1]);
    expect(z).toBeGreaterThan(9);
    expect(z).toBeLessThan(20);
    // It never takes a click: the sheet must not give the pointer back.
    expect(rule.body).not.toContain('pointer-events');
  });

  it('centres the caption in the room left of Menu, wherever it sat before', () => {
    const { body } = caption();
    expect(body).toContain(`left:calc(50% - ${MENU} / 2) !important;right:auto !important;`);
    expect(body).toContain('transform:translateX(-50%) !important;');
    expect(body).toContain(
      `max-width:min(90%, calc(var(--stage-w, 100vw) - ${MENU} - 0.5rem)) !important;`,
    );
  });

  it('has each screen leave the caption its line, so no heading or button scrolls under it', () => {
    expect(screens().body).toContain(`border-top:${CAPTION_CLEAR} solid transparent;`);
  });

  it('keeps a centred screen where it was in a tall window at normal text size', () => {
    const sheet = setup().sheet.textContent ?? '';
    const balance = /@media \(min-height: 576px\) \{\s*([^{}]+)\{([^{}]*)\}/.exec(sheet)!;
    expect(balance[1]!.trim()).toBe(
      'html[data-text-size="normal"] .ui-root > :is(.ending-choice, section[aria-label="Fact card"])',
    );
    expect(balance[2]).toContain(`border-bottom:${CAPTION_CLEAR} solid transparent;`);
  });

  it('adds one sheet to the head and takes it away with the caption', () => {
    const s = setup();
    expect(s.inHead).toEqual([s.sheet]);
    expect(s.sheet.removed).toBe(false);
    s.cap.destroy();
    expect(s.sheet.removed).toBe(true);
  });
});
