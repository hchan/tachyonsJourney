import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Chapter, StepRef } from '../story/types';
import { CHAPTERS } from '../story/chapters/index';
import {
  FakeDocument,
  FakeEmitter,
  FakeNode,
  phaserMock,
} from './minigames/testing/sceneHarness';

/**
 * T-0795: a keyboard-only walk of every story, facts and choice step of every chapter. Each step
 * must open with focus on a control and reach onDone (or onEnding) with only Tab, Enter or Space.
 * Set pieces and mini-games are out of scope (a11y.contract covers the mini-games).
 */

vi.mock('phaser', async () => phaserMock());

const hoisted = vi.hoisted(() => ({ root: undefined as unknown }));
vi.mock('./ui/uiRoot', () => ({ uiRootFor: () => ({ el: hoisted.root }) }));
vi.mock('./scenes/storyStage', () => ({
  mountStoryStage: async () => undefined,
  watchClearBand: () => () => undefined,
}));

/** The harness node plus the few DOM members the real panels use. */
class KNode extends FakeNode {
  dataset: Record<string, string> = {};
  id = '';
  disabled = false;
  tabIndex = -1;
  ownerDocument: KDoc;
  constructor(tag: string, doc: KDoc) {
    super(tag, doc);
    this.ownerDocument = doc;
  }
  removeEventListener(type: string, fn: unknown): void {
    this.listeners[type] = (this.listeners[type] ?? []).filter((f) => f !== fn);
  }
  contains(n: FakeNode | undefined): boolean {
    return n !== undefined && this.all().includes(n);
  }
  get isConnected(): boolean {
    for (let n: FakeNode | undefined = this.parent; n; n = n.parent) {
      if (n === this.ownerDocument.body) return true;
    }
    return false;
  }
}

class KDoc extends FakeDocument {
  listeners: Record<string, ((e: unknown) => void)[]> = {};
  querySelector(): null {
    return null;
  }
  addEventListener(type: string, fn: (e: unknown) => void): void {
    (this.listeners[type] ??= []).push(fn);
  }
  removeEventListener(type: string, fn: (e: unknown) => void): void {
    this.listeners[type] = (this.listeners[type] ?? []).filter((f) => f !== fn);
  }
  override createElement(tag: string): KNode {
    return new KNode(tag, this);
  }
}

interface KeyEvent {
  key: string;
  defaultPrevented: boolean;
  preventDefault(): void;
}

const g = globalThis as Record<string, unknown>;
let saved: { document: unknown; window: unknown };
let doc: KDoc;

beforeEach(() => {
  saved = { document: g.document, window: g.window };
  doc = new KDoc();
  const root = doc.createElement('div');
  doc.body.append(root);
  hoisted.root = root;
  g.document = doc;
  g.window = { addEventListener: () => undefined, removeEventListener: () => undefined };
});

afterEach(() => {
  g.document = saved.document;
  g.window = saved.window;
});

const keyboard = (): FakeEmitter => keyboardEmitter;
let keyboardEmitter = new FakeEmitter();

function isControl(n: FakeNode | undefined): boolean {
  if (!n || !doc.body.all().includes(n)) return false;
  const k = n as KNode;
  return (n.tag === 'button' && !k.disabled) || n.tag === 'input' || k.tabIndex >= 0;
}

function tabbable(): KNode[] {
  return doc.body.all().filter((n): n is KNode => isControl(n) && n.style['display'] !== 'none');
}

/** Tab moves focus to the next control in document order. */
function pressTab(): void {
  const list = tabbable();
  const order = doc.body.all();
  const from = order.indexOf(doc.activeElement as FakeNode);
  const next = list.find((n) => order.indexOf(n) > from) ?? list[0];
  next?.focus();
}

/**
 * Enter or Space on the focused element: DOM keydown (bubbling), then Phaser's keyboard plugin,
 * then the browser's default action, a click on a focused button.
 */
