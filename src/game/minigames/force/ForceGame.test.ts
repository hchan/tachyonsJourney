import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../../story/types';
import type { FakeEmitter, FakeNode } from '../testing/sceneHarness';

vi.mock('../winSparkle', () => ({ winSparkle: vi.fn() }));
vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());

const { createSceneHarness } = await import('../testing/sceneHarness');
const { ForceGame } = await import('./ForceGame');
const { makeRound, DIRS } = await import('../../../core/force');

const spec: MiniGameSpec = {
  id: 'ch09.force',
  family: 'force-push',
  mission: 'Find the push',
  howToPlay: 'Pick the push direction',
  hint: 'Fleming left hand',
};
const mk = (over: Partial<MiniGameInit> = {}): MiniGameInit =>
  ({
    chapterId: 'ch09-smartest-man',
    spec,
    difficulty: 'normal',
    reducedMotion: false,
    seed: 7,
    ...over,
  }) as MiniGameInit;

let h: ReturnType<typeof createSceneHarness<InstanceType<typeof ForceGame>>> | undefined;
afterEach(() => {
  h?.restore();
  h = undefined;
});

const nodes = (): FakeNode[] =>
  (globalThis as unknown as { document: { body: FakeNode } }).document.body.all();
const dirBtn = (dir: string): FakeNode => nodes().find((n) => n.attrs['data-force-dir'] === dir)!;
const statusNode = (): FakeNode => nodes().find((n) => n.attrs['data-force-status'] !== undefined)!;
/** All text under a node, as a real DOM `textContent` (and a screen reader) gives it. */
const textOf = (n: FakeNode): string =>
  n
    .all()
    .map((c) => c.textContent)
    .join('');
const status = (): string => textOf(statusNode());
/** True when the node or an ancestor is styled so that a sighted child cannot see it. */
const unseen = (node: FakeNode): boolean => {
  for (let n: FakeNode | undefined = node; n; n = n.parent)
    if (n.hidden || /-9999|clip-path|display:none|visibility:hidden/.test(n.style['cssText'] ?? ''))
      return true;
  return false;
};
/** The text a sighted child can read under a node. */
const seenText = (n: FakeNode): string =>
  n
    .all()
    .filter((c) => !unseen(c))
    .map((c) => c.textContent)
    .join('');

function start(init: MiniGameInit = mk()): NonNullable<typeof h> {
  h = createSceneHarness(ForceGame, { init });
  h.create();
  return h;
}
const answers = (): string[] => makeRound(7, 5).map((q) => q.answer);
const wrongFor = (answer: string): string => DIRS.find((d) => d !== answer)!;

