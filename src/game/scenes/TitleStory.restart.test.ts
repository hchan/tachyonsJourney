import { afterEach, describe, expect, it, vi } from 'vitest';
import { newSave } from '../../core/contracts';
import { CHAPTERS } from '../../story/chapters';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));

const h = vi.hoisted(() => ({ ui: undefined as unknown }));
vi.mock('../ui/uiRoot', () => ({
  uiRootFor: () => ({ el: h.ui }),
  findUiRoot: () => h.ui,
}));
// The backdrops never resolve: this test is about DOM, listeners and input, not 3D.
vi.mock('../../three/ThreeHost', () => ({ getThreeHost: () => new Promise(() => undefined) }));
vi.mock('./storyStage', () => ({
  mountStoryStage: () => new Promise(() => undefined),
  watchClearBand: () => () => undefined,
}));

const { TitleScene } = await import('./TitleScene');
const { StoryScene } = await import('./StoryScene');

/** Net count of DOM listeners across every fake node, so a leaked one shows up as a difference. */
const live = { listeners: 0 };

class FakeEl {
  children: FakeEl[] = [];
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  attrs: Record<string, string> = {};
  textContent = '';
  className = '';
  type = '';
  tabIndex = 0;
  parent?: FakeEl;
  ownerDocument: unknown;
  private readonly subs: Array<{ t: string; fn: (e: unknown) => void }> = [];
  constructor(doc?: unknown) {
    this.ownerDocument = doc;
  }
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  removeAttribute(k: string): void {
    delete this.attrs[k];
  }
  appendChild(c: FakeEl): void {
    c.parent = this;
    this.children.push(c);
  }
  append(...cs: FakeEl[]): void {
    for (const c of cs) this.appendChild(c);
  }
  replaceChildren(...cs: FakeEl[]): void {
    this.children = [];
    this.append(...cs);
  }
  contains(): boolean {
    return false;
  }
  addEventListener(t: string, fn: (e: unknown) => void): void {
    this.subs.push({ t, fn });
    live.listeners++;
  }
  removeEventListener(t: string, fn: (e: unknown) => void): void {
    const i = this.subs.findIndex((s) => s.t === t && s.fn === fn);
    if (i >= 0) {
      this.subs.splice(i, 1);
      live.listeners--;
    }
  }
  dispatch(t: string, e: unknown): void {
    for (const s of this.subs.filter((x) => x.t === t)) s.fn(e);
  }
  remove(): void {
    if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this);
    this.parent = undefined;
  }
  focus(): void {}
  querySelector(): null {
    return null;
  }
  /** Every attached descendant (and self) matching the predicate. */
  find(pred: (el: FakeEl) => boolean): FakeEl[] {
    const own: FakeEl[] = pred(this) ? [this] : [];
    return own.concat(...this.children.map((c) => c.find(pred)));
  }
}

/** Phaser's emitter takes a context argument. Counts every listener, keyed by event. */
class SceneEvents {
  private readonly subs: Array<{ e: string; fn: (...a: unknown[]) => void; ctx: unknown }> = [];
  once(e: string, fn: (...a: unknown[]) => void, ctx?: unknown): this {
    this.subs.push({ e, fn, ctx });
    return this;
  }
  on = this.once;
  off(e: string, fn: (...a: unknown[]) => void, ctx?: unknown): this {
    const i = this.subs.findIndex((s) => s.e === e && s.fn === fn && s.ctx === ctx);
    if (i >= 0) this.subs.splice(i, 1);
    return this;
  }
  emit(e: string): void {
    for (const s of this.subs.filter((x) => x.e === e)) {
      this.off(e, s.fn, s.ctx);
      s.fn.call(s.ctx);
    }
  }
  total(): number {
    return this.subs.length;
  }
}

const isDialog = (el: FakeEl): boolean => el.attrs['role'] === 'alertdialog';
const isDialogueBox = (el: FakeEl): boolean => el.className === 'dialogue-box';

function stubDom() {
  const doc: Record<string, unknown> = {
    activeElement: null,
    querySelector: () => null,
    defaultView: null,
  };
  const docEl = new FakeEl(doc);
  doc['createElement'] = () => new FakeEl(doc);
  doc['body'] = new FakeEl(doc);
  doc['addEventListener'] = docEl.addEventListener.bind(docEl);
  doc['removeEventListener'] = docEl.removeEventListener.bind(docEl);
  vi.stubGlobal('document', doc);
  vi.stubGlobal('window', {
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    localStorage: { getItem: () => null },
  });
  const ui = new FakeEl(doc);
  const host = new FakeEl(doc);
  h.ui = ui;
  return { doc, docEl, ui, host };
}

