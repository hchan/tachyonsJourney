import { describe, expect, it, vi } from 'vitest';
import { FATE_QUESTIONS } from '../../story/endingChoices';
import {
  ENDING_CHOICE_PANEL_CSS,
  ENDING_CHOICE_TEXT,
  EndingChoicePanel,
} from './EndingChoicePanel';
import { textScale } from '../../core/settings';

// Minimal fake DOM: vitest runs in node here and jsdom is not a dependency.
type Fn = (e: unknown) => void;

class FakeEl {
  attrs: Record<string, string> = {};
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  kids: FakeEl[] = [];
  parent: FakeEl | null = null;
  listeners = new Map<string, Set<Fn>>();
  className = '';
  id = '';
  type = '';
  disabled = false;
  tabIndex = 0;
  textContent = '';
  innerHTML = '';
  constructor(
    public tag: string,
    public ownerDocument: FakeDoc,
  ) {}
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  append(...n: FakeEl[]): void {
    for (const k of n) this.appendChild(k);
  }
  appendChild(c: FakeEl): FakeEl {
    c.parent = this;
    this.kids.push(c);
    return c;
  }
  remove(): void {
    if (this.parent) this.parent.kids = this.parent.kids.filter((k) => k !== this);
    this.parent = null;
  }
  addEventListener(t: string, f: Fn): void {
    if (!this.listeners.has(t)) this.listeners.set(t, new Set());
    this.listeners.get(t)?.add(f);
  }
  removeEventListener(t: string, f: Fn): void {
    this.listeners.get(t)?.delete(f);
  }
  key(key: string, repeat: boolean): boolean {
    const e = {
      key,
      repeat,
      defaultPrevented: false,
      preventDefault: () => (e.defaultPrevented = true),
    };
    for (const f of [...(this.listeners.get('keydown') ?? [])]) f(e);
    return e.defaultPrevented;
  }
  click(): void {
    for (const f of [...(this.listeners.get('click') ?? [])]) f({});
  }
  focusOptions?: unknown;
  focus(options?: unknown): void {
    this.focusOptions = options;
    this.ownerDocument.activeElement = this;
  }
  scrolledIntoView?: unknown;
  scrollIntoView(options?: unknown): void {
    this.scrolledIntoView = options;
  }
  all(): FakeEl[] {
    return [this, ...this.kids.flatMap((k) => k.all())];
  }
  listenerCount(): number {
    return this.all().reduce(
      (n, e) => n + [...e.listeners.values()].reduce((m, s) => m + s.size, 0),
      0,
    );
  }
}
class FakeDoc {
  activeElement: FakeEl | null = null;
  modal = false;
  querySelector(): object | null {
    return this.modal ? {} : null;
  }
  createElement(tag: string): FakeEl {
    return new FakeEl(tag, this);
  }
}

function setup(reducedMotion = false, modal = false) {
  const doc = new FakeDoc();
  doc.modal = modal;
  const host = doc.createElement('div');
  const onChoose = vi.fn();
  const q = FATE_QUESTIONS.q1;
  const panel = new EndingChoicePanel(host as unknown as HTMLElement, q, {
    onChoose,
    reducedMotion,
  });
  const root = host.kids[0] as FakeEl;
  const buttons = root.all().filter((e) => e.tag === 'button');
  return { doc, host, onChoose, q, panel, root, buttons };
}