describe('ForceGame', () => {
  it('shows the data intro and the howToPlay line as static text', () => {
    start(mk({ spec: { ...spec, intro: 'Data intro here', howToPlay: 'Data how to play' } }));
    const intro = nodes().find((n) => n.attrs['data-force-intro'] !== undefined)!;
    const how = nodes().find((n) => n.attrs['data-force-howto'] !== undefined)!;
    expect(intro.textContent).toBe('Data intro here');
    expect(how.textContent).toBe('Data how to play');
    expect(how.attrs['aria-live']).toBeUndefined();
  });

  it('builds six buttons under data-force-ui, each at least 44 px tall', () => {
    start();
    expect(nodes().some((n) => n.attrs['data-force-ui'] !== undefined)).toBe(true);
    for (const d of DIRS) {
      const b = dirBtn(d);
      expect(b.tag).toBe('button');
      expect(b.style['cssText']).toContain('44px');
    }
    expect(status()).toContain('Question 1 of 5');
    expect(
      nodes().find((n) => n.attrs['data-force-status'] !== undefined)!.attrs['aria-live'],
    ).toBe('polite');
  });

  it('shows the dot and cross legend in the force UI and removes it on shutdown', () => {
    start();
    const legend = nodes().find((n) => n.attrs['data-force-legend'] !== undefined);
    expect(legend?.textContent).toBe(
      'A dot ● means the field or current points out of the screen, at you. A cross ✕ means it points into the screen.',
    );
    h!.shutdown();
    expect(nodes().some((n) => n.attrs['data-force-legend'] !== undefined)).toBe(false);
  });

  it('a correct pick advances to the next question', () => {
    start();
    h!.click(dirBtn(answers()[0]!));
    expect(status()).toContain('Question 2 of 5');
    expect(h!.results).toHaveLength(0);
  });

  it('the first wrong push shows only the hint, with no panel and no fail cue', () => {
    start();
    const wrong = wrongFor(answers()[0]!);
    h!.click(dirBtn(wrong));
    expect(status()).toContain(
      'Not quite. Make a corner with your left hand. Pointer: field, N to S. Middle: current. Thumb: which way the wire moves.',
    );
    expect(status()).toMatch(/Which way is the wire pushed\?$/);
    expect(status()).not.toContain('three fingers');
    expect(h!.cues).not.toContain('fail');
    expect(h!.panelButton('Try again')?.hidden ?? true).toBe(true);
    expect(h!.results).toHaveLength(0);
    // The question is still live: a right answer moves on.
    h!.click(dirBtn(answers()[0]!));
    expect(status()).toContain('Question 2 of 5');
  });

  it('shows the wrong-push hint on screen, not off to the side', () => {
    start();
    h!.click(dirBtn(wrongFor(answers()[0]!)));
    const holder = nodes().find((n) => n.textContent.includes('Not quite.'))!;
    expect(unseen(holder)).toBe(false);
  });

  it('shows the Yes! and retry words on screen', () => {
    start();
    h!.click(dirBtn(answers()[0]!));
    expect(seenText(statusNode())).toMatch(/^Yes! The wire is pushed .+\. Question 2 of 5\. $/);
    const wrong = wrongFor(answers()[1]!);
    h!.click(dirBtn(wrong));
    h!.click(dirBtn(wrong));
    h!.click(h!.panelButton('Try again'));
    expect(seenText(statusNode())).toBe('No problem, try this one again. Question 2 of 5. ');
  });

  it('shows the question once on screen while screen readers still hear all of it', () => {
    start();
    const question = nodes().find((n) => n.attrs['data-force-question'] !== undefined)!;
    const onScreen = (): string => seenText(nodes()[0]!);
    const times = (part: string): number => onScreen().split(part).length - 1;
    expect(unseen(question)).toBe(false);
    expect(times('Which way is the wire pushed?')).toBe(1);
    expect(status()).toBe(`Question 1 of 5. ${question.textContent}`);
    h!.click(dirBtn(wrongFor(answers()[0]!)));
    expect(times('Which way is the wire pushed?')).toBe(1);
    expect(status()).toMatch(/Thumb: which way the wire moves\. Which way is the wire pushed\?$/);
  });

  it('keeps one polite live region, read as a whole, with room reserved for two lines', () => {
    start();
    const live = (): FakeNode[] => nodes().filter((n) => n.attrs['aria-live'] !== undefined);
    expect(live()).toEqual([statusNode()]);
    h!.click(dirBtn(wrongFor(answers()[0]!)));
    expect(live()).toEqual([statusNode()]);
    expect(statusNode().attrs['aria-atomic']).toBe('true');
    expect(statusNode().style['cssText']).toContain('min-height:2.5em');
  });

  it('the second wrong push opens the shared miss panel and keeps the question', () => {
    start();
    const wrong = wrongFor(answers()[0]!);
    h!.click(dirBtn(wrong));
    h!.click(dirBtn(wrong));
    expect(h!.cues.filter((c) => c === 'fail')).toHaveLength(1);
    expect(h!.panelButton('Try again')?.hidden).toBe(false);
    expect(h!.results).toHaveLength(0);
  });

  it('the status line on the second wrong push does not repeat the hint', () => {
    start();
    const wrong = wrongFor(answers()[0]!);
    h!.click(dirBtn(wrong));
    h!.click(dirBtn(wrong));
    expect(status()).not.toContain('left hand');
    expect(status()).toBe('Not quite.');
    expect(seenText(statusNode())).toBe('Not quite.');
  });

  describe('when the panel is too tall (large text, zoom)', () => {
    const root = (): FakeNode => nodes().find((n) => n.attrs['data-force-ui'] !== undefined)!;
    const question = (): FakeNode =>
      nodes().find((n) => n.attrs['data-force-question'] !== undefined)!;
    const text = (): FakeNode => nodes().find((n) => n.attrs['data-force-text'] !== undefined)!;
    const size = (scrollHeight: number, clientHeight: number): void => {
      Object.assign(text(), { scrollHeight, clientHeight });
    };
    const scrollTop = (): unknown => (text() as unknown as { scrollTop?: number }).scrollTop;
    let resized: () => void = () => {};
    let watched: unknown[] = [];
    let disconnected = 0;
    beforeEach(() => {
      watched = [];
      disconnected = 0;
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(fn: () => void) {
            resized = fn;
          }
          observe(n: unknown): void {
            watched.push(n);
          }
          disconnect(): void {
            disconnected += 1;
          }
        },
      );
    });
    afterEach(() => vi.unstubAllGlobals());

    it('stops below the wire and scrolls', () => {
      start();
      // The wire reaches design y 400 of 720, so the panel gets the lower 320.
      expect(root().style['cssText']).toContain('max-height:calc(44.44% - 12px)');
      // Never sideways: the hidden heard-only text would otherwise bring up a second scrollbar.
      expect(text().style['cssText']).toContain('overflow:hidden auto');
      expect(root().style['cssText']).toContain('bottom:12px');
    });

    it('scrolls the text above the six buttons, never the buttons', () => {
      start();
      const inText = text().all();
      expect(inText).toContain(question());
      expect(inText).toContain(statusNode());
      for (const d of DIRS) {
        expect(inText).not.toContain(dirBtn(d));
        expect(root().all()).toContain(dirBtn(d));
      }
      expect(root().style['cssText']).toContain('flex-direction:column');
      expect(root().style['cssText']).not.toContain('overflow');
      // offsetTop, which the scrolling uses, is measured from the text region.
      expect(text().style['cssText']).toContain('position:relative');
      expect(text().style['cssText']).toContain('min-height:0');
      expect(dirBtn('up').parent!.style['cssText']).toContain('flex:none');
    });

    it('takes the pointer only while it scrolls', () => {
      start();
      expect(watched).toContain(root());
      expect(watched).toContain(statusNode());
      size(600, 300);
      resized();
      expect(text().style['pointerEvents']).toBe('auto');
      size(300, 300);
      resized();
      expect(text().style['pointerEvents']).toBe('none');
      h!.shutdown();
      expect(disconnected).toBe(1);
    });

    const layOut = (clientHeight: number): void => {
      size(600, clientHeight);
      Object.assign(question(), { offsetTop: 120 });
      Object.assign(statusNode(), { offsetTop: 260, offsetHeight: 80 });
    };

    it('scrolls to the hint after a wrong push and to the question after a right one', () => {
      start();
      layOut(150);
      h!.click(dirBtn(wrongFor(answers()[0]!)));
      expect(scrollTop()).toBe(260);
      h!.click(dirBtn(answers()[0]!));
      expect(scrollTop()).toBe(120);
    });

    it('keeps the question in view with the hint when both fit', () => {
      start();
      layOut(300);
      h!.click(dirBtn(wrongFor(answers()[0]!)));
      expect(scrollTop()).toBe(120);
    });

    it('keeps the place the child scrolled to when the panel is measured again', () => {
      start();
      size(600, 300);
      Object.assign(text(), { scrollTop: 77 });
      resized();
      expect(scrollTop()).toBe(77);
    });

    it('makes the buttons smaller only when they leave less than two lines of text', () => {
      vi.stubGlobal('getComputedStyle', () => ({ fontSize: '24px' }));
      start();
      Object.assign(question(), { offsetTop: 120 });
      // Two lines of 24 px text need 60 px.
      size(600, 59);
      resized();
      for (const d of DIRS) expect(dirBtn(d).style['minHeight']).toBe('44px');
      expect(root().style['bottom']).toBe('2px');
      expect(root().style['maxHeight']).toBe('calc(44.44% - 2px)');
      // The new layout moves the lines, so the question is scrolled into view again.
      expect(scrollTop()).toBe(120);
      size(600, 60);
      resized();
      for (const d of DIRS) expect(dirBtn(d).style['minHeight']).toContain('2.75rem');
      expect(root().style['bottom']).toBe('12px');
      expect(question().style['fontSize']).toBe('');
    });

    it('wraps the two long labels when not one line of words is left', () => {
      vi.stubGlobal('getComputedStyle', () => ({ fontSize: '24px' }));
      start();
      // A line of 24 px text still shows: small buttons, nothing wrapped, the panel under the wire.
      size(600, 28);
      resized();
      expect(dirBtn('out').style['maxWidth']).toBeFalsy();
      expect(root().style['maxHeight']).toBe('calc(44.44% - 2px)');
      // Three rows of buttons leave the words no height at all.
      size(600, 0);
      resized();
      expect(dirBtn('out').style['maxWidth']).toBe('7em');
      for (const d of DIRS) {
        const long = d === 'into' || d === 'out';
        expect(dirBtn(d).style['maxWidth']).toBe(long ? '7em' : '');
        expect(dirBtn(d).style['minWidth']).toBe('44px');
        expect(dirBtn(d).style['minHeight']).toBe('44px');
        // The text size is that of the small buttons: it does not shrink again.
        expect(dirBtn(d).style['font']).toBe('calc(1rem * var(--ui-scale,1)) sans-serif');
      }
      // One line of the words, and a panel as tall as that needs, with a back of its own.
      expect(text().style['height']).toBe('calc(1.25rem * var(--ui-scale,1))');
      expect(text().style['flex']).toBe('none');
      expect(root().style['maxHeight']).toBe('none');
      expect(root().style['background']).toBe('#000');
      size(600, 300);
      resized();
      for (const d of DIRS) {
        expect(dirBtn(d).style['maxWidth']).toBe('');
        expect(dirBtn(d).style['lineHeight']).toBe('');
      }
      expect(text().style['height']).toBe('');
      expect(text().style['flex']).toBe('');
      expect(root().style['maxHeight']).toBe('calc(44.44% - 12px)');
      expect(root().style['background']).toBe('');
    });

    it('measures again on a window resize, one frame later, across two restarts', () => {
      const frames = new Map<number, () => void>();
      let next = 0;
      vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
        frames.set(++next, fn);
        return next;
      });
      vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
      const flush = (): void => {
        for (const [id, fn] of [...frames]) {
          frames.delete(id);
          fn();
        }
      };
      start();
      const scale = (h!.scene as unknown as { game: { scale: FakeEmitter } }).game.scale;
      for (let restart = 0; restart <= 2; restart++) {
        if (restart) h!.create();
        // The shared stage frame's listener and the panel's own.
        expect(scale.listenerCount('resize')).toBe(2);
        size(600, 300);
        scale.emit('resize');
        scale.emit('resize');
        expect(text().style['pointerEvents']).not.toBe('auto');
        expect(frames.size).toBe(1);
        flush();
        expect(text().style['pointerEvents']).toBe('auto');
        scale.emit('resize');
        h!.shutdown();
        expect(frames.size).toBe(0);
        expect(scale.listenerCount('resize')).toBe(0);
        expect(disconnected).toBe(restart + 1);
      }
    });

    it('moves the buttons clear of the Privacy link only when one is under it', () => {
      start();
      const box = dirBtn('up').parent!;
      const rect = (left: number, top: number, right: number, bottom: number) => () =>
        ({ left, top, right, bottom }) as unknown as ReturnType<FakeNode['getBoundingClientRect']>;
      Object.assign(document, {
        getElementById: (id: string) =>
          id === 'privacy-link' ? { getBoundingClientRect: rect(550, 310, 630, 352) } : null,
      });
      box.getBoundingClientRect = rect(0, 260, 640, 356);
      for (const d of DIRS) dirBtn(d).getBoundingClientRect = rect(100, 310, 500, 354);
      resized();
      expect(box.style['paddingRight']).toBe('');
      dirBtn('right').getBoundingClientRect = rect(500, 310, 600, 354);
      resized();
      expect(box.style['paddingRight']).toBe('90px');
    });
  });

  it('Try again keeps the question the child was on, and the free miss is back', () => {
    start();
    for (const a of answers().slice(0, 4)) h!.click(dirBtn(a));
    const wrong = wrongFor(answers()[4]!);
    h!.click(dirBtn(wrong));
    h!.click(dirBtn(wrong));
    h!.click(h!.panelButton('Try again'));
    expect(status()).toMatch(/^No problem, try this one again\. Question 5 of 5\./);
    h!.click(dirBtn(wrong));
    expect(h!.panelButton('Try again')?.hidden ?? true).toBe(true);
    h!.click(dirBtn(answers()[4]!));
    expect(h!.results).toHaveLength(1);
  });

  it('ignores picks while the panel is open, then carries on after Try again', () => {
    start();
    const wrong = wrongFor(answers()[0]!);
    h!.click(dirBtn(wrong));
    h!.click(dirBtn(wrong));
    h!.click(dirBtn(answers()[0]!));
    expect(h!.panelButton('Skip for now')?.hidden).toBe(true);
    expect(status()).not.toContain('Question 2 of 5');
    h!.click(h!.panelButton('Try again'));
    h!.click(dirBtn(answers()[0]!));
    expect(status()).toContain('Question 2 of 5');
  });

  it('gentle difficulty makes a round of three questions', () => {
    start(mk({ difficulty: 'gentle' }));
    expect(status()).toContain('Question 1 of 3');
    for (const a of answers().slice(0, 3)) h!.click(dirBtn(a));
    expect(h!.results).toHaveLength(1);
  });

  it('Try it easier cuts the round to three and keeps the place', () => {
    start();
    h!.click(dirBtn(answers()[0]!));
    const wrong = wrongFor(answers()[1]!);
    h!.click(dirBtn(wrong));
    h!.click(dirBtn(wrong));
    h!.click(h!.panelButton('Try it easier'));
    expect(status()).toContain('Question 2 of 3');
    h!.click(dirBtn(answers()[1]!));
    h!.click(dirBtn(answers()[2]!));
    expect(h!.results).toHaveLength(1);
  });

  it('uses the new wording and never "Right," or "Right answers"', () => {
    start();
    const prog = (): string =>
      nodes().find((n) => n.attrs['data-force-progress'] !== undefined)!.textContent;
    const seen: string[] = [prog(), status()];
    expect(prog()).toBe('Pushes found: 0 of 5');
    h!.click(dirBtn(answers()[0]!));
    seen.push(prog(), status());
    expect(prog()).toBe('Pushes found: 1 of 5');
    expect(status()).toMatch(/^Yes! The wire is pushed .+\. Question 2 of 5\./);
    for (const a of answers().slice(1)) h!.click(dirBtn(a));
    seen.push(prog(), status());
    expect(status()).toBe('Yes! You found every push. Motors work just like this!');
    for (const s of seen) {
      expect(s).not.toContain('Right,');
      expect(s).not.toContain('Right answers');
    }
  });

  it('five correct answers report one win', () => {
    start();
    for (const a of answers()) h!.click(dirBtn(a));
    expect(h!.results).toHaveLength(1);
    expect(h!.results[0]?.outcome).toBe('won');
    h!.click(dirBtn('up'));
    expect(h!.results).toHaveLength(1);
  });

  it('each button names its key 1 to 6 in aria-keyshortcuts, with the key digit aria-hidden', () => {
    start();
    DIRS.forEach((d, i) => {
      const b = dirBtn(d);
      expect(b.attrs['aria-keyshortcuts']).toBe(String(i + 1));
      expect(b.attrs['aria-label']).toBeTruthy();
      const hidden = b.children.find((c) => c.attrs['aria-hidden'] === 'true')!;
      expect(hidden.textContent.startsWith(`${i + 1} `)).toBe(true);
      expect(b.attrs['aria-label']).toBe(hidden.textContent.slice(2));
    });
  });

  it('keys 1 to 6 choose a direction', () => {
    start();
    h!.press(String(DIRS.indexOf(answers()[0] as (typeof DIRS)[number]) + 1));
    expect(status()).toContain('Question 2 of 5');
  });

  it('reduced motion adds no tween', () => {
    start(mk({ reducedMotion: true }));
    h!.click(dirBtn(answers()[0]!));
    expect(h!.tweens).toHaveLength(0);
  });

  it('a correct pick wobbles the wire when motion is allowed', () => {
    start();
    h!.click(dirBtn(answers()[0]!));
    expect(h!.tweens).toHaveLength(1);
  });

  describe('high contrast', () => {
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
      h = createSceneHarness(ForceGame, { init: mk() });
      (document as unknown as { documentElement: unknown }).documentElement = {
        getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
      };
      (h.scene as unknown as { add: Record<string, unknown> }).add.graphics = () => proxy;
      h.create();
      h.shutdown();
      return calls;
    }
    it('draws field marks white 3 px and the wire yellow 6 px when on', () => {
      const styles = frame(true).filter((c) => c.m === 'lineStyle');
      expect(styles.length).toBeGreaterThan(0);
      expect(styles.some((s) => s.a[0] === 3 && s.a[1] === 0xffffff && s.a[2] === 1)).toBe(true);
      expect(styles.some((s) => s.a[0] === 6 && s.a[1] === 0xffff00 && s.a[2] === 1)).toBe(true);
      for (const s of styles)
        expect([
          [3, 0xffffff, 1],
          [6, 0xffff00, 1],
        ]).toContainEqual(s.a);
    });
    it('uses no white strokes when off', () => {
      const styles = frame(false).filter((c) => c.m === 'lineStyle');
      expect(styles.length).toBeGreaterThan(0);
      expect(styles.some((s) => s.a[1] === 0xffffff)).toBe(false);
    });
  });

  it('leaves no DOM nodes or listeners after shutdown', () => {
    start();
    h!.click(dirBtn(wrongFor(answers()[0]!)));
    h!.shutdown();
    expect(h!.liveDomNodes()).toBe(0);
    expect(h!.windowListeners()).toBe(0);
    expect(h!.sceneListeners()).toBe(0);
    expect(
      (
        h!.scene as unknown as { input: { keyboard: { listenerCount(): number } } }
      ).input.keyboard.listenerCount(),
    ).toBe(0);
    expect(h!.tweens.every((t) => t.removed)).toBe(true);
  });
});

describe('Magnetic field glossary wording', () => {
  it('says a magnet pushes and pulls', async () => {
    const { GLOSSARY } = await import('../../../story/glossary');
    expect(GLOSSARY.find((x) => x.term === 'Magnetic field')?.meaning).toBe(
      'The invisible push and pull around a magnet. Outside the magnet, it points from N to S.',
    );
  });
});