afterEach(() => {
  vi.unstubAllGlobals();
  live.listeners = 0;
});

describe('TitleScene restart twice', () => {
  it('returns DOM, listeners and input to the pre-create state, with no stacked dialog', () => {
    const { docEl, ui, host } = stubDom();
    const events = new SceneEvents();
    const regEvents = new SceneEvents();
    const newGame = vi.fn();
    const begin = vi.fn();
    const director = {
      state: { ...newSave(), stepIndex: 2 },
      newGame,
      begin,
      chapterChoices: () => [],
    };
    const scene = new TitleScene() as unknown as {
      init(): void;
      create(): void;
      [k: string]: unknown;
    };
    scene['game'] = { canvas: { parentElement: host } };
    scene['events'] = events;
    scene['registry'] = {
      get: (k: string) => (k === 'director' ? director : undefined),
      events: regEvents,
    };
    scene['tweens'] = { addCounter: () => ({ remove() {} }) };
    scene['scale'] = { width: 100, height: 100 };
    scene['cameras'] = { main: { setBackgroundColor() {} } };
    scene['add'] = { graphics: () => ({ fillStyle() {}, fillCircle() {}, destroy() {} }) };
    scene['time'] = { delayedCall: () => ({ remove() {} }) };

    const before = { ui: ui.children.length, host: host.children.length, dom: live.listeners };
    expect(events.total() + regEvents.total()).toBe(0);

    for (let i = 0; i < 2; i++) {
      scene.init();
      scene.create();
      expect(ui.children).toHaveLength(1);
      // Click New game twice: the second must replace the confirm, not stack another.
      const buttons = ui.find((el) => el.textContent === 'New game');
      expect(buttons).toHaveLength(1);
      buttons[0]!.dispatch('click', {});
      buttons[0]!.dispatch('click', {});
      expect(host.find(isDialog)).toHaveLength(1);
      events.emit('shutdown');
      expect(ui.children).toHaveLength(before.ui);
      expect(host.find(isDialog)).toHaveLength(0);
      expect(host.children).toHaveLength(before.host);
      expect(live.listeners).toBe(before.dom);
      expect(events.total() + regEvents.total()).toBe(0);
    }

    // Input after shutdown reaches nothing.
    docEl.dispatch('keydown', { key: 'Enter', preventDefault() {} });
    docEl.dispatch('keydown', { key: 'Escape', preventDefault() {} });
    expect(newGame).not.toHaveBeenCalled();
    expect(begin).not.toHaveBeenCalled();
  });
});

describe('StoryScene restart twice', () => {
  it('returns DOM, listeners and input to the pre-create state, with no stacked box or card', () => {
    const { docEl, ui } = stubDom();
    const events = new SceneEvents();
    const regEvents = new SceneEvents();
    const chapter = CHAPTERS[0]!;
    const onDone = vi.fn();
    const data = {
      chapter,
      step: { kind: 'story', beatId: chapter.beats[0]?.id ?? '' },
      stepIndex: 1, // past the opening card: the DialogueBox plays at once
      onDone,
    };
    const scene = new StoryScene() as unknown as {
      create(d: unknown): void;
      [k: string]: unknown;
    };
    scene['game'] = {};
    scene['events'] = events;
    scene['registry'] = {
      get: (k: string) => (k === 'reducedMotion' ? true : undefined),
      events: regEvents,
    };
    scene['tweens'] = { killAll: () => undefined };

    const before = { ui: ui.children.length, dom: live.listeners };
    expect(events.total() + regEvents.total()).toBe(0);

    for (let i = 0; i < 2; i++) {
      scene.create(data);
      expect(ui.find(isDialogueBox)).toHaveLength(1);
      events.emit('shutdown');
      expect(ui.find(isDialogueBox)).toHaveLength(0);
      expect(ui.children).toHaveLength(before.ui);
      expect(live.listeners).toBe(before.dom);
      expect(events.total() + regEvents.total()).toBe(0);
    }

    docEl.dispatch('keydown', { key: 'Enter', preventDefault() {} });
    docEl.dispatch('keydown', { key: ' ', preventDefault() {} });
    expect(onDone).not.toHaveBeenCalled();
  });
});