describe('EndingChoicePanel', () => {
  it('is a labelled region with one button per option', () => {
    const { root, buttons, q } = setup();
    expect(root.attrs.role).toBe('region');
    const labelId = root.attrs['aria-labelledby'];
    expect(root.all().find((e) => e.id === labelId)?.textContent).toBe(q.prompt);
    const options = buttons.filter((b) => b.dataset.optionId);
    expect(options.map((b) => b.textContent)).toEqual(q.options.map((o) => o.label));
    expect(options.every((b) => b.type === 'button' && b.style.minHeight)).toBe(true);
  });

  it('sets no fixed height or overflow: the scene container is the only scroller', () => {
    expect(textScale('max')).toBe(2);
    const { root } = setup();
    expect(root.style.maxHeight).toBeUndefined();
    expect(root.style.height).toBeUndefined();
    expect(root.style.overflowY).toBeUndefined();
    expect(root.style.overflow).toBeUndefined();
    expect(root.style.boxSizing).toBe('border-box');
  });

  it('focuses the first option', () => {
    const { doc, buttons } = setup();
    expect(doc.activeElement).toBe(buttons[0]);
  });

  it('opens at its own top: focusing the first option does not scroll down to it (T-1976)', () => {
    const { root, buttons } = setup();
    expect(buttons[0]?.focusOptions).toEqual({ preventScroll: true });
    expect(root.scrolledIntoView).toEqual({ block: 'start' });
  });

  it('leaves the focus in an open dialog until takeFocus, once it has closed (T-2037)', () => {
    const { doc, root, panel, buttons } = setup(false, true);
    expect(doc.activeElement).toBeNull();
    // It still opens at its own top.
    expect(root.scrolledIntoView).toEqual({ block: 'start' });
    panel.takeFocus();
    expect(doc.activeElement).toBeNull();
    doc.modal = false;
    panel.takeFocus();
    expect(doc.activeElement).toBe(buttons[0]);
    expect(buttons[0]?.focusOptions).toEqual({ preventScroll: true });
  });

  it('takeFocus moves nothing once the focus was taken, or after destroy (T-2037)', () => {
    const open = setup();
    open.buttons[0]?.click();
    const card = open.doc.activeElement;
    open.panel.takeFocus();
    expect(open.doc.activeElement).toBe(card);
    const gone = setup(false, true);
    gone.panel.destroy();
    gone.doc.modal = false;
    gone.panel.takeFocus();
    expect(gone.doc.activeElement).toBeNull();
  });

  it('uses real native buttons, so Enter and Space activate them without extra key code', () => {
    const { buttons } = setup();
    expect(buttons.length).toBeGreaterThan(0);
    expect(buttons.every((b) => b.tag === 'button' && b.type === 'button')).toBe(true);
  });

  it('starts every option with aria-pressed false', () => {
    const { buttons } = setup();
    const options = buttons.filter((b) => b.dataset.optionId);
    expect(options.every((b) => b.attrs['aria-pressed'] === 'false')).toBe(true);
  });

  it('shows the teach card with its tag label, then reports on Continue', () => {
    const { root, buttons, onChoose, q, doc } = setup();
    buttons[1]?.click();
    const text = root.all().map((e) => e.textContent);
    expect(text).toContain('What if');
    expect(text).toContain(q.options[1]?.card.body);
    expect(onChoose).not.toHaveBeenCalled();
    const next = buttons.find((b) => b.textContent === ENDING_CHOICE_TEXT.next);
    expect(next?.style.display).toBe('');
    const card = root.all().find((e) => e.tag === 'article');
    expect(doc.activeElement).toBe(card);
    expect(card?.tabIndex).toBe(-1);
    expect(card?.parent?.attrs.role).toBe('group');
    expect(card?.parent?.attrs['aria-label']).toBe(ENDING_CHOICE_TEXT.cardLabel);
    next?.click();
    next?.click();
    expect(onChoose).toHaveBeenCalledTimes(1);
    expect(onChoose).toHaveBeenCalledWith(q.options[1]);
  });

  it('announces the card politely', () => {
    const { root } = setup();
    const live = root.all().find((e) => e.attrs['aria-live'] === 'polite');
    expect(live?.attrs.role).toBe('status');
  });

  it('a second pick leaves one card and moves aria-pressed', () => {
    const { root, buttons } = setup();
    buttons[0]?.click();
    buttons[2]?.click();
    expect(root.all().filter((e) => e.tag === 'article')).toHaveLength(1);
    expect(buttons[0]?.attrs['aria-pressed']).toBe('false');
    expect(buttons[2]?.attrs['aria-pressed']).toBe('true');
  });

  it('focuses the new teach card after each pick and keeps Continue in the DOM', () => {
    const { doc, root, buttons } = setup();
    const next = buttons.find((b) => b.textContent === ENDING_CHOICE_TEXT.next) as FakeEl;
    buttons[0]?.click();
    const first = root.all().find((e) => e.tag === 'article');
    expect(doc.activeElement).toBe(first);
    buttons[0]?.focus();
    expect(doc.activeElement).toBe(buttons[0]);
    buttons[2]?.click();
    const second = root.all().find((e) => e.tag === 'article');
    expect(second?.tabIndex).toBe(-1);
    expect(doc.activeElement).toBe(second);
    expect(root.all()).toContain(next);
    expect(next.style.display).toBe('');
  });

  it('after Continue, focus moves to the heading, not the disabled Continue button', () => {
    const { doc, root, buttons } = setup();
    buttons[0]?.click();
    const next = buttons.find((b) => b.textContent === ENDING_CHOICE_TEXT.next);
    next?.focus();
    next?.click();
    const heading = root.all().find((e) => e.tag === 'h2');
    expect(heading?.tabIndex).toBe(-1);
    expect(doc.activeElement).toBe(heading);
    expect(doc.activeElement).not.toBe(next);
  });

  it('on the question path, focus lands inside the new, connected panel', () => {
    const { doc, host, panel, buttons } = setup();
    const toQuestion = FATE_QUESTIONS.q1.options.findIndex((o) => o.outcome.kind === 'question');
    let next: EndingChoicePanel | undefined;
    const outcome = FATE_QUESTIONS.q1.options[toQuestion]?.outcome;
    const again = new EndingChoicePanel(host as unknown as HTMLElement, FATE_QUESTIONS.q1, {
      onChoose: () => {
        // What the scene's ask() does: destroy the old panel, then mount the next.
        panel.destroy();
        next = new EndingChoicePanel(
          host as unknown as HTMLElement,
          FATE_QUESTIONS[(outcome as { question: 'q2' }).question],
          { onChoose: vi.fn() },
        );
      },
    });
    expect(outcome?.kind).toBe('question');
    const mine = (host.kids[host.kids.length - 1] as FakeEl)
      .all()
      .filter((e) => e.dataset.optionId);
    mine[toQuestion]?.click();
    (host.kids[host.kids.length - 1] as FakeEl)
      .all()
      .find((e) => e.textContent === ENDING_CHOICE_TEXT.next)
      ?.click();
    expect(buttons.length).toBeGreaterThan(0);
    const active = doc.activeElement as FakeEl;
    const newRoot = host.kids[host.kids.length - 1] as FakeEl;
    expect(next).toBeDefined();
    expect(newRoot.all()).toContain(active);
    expect(active.parent).not.toBeNull();
    expect(host.all()).toContain(active);
    again.destroy();
  });

  it('ignores option clicks after Continue and disables the controls', () => {
    const { root, buttons, onChoose, q } = setup();
    buttons[1]?.click();
    const next = buttons.find((b) => b.textContent === ENDING_CHOICE_TEXT.next);
    next?.click();
    buttons[2]?.click();
    expect(onChoose).toHaveBeenCalledTimes(1);
    expect(onChoose).toHaveBeenCalledWith(q.options[1]);
    expect(root.all().filter((e) => e.tag === 'article')).toHaveLength(1);
    expect(buttons.every((b) => b.disabled)).toBe(true);
  });

  it('records the motion setting on the panel', () => {
    expect(setup(true).root.dataset.motion).toBe('reduced');
    expect(setup(false).root.dataset.motion).toBe('full');
  });

  it('destroys cleanly after Continue and before any pick', () => {
    const a = setup();
    a.buttons[0]?.click();
    a.buttons.find((b) => b.textContent === ENDING_CHOICE_TEXT.next)?.click();
    a.panel.destroy();
    expect(a.host.kids).toHaveLength(0);
    expect(a.root.listenerCount()).toBe(0);
    const b = setup();
    b.panel.destroy();
    expect(b.host.kids).toHaveLength(0);
    expect(b.root.listenerCount()).toBe(0);
  });

  it('removes every node and listener on destroy, and is safe twice', () => {
    const { host, root, buttons, panel, onChoose } = setup();
    buttons[0]?.click();
    expect(root.listenerCount()).toBeGreaterThan(0);
    panel.destroy();
    expect(host.kids).toHaveLength(0);
    expect(root.listenerCount()).toBe(0);
    buttons[0]?.click();
    expect(onChoose).not.toHaveBeenCalled();
    expect(() => panel.destroy()).not.toThrow();
  });

  it('default-prevents a repeated Enter or Space on options and Continue, not a single press', () => {
    const { buttons, panel } = setup();
    const opt = buttons[0] as FakeEl;
    const next = buttons.find((b) => b.textContent === ENDING_CHOICE_TEXT.next) as FakeEl;
    opt.click();
    for (const b of [opt, next]) {
      expect(b.key('Enter', true)).toBe(true);
      expect(b.key(' ', true)).toBe(true);
      expect(b.key('Enter', false)).toBe(false);
      expect(b.key('a', true)).toBe(false);
    }
    panel.destroy();
    expect(opt.key('Enter', true)).toBe(false);
    expect(next.key('Enter', true)).toBe(false);
  });

  describe('the drawings (T-2050)', () => {
    const questions = Object.values(FATE_QUESTIONS);
    const draw = (q: (typeof questions)[number]) => {
      const host = new FakeDoc().createElement('div');
      const panel = new EndingChoicePanel(host as unknown as HTMLElement, q, { onChoose: vi.fn() });
      const options = host.all().filter((e) => e.dataset.optionId);
      return { host, panel, options };
    };
    const arts = (e: FakeEl) => e.all().filter((k) => k.className === 'ending-choice-panel__art');

    it('gives every choice its own inline SVG, hidden from readers and free of ids', () => {
      const seen: string[] = [];
      for (const q of questions) {
        const { options } = draw(q);
        expect(options).toHaveLength(q.options.length);
        for (const [i, b] of options.entries()) {
          expect(arts(b)).toHaveLength(1);
          const art = arts(b)[0]!;
          expect(art.attrs['aria-hidden']).toBe('true');
          expect(art.innerHTML).toMatch(/^<svg viewBox="0 0 120 56" focusable="false">.+<\/svg>$/);
          expect(art.innerHTML).not.toMatch(/\bid=|url\(|<text|<animate|<image|href/);
          // The label is the whole name of the button: the art adds no words to it. This fake
          // textContent ignores children, so the art itself is checked too.
          expect(b.textContent).toBe(q.options[i]?.label);
          expect(art.innerHTML).not.toMatch(/<(text|tspan|title|desc|foreignObject)\b|aria-label/);
          expect(art.innerHTML.replace(/<[^>]*>/g, '')).toBe('');
          seen.push(art.innerHTML);
        }
      }
      expect(new Set(seen).size).toBe(seen.length);
    });

    it('takes the drawings off the page with the panel, twice over', () => {
      for (let round = 0; round < 2; round++) {
        const { host, panel } = draw(FATE_QUESTIONS.q1);
        expect(arts(host)).toHaveLength(3);
        panel.destroy();
        expect(arts(host)).toHaveLength(0);
      }
    });

    it('keeps the three cards side by side in a short, wide window', () => {
      expect(ENDING_CHOICE_PANEL_CSS).toMatch(
        /@media \(min-width: 560px\) and \(max-height: 420px\) \{[^}]*flex-basis: 11\.5em/,
      );
    });

    it('shrinks the drawings in a very short window, after the other size rules', () => {
      const rules = ENDING_CHOICE_PANEL_CSS.split('\n');
      const short = rules.findIndex((l) => l.startsWith('@media (max-height: 300px)'));
      expect(rules[short]).toContain('--ending-art: min(4.2em, 11vh, 6rem)');
      expect(short).toBeGreaterThan(
        rules.findIndex((l) => l.startsWith('@media (min-width: 560px)')),
      );
    });

    it('draws each idea so that it matches its label', () => {
      const art = (id: string) =>
        questions
          .flatMap((q) => draw(q).options)
          .find((b) => b.dataset.optionId === id)!
          .all()
          .find((k) => k.className === 'ending-choice-panel__art')!.innerHTML;
      const widths = (svg: string) =>
        [...svg.matchAll(/stroke-width="([\d.]+)"/g)].map((m) => Number(m[1]));
      // Stronger: three pushes, each thicker than the one to its left.
      expect(widths(art('fate.q1.stronger'))).toEqual([3, 5, 8]);
      // Calm and quiet: only cool colours, nothing like a bedtime sky.
      expect(art('fate.q2.calm')).not.toContain('#ffd866');
      // Forever: its stars stay small beside the other drawings.
      expect(Math.max(...widths(art('fate.q2.forever')).filter((w) => w < 4))).toBeLessThan(2);
    });

    it('is grey on black in high contrast', () => {
      const rule = ENDING_CHOICE_PANEL_CSS.split('\n').find(
        (l) =>
          l.startsWith('html[data-high-contrast="true"]') &&
          l.includes('.ending-choice-panel__art {'),
      );
      expect(rule).toContain('background: #000000');
      expect(rule).toContain('filter: grayscale(1)');
    });

    it("draws them still, out of the pointer's way, and fades the drawing rather than the button", () => {
      expect(ENDING_CHOICE_PANEL_CSS).toMatch(
        /\.ending-choice-panel__art \{[^}]*pointer-events: none/,
      );
      expect(ENDING_CHOICE_PANEL_CSS).not.toMatch(/animation|transition|@keyframes/);
      const faded = ENDING_CHOICE_PANEL_CSS.split('\n').filter((l) => l.includes('opacity'));
      expect(faded.length).toBeGreaterThan(0);
      for (const rule of faded) expect(rule.split('{')[0]).toMatch(/\.ending-choice-panel__art $/);
    });
  });
});
