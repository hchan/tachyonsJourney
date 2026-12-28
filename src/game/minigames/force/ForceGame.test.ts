import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameSpec } from '../../../story/types';
import type { FakeEmitter, FakeNode } from '../testing/sceneHarness';

vi.mock('../winSparkle', () => ({ winSparkle: vi.fn() }));
vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());

const { createSceneHarness } = await import('../testing/sceneHarness');
const { winSparkle } = await import('../winSparkle');
const { ForceGame, WRONG_HINT } = await import('./ForceGame');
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
/** The menu's switch, as MiniGameScene calls it; no update() runs while the menu is open. */
const contrast = (on: boolean): void =>
  (h!.scene as unknown as { onHighContrastChange(on: boolean): void }).onHighContrastChange(on);
/** The page as it is when a game is built with high contrast already on. */
const pageInHighContrast = (): void => {
  (document as unknown as { documentElement: unknown }).documentElement = {
    getAttribute: (k: string) => (k === 'data-high-contrast' ? 'true' : null),
  };
};
const answers = (): string[] => makeRound(7, 5).map((q) => q.answer);
const wrongFor = (answer: string): string => DIRS.find((d) => d !== answer)!;
/** Lets the wobble run to its end: the fake scene never runs a tween itself. */
const finishWobble = (): void =>
  (h!.tweens.at(-1)?.config as { onComplete(): void } | undefined)?.onComplete();