function press(key: 'Enter' | ' '): void {
  const target = doc.activeElement as KNode | undefined;
  if (!target) return;
  const e: KeyEvent = {
    key,
    defaultPrevented: false,
    preventDefault() {
      e.defaultPrevented = true;
    },
  };
  for (let n: FakeNode | undefined = target; n; n = n.parent) {
    for (const fn of [...(n.listeners['keydown'] ?? [])]) fn(e);
  }
  for (const fn of [...(doc.listeners['keydown'] ?? [])]) fn(e);
  keyboard().emit(key === 'Enter' ? 'keydown-ENTER' : 'keydown-SPACE');
  if (!e.defaultPrevented && target.tag === 'button' && !target.disabled) {
    for (const fn of [...(target.listeners['click'] ?? [])]) fn();
  }
}

interface Scene {
  create(d: unknown): void;
}

function wire(scene: object): void {
  const events = new FakeEmitter();
  keyboardEmitter = new FakeEmitter();
  const circle = { destroy: () => undefined };
  Object.assign(scene, {
    game: {},
    events,
    registry: {
      get: (k: string) => (k === 'reducedMotion' ? true : undefined),
      events: new FakeEmitter(),
    },
    input: { keyboard: keyboardEmitter },
    cameras: { main: { setBackgroundColor: () => undefined } },
    scale: { width: 800, height: 600 },
    add: { circle: () => circle },
    tweens: { add: () => undefined, killAll: () => undefined },
  });
}

interface Outcome {
  done: number;
  endings: number;
  /** The step had nothing to show (an empty beat or fact list) and finished by itself. */
  skippedUi: boolean;
}

const MAX_PRESSES = 400;

async function walkStep(
  chapter: Chapter,
  step: StepRef,
  stepIndex: number,
  key: 'Enter' | ' ',
  label: string,
): Promise<Outcome> {
  const out: Outcome = { done: 0, endings: 0, skippedUi: false };
  const data = {
    chapter,
    step,
    stepIndex,
    found: [] as string[],
    reducedMotion: true,
    onDone: () => void out.done++,
    onEnding: () => void out.endings++,
  };
  let Cls: new () => Scene;
  if (step.kind === 'story') Cls = (await import('./scenes/StoryScene')).StoryScene as never;
  else if (step.kind === 'facts') Cls = (await import('./scenes/ResultScene')).ResultScene as never;
  else Cls = (await import('./scenes/EndingChoiceScene')).EndingChoiceScene as never;
  const scene = new Cls();
  wire(scene);
  scene.create(data);
  // EndingChoiceScene loads its panel on demand.
  await vi.waitFor(() => {
    if (step.kind === 'choice') expect(tabbable().length).toBeGreaterThan(0);
  });
  if (out.done + out.endings > 0) {
    out.skippedUi = true;
    return out;
  }
  for (let i = 0; i < MAX_PRESSES && out.done + out.endings === 0; i++) {
    expect(isControl(doc.activeElement), `${label}: focus on a control before press ${i}`).toBe(true);
    press(key);
    if (out.done + out.endings > 0) break;
    // After a fate option the card takes focus (tabIndex -1); Continue is the next Tab stop.
    if (step.kind === 'choice' && !isControl(doc.activeElement)) pressTab();
    if (step.kind === 'choice') await Promise.resolve();
  }
  expect(out.done + out.endings, `${label}: reached onDone or onEnding`).toBe(1);
  (scene as unknown as { events: FakeEmitter }).events.emit('shutdown');
  return out;
}

describe('keyboard-only walk of the non-mini-game steps', () => {
  const rows: { chapter: Chapter; step: StepRef; index: number }[] = [];
  for (const chapter of CHAPTERS) {
    chapter.steps.forEach((step, index) => {
      if (step.kind === 'story' || step.kind === 'facts' || step.kind === 'choice')
        rows.push({ chapter, step, index });
    });
  }

  it('covers story, facts and choice steps', () => {
    const kinds = new Set(rows.map((r) => r.step.kind));
    expect([...kinds].sort()).toEqual(['choice', 'facts', 'story']);
  });

  for (const key of ['Enter', ' '] as const) {
    for (const r of rows) {
      const label = `${r.chapter.id} step ${r.index} (${r.step.kind}) with ${key === ' ' ? 'Space' : 'Enter'}`;
      it(label, async () => {
        const out = await walkStep(r.chapter, r.step, r.index, key, label);
        expect(out.done + out.endings).toBe(1);
      });
    }
  }
});
