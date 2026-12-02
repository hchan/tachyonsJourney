import { describe, expect, it, vi } from 'vitest';
import type { TagQuestion } from '../../core/tagQuiz';
import { TAG_QUIZ_TEXT, openTagQuizPanel } from './TagQuizPanel';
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

const QS: TagQuestion[] = [
  { factId: 'a', title: 'Fact A', body: 'Body A', answer: 'established' },
  { factId: 'b', title: 'Fact B', body: 'Body B', answer: 'what-if' },
];

function setup() {
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  const opener = doc.createElement('button');
  opener.focus();
  const onClose = vi.fn();
  const h = openTagQuizPanel(doc as unknown as Document, host as unknown as HTMLElement, {
    questions: QS,
    onClose,
  });
  const root = h.root as unknown as FakeEl;
  const btn = (label: string) =>
    root.all().find((e) => e.tag === 'button' && e.textContent === label) as FakeEl;
  return {
    doc,
    host,
    opener,
    onClose,
    root,
    btn,
    status: () => root.all().find((e) => e.attrs.role === 'status') as FakeEl,
  };
}

describe('openTagQuizPanel', () => {
  it('is a labelled dialog showing the first fact with three tag buttons', () => {
    const { root, btn, doc } = setup();
    expect(root.attrs.role).toBe('dialog');
    expect(root.attrs['aria-labelledby']).toBe(root.all().find((e) => e.tag === 'h2')?.attrs.id);
    expect(root.textContent).toContain('Fact A');
    expect(btn('Established')).toBeDefined();
    expect(btn('Best idea')).toBeDefined();
    expect(btn('What if')).toBeDefined();
    expect(doc.activeElement).toBe(btn('Established'));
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

  it('walks the keyboard path: answer, kind note, next, finish', () => {
    const { btn, status, doc, root } = setup();
    btn('What if').dispatch('click');
    expect(status().textContent).toBe(
      'Good try! Now you know. Established means tested many times.',
    );
    expect(status().attrs['aria-live']).toBe('polite');
    expect(doc.activeElement).toBe(btn(TAG_QUIZ_TEXT.next));
    btn(TAG_QUIZ_TEXT.next).dispatch('click');
    expect(root.textContent).toContain('Fact B');
    expect(status().textContent).toBe('');
    btn('What if').dispatch('click');
    expect(status().textContent).toBe('Yes! What if means a fun question, not a known fact.');
    expect(btn(TAG_QUIZ_TEXT.finish)).toBeDefined();
    btn(TAG_QUIZ_TEXT.finish).dispatch('click');
    expect(status().textContent).toBe(TAG_QUIZ_TEXT.done);
    expect(doc.activeElement).toBe(btn(TAG_QUIZ_TEXT.close));
  });

  it('ignores a second answer to the same fact', () => {
    const { btn, status } = setup();
    btn('Established').dispatch('click');
    const first = status().textContent;
    btn('What if').dispatch('click');
    expect(status().textContent).toBe(first);
  });

  it('traps Tab inside the panel', () => {
    const { doc, btn } = setup();
    doc.dispatch('keydown', { key: 'Tab', shiftKey: true });
    expect(doc.activeElement).toBe(btn(TAG_QUIZ_TEXT.close));
    doc.dispatch('keydown', { key: 'Tab' });
    expect(doc.activeElement).toBe(btn('Established'));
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
});
