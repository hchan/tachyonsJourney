import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Chapter, MiniGameInit, MiniGameSpec, StepRef } from '../story/types';
import { ch01 } from '../story/chapters/ch01-she-said-yes';
import { speakerName } from './ui/speakers';
import {
  FakeDocument,
  FakeEmitter,
  FakeNode,
  createSceneHarness,
  phaserMock,
} from './minigames/testing/sceneHarness';

/**
 * T-0983: a keyboard-only screen-reader walk of chapter 1. Every dialogue line reaches the single
 * live region (in order), every fact title and body reaches DOM text (in order), and every
 * mini-game mission line is static DOM text. Nothing is drawn as canvas text: the fake scene's
 * `add` rejects everything except plain circles (the starfield).
 */

vi.mock('phaser', async () => phaserMock());

const hoisted = vi.hoisted(() => ({ root: undefined as unknown }));
vi.mock('./ui/uiRoot', () => ({ uiRootFor: () => ({ el: hoisted.root }) }));
vi.mock('./scenes/storyStage', () => ({
  mountStoryStage: async () => undefined,
  watchClearBand: () => () => undefined,
}));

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
  contains(n: FakeNode | undefined): boolean {
    return n !== undefined && this.all().includes(n);
  }
  removeEventListener(type: string, fn: unknown): void {
    this.listeners[type] = (this.listeners[type] ?? []).filter((f) => f !== fn);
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

const g = globalThis as Record<string, unknown>;
let saved: { document: unknown; window: unknown };
let doc: KDoc;
let keyboardEmitter = new FakeEmitter();
const canvasText: string[] = [];

beforeEach(() => {
  saved = { document: g.document, window: g.window };
  doc = new KDoc();
  const root = doc.createElement('div');
  doc.body.append(root);
  hoisted.root = root;
  g.document = doc;
  g.window = { addEventListener: () => undefined, removeEventListener: () => undefined };
  canvasText.length = 0;
});

afterEach(() => {
  vi.useRealTimers();
  g.document = saved.document;
  g.window = saved.window;
});

/** Enter on the focused element: DOM keydown bubbling, Phaser's keyboard, then a button click. */
function pressEnter(): void {
  const target = doc.activeElement as KNode | undefined;
  expect(target, 'a control holds focus before each key press').toBeDefined();
  if (!target) return;
  const e = {
    key: 'Enter',
    repeat: false,
    defaultPrevented: false,
    preventDefault() {
      e.defaultPrevented = true;
    },
  };
  for (let n: FakeNode | undefined = target; n; n = n.parent) {
    for (const fn of [...(n.listeners['keydown'] ?? [])]) fn(e);
  }
  for (const fn of [...(doc.listeners['keydown'] ?? [])]) fn(e);
  keyboardEmitter.emit('keydown-ENTER');
  if (!e.defaultPrevented && target.tag === 'button' && !target.disabled) {
    for (const fn of [...(target.listeners['click'] ?? [])]) fn();
  }
}

interface Scene {
  create(d: unknown): void;
  events: FakeEmitter;
}

function wire(scene: object): void {
  keyboardEmitter = new FakeEmitter();
  // Only plain circles (the starfield) may be added; text, bitmapText or labels are canvas text.
  const add = new Proxy(
    { circle: () => ({ destroy: () => undefined }) },
    {
      get(t, key) {
        if (key === 'circle') return t.circle;
        return () => void canvasText.push(String(key));
      },
    },
  );
  Object.assign(scene, {
    game: {},
    events: new FakeEmitter(),
    registry: {
      get: (k: string) => (k === 'reducedMotion' ? true : undefined),
      events: new FakeEmitter(),
    },
    input: { keyboard: keyboardEmitter },
    cameras: { main: { setBackgroundColor: () => undefined } },
    scale: { width: 800, height: 600 },
    add,
    tweens: { add: () => undefined, killAll: () => undefined },
  });
}

function liveRegions(): FakeNode[] {
  return doc.body.all().filter((n) => n.attrs['aria-live'] !== undefined);
}

function expectedLive(line: { speaker: string; text: string; spoken?: string }): string {
  const name = speakerName(line.speaker);
  const heard = line.spoken ?? line.text;
  return name === null ? heard : `${name}: ${heard}`;
}

/** Walks one story step with Enter only; returns what the live region said, in order. */
async function heardInStory(chapter: Chapter, step: StepRef, stepIndex: number): Promise<string[]> {
  let done = 0;
  vi.useFakeTimers();
  const { StoryScene } = await import('./scenes/StoryScene');
  const scene = new (StoryScene as unknown as new () => Scene)();
  wire(scene);
  scene.create({
    chapter,
    step,
    stepIndex,
    found: [],
    reducedMotion: true,
    onDone: () => void done++,
    onEnding: () => undefined,
  });
  const heard: string[] = [];
  for (let i = 0; i < 100 && done === 0; i++) {
    expect(liveRegions().length, 'at most one live region on screen').toBeLessThanOrEqual(1);
    vi.advanceTimersByTime(0); // the live region is filled one tick after the line starts
    const text = liveRegions()[0]?.textContent ?? '';
    if (text !== '' && heard[heard.length - 1] !== text) heard.push(text);
    pressEnter();
  }
  expect(done, 'the step finished with Enter only').toBe(1);
  scene.events.emit('shutdown');
  return heard;
}

describe('ch01 screen-reader walk', () => {
  const storySteps = ch01.steps
    .map((step, index) => ({ step, index }))
    .filter((s) => s.step.kind === 'story');

  it('has story steps with lines', () => {
    expect(storySteps.length).toBeGreaterThanOrEqual(3);
  });

  for (const { step, index } of storySteps) {
    if (step.kind !== 'story') continue;
    it(`story beat ${step.beatId}: every line reaches the live region in order`, async () => {
      const beat = ch01.beats.find((b) => b.id === step.beatId);
      expect(beat?.lines.length).toBeGreaterThan(0);
      const heard = await heardInStory(ch01, step, index);
      expect(heard).toEqual((beat?.lines ?? []).map(expectedLive));
      expect(canvasText, 'no canvas-only text').toEqual([]);
    });
  }

  it('every dialogue line id of the chapter is heard once, in step order', async () => {
    const all: string[] = [];
    const ids: string[] = [];
    for (const { step, index } of storySteps) {
      if (step.kind !== 'story') continue;
      all.push(...(await heardInStory(ch01, step, index)));
      ids.push(
        ...(ch01.beats.find((b) => b.id === step.beatId)?.lines ?? []).map((l) => l.id),
      );
    }
    const lines = ch01.beats.flatMap((b) => b.lines);
    expect(ids).toEqual(lines.map((l) => l.id));
    expect(all).toEqual(lines.map(expectedLive));
  });

  it('fact titles and bodies reach DOM text in order, with the tier label', async () => {
    const index = ch01.steps.findIndex((s) => s.kind === 'facts');
    const step = ch01.steps[index];
    if (step?.kind !== 'facts') throw new Error('ch01 has no facts step');
    let done = 0;
    const { ResultScene } = await import('./scenes/ResultScene');
    const scene = new (ResultScene as unknown as new () => Scene)();
    wire(scene);
    scene.create({
      chapter: ch01,
      step,
      stepIndex: index,
      found: [],
      reducedMotion: true,
      onDone: () => void done++,
      onEnding: () => undefined,
    });
    const seen: { title: string; body: string; label: string }[] = [];
    for (let i = 0; i < 50 && done === 0; i++) {
      const text = (cls: string): string =>
        doc.body.all().find((n) => n.className.split(/\s+/).includes(cls))?.textContent ?? '';
      seen.push({
        title: text('fact-card__title'),
        body: text('fact-card__body'),
        label: text('fact-card__tag'),
      });
      pressEnter();
    }
    expect(done).toBe(1);
    const labels = { established: 'Established', 'best-idea': 'Best idea', 'what-if': 'What if' };
    expect(seen).toEqual(
      step.factIds.map((id) => {
        const f = ch01.facts.find((x) => x.id === id);
        if (!f) throw new Error(`missing fact ${id}`);
        return { title: f.title, body: f.body, label: labels[f.tag] };
      }),
    );
    expect(canvasText, 'no canvas-only text').toEqual([]);
    scene.events.emit('shutdown');
  });

  const games: { spec: MiniGameSpec; load: () => Promise<new () => object> }[] = [
    ...(ch01.extraMiniGames ?? []).map((spec) => ({
      spec,
      load: async () => (await import('./minigames/spinpair/SpinPairGame')).SpinPairGame,
    })),
    {
      spec: ch01.miniGame,
      load: async () => (await import('./minigames/dodge/DodgeGame')).DodgeGame,
    },
  ];

  for (const { spec, load } of games) {
    it(`mission line of ${spec.id} is static DOM text outside the live region`, async () => {
      const init = {
        chapterId: ch01.id,
        spec,
        difficulty: 'normal',
        reducedMotion: true,
        seed: 1,
      } as MiniGameInit;
      const h = createSceneHarness(await load(), { init });
      try {
        h.create();
        const all = (g.document as KDoc).body.all();
        const mission = all.find((n) => n.attrs['data-mission'] !== undefined);
        expect(mission?.textContent).toBe(`Mission: ${spec.mission}`);
        expect(mission?.attrs['aria-live']).toBeUndefined();
        for (let n = mission?.parent; n; n = n.parent) {
          expect(n.attrs['aria-live']).toBeUndefined();
        }
        expect(all.filter((n) => n.attrs['aria-live'] === 'polite')).toHaveLength(1);
      } finally {
        h.restore();
      }
    });
  }
});
