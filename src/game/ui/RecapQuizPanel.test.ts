import { describe, expect, it, vi } from 'vitest';
import { buildRecapQuiz } from '../../core/recapQuiz';
import type { FactBookChapter } from '../../core/factBook';
import { RECAP_QUIZ_TEXT, openRecapQuizPanel } from './RecapQuizPanel';
import { textScale } from '../../core/settings';

type Fn = (e: unknown) => void;

class FakeEl {
  attrs: Record<string, string> = {};
  style: Record<string, string> = {};
  kids: FakeEl[] = [];
  parent: FakeEl | null = null;
  listeners = new Map<string, Set<Fn>>();
  type = '';
  isConnected = true;
  own = '';
  constructor(
    public tag: string,
    public doc: FakeDoc,
  ) {}
  get textContent(): string {
    return this.own + this.kids.map((k) => k.textContent).join('');
  }
  set textContent(v: string) {
    this.own = v;
  }
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  appendChild(c: FakeEl): FakeEl {
    c.parent = this;
    this.kids.push(c);
    return c;
  }
  remove(): void {
    if (!this.parent) return;
    this.parent.kids = this.parent.kids.filter((k) => k !== this);
    this.parent = null;
  }
  addEventListener(t: string, f: Fn): void {
    if (!this.listeners.has(t)) this.listeners.set(t, new Set());
    this.listeners.get(t)?.add(f);
  }
  removeEventListener(t: string, f: Fn): void {
    this.listeners.get(t)?.delete(f);
  }
  dispatch(t: string, e: object = {}): void {
    for (const f of [...(this.listeners.get(t) ?? [])])
      f({ preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {}, ...e });
  }
  focus(): void {
    this.doc.activeElement = this;
  }
  all(): FakeEl[] {
    return [this, ...this.kids.flatMap((k) => k.all())];
  }
  count(): number {
    return this.all().reduce(
      (n, e) => n + [...e.listeners.values()].reduce((m, s) => m + s.size, 0),
      0,
    );
  }
}

class FakeDoc extends FakeEl {
  activeElement: FakeEl | null = null;
  constructor() {
    super('#document', null as unknown as FakeDoc);
    this.doc = this;
  }
  createElement(tag: string): FakeEl {
    return new FakeEl(tag, this);
  }
}

const card = (id: string) => ({ id, title: `Fact ${id}`, body: `Body ${id}`, tag: 'established' });
const GROUPS = [
  { id: 'c1', title: 'Big Bang', number: 1, cards: [card('a'), card('b')] },
  { id: 'c2', title: 'First Stars', number: 2, cards: [card('c'), card('d')] },
] as unknown as FactBookChapter[];
const SEED = 7;
const label = (c: { number: number; title: string }) => `Chapter ${c.number}: ${c.title}`;

function setup(groups: readonly FactBookChapter[] = GROUPS) {
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  const opener = doc.createElement('button');
  opener.focus();
  const onClose = vi.fn();
  const h = openRecapQuizPanel(doc as unknown as Document, host as unknown as HTMLElement, {
    groups,
    seed: SEED,
    onClose,
  });
  const root = h.root as unknown as FakeEl;
  const btn = (text: string) =>
    root.all().find((e) => e.tag === 'button' && e.textContent === text) as FakeEl;
  return {
    doc,
    host,
    opener,
    onClose,
    root,
    btn,
    h,
    status: () => root.all().find((e) => e.attrs.role === 'status') as FakeEl,
  };
}

