import { describe, expect, it, vi } from 'vitest';
import type { FactCard } from '../../story/types';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } },
}));

const uiRoot = vi.hoisted(() => ({ el: undefined as unknown }));
vi.mock('../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));

/** Every datum the mocked cards receive, as JSON, so wording checks cover card inputs too. */
const cardInputs: string[] = [];
const shown: { card: FactCard; destroy: ReturnType<typeof vi.fn>; element: { id: string } }[] = [];
vi.mock('../ui/FactCardView', () => ({
  FactCardView: class {
    destroy = vi.fn();
    card: FactCard;
    element: { id: string };
    constructor(_p: unknown, card: FactCard) {
      this.card = card;
      cardInputs.push(JSON.stringify(card));
      this.element = { id: `card-${card.id}-${shown.length}` };
      shown.push(this);
    }
  },
}));

const recaps: {
  destroy: ReturnType<typeof vi.fn>;
  recap?: { heading?: string };
  parent?: unknown;
}[] = [];
vi.mock('../ui/ChapterRecapCard', () => ({
  ChapterRecapCard: class {
    destroy = vi.fn();
    recap?: { heading?: string };
    parent?: unknown;
    constructor(p: unknown, recap?: { heading?: string }) {
      this.parent = p;
      this.recap = recap;
      cardInputs.push(JSON.stringify(recap ?? null));
      recaps.push(this);
    }
  },
}));

const { RECAP_HEADING } = await import('../../core/chapterRecap');
const { mountPauseMenu } = await import('../ui/PauseMenu');
const { FactSequence, resolveFacts, ResultScene, isLastFactsStep, factPositionText } =
  await import('./ResultScene');

const a: FactCard = { id: 'a', title: 'A', body: 'x', tag: 'established' };
const b: FactCard = { id: 'b', title: 'B', body: 'y', tag: 'what-if' };

describe('resolveFacts', () => {
  it('keeps order and skips missing ids', () => {
    expect(resolveFacts({ facts: [a, b] }, ['b', 'zz', 'a'])).toEqual([b, a]);
  });
});

describe('FactSequence', () => {
  it('steps through cards and finishes once', () => {
    const done = vi.fn();
    const s = new FactSequence([a, b], done);
    s.start();
    expect(s.current).toBe(a);
    expect(s.buttonLabel).toBe('Next');
    s.next();
    expect(s.current).toBe(b);
    expect(s.buttonLabel).toBe('Continue');
    s.next();
    s.next();
    expect(done).toHaveBeenCalledOnce();
    expect(s.current).toBeUndefined();
  });
  it('finishes immediately when empty', () => {
    const done = vi.fn();
    new FactSequence([], done).start();
    expect(done).toHaveBeenCalledOnce();
  });
});

function fakeEl(): Record<string, unknown> {
  const el: Record<string, unknown> = {
    style: {},
    removed: 0,
    setAttribute: vi.fn(),
    append: vi.fn(),
    focus: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  el['remove'] = () => {
    (el['removed'] as number) += 1;
  };
  return el;
}

function makeScene(Scene: new () => unknown = ResultScene) {
  const handlers = new Map<string, (e?: unknown) => void>();
  const scene = new Scene() as unknown as Record<string, unknown> & {
    create(d: unknown): void;
  };
  const parent = fakeEl();
  const els: Record<string, unknown>[] = [];
  (globalThis as Record<string, unknown>)['document'] = {
    body: parent,
    createElement: () => {
      const e = fakeEl();
      els.push(e);
      return e;
    },
  };
  uiRoot.el = parent;
  scene['game'] = { canvas: { parentElement: null } };
  (scene as Record<string, unknown>)['parentForTest'] = parent;
  scene['input'] = {
    keyboard: {
      on: (k: string, f: (e?: unknown) => void) => handlers.set(k, f),
      off: (k: string) => handlers.delete(k),
    },
  };
  let shutdown: (() => void) | undefined;
  scene['events'] = {
    once: (_e: string, f: () => void, c: unknown) => (shutdown = f.bind(c)),
    off: vi.fn(),
  };
  return { scene, parent, handlers, els, shutdown: () => shutdown?.() };
}

describe('ResultScene', () => {
  const chapter = {
    title: 'T',
    status: 'ready',
    facts: [a, b],
    steps: [{ kind: 'facts', factIds: ['a', 'b'] }],
  };

  it('shows cards via Enter, calls onDone once, tears down, survives restarts', () => {
    for (let run = 0; run < 3; run++) {
      shown.length = 0;
      const { scene, parent, handlers, els, shutdown } = makeScene();
      const onDone = vi.fn();
      scene.create({
        chapter,
        step: { kind: 'facts', factIds: ['a', 'nope', 'b'] },
        stepIndex: 0,
        onDone,
      });
      expect(shown.map((s) => s.card.id)).toEqual(['a']);
      // Mounted in the UI root, clickable, not fixed.
      expect(parent['append']).toHaveBeenCalledWith(els[0]);
      const rootStyle = (els[0]?.['style'] ?? {}) as Record<string, string>;
      expect(rootStyle['position']).not.toBe('fixed');
      expect(rootStyle['pointerEvents']).toBe('auto');
      handlers.get('keydown-ENTER')?.();
      expect(shown.map((s) => s.card.id)).toEqual(['a', 'b']);
      expect(shown[0]?.destroy).toHaveBeenCalled();
      expect(onDone).not.toHaveBeenCalled();
      handlers.get('keydown-SPACE')?.();
      handlers.get('keydown-SPACE')?.();
      expect(onDone).toHaveBeenCalledOnce();
      shutdown();
      expect(handlers.size).toBe(0);
      expect(els[0]?.['removed']).toBe(1);
    }
  });

  it('one Enter on the focused Next advances exactly one card; unfocused Enter still advances', () => {
    shown.length = 0;
    const { scene, handlers, els } = makeScene();
    const onDone = vi.fn();
    scene.create({ chapter, step: { kind: 'facts', factIds: ['a', 'b'] }, stepIndex: 0, onDone });
    const button = els[1] as Record<string, unknown>;
    const doc = (globalThis as Record<string, unknown>)['document'] as Record<string, unknown>;
    const click = (button['addEventListener'] as ReturnType<typeof vi.fn>).mock.calls.find(
      (c) => c[0] === 'click',
    )?.[1] as () => void;
    // Browser: Enter on a focused button fires keydown (Phaser) and click (button).
    doc['activeElement'] = button;
    handlers.get('keydown-ENTER')?.();
    click();
    expect(shown.map((s) => s.card.id)).toEqual(['a', 'b']);
    expect(onDone).not.toHaveBeenCalled();
    // Focus elsewhere: the Phaser key is the only path and still works.
    doc['activeElement'] = {};
    handlers.get('keydown-ENTER')?.();
    expect(onDone).toHaveBeenCalledOnce();
  });

  it('ignores key repeat on Enter and Space; a fresh press advances one card', () => {
    shown.length = 0;
    const { scene, handlers } = makeScene();
    const onDone = vi.fn();
    scene.create({ chapter, step: { kind: 'facts', factIds: ['a', 'b'] }, stepIndex: 0, onDone });
    handlers.get('keydown-ENTER')?.({ repeat: true });
    handlers.get('keydown-ENTER')?.({ originalEvent: { repeat: true } });
    handlers.get('keydown-SPACE')?.({ repeat: true });
    expect(shown.map((s) => s.card.id)).toEqual(['a']);
    handlers.get('keydown-ENTER')?.({ repeat: false });
    expect(shown.map((s) => s.card.id)).toEqual(['a', 'b']);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('a repeat keydown on the focused button is prevented; fresh is not; no listeners left after restarts', () => {
    for (let run = 0; run < 2; run++) {
      shown.length = 0;
      const { scene, els, shutdown } = makeScene();
      scene.create({
        chapter,
        step: { kind: 'facts', factIds: ['a', 'b'] },
        stepIndex: 0,
        onDone: vi.fn(),
      });
      const button = els[1] as Record<string, unknown>;
      const add = (button['addEventListener'] as ReturnType<typeof vi.fn>).mock.calls;
      const rm = (button['removeEventListener'] as ReturnType<typeof vi.fn>).mock.calls;
      const kd = add.find((c) => c[0] === 'keydown')?.[1] as (e: unknown) => void;
      expect(kd).toBeTypeOf('function');
      for (const key of ['Enter', ' ']) {
        const rep = { key, repeat: true, preventDefault: vi.fn() };
        kd(rep);
        expect(rep.preventDefault).toHaveBeenCalledOnce();
      }
      const fresh = { key: 'Enter', repeat: false, preventDefault: vi.fn() };
      kd(fresh);
      expect(fresh.preventDefault).not.toHaveBeenCalled();
      shutdown();
      expect(add.length).toBe(rm.length);
      expect(rm.some((c) => c[0] === 'keydown' && c[1] === kd)).toBe(true);
    }
  });

  it('cancels the Enter or Space that advances a card from the page body (T-1873)', () => {
    for (const key of ['keydown-ENTER', 'keydown-SPACE']) {
      for (const onBody of [true, false]) {
        shown.length = 0;
        const { scene, parent, handlers, shutdown } = makeScene();
        const doc = (globalThis as Record<string, unknown>)['document'] as Record<string, unknown>;
        const onDone = vi.fn();
        scene.create({ chapter, step: chapter.steps[0], stepIndex: 0, onDone });
        // `parent` is the fake body; null is a document with nothing focused.
        doc['activeElement'] = onBody ? parent : null;
        const next = { repeat: false, preventDefault: vi.fn() };
        handlers.get(key)?.(next);
        expect(shown.map((s) => s.card.id)).toEqual(['a', 'b']);
        expect(next.preventDefault).toHaveBeenCalledOnce();
        // The last card: the next screen may focus a button before the keypress arrives.
        const last = { repeat: false, preventDefault: vi.fn() };
        handlers.get(key)?.(last);
        expect(onDone).toHaveBeenCalledOnce();
        expect(last.preventDefault).toHaveBeenCalledOnce();
        shutdown();
      }
    }
  });

  it('leaves Enter and Space to a focused control outside the card (T-1873)', () => {
    shown.length = 0;
    const { scene, els, handlers, shutdown } = makeScene();
    const doc = (globalThis as Record<string, unknown>)['document'] as Record<string, unknown>;
    scene.create({ chapter, step: chapter.steps[0], stepIndex: 0, onDone: vi.fn() });
    // The card's own button: its click is the one path, so cancelling would break it.
    doc['activeElement'] = els[1];
    const onButton = { repeat: false, preventDefault: vi.fn() };
    handlers.get('keydown-ENTER')?.(onButton);
    expect(onButton.preventDefault).not.toHaveBeenCalled();
    // The Menu button, the Privacy link, a control in the pause menu or settings.
    for (const tagName of ['BUTTON', 'A', 'INPUT']) {
      doc['activeElement'] = { tagName };
      for (const key of ['keydown-ENTER', 'keydown-SPACE']) {
        const elsewhere = { repeat: false, preventDefault: vi.fn() };
        handlers.get(key)?.(elsewhere);
        expect(elsewhere.preventDefault).not.toHaveBeenCalled();
      }
    }
    expect(shown.map((s) => s.card.id)).toEqual(['a']);
    shutdown();
  });

  it('focuses Next only when no other dialog is open', () => {
    for (const open of [false, true]) {
      shown.length = 0;
      const { scene, els } = makeScene();
      const doc = (globalThis as Record<string, unknown>)['document'] as Record<string, unknown>;
      doc['querySelector'] = vi.fn((sel: string) =>
        open && sel === '[aria-modal="true"]' ? {} : null,
      );
      scene.create({
        chapter,
        step: { kind: 'facts', factIds: ['a', 'b'] },
        stepIndex: 0,
        onDone: vi.fn(),
      });
      const focused = els.filter((e) => (e['focus'] as ReturnType<typeof vi.fn>).mock.calls.length);
      expect(focused.length).toBe(open ? 0 : 1);
    }
  });

  it('centres the column safely, so a tall card starts at the top and is not clipped', () => {
    shown.length = 0;
    const { scene, els, shutdown } = makeScene();
    scene.create({ chapter, step: chapter.steps[0], stepIndex: 0, onDone: vi.fn() });
    const style = els[0]?.['style'] as Record<string, string>;
    expect(style['justifyContent']).toBe('safe center');
    expect(style['overflowY']).toBe('auto');
    shutdown();
  });

  it('paints the card below the Menu button, so a mouse can reach Menu (T-1961)', () => {
    shown.length = 0;
    const { scene, els, shutdown } = makeScene();
    scene.create({ chapter, step: chapter.steps[0], stepIndex: 0, onDone: vi.fn() });
    const card = Number((els[0]?.['style'] as Record<string, string>)['zIndex']);
    // The real Menu button. It is mounted first, so at an equal z-index the card would cover it.
    const menuButton = fakeEl();
    const doc = { createElement: () => menuButton, addEventListener: vi.fn() };
    mountPauseMenu(doc as never, { appendChild: vi.fn() } as never, {} as never);
    expect(card).toBeLessThan(Number((menuButton['style'] as Record<string, string>)['zIndex']));
    // Still above the dialogue box (3) and the captions (4).
    expect(card).toBeGreaterThan(4);
    shutdown();
  });

  it('sizes the Next label with the text size setting, like the Menu label (T-1965)', () => {
    shown.length = 0;
    const { scene, els, shutdown } = makeScene();
    scene.create({ chapter, step: chapter.steps[0], stepIndex: 0, onDone: vi.fn() });
    const size = (els[1]?.['style'] as Record<string, string>)['fontSize'];
    const menuButton = fakeEl();
    const doc = { createElement: () => menuButton, addEventListener: vi.fn() };
    mountPauseMenu(doc as never, { appendChild: vi.fn() } as never, {} as never);
    // `rem` follows the text size (applySettings), `--ui-scale` follows the window.
    expect(size).toBe('calc(1rem * var(--ui-scale,1))');
    expect(size).toBe((menuButton['style'] as Record<string, string>)['fontSize']);
    shutdown();
  });

  it('each new card focuses the button without scrolling and puts the root back at the top', () => {
    for (const open of [false, true]) {
      shown.length = 0;
      const { scene, els, handlers, shutdown } = makeScene();
      const doc = (globalThis as Record<string, unknown>)['document'] as Record<string, unknown>;
      doc['querySelector'] = vi.fn(() => (open ? {} : null));
      scene.create({ chapter, step: chapter.steps[0], stepIndex: 0, onDone: vi.fn() });
      const root = els[0] as Record<string, unknown>;
      const focus = els[1]?.['focus'] as ReturnType<typeof vi.fn>;
      expect(root['scrollTop']).toBe(0);
      root['scrollTop'] = 400;
      handlers.get('keydown-ENTER')?.();
      expect(shown.map((s) => s.card.id)).toEqual(['a', 'b']);
      expect(root['scrollTop']).toBe(0);
      // An open dialog keeps focus; otherwise every render focuses without scrolling.
      expect(focus.mock.calls).toEqual(
        open ? [] : [[{ preventScroll: true }], [{ preventScroll: true }]],
      );
      shutdown();
    }
  });

  it('restores the previously focused element on teardown when focus is on body', () => {
    shown.length = 0;
    const { scene, parent, shutdown } = makeScene();
    const doc = (globalThis as Record<string, unknown>)['document'] as Record<string, unknown>;
    const prev = { isConnected: true, focus: vi.fn() };
    doc['activeElement'] = prev;
    scene.create({
      chapter,
      step: { kind: 'facts', factIds: ['a', 'b'] },
      stepIndex: 0,
      onDone: vi.fn(),
    });
    doc['activeElement'] = parent;
    shutdown();
    expect(prev.focus).toHaveBeenCalledOnce();
  });

  it('restores focus when activeElement is null', () => {
    shown.length = 0;
    const { scene, shutdown } = makeScene();
    const doc = (globalThis as Record<string, unknown>)['document'] as Record<string, unknown>;
    const prev = { isConnected: true, focus: vi.fn() };
    doc['activeElement'] = prev;
    scene.create({
      chapter,
      step: { kind: 'facts', factIds: ['a', 'b'] },
      stepIndex: 0,
      onDone: vi.fn(),
    });
    doc['activeElement'] = null;
    shutdown();
    expect(prev.focus).toHaveBeenCalledOnce();
  });

  it('leaves focus alone when it is on an outside element', () => {
    shown.length = 0;
    const { scene, shutdown } = makeScene();
    const doc = (globalThis as Record<string, unknown>)['document'] as Record<string, unknown>;
    const prev = { isConnected: true, focus: vi.fn() };
    doc['activeElement'] = prev;
    scene.create({
      chapter,
      step: { kind: 'facts', factIds: ['a', 'b'] },
      stepIndex: 0,
      onDone: vi.fn(),
    });
    doc['activeElement'] = { outside: true };
    shutdown();
    expect(prev.focus).not.toHaveBeenCalled();
  });

  it('points the button aria-describedby at the position line and follows Next', () => {
    shown.length = 0;
    const { scene, handlers, els, shutdown } = makeScene();
    scene.create({
      chapter,
      step: { kind: 'facts', factIds: ['a', 'b'] },
      stepIndex: 0,
      onDone: vi.fn(),
    });
    const button = els[1] as Record<string, unknown>;
    const calls = (button['setAttribute'] as ReturnType<typeof vi.fn>).mock.calls;
    const last = (): unknown => calls.filter((c) => c[0] === 'aria-describedby').at(-1)?.[1];
    const posEl = els[4] as Record<string, unknown>;
    const posId = (): unknown => posEl['id'];
    expect(posEl['textContent']).toBe('Fact 1 of 2');
    expect(last()).toBe(posId());
    handlers.get('keydown-ENTER')?.();
    expect(posEl['textContent']).toBe('Fact 2 of 2');
    expect(last()).toBe(posId());
    expect(posEl['removed']).toBe(0);
    shutdown();
  });

  it('marks the position line aria-live polite and its text changes after Next', () => {
    shown.length = 0;
    const { scene, els, shutdown } = makeScene();
    scene.create({
      chapter,
      step: { kind: 'facts', factIds: ['a', 'b'] },
      stepIndex: 0,
      onDone: vi.fn(),
    });
    const live = (e: Record<string, unknown>): unknown =>
      (e['setAttribute'] as ReturnType<typeof vi.fn>).mock.calls.find(
        (c) => c[0] === 'aria-live',
      )?.[1];
    const positions = (): Record<string, unknown>[] =>
      els.filter((e) => String(e['textContent']).startsWith('Fact '));
    const before = positions().at(-1) as Record<string, unknown>;
    expect(before['textContent']).toBe('Fact 1 of 2');
    expect(live(els[3] as Record<string, unknown>)).toBe('polite');
    const click = (els[1]?.['addEventListener'] as ReturnType<typeof vi.fn>).mock.calls.find(
      (c) => c[0] === 'click',
    )?.[1] as () => void;
    click();
    const after = positions().at(-1) as Record<string, unknown>;
    // The live node persists: its text changes in place, it is never replaced.
    expect(after).toBe(before);
    expect(after['removed']).toBe(0);
    expect(after['textContent']).toBe('Fact 2 of 2');
    expect(live(els[3] as Record<string, unknown>)).toBe('polite');
    shutdown();
  });

  it('announces the new card title in the one live line, and the recap heading on the last card', () => {
    shown.length = 0;
    const { scene, els, handlers, shutdown } = makeScene();
    scene.create({ chapter, step: chapter.steps[0], stepIndex: 0, onDone: vi.fn() });
    const hidden = (): Record<string, unknown>[] =>
      els.filter((e) => e['className'] === 'fact-position__title');
    expect(hidden()).toHaveLength(1);
    const position = els.find((e) => String(e['textContent']).startsWith('Fact '));
    expect(hidden()[0]?.['textContent']).toBe(': A');
    expect(position?.['textContent']).toBe('Fact 1 of 2');
    handlers.get('keydown-ENTER')?.();
    const span = hidden()[0] as Record<string, unknown>;
    expect(span['textContent']).toBe(`: B. ${RECAP_HEADING}`);
    expect(position?.['textContent']).toBe('Fact 2 of 2');
    // The button is described by the visible position span only, never the hidden title.
    const described = (els[1]?.['setAttribute'] as ReturnType<typeof vi.fn>).mock.calls
      .filter((c) => c[0] === 'aria-describedby')
      .at(-1)?.[1];
    expect(described).toBe(position?.['id']);
    expect(String(position?.['textContent'])).not.toContain('B');
    expect(described).not.toBe(span['id']);
    // Still exactly one live region.
    const liveCount = els.filter((e) =>
      (e['setAttribute'] as ReturnType<typeof vi.fn>).mock.calls.some((c) => c[0] === 'aria-live'),
    ).length;
    expect(liveCount).toBe(1);
    shutdown();
  });

  it('mounts the recap in a slot before the button, so the button stays the last child of root', () => {
    recaps.length = 0;
    const { scene, els, handlers, shutdown } = makeScene();
    scene.create({ chapter, step: chapter.steps[0], stepIndex: 0, onDone: vi.fn() });
    handlers.get('keydown-ENTER')?.();
    expect(recaps).toHaveLength(1);
    const root = els[0] as Record<string, unknown>;
    const kids = (root['append'] as ReturnType<typeof vi.fn>).mock.calls.flat();
    const button = els[1];
    expect(kids.at(-1)).toBe(button);
    expect(kids.indexOf(recaps[0]?.parent)).toBeGreaterThanOrEqual(0);
    expect(kids.indexOf(recaps[0]?.parent)).toBeLessThan(kids.indexOf(button));
    expect(recaps[0]?.parent).not.toBe(root);
    shutdown();
  });

  it('shows the recap only on the last card of the last facts step, and removes it', () => {
    recaps.length = 0;
    const two = {
      ...chapter,
      steps: [
        { kind: 'facts', factIds: ['a'] },
        { kind: 'facts', factIds: ['b'] },
      ],
    };
    const first = makeScene();
    first.scene.create({ chapter: two, step: two.steps[0], stepIndex: 0, onDone: vi.fn() });
    expect(recaps).toHaveLength(0);
    first.shutdown();
    const last = makeScene();
    last.scene.create({ chapter: two, step: two.steps[1], stepIndex: 1, onDone: vi.fn() });
    expect(recaps).toHaveLength(1);
    last.shutdown();
    expect(recaps[0]?.destroy).toHaveBeenCalled();
    // Two cards in one final step: recap only after Next.
    recaps.length = 0;
    const m = makeScene();
    m.scene.create({ chapter, step: chapter.steps[0], stepIndex: 0, onDone: vi.fn() });
    expect(recaps).toHaveLength(0);
    m.handlers.get('keydown-ENTER')?.();
    expect(recaps).toHaveLength(1);
    m.shutdown();
    expect(recaps[0]?.destroy).toHaveBeenCalled();
    // els[3] is the live line that holds the "Fact n of m" span.
    expect(m.els[3]?.['removed']).toBe(1);
  });

  it('helpers', () => {
    expect(factPositionText(2, 3)).toBe('Fact 2 of 3');
    const steps = [{ kind: 'facts' }, { kind: 'minigame' }, { kind: 'facts' }] as never;
    expect(isLastFactsStep({ steps }, 0)).toBe(false);
    expect(isLastFactsStep({ steps }, 2)).toBe(true);
  });

  it('calls onDone immediately for an empty list', () => {
    const { scene } = makeScene();
    const onDone = vi.fn();
    scene.create({ chapter, step: { kind: 'facts', factIds: ['gone'] }, stepIndex: 0, onDone });
    expect(onDone).toHaveBeenCalledOnce();
  });

  describe('outcome skipped', () => {
    const lastChapter = { ...chapter, steps: [{ kind: 'facts', factIds: ['a', 'b'] }] };
    /** Runs a result screen to its last card; returns the DOM text and the recap heading shown. */
    function run(outcome: string, Scene: new () => unknown = ResultScene) {
      shown.length = 0;
      recaps.length = 0;
      cardInputs.length = 0;
      const made = makeScene(Scene);
      const scene = made.scene;
      const created: Record<string, unknown>[] = [];
      const doc = (globalThis as Record<string, unknown>)['document'] as {
        createElement: () => Record<string, unknown>;
      };
      const create = doc.createElement;
      doc.createElement = () => {
        const e = create();
        created.push(e);
        return e;
      };
      scene.create({
        chapter: lastChapter,
        step: lastChapter.steps[0],
        stepIndex: 0,
        onDone: vi.fn(),
        outcome,
      });
      made.handlers.get('keydown-ENTER')?.();
      const out = {
        cards: shown.map((s) => s.card.id),
        heading: recaps[0]?.recap?.heading,
        inputs: [...cardInputs],
        text: created.map((e) => String(e['textContent'] ?? '')),
      };
      made.shutdown();
      return out;
    }
    /** The guard: same cards, recap heading, and no skip-only wording. */
    function expectKindFlow(skipped: ReturnType<typeof run>, won: ReturnType<typeof run>): void {
      expect(skipped.cards).toEqual(won.cards);
      expect(skipped.cards).toEqual(['a', 'b']);
      expect(skipped.heading).toBe(RECAP_HEADING);
      expect(skipped.heading).toBe(won.heading);
      expect(skipped.text.join(' ')).not.toMatch(/skip/i);
      expect(skipped.text).toEqual(won.text);
      expect(skipped.inputs.join(' ')).not.toMatch(/skip/i);
      expect(skipped.inputs).toEqual(won.inputs);
    }

    // Passes by construction today: StepSceneData carries no outcome, and the card views are
    // mocked. It guards the future, if an outcome is ever passed to the result screen.
    it('future guard: if ResultScene ever receives an outcome, skipped matches won', () => {
      expectKindFlow(run('skipped'), run('won'));
    });

    it('self-check: a stub screen adding a You skipped line fails the guard', () => {
      class SkipStub extends ResultScene {
        override create(d: never): void {
          super.create(d);
          const doc = (globalThis as Record<string, unknown>)['document'] as {
            createElement: () => Record<string, unknown>;
          };
          doc.createElement()['textContent'] = 'You skipped this game.';
        }
      }
      expect(() => expectKindFlow(run('skipped', SkipStub), run('won'))).toThrow(
        /not to match \/skip\/i/,
      );
    });

    it('self-check: skip wording in a card input fails the guard', () => {
      const won = run('won');
      const bad = {
        ...won,
        inputs: [...won.inputs, JSON.stringify({ heading: 'You skipped it' })],
      };
      expect(() => expectKindFlow(bad, won)).toThrow(/skip/i);
    });
  });
});