/** A press made once the next picture is there, so the press after it is judged. */
const pick = (dir: string): void => {
  h!.click(dirBtn(dir));
  finishWobble();
};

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
      expect(root().style['background']).toBe('#0b0e2a');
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

    it('keeps the solid back black in high contrast', () => {
      vi.stubGlobal('getComputedStyle', () => ({ fontSize: '24px' }));
      h = createSceneHarness(ForceGame, { init: mk() });
      (document as unknown as { documentElement: unknown }).documentElement = {
        getAttribute: (k: string) => (k === 'data-high-contrast' ? 'true' : null),
      };
      h.create();
      size(600, 0);
      resized();
      expect(root().style['background']).toBe('#000');
    });

    describe('at 480x270 with the largest text, the mission on two lines', () => {
      const FONT = 24;
      /** The first number of "1.05", "2px" or "calc(1.25rem * ...)". */
      const num = (v: string | undefined, unset: number): number =>
        v === undefined ? unset : Number(/[\d.]+/.exec(v)?.[0] ?? 0);
      /** A button's top and bottom margins from the shorthand. */
      const margins = (b: FakeNode): [number, number] => {
        const [top = '', , bottom = top] = (b.style['margin'] ?? '').split(' ');
        return [num(top, 0), num(bottom, 0)];
      };
      /** A row of buttons: the long labels take two lines of text, inside a 2 px border. */
      const row = (dir: string, lines: number): number => {
        const b = dirBtn(dir);
        const [top, bottom] = margins(b);
        return top + bottom + Math.max(44, lines * num(b.style['lineHeight'], 1.15) * FONT + 2 * 2);
      };
      /** The panel's top as headless Chrome lays it out: 131.6 with the cramped buttons. */
      const panelTop = (): number =>
        270 -
        num(root().style['bottom'], 12) -
        (num(root().style['paddingTop'], 2) +
          num(text().style['height'], 0) * FONT +
          row('up', 1) +
          row('out', 2) +
          2);
      /** Room under the lowest button, which its focus ring (3 px, 2 px off) needs. */
      const under = (): number => margins(dirBtn('out'))[1] + 2 + num(root().style['bottom'], 12);
      const missionAt = (offsetTop: number, offsetHeight: number): void => {
        const mission = nodes().find((n) => n.attrs['data-mission'] !== undefined)!;
        Object.assign(mission, { offsetTop, offsetHeight });
        resized();
      };
      const cramp = (): void => {
        vi.stubGlobal('getComputedStyle', () => ({ fontSize: `${FONT}px` }));
        start();
        Object.defineProperty(root(), 'offsetTop', { configurable: true, get: panelTop });
        size(600, 0);
      };

      it('starts the panel at or below the bottom of the mission line', () => {
        cramp();
        missionAt(36, 30);
        expect(panelTop()).toBeCloseTo(131.6);
        missionAt(82, 60);
        expect(panelTop()).toBeGreaterThanOrEqual(142);
        // Measuring again gives the same answer.
        resized();
        expect(panelTop()).toBeGreaterThanOrEqual(142);
        expect(under()).toBeGreaterThanOrEqual(5);
        for (const d of DIRS) {
          expect(dirBtn(d).style['minHeight']).toBe('44px');
          expect(dirBtn(d).style['minWidth']).toBe('44px');
          expect(dirBtn(d).style['font']).toBe('calc(1rem * var(--ui-scale,1)) sans-serif');
        }
        // Still a whole line of words: its letters are no taller than the box they are read in.
        const line = num(text().style['height'], 0);
        expect(line).toBeGreaterThanOrEqual(1.15);
        for (const node of [question(), statusNode()])
          expect(num(node.style['lineHeight'], 9)).toBeLessThanOrEqual(line);
        contrast(true);
        expect(root().style['background']).toBe('#000');
      });

      it('gives the usual spacing back when the line leaves the room', () => {
        cramp();
        missionAt(82, 60);
        missionAt(36, 30);
        expect(panelTop()).toBeCloseTo(131.6);
        expect(statusNode().style['lineHeight']).toBe('1.25');
        size(600, 300);
        resized();
        expect(root().style['paddingTop']).toBe('2px');
        expect(statusNode().style['lineHeight']).toBe('1.25');
        for (const d of DIRS) expect(dirBtn(d).style['margin']).toBe('4px');
      });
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
    for (const a of answers().slice(0, 4)) pick(a);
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
    for (const a of answers().slice(0, 3)) pick(a);
    expect(h!.results).toHaveLength(1);
  });

  it('Try it easier cuts the round to three and keeps the place', () => {
    start();
    pick(answers()[0]!);
    const wrong = wrongFor(answers()[1]!);
    h!.click(dirBtn(wrong));
    h!.click(dirBtn(wrong));
    h!.click(h!.panelButton('Try it easier'));
    expect(status()).toContain('Question 2 of 3');
    pick(answers()[1]!);
    pick(answers()[2]!);
    expect(h!.results).toHaveLength(1);
  });

  it('uses the new wording and never "Right," or "Right answers"', () => {
    start();
    const prog = (): string =>
      nodes().find((n) => n.attrs['data-force-progress'] !== undefined)!.textContent;
    const seen: string[] = [prog(), status()];
    expect(prog()).toBe('Pushes found: 0 of 5');
    pick(answers()[0]!);
    seen.push(prog(), status());
    expect(prog()).toBe('Pushes found: 1 of 5');
    expect(status()).toMatch(/^Yes! The wire is pushed .+\. Question 2 of 5\./);
    for (const a of answers().slice(1)) pick(a);
    seen.push(prog(), status());
    expect(status()).toBe('Yes! You found every push. Motors work just like this!');
    for (const s of seen) {
      expect(s).not.toContain('Right,');
      expect(s).not.toContain('Right answers');
    }
  });

  it('five correct answers report one win', () => {
    start();
    for (const a of answers()) pick(a);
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

  it('leaves the colours of the six buttons to the shared button look', () => {
    start();
    for (const d of DIRS)
      expect(dirBtn(d).style['cssText']).not.toMatch(/background|(^|;)color:|border:|#/);
  });

  describe('the pictures', () => {
    type Call = { m: string; a: unknown[] };
    let graphics: Call[][] = [];
    let images: { key: string; calls: Call[] }[] = [];
    let removedTextures: string[] = [];
    const fake = (calls: Call[]): unknown => {
      const proxy: unknown = new Proxy(() => proxy, {
        get: (_t, m) =>
          m === 'then'
            ? undefined
            : (...a: unknown[]) => {
                calls.push({ m: String(m), a });
                return proxy;
              },
      });
      return proxy;
    };
    function show(init: MiniGameInit = mk(), hc = false): NonNullable<typeof h> {
      graphics = [];
      images = [];
      removedTextures = [];
      h = createSceneHarness(ForceGame, { init });
      (h.scene as unknown as { textures: unknown }).textures = {
        exists: () => true,
        remove: (key: string) => removedTextures.push(key),
      };
      const add = (h.scene as unknown as { add: Record<string, unknown> }).add;
      add['graphics'] = () => {
        const calls: Call[] = [];
        graphics.push(calls);
        return fake(calls);
      };
      add['image'] = (_x: number, _y: number, key: string) => {
        const calls: Call[] = [];
        images.push({ key, calls });
        return fake(calls);
      };
      if (hc) pageInHighContrast();
      h.create();
      return h;
    }
    const field = () => images.filter((i) => i.key.endsWith('force-mark'));
    const wire = () => images.find((i) => i.key.endsWith('force-wire'))!;
    const last = (calls: Call[], m: string): unknown[] => calls.filter((c) => c.m === m).at(-1)!.a;
    /** What the latest painting of a picture drew. */
    const painted = (name: string): Call[] =>
      graphics.filter((g) => String(last(g, 'generateTexture')[0]).endsWith(name)).at(-1)!;
    const at = (calls: Call[], m: string): number[][] =>
      calls.filter((c) => c.m === m).map((c) => c.a as number[]);
    const dot = (calls: Call[], x: number, y: number, r: number): boolean =>
      at(calls, 'fillCircle').some((a) => a[0] === x && a[1] === y && a[2] === r);
    /** Lines that run corner to corner: the two strokes of a cross. */
    const diagonals = (calls: Call[]): number[][] =>
      at(calls, 'lineBetween').filter(
        ([x1, y1, x2, y2]) => x1 !== x2 && Math.abs(x2! - x1!) === Math.abs(y2! - y1!),
      );
    /** Runs `check` on every question of several rounds. */
    function eachQuestion(check: (q: ReturnType<typeof makeRound>[number]) => void): void {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        show(mk({ seed }));
        for (const q of makeRound(seed, 5)) {
          check(q);
          pick(q.answer);
        }
        h!.restore();
      }
    }

    it('keeps no live Graphics: a magnet, 21 marks and a wire are images, gone on shutdown', () => {
      show();
      expect(graphics.length).toBeGreaterThan(0);
      for (const g of graphics)
        expect(g.map((c) => c.m)).toEqual(expect.arrayContaining(['generateTexture', 'destroy']));
      expect(field()).toHaveLength(21);
      expect(images).toHaveLength(23);
      h!.shutdown();
      for (const i of images) expect(i.calls.map((c) => c.m)).toContain('destroy');
    });

    it('hides the field marks that would lie under the wire, and no others', () => {
      const seen = new Set<string>();
      eachQuestion(({ current }) => {
        const hidden = field()
          .filter((i) => last(i.calls, 'setVisible')[0] === false)
          .map((i) => last(i.calls, 'setPosition').join());
        const lie = current === 'left' || current === 'right' ? 'across' : current;
        seen.add(lie);
        const under =
          lie === 'across'
            ? ['550,250', '640,250', '730,250']
            : lie === 'up' || lie === 'down'
              ? ['640,160', '640,250', '640,340']
              : ['640,250'];
        expect(hidden).toEqual(under);
      });
      expect([...seen]).toEqual(expect.arrayContaining(['across', 'into', 'out']));
      expect(seen.has('up') || seen.has('down')).toBe(true);
    });

    it('marks the field with an arrow, a dot (out) or a cross (into)', () => {
      const seen = new Set<string>();
      eachQuestion(({ field: dir }) => {
        const mark = painted('force-mark');
        seen.add(dir);
        expect(diagonals(mark)).toHaveLength(dir === 'into' ? 2 : 0);
        expect(dot(mark, 0, 0, 7)).toBe(dir === 'out');
        const tip = {
          up: [0, -16],
          down: [0, 16],
          left: [-16, 0],
          right: [16, 0],
          into: undefined,
          out: undefined,
        }[dir];
        if (tip) expect(dot(mark, tip[0]!, tip[1]!, 3)).toBe(true);
      });
      expect(seen.size).toBe(6);
    });

    it('draws a thick wire with a wider arrowhead pointing the way the current goes', () => {
      const seen = new Set<string>();
      eachQuestion(({ current }) => {
        const tube = painted('force-wire');
        seen.add(current);
        if (current === 'into' || current === 'out') {
          expect(dot(tube, 0, 0, 33)).toBe(true);
          expect(dot(tube, 0, 0, 9.5)).toBe(current === 'out');
          expect(diagonals(tube)).toHaveLength(current === 'into' ? 2 : 0);
          return;
        }
        const thick = at(tube, 'fillRoundedRect').map(([, , w, hh]) => Math.min(w!, hh!));
        expect(Math.max(...thick)).toBeGreaterThanOrEqual(20);
        const [vx, vy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[current];
        // The head's outline has its tip ahead and two wings, each wider than the wire.
        expect(dot(tube, vx! * 27 || 0, vy! * 27 || 0, 4.5)).toBe(true);
        const across = at(tube, 'fillCircle').map(([x, y]) => Math.abs(vx ? y! : x!));
        expect(Math.max(...across)).toBeGreaterThan(Math.max(...thick) / 2 + 8);
      });
      expect(seen.size).toBe(6);
    });

    describe('the magnet', () => {
      const NORTH = 0xc8636b;
      const SOUTH = 0x4a78c2;
      const ALONG = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const;
      const inPlane = (dir: string): dir is keyof typeof ALONG => dir in ALONG;
      const magnet = () => images.find((i) => i.key.endsWith('force-magnet'))!;
      interface Block {
        colour: number;
        alpha: number;
        x: number;
        y: number;
        w: number;
        h: number;
        round: number;
      }
      /** Each rounded rectangle drawn by `m`, with the colour and alpha set for it. */
      function blocks(calls: Call[], m = 'fillRoundedRect'): Block[] {
        let [colour, alpha] = [0, 1];
        const out: Block[] = [];
        for (const c of calls) {
          if (c.m === 'fillStyle') [colour, alpha = 1] = c.a as number[] as [number, number];
          if (c.m !== m) continue;
          const [x, y, w, hh, r] = c.a as [number, number, number, number, number | object];
          const round = typeof r === 'number' ? r : Math.max(...(Object.values(r) as number[]));
          out.push({ colour, alpha, x, y, w, h: hh, round });
        }
        return out;
      }
      const poles = (calls: Call[], colour: number): Block[] =>
        blocks(calls).filter((b) => b.colour === colour);

      it('puts a north pole where the field arrows start and a south pole where they end', () => {
        const seen = new Set<string>();
        eachQuestion(({ field: dir }) => {
          if (!inPlane(dir)) return;
          seen.add(dir);
          const [vx, vy] = ALONG[dir];
          const calls = painted('force-magnet');
          /** How far along the field each pole's middle lies from the picture's middle. */
          const where = (colour: number): number[] =>
            poles(calls, colour).map((b) => (b.x + b.w / 2) * vx + (b.y + b.h / 2) * vy);
          expect(where(NORTH)).toHaveLength(1);
          expect(where(SOUTH)).toHaveLength(1);
          expect(where(NORTH)[0]).toBeLessThan(-100);
          expect(where(SOUTH)[0]).toBeGreaterThan(100);
        });
        expect([...seen].sort()).toEqual(['down', 'left', 'right', 'up']);
      });

      it('keeps the poles clear of every field mark that shows', () => {
        eachQuestion(({ field: dir }) => {
          if (!inPlane(dir)) return;
          const calls = painted('force-magnet');
          for (const b of [...poles(calls, NORTH), ...poles(calls, SOUTH)])
            for (const i of field()) {
              if (last(i.calls, 'setVisible')[0] === false) continue;
              const [x, y] = last(i.calls, 'setPosition') as [number, number];
              // The mark's middle, from the picture's; its arrow reaches 22 px each way.
              const apart = Math.max(
                b.x - (x - 640),
                x - 640 - (b.x + b.w),
                b.y - (y - 250),
                y - 250 - (b.y + b.h),
              );
              expect(apart).toBeGreaterThanOrEqual(22);
            }
        });
      });

      it('shows one faint face behind the marks for a field into or out of the screen', () => {
        const seen = new Set<string>();
        eachQuestion(({ field: dir }) => {
          if (inPlane(dir)) return;
          seen.add(dir);
          const calls = painted('force-magnet');
          const [mine, other] = dir === 'out' ? [NORTH, SOUTH] : [SOUTH, NORTH];
          expect(poles(calls, other)).toHaveLength(0);
          const [face] = poles(calls, mine);
          expect(face!.alpha).toBeLessThanOrEqual(0.25);
          expect([face!.x + face!.w / 2, face!.y + face!.h / 2]).toEqual([0, 0]);
          // Wider and taller than the grid of marks.
          expect(face!.w).toBeGreaterThan(6 * 90 + 40);
          expect(face!.h).toBeGreaterThan(2 * 90 + 40);
        });
        expect([...seen].sort()).toEqual(['into', 'out']);
      });

      it.each([false, true])('gives north and south different shapes (high contrast %s)', (hc) => {
        const seen = new Set<string>();
        for (let seed = 1; seed <= 40; seed++) {
          const dir = makeRound(seed, 5)[0]!.field;
          if (seen.has(dir)) continue;
          seen.add(dir);
          show(mk({ seed }), hc);
          const calls = painted('force-magnet');
          const drawn = blocks(calls, hc ? 'strokeRoundedRect' : 'fillRoundedRect');
          h!.restore();
          if (inPlane(dir)) {
            const [vx, vy] = ALONG[dir];
            const side = (sign: number): Block[] =>
              drawn.filter((b) => sign * ((b.x + b.w / 2) * vx + (b.y + b.h / 2) * vy) > 100);
            const roundest = (sign: number): number => Math.max(...side(sign).map((b) => b.round));
            expect(roundest(-1)).toBeGreaterThan(roundest(1));
          } else {
            const face = drawn.reduce((a, b) => (b.w > a.w ? b : a));
            expect(face.round > 30).toBe(dir === 'out');
          }
        }
        expect(seen.size).toBe(6);
      });

      it('lies under the marks and is painted again only when the field changes', () => {
        const seed = 3;
        const round = makeRound(seed, 5);
        show(mk({ seed }));
        expect(images[0]).toBe(magnet());
        for (const q of round) pick(q.answer);
        const changes = round.filter((q, i) => i > 0 && q.field !== round[i - 1]!.field).length;
        const bakes = graphics.filter((g) =>
          String(last(g, 'generateTexture')[0]).endsWith('force-magnet'),
        );
        expect(bakes).toHaveLength(1 + changes);
        expect(images.filter((i) => i.key.endsWith('force-magnet'))).toHaveLength(1);
      });

      it('brings the rows closer only for a field up or down, to make room for the poles', () => {
        const seen = new Set<boolean>();
        eachQuestion(({ field: dir }) => {
          const rows = field().map((i) => (last(i.calls, 'setPosition') as number[])[1]!);
          const upright = dir === 'up' || dir === 'down';
          seen.add(upright);
          expect([...new Set(rows)]).toEqual(upright ? [172, 250, 328] : [160, 250, 340]);
        });
        expect(seen.size).toBe(2);
      });

      describe('where the window is small', () => {
        let resized: () => void = () => {};
        beforeEach(() => {
          vi.stubGlobal(
            'ResizeObserver',
            class {
              constructor(fn: () => void) {
                resized = fn;
              }
              observe(): void {}
              disconnect(): void {}
            },
          );
        });
        afterEach(() => vi.unstubAllGlobals());

        it('shrinks with the picture, and is left out where no picture fits', () => {
          show();
          const node = (attr: string): FakeNode =>
            nodes().find((n) => n.attrs[attr] !== undefined)!;
          const window_ = (height: number, top: number, lines: number, panelTop: number): void => {
            Object.assign(node('data-mission').parent!, { clientHeight: height });
            Object.assign(node('data-mission'), { offsetTop: top, offsetHeight: lines });
            Object.assign(node('data-force-ui'), { offsetTop: panelTop });
            resized();
          };
          const shows = (): unknown => last(magnet().calls, 'setVisible')[0];
          window_(270, 36, 30, 150);
          const [, y] = last(wire().calls, 'setPosition') as number[];
          expect(last(magnet().calls, 'setPosition')).toEqual([640, y]);
          expect(last(magnet().calls, 'setScale')).toEqual(last(wire().calls, 'setScale'));
          expect(last(magnet().calls, 'setScale')[0]).toBeLessThan(1);
          expect(shows()).toBe(true);
          window_(270, 72, 120, 132);
          expect(shows()).toBe(false);
          window_(720, 48, 21, 401);
          expect(shows()).toBe(true);
          expect(last(magnet().calls, 'setPosition')).toEqual([640, 250]);
        });
      });
    });

    describe('when high contrast is switched in the pause menu (T-1996)', () => {
      /** Everything on the canvas: both paintings, and where each image is and whether it shows. */
      const look = (): string =>
        JSON.stringify([
          painted('force-magnet'),
          painted('force-mark'),
          painted('force-wire'),
          // The wire image is never shown or hidden, so some calls are missing.
          images.map((i) =>
            ['setVisible', 'setPosition', 'setScale'].map(
              (m) => i.calls.filter((c) => c.m === m).at(-1)?.a,
            ),
          ),
        ]);
      /** What a switch must leave alone. */
      const kept = (): unknown[] => [
        h!.domSnapshot(),
        status(),
        (document as unknown as { activeElement?: unknown }).activeElement,
        images.length,
        h!.liveDomNodes(),
        h!.sceneListeners(),
        h!.windowListeners(),
        h!.timers.length,
        h!.tweens.length,
        h!.results.length,
      ];
      const wrong = (): string => wrongFor(answers()[0]!);
      const stages: [string, () => void][] = [
        ['before the first pick', () => {}],
        [
          'after two right picks',
          () => {
            for (const a of answers().slice(0, 2)) pick(a);
          },
        ],
        [
          'with the hint showing',
          () => {
            h!.click(dirBtn(wrong()));
          },
        ],
        [
          'with the Try again panel open',
          () => {
            h!.click(dirBtn(wrong()));
            h!.click(dirBtn(wrong()));
          },
        ],
        [
          'after the win',
          () => {
            for (const a of answers()) pick(a);
          },
        ],
      ];

      it.each(stages)('matches a fresh build in each mode %s', (_name, play) => {
        const built = [false, true].map((hc) => {
          show(mk(), hc);
          play();
          const now = look();
          h!.restore();
          return now;
        });
        expect(built[1]).not.toBe(built[0]);
        for (const from of [false, true]) {
          show(mk(), from);
          play();
          const before = kept();
          contrast(!from);
          expect(look()).toBe(built[from ? 0 : 1]);
          expect(kept()).toEqual(before);
          contrast(from);
          expect(look()).toBe(built[from ? 1 : 0]);
          expect(kept()).toEqual(before);
          h!.restore();
        }
      });

      it('keeps the new look for the next question', () => {
        const second = (hc: boolean): string => {
          show(mk(), hc);
          pick(answers()[0]!);
          const now = look();
          h!.restore();
          return now;
        };
        const want = second(true);
        show();
        contrast(true);
        pick(answers()[0]!);
        expect(look()).toBe(want);
      });

      it('adds no picture or texture however often it switches, and shutdown takes all', () => {
        show();
        for (const a of answers()) pick(a);
        const count = [images.length, h!.liveDomNodes(), h!.sceneListeners(), h!.windowListeners()];
        for (let i = 0; i < 6; i++) contrast(i % 2 === 0);
        expect([
          images.length,
          h!.liveDomNodes(),
          h!.sceneListeners(),
          h!.windowListeners(),
        ]).toEqual(count);
        const keys = graphics.map((g) => String(last(g, 'generateTexture')[0]));
        expect(new Set(keys).size).toBe(3);
        h!.shutdown();
        for (const i of images) expect(i.calls.map((c) => c.m)).toContain('destroy');
        for (const key of new Set(keys))
          // Once before each bake, and once more on the way out.
          expect(removedTextures.filter((k) => k === key)).toHaveLength(
            keys.filter((k) => k === key).length + 1,
          );
        expect([h!.liveDomNodes(), h!.sceneListeners(), h!.windowListeners()]).toEqual([0, 0, 0]);
      });
    });

    describe('while the answered wire wobbles', () => {
      const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
      const moves = (dir: string): boolean => dir !== 'into' && dir !== 'out';
      /** What is on screen: the latest painting of each picture, and which marks show. */
      const picture = (): string =>
        JSON.stringify([
          painted('force-mark'),
          painted('force-wire'),
          field().map((i) => last(i.calls, 'setVisible')[0]),
        ]);
      /** The picture of each question of a round, taken with no wobble to hold it. */
      function pictures(seed: number): string[] {
        show(mk({ seed, reducedMotion: true }));
        const all = makeRound(seed, 5).map((q) => {
          const now = picture();
          h!.click(dirBtn(q.answer));
          return now;
        });
        h!.restore();
        return all;
      }
      /** A round whose first two pushes both move the wire. */
      const seed = [...Array(100).keys()].find((n) =>
        makeRound(n, 5)
          .slice(0, 2)
          .every((q) => moves(q.answer)),
      )!;
      const tween = (n = -1): { onUpdate(): void } =>
        h!.tweens.at(n)!.config as { onUpdate(): void };
      /** Picks the first answer and leaves the wire at the far end of its wobble. */
      function midWobble(): string[] {
        const want = pictures(seed);
        show(mk({ seed }));
        h!.click(dirBtn(makeRound(seed, 5)[0]!.answer));
        (h!.scene as unknown as { wobble: { k: number } }).wobble.k = 1;
        tween().onUpdate();
        expect(picture()).toBe(want[0]);
        return want;
      }
      const atRest = (): void => expect(last(wire().calls, 'setPosition')).toEqual([640, 250]);
      const scene = (): {
        game: { scale: FakeEmitter };
        resetAttempt(): void;
        onReducedMotionChange(on: boolean): void;
      } => h!.scene as never;

      it('keeps the answered picture until the wobble ends; the words move on at once', () => {
        let held = 0;
        let atOnce = 0;
        for (const s of SEEDS) {
          const want = pictures(s);
          show(mk({ seed: s }));
          const words = (): string =>
            nodes().find((n) => n.attrs['data-force-question'] !== undefined)!.textContent;
          makeRound(s, 5)
            .slice(0, -1)
            .forEach((q, i) => {
              const asked = words();
              expect(want[i + 1]).not.toBe(want[i]);
              h!.click(dirBtn(q.answer));
              expect(words()).not.toBe(asked);
              if (moves(q.answer)) {
                held += 1;
                expect(picture()).toBe(want[i]);
                finishWobble();
              } else atOnce += 1;
              // Into or out of the screen the next picture is there with no wobble to wait for.
              expect(picture()).toBe(want[i + 1]);
            });
          h!.restore();
        }
        expect(held).toBeGreaterThan(0);
        expect(atOnce).toBeGreaterThan(0);
      });

      const question = (n: number): string => makeRound(seed, 5)[n]!.answer;
      const panelShown = (): boolean => !(h!.panelButton('Try again')?.hidden ?? true);

      it('shows the asked picture, and judges nothing, on a pick made mid-wobble', () => {
        const want = midWobble();
        const said = status();
        h!.click(dirBtn(wrongFor(question(1))));
        expect(picture()).toBe(want[1]);
        atRest();
        expect(h!.tweens.every((t) => t.removed)).toBe(true);
        expect(status()).toBe(said);
      });

      it('takes a quick double press of a wrong button as one miss, the free one', () => {
        midWobble();
        const said = status();
        const wrong = wrongFor(question(1));
        h!.click(dirBtn(wrong));
        expect(status()).toBe(said);
        h!.click(dirBtn(wrong));
        expect(status()).toContain(WRONG_HINT);
        expect(panelShown()).toBe(false);
      });

      it('does not open the miss panel on a press mid-wobble when the free miss is used', () => {
        show(mk({ seed }));
        h!.click(dirBtn(wrongFor(question(0))));
        h!.click(dirBtn(question(0)));
        const said = status();
        h!.click(dirBtn(wrongFor(question(1))));
        expect(panelShown()).toBe(false);
        expect(status()).toBe(said);
        h!.click(dirBtn(wrongFor(question(1))));
        expect(panelShown()).toBe(true);
      });

      it('does not count a right press mid-wobble; the next one is judged', () => {
        const want = midWobble();
        const said = status();
        h!.click(dirBtn(question(1)));
        expect(status()).toBe(said);
        expect(picture()).toBe(want[1]);
        atRest();
        expect(h!.tweens.map((t) => t.removed)).toEqual([true]);
        h!.click(dirBtn(question(1)));
        expect(status()).toContain('Question 3 of 5');
        expect(picture()).toBe(want[1]);
        finishWobble();
        expect(picture()).toBe(want[2]);
      });

      it.each<[string, () => void]>([
        ['a retry', () => scene().resetAttempt()],
        ['a window resize', () => scene().game.scale.emit('resize')],
        ['reduced motion turned on', () => scene().onReducedMotionChange(true)],
      ])('%s ends the wobble and shows the asked picture', (_name, happen) => {
        const want = midWobble();
        happen();
        expect(picture()).toBe(want[1]);
        atRest();
        expect(h!.tweens.every((t) => t.removed)).toBe(true);
        expect(h!.timers.every((t) => t.removed)).toBe(true);
      });

      it.each([false, true])(
        'repaints the wobbling picture on a contrast switch, and the wobble still ends (from %s)',
        (from) => {
          /** The picture of the first two questions, built in one mode. */
          const built = (hc: boolean): string[] => {
            show(mk({ seed, reducedMotion: true }), hc);
            const first = picture();
            h!.click(dirBtn(question(0)));
            const both = [first, picture()];
            h!.restore();
            return both;
          };
          const here = built(from);
          const there = built(!from);
          expect(there[0]).not.toBe(here[0]);
          show(mk({ seed }), from);
          h!.click(dirBtn(question(0)));
          (h!.scene as unknown as { wobble: { k: number } }).wobble.k = 1;
          tween().onUpdate();
          const nudged = last(wire().calls, 'setPosition');
          expect(nudged).not.toEqual([640, 250]);
          const said = status();
          contrast(!from);
          expect(picture()).toBe(there[0]);
          expect(last(wire().calls, 'setPosition')).toEqual(nudged);
          expect(h!.tweens.map((t) => t.removed)).toEqual([false]);
          contrast(from);
          expect(picture()).toBe(here[0]);
          contrast(!from);
          expect(status()).toBe(said);
          finishWobble();
          expect(picture()).toBe(there[1]);
          atRest();
        },
      );

      it('leaves no tween, timer or texture on shutdown, and restarts on its own picture', () => {
        const want = midWobble();
        h!.shutdown();
        expect(h!.tweens.every((t) => t.removed)).toBe(true);
        expect(h!.timers.every((t) => t.removed)).toBe(true);
        for (const i of images) expect(i.calls.map((c) => c.m)).toContain('destroy');
        expect(removedTextures.at(-1)).toBeDefined();
        for (const name of ['force-magnet', 'force-mark', 'force-wire'])
          expect(removedTextures.filter((k) => k.endsWith(name)).length).toBeGreaterThan(1);
        graphics = [];
        images = [];
        h!.create();
        expect(picture()).toBe(want[0]);
        atRest();
      });
    });

    describe('under the mission line', () => {
      let resized: () => void = () => {};
      beforeEach(() => {
        vi.stubGlobal(
          'ResizeObserver',
          class {
            constructor(fn: () => void) {
              resized = fn;
            }
            observe(): void {}
            disconnect(): void {}
          },
        );
        vi.mocked(winSparkle).mockClear();
      });
      afterEach(() => vi.unstubAllGlobals());

      /** A seed whose first push moves the wire across the screen (seed 7 starts with "out"). */
      const moving = [...Array(100).keys()].find(
        (n) => !['into', 'out'].includes(makeRound(n, 5)[0]!.answer),
      )!;
      const node = (attr: string): FakeNode => nodes().find((n) => n.attrs[attr] !== undefined)!;
      const mission = (): FakeNode => node('data-mission');
      /** Lays the DOM out as headless Chrome measured it (CSS px), then reports a resize. */
      function window_(height: number, top: number, lines: number, panelTop: number): void {
        Object.assign(mission().parent!, { clientHeight: height });
        Object.assign(mission(), { offsetTop: top, offsetHeight: lines });
        Object.assign(node('data-force-ui'), { offsetTop: panelTop });
        resized();
      }
      const place = (i: { calls: Call[] }): number[] => last(i.calls, 'setPosition') as number[];
      const scaleOf = (i: { calls: Call[] }): number =>
        (i.calls.filter((c) => c.m === 'setScale').at(-1)?.a[0] as number | undefined) ?? 1;
      /** Highest and lowest design y of any field mark or of an upright wire. */
      const extent = (): [number, number] => {
        const s = scaleOf(wire());
        const ys = field().map((i) => place(i)[1]!);
        return [
          Math.min(Math.min(...ys) - 22 * s, place(wire())[1]! - 140 * s),
          Math.max(Math.max(...ys) + 22 * s, place(wire())[1]! + 140 * s),
        ];
      };

      it.each([
        ['480x270', 270, 36, 30, 150],
        ['1280x720, largest text', 720, 96, 40, 400],
        ['640x360, largest text', 360, 72, 60, 200],
      ])('moves the picture between the line and the panel at %s', (_n, h_, top, lines, panel) => {
        show();
        window_(h_, top, lines, panel);
        const k = 720 / h_;
        const [from, to] = extent();
        expect(from).toBeGreaterThanOrEqual((top + lines) * k);
        expect(to).toBeLessThanOrEqual(400);
        // Marks and wire shrink together, so the grid stays even and centred.
        const s = scaleOf(wire());
        expect(s).toBeGreaterThanOrEqual(0.4);
        expect(s).toBeLessThan(1);
        for (const i of field()) expect(scaleOf(i)).toBe(s);
        expect(place(field()[1]!)[0]! - place(field()[0]!)[0]!).toBeCloseTo(90 * s);
        expect(place(wire())[0]).toBe(640);
        expect(mission().style['background']).toBeFalsy();
      });

      it('leaves the picture and the line alone when they do not meet', () => {
        show();
        window_(720, 48, 21, 401);
        expect(scaleOf(wire())).toBe(1);
        expect(place(wire())).toEqual([640, 250]);
        expect(place(field()[0]!)).toEqual([370, 172]);
        expect(mission().style['background']).toBeFalsy();
      });

      it('backs the line where no picture would fit, and drops the back when there is room', () => {
        show();
        window_(270, 36, 30, 150);
        window_(270, 72, 120, 132);
        expect(scaleOf(wire())).toBe(1);
        expect(place(wire())).toEqual([640, 250]);
        expect(mission().style['background']).toBe('#0b0e2a');
        expect(mission().style['backgroundClip']).toBe('content-box');
        window_(720, 48, 21, 401);
        expect(mission().style['background']).toBe('');
        expect(mission().style['backgroundClip']).toBe('');
      });

      it('backs the line in black in high contrast', () => {
        const doc = (): { documentElement: unknown } =>
          document as unknown as { documentElement: unknown };
        h = createSceneHarness(ForceGame, { init: mk() });
        doc().documentElement = {
          getAttribute: (k: string) => (k === 'data-high-contrast' ? 'true' : null),
        };
        h.create();
        window_(270, 72, 120, 132);
        expect(mission().style['background']).toBe('#000');
      });

      it.each([false, true])('recolours the back of the line on a contrast switch (%s)', (from) => {
        const back = (hc: boolean): string => (hc ? '#000' : '#0b0e2a');
        show(mk(), from);
        // As a real style does: writing the `background` shorthand resets background-clip.
        const style = mission().style as Record<string, string>;
        let shorthand = '';
        Object.defineProperty(style, 'background', {
          get: () => shorthand,
          set: (value: string) => {
            shorthand = value;
            style['backgroundClip'] = '';
          },
        });
        window_(270, 72, 120, 132);
        const drawn = place(wire());
        for (const to of [!from, from]) {
          contrast(to);
          expect(mission().style['background']).toBe(back(to));
          expect(mission().style['backgroundClip']).toBe('content-box');
          expect(place(wire())).toEqual(drawn);
        }
        // Measuring again keeps the colour of the switch.
        contrast(!from);
        window_(270, 72, 120, 132);
        expect(mission().style['background']).toBe(back(!from));
      });

      it('gives no back on a contrast switch to a line, or a panel, that has none', () => {
        show();
        window_(720, 48, 21, 401);
        for (const to of [true, false]) {
          contrast(to);
          expect(mission().style['background']).toBeFalsy();
          expect(node('data-force-ui').style['background']).toBeFalsy();
        }
      });

      it.each([false, true])('recolours the cramped panel on a contrast switch (%s)', (from) => {
        vi.stubGlobal('getComputedStyle', () => ({ fontSize: '24px' }));
        const back = (hc: boolean): string => (hc ? '#000' : '#0b0e2a');
        show(mk(), from);
        Object.assign(node('data-force-text'), { scrollHeight: 600, clientHeight: 0 });
        resized();
        expect(node('data-force-ui').style['background']).toBe(back(from));
        for (const to of [!from, from]) {
          contrast(to);
          expect(node('data-force-ui').style['background']).toBe(back(to));
        }
      });

      it('ends a wobble only when the picture has to move, not on every measuring', () => {
        show(mk({ seed: moving }));
        window_(720, 48, 21, 401);
        const before = painted('force-wire');
        h!.click(dirBtn(makeRound(moving, 5)[0]!.answer));
        // A new question resizes its own line, which the observer hears too.
        window_(720, 48, 21, 401);
        expect(h!.tweens.at(-1)!.removed).toBe(false);
        expect(painted('force-wire')).toBe(before);
        window_(270, 36, 30, 150);
        expect(h!.tweens.at(-1)!.removed).toBe(true);
        expect(painted('force-wire')).not.toBe(before);
      });

      it('wobbles and sparkles where the moved picture is, and starts afresh on a restart', () => {
        show(mk({ seed: moving }));
        window_(270, 36, 30, 150);
        const s = scaleOf(wire());
        const [, y] = place(wire());
        const scene = h!.scene as unknown as { wobble: { k: number } };
        const [first, ...rest] = makeRound(moving, 5);
        h!.click(dirBtn(first!.answer));
        const config = h!.tweens.at(-1)!.config as { onUpdate(): void };
        scene.wobble.k = 1;
        config.onUpdate();
        const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[
          first!.answer as 'up' | 'down' | 'left' | 'right'
        ];
        expect(place(wire())[0]).toBeCloseTo(640 + dx! * 14 * s);
        expect(place(wire())[1]).toBeCloseTo(y! + dy! * 14 * s);
        finishWobble();
        for (const q of rest) pick(q.answer);
        expect(vi.mocked(winSparkle).mock.calls[0]?.slice(1, 3)).toEqual([640, y]);
        h!.shutdown();
        images = [];
        h!.create();
        expect(place(wire())).toEqual([640, 250]);
        expect(scaleOf(wire())).toBe(1);
      });
    });

    it('wobbles the wire the way just pushed, never giving away the next answer', () => {
      const moves: Record<string, [number, number]> = {
        up: [0, -1],
        down: [0, 1],
        left: [-1, 0],
        right: [1, 0],
        into: [0, 0],
        out: [0, 0],
      };
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        show(mk({ seed }));
        const scene = h!.scene as unknown as { wobble: { k: number } };
        for (const q of makeRound(seed, 5)) {
          h!.click(dirBtn(q.answer));
          const config = h!.tweens.at(-1)!.config as { onUpdate(): void; onComplete(): void };
          scene.wobble.k = 1;
          config.onUpdate();
          const [x, y] = last(wire().calls, 'setPosition') as number[];
          expect([x, y]).toEqual([640 + moves[q.answer]![0] * 14, 250 + moves[q.answer]![1] * 14]);
          config.onComplete();
          expect(last(wire().calls, 'setPosition')).toEqual([640, 250]);
        }
        h!.restore();
      }
    });
  });

  describe('scrolling the text without a mouse, or a line at a time with one', () => {
    const find = (attr: string): FakeNode => nodes().find((n) => n.attrs[attr] !== undefined)!;
    const text = (): FakeNode => find('data-force-text');
    const at = (): number => (text() as unknown as { scrollTop: number }).scrollTop;

    /**
     * Gives the fake text box a size and `count` lines of text, `pitch` apart, the last in the part
     * of the status that is seen. The heard-only part has a line that must not count.
     */
    function lines(clientHeight: number, count = 6, pitch = 30, ink = 28): void {
      const box = text();
      const scrollHeight = Math.max(clientHeight, count * pitch);
      let top = 0;
      Object.defineProperty(box, 'scrollTop', {
        configurable: true,
        get: () => top,
        // As a browser does, never past either end.
        set: (v: number) => (top = Math.max(0, Math.min(v, scrollHeight - clientHeight))),
      });
      Object.assign(box, { clientHeight, scrollHeight });
      const [seen, heard] = statusNode().children;
      const rows = new Map<FakeNode, number[]>([
        [find('data-force-howto'), [0]],
        [find('data-force-legend'), Array.from({ length: count - 3 }, (_, i) => (i + 1) * pitch)],
        [find('data-force-question'), [(count - 2) * pitch]],
        [seen!, [(count - 1) * pitch]],
        [heard!, [7]],
      ]);
      (document as unknown as { createRange(): unknown }).createRange = () => {
        let node: FakeNode;
        return {
          selectNodeContents: (n: FakeNode) => (node = n),
          // Rects are where the lines are on screen now.
          getClientRects: () =>
            (rows.get(node) ?? []).map((y) => ({ top: y - top, bottom: y - top + ink })),
        };
      };
    }

    /** A key or wheel event on `from`, bubbling up to the body as in a browser. */
    function fire(from: FakeNode, type: string, init: object): boolean {
      let prevented = false;
      const event = { ...init, preventDefault: () => (prevented = true) };
      for (let n: FakeNode | undefined = from; n; n = n.parent)
        for (const fn of n.listeners[type] ?? []) fn(event);
      return prevented;
    }
    const press = (from: FakeNode, key: string, init: object = {}): boolean =>
      fire(from, 'keydown', { key, ...init });
    const wheel = (deltaY: number, init: object = {}): boolean =>
      fire(find('data-force-howto'), 'wheel', { deltaY, deltaMode: 0, ...init });

    it('Page Down and Page Up move one line in a one-line box, from any direction button', () => {
      start();
      lines(28);
      for (const d of DIRS) {
        dirBtn(d).focus();
        Object.assign(text(), { scrollTop: 0 });
        const down = [1, 2, 3, 4, 5, 6].map(() => {
          expect(press(dirBtn(d), 'PageDown')).toBe(true);
          return at();
        });
        // The last line is whole in view, so the sixth press stays there.
        expect(down).toEqual([30, 60, 90, 120, 150, 150]);
        const up = [1, 2, 3, 4, 5, 6].map(() => {
          press(dirBtn(d), 'PageUp');
          return at();
        });
        expect(up).toEqual([120, 90, 60, 30, 0, 0]);
        expect(document.activeElement).toBe(dirBtn(d));
      }
    });

    it('keeps one line in view from the box before, when more than one fits', () => {
      start();
      lines(90, 8);
      press(dirBtn('up'), 'PageDown');
      expect(at()).toBe(60);
      press(dirBtn('up'), 'PageDown');
      expect(at()).toBe(120);
      press(dirBtn('up'), 'PageUp');
      expect(at()).toBe(60);
    });

    it('leaves the keys alone while the text fits, and with Alt, Ctrl or Meta', () => {
      start();
      lines(300);
      expect(press(dirBtn('up'), 'PageDown')).toBe(false);
      expect(wheel(100)).toBe(false);
      lines(28);
      for (const mod of ['altKey', 'ctrlKey', 'metaKey'])
        expect(press(dirBtn('up'), 'PageDown', { [mod]: true })).toBe(false);
      expect(press(dirBtn('up'), 'ArrowDown')).toBe(false);
      expect(at()).toBe(0);
    });

    it('takes one wheel notch a line at a time, and leaves small steps and zoom alone', () => {
      start();
      lines(28);
      expect(wheel(100)).toBe(true);
      expect(wheel(120)).toBe(true);
      expect(at()).toBe(60);
      expect(wheel(-100)).toBe(true);
      expect(at()).toBe(30);
      // Firefox counts a notch in lines.
      expect(wheel(3, { deltaMode: 1 })).toBe(true);
      expect(at()).toBe(60);
      expect(wheel(100, { ctrlKey: true })).toBe(false);
      expect(wheel(0)).toBe(false);
      // A touchpad's step leaves a whole line of overlap, so the browser may scroll it.
      lines(90);
      expect(wheel(40)).toBe(false);
      expect(wheel(100)).toBe(true);
    });

    it("lets a touchpad's small steps scroll a one-line box as usual", () => {
      start();
      lines(28);
      for (let i = 0; i < 20; i++) {
        expect(wheel(4)).toBe(false);
        expect(wheel(-4)).toBe(false);
      }
      expect(wheel(28)).toBe(false);
      expect(at()).toBe(0);
      expect(wheel(100)).toBe(true);
      expect(at()).toBe(30);
      expect(wheel(120)).toBe(true);
      expect(at()).toBe(60);
      expect(wheel(-100)).toBe(true);
      expect(at()).toBe(30);
    });

    it('skips no line from a part-way scroll position', () => {
      start();
      for (const client of [28, 90]) {
        lines(client, 8);
        const max = 8 * 30 - client;
        const whole = (top: number, from: number): boolean =>
          top >= from - 1 && top + 28 <= from + client + 1;
        const tops = Array.from({ length: 8 }, (_, i) => i * 30);
        for (let from = 0; from <= max; from++)
          for (const key of ['PageDown', 'PageUp']) {
            Object.assign(text(), { scrollTop: from });
            press(dirBtn('up'), key);
            // Every line passed over was whole in the box before or is now.
            const passed = tops.filter((t) => t > Math.min(from, at()) && t < Math.max(from, at()));
            expect(passed.filter((t) => !whole(t, from) && !whole(t, at()))).toEqual([]);
          }
      }
    });

    it('works from the Hint button, where the focus goes when the hint closes', () => {
      start();
      const hint = find('data-hint-button');
      h!.click(hint);
      h!.click(nodes().find((n) => n.textContent === 'Close')!);
      expect(document.activeElement).toBe(hint);
      lines(300);
      expect(press(hint, 'PageDown')).toBe(false);
      lines(28);
      expect(press(hint, 'PageDown')).toBe(true);
      expect(at()).toBe(30);
      expect(press(hint, 'PageUp')).toBe(true);
      expect(at()).toBe(0);
      expect(document.activeElement).toBe(hint);
    });

    it('works from Keep going after a win', () => {
      start();
      answers().forEach(pick);
      lines(28);
      const keep = nodes().find((n) => n.attrs['data-keep-going'] !== undefined)!;
      keep.focus();
      expect(press(keep, 'PageDown')).toBe(true);
      expect(at()).toBe(30);
    });

    it('takes every listener away on shutdown, across two restarts', () => {
      start();
      for (let restart = 0; restart <= 2; restart++) {
        if (restart) h!.create();
        const root = find('data-force-ui');
        const box = text();
        const hint = find('data-hint-button');
        const hintOwn = hint.listeners['keydown']!.length;
        expect(root.listeners['keydown']).toHaveLength(1);
        expect(box.listeners['wheel']).toHaveLength(1);
        answers().forEach(pick);
        const keep = find('data-keep-going');
        const own = keep.listeners['keydown']!.length;
        h!.shutdown();
        expect(root.listeners['keydown']).toHaveLength(0);
        expect(box.listeners['wheel']).toHaveLength(0);
        // The base's own listeners stay on its buttons, which are gone with them.
        expect(hint.listeners['keydown']).toHaveLength(hintOwn - 1);
        expect(keep.listeners['keydown']).toHaveLength(own - 1);
      }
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