describe('openRecapQuizPanel', () => {
  it.each(['append', 'focus'] as const)(
    'takes its overlay and listeners back when the %s throws, without calling onClose (T-2104)',
    (step) => {
      const doc = new FakeDoc();
      const host = doc.createElement('div');
      const onClose = vi.fn();
      const error = new Error('open failed');
      let overlay: FakeEl | undefined;
      let atThrow: number[] = [];
      const fail = (): never => {
        overlay = host.kids[0];
        atThrow = [host.kids.length, doc.count()];
        throw error;
      };
      const spy =
        step === 'append'
          ? vi.spyOn(host, 'appendChild').mockImplementation((c) => {
              // Attach first, so the test also proves a half-done append is taken back.
              c.parent = host;
              host.kids.push(c);
              return fail();
            })
          : vi.spyOn(FakeEl.prototype, 'focus').mockImplementation(fail);
      let caught: unknown;
      try {
        openRecapQuizPanel(doc as unknown as Document, host as unknown as HTMLElement, { groups: GROUPS, seed: SEED, onClose });
      } catch (e) {
        caught = e;
      } finally {
        spy.mockRestore();
      }
      expect(caught).toBe(error);
      expect(atThrow).toEqual([1, 1]); // the overlay and the key handler were in place
      expect(host.kids).toHaveLength(0);
      expect(doc.count()).toBe(0);
      expect(overlay?.all().every((e) => e.count() === 0)).toBe(true);
      expect(onClose).not.toHaveBeenCalled();
    },
  );

  const qs = buildRecapQuiz(GROUPS, SEED);

  it('is a modal dialog showing the first fact with chapter buttons', () => {
    const { root, btn, doc } = setup();
    expect(root.attrs.role).toBe('dialog');
    expect(root.attrs['aria-modal']).toBe('true');
    expect(root.attrs['aria-labelledby']).toBe(root.all().find((e) => e.tag === 'h2')?.attrs.id);
    expect(root.textContent).toContain(qs[0]?.title);
    for (const c of qs[0]?.choices ?? []) expect(btn(label(c))).toBeDefined();
    expect(doc.activeElement).toBe(btn(label(qs[0]?.choices[0] as never)));
  });

  it('scrolls instead of overflowing at huge text', () => {
    const { root } = setup();
    expect(root.style.maxHeight ?? '').toBe('');
    expect(root.style.overflowY).toBe('auto');
    expect(root.style.boxSizing).toBe('border-box');
  });

  it('still scrolls and fits at max (200 %) text', () => {
    expect(textScale('max')).toBe(2);
    const { root } = setup();
    expect(root.style.maxHeight ?? '').toBe('');
    expect(root.style.overflowY).toBe('auto');
    expect(root.style.boxSizing).toBe('border-box');
  });

  it('explains a right answer and a wrong one kindly, then finishes', () => {
    const { btn, status, doc } = setup();
    const q0 = qs[0];
    if (!q0) throw new Error('no questions');
    btn(label(q0.answer)).dispatch('click');
    expect(status().textContent).toBe(`Yes! That one is from ${label(q0.answer)}.`);
    expect(status().attrs['aria-live']).toBe('polite');
    expect(doc.activeElement).toBe(btn(RECAP_QUIZ_TEXT.next));
    for (let i = 1; i < qs.length; i++) {
      btn(RECAP_QUIZ_TEXT.next).dispatch('click');
      const q = qs[i] as (typeof qs)[number];
      const wrong = q.choices.find((c) => c.id !== q.answer.id) as (typeof q.choices)[number];
      btn(label(wrong)).dispatch('click');
      expect(status().textContent).toBe(
        `Good try! That one is from ${label(q.answer)}. Now you know.`,
      );
    }
    btn(RECAP_QUIZ_TEXT.finish).dispatch('click');
    expect(status().textContent).toBe(RECAP_QUIZ_TEXT.done);
    expect(doc.activeElement).toBe(btn(RECAP_QUIZ_TEXT.close));
  });

  it('ignores a second answer to the same fact', () => {
    const { btn, status } = setup();
    const q0 = qs[0];
    if (!q0) throw new Error('no questions');
    btn(label(q0.answer)).dispatch('click');
    const first = status().textContent;
    const wrong = q0.choices.find((c) => c.id !== q0.answer.id);
    btn(label(wrong as never)).dispatch('click');
    expect(status().textContent).toBe(first);
  });

  it('shows a friendly note when fewer than two chapters are finished', () => {
    const { status, doc, btn } = setup(GROUPS.slice(0, 1));
    expect(status().textContent).toBe(RECAP_QUIZ_TEXT.empty);
    expect(doc.activeElement).toBe(btn(RECAP_QUIZ_TEXT.close));
  });

  const choiceBtns = (root: FakeEl) =>
    root.all().find((e) => e.attrs['aria-label'] === RECAP_QUIZ_TEXT.choicesLabel)
      ?.kids as FakeEl[];
  const groupByLabel = (root: FakeEl, l: string) =>
    root.all().find((e) => e.attrs['aria-label'] === l) as FakeEl;

  it('sets aria-disabled on every choice after an answer and clears it on the next fact', () => {
    const { root, btn } = setup();
    const q0 = qs[0];
    if (!q0) throw new Error('no questions');
    expect(choiceBtns(root).map((b) => b.attrs['aria-disabled'])).toEqual([
      'false',
      'false',
      'false',
    ]);
    btn(label(q0.answer)).dispatch('click');
    expect(choiceBtns(root).map((b) => b.attrs['aria-disabled'])).toEqual(['true', 'true', 'true']);
    btn(RECAP_QUIZ_TEXT.next).dispatch('click');
    expect(choiceBtns(root).map((b) => b.attrs['aria-disabled'])).toEqual([
      'false',
      'false',
      'false',
    ]);
  });

  it('hides the card and choices once the quiz is finished', () => {
    const { root, btn } = setup();
    for (let i = 0; i < qs.length; i++) {
      const q = qs[i] as (typeof qs)[number];
      btn(label(q.answer)).dispatch('click');
      btn(i + 1 >= qs.length ? RECAP_QUIZ_TEXT.finish : RECAP_QUIZ_TEXT.next).dispatch('click');
    }
    expect(groupByLabel(root, RECAP_QUIZ_TEXT.question).style.display).toBe('none');
    expect(groupByLabel(root, RECAP_QUIZ_TEXT.choicesLabel).style.display).toBe('none');
  });

  it('hides the card and choices in the empty-quiz note', () => {
    const { root } = setup(GROUPS.slice(0, 1));
    expect(groupByLabel(root, RECAP_QUIZ_TEXT.question).style.display).toBe('none');
    expect(groupByLabel(root, RECAP_QUIZ_TEXT.choicesLabel).style.display).toBe('none');
  });

  it('traps Tab inside the panel', () => {
    const { doc, btn } = setup();
    doc.dispatch('keydown', { key: 'Tab', shiftKey: true });
    expect(doc.activeElement).toBe(btn(RECAP_QUIZ_TEXT.close));
    doc.dispatch('keydown', { key: 'Tab' });
    expect(doc.activeElement).toBe(btn(label(qs[0]?.choices[0] as never)));
  });

  it('closes on Escape: removes DOM and listeners, returns focus, reports once', () => {
    const { doc, host, opener, onClose, root } = setup();
    expect(doc.count()).toBeGreaterThan(0);
    doc.dispatch('keydown', { key: 'Escape' });
    expect(host.kids).not.toContain(root);
    expect(doc.count()).toBe(0);
    expect(root.count()).toBe(0);
    expect(doc.activeElement).toBe(opener);
    doc.dispatch('keydown', { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('close() can be called twice', () => {
    const { h, onClose } = setup();
    h.close();
    h.close();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('describes the choices group with the current fact title, also after Next', () => {
    const { root, btn } = setup();
    const described = () => {
      const g = root.all().find((e) => e.attrs['aria-label'] === RECAP_QUIZ_TEXT.choicesLabel);
      const ids = (g?.attrs['aria-describedby'] ?? '').split(' ');
      return ids.map((id) => root.all().find((e) => e.attrs.id === id)?.textContent ?? '').join(' ');
    };
    expect(described()).toContain(qs[0]?.title);
    btn(label(qs[0]?.choices[0] as never)).dispatch('click');
    btn(RECAP_QUIZ_TEXT.next).dispatch('click');
    expect(described()).toContain(qs[1]?.title);
  });
});
