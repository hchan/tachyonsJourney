import { describe, expect, it, vi } from 'vitest';
import type { Chapter, StepRef } from '../../story/types';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } },
}));

const uiRoot = { el: {} as unknown };
vi.mock('../ui/uiRoot', () => ({ uiRootFor: () => ({ el: uiRoot.el }) }));

interface FakeBox {
  parent: unknown;
  opts: { onDone: () => void; reducedMotion: boolean };
  shown: unknown;
  destroy: ReturnType<typeof vi.fn>;
}
const boxes: FakeBox[] = [];
vi.mock('../ui/DialogueBox', () => ({
  DialogueBox: class {
    shown: unknown;
    destroy = vi.fn();
    constructor(
      public parent: unknown,
      public opts: { onDone: () => void; reducedMotion: boolean },
    ) {
      boxes.push(this);
    }
    show(lines: unknown): void {
      this.shown = lines;
    }
  },
}));

const { StoryScene } = await import('./StoryScene');
const { linesForStep, starField } = await import('./storyBeat');

const lines = [{ id: 'a', speaker: 'Tachyon', text: 'Hi' }];
const chapter = { beats: [{ id: 'b', lines }] } as unknown as Chapter;

describe('linesForStep', () => {
  it('finds the beat, and returns nothing for a missing beat or a non-story step', () => {
    expect(linesForStep(chapter, { kind: 'story', beatId: 'b' })).toBe(lines);
    expect(linesForStep(chapter, { kind: 'story', beatId: 'nope' })).toEqual([]);
    expect(linesForStep(chapter, { kind: 'facts', factIds: [] })).toEqual([]);
  });
});

describe('starField', () => {
  it('is deterministic and in range', () => {
    expect(starField(10, 3)).toEqual(starField(10, 3));
    for (const s of starField(50)) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThan(1);
    }
    expect(starField(-1)).toEqual([]);
  });
});

function makeScene() {
  const scene = new StoryScene() as unknown as Record<string, unknown> & { create(d: unknown): void };
  const circle = { destroy: vi.fn() };
  const killAll = vi.fn();
  const tweenAdd = vi.fn();
  let shutdown: (() => void) | undefined;
  scene['game'] = { canvas: { parentElement: {} } };
  scene['cameras'] = { main: { setBackgroundColor: vi.fn() } };
  scene['scale'] = { width: 800, height: 600 };
  scene['add'] = { circle: () => circle };
  scene['tweens'] = { add: tweenAdd, killAll };
  scene['registry'] = { get: (k: string) => (k === 'reducedMotion' ? true : undefined) };
  scene['events'] = { once: (_e: string, f: () => void, c: unknown) => (shutdown = f.bind(c)) };
  return { scene, circle, killAll, tweenAdd, shutdown: () => shutdown?.() };
}

describe('StoryScene', () => {
  it('shows the beat, calls onDone once, tears down, and survives restarts', () => {
    const s = makeScene();
    const onDone = vi.fn();
    const step: StepRef = { kind: 'story', beatId: 'b' };
    for (let i = 0; i < 3; i++) {
      const box0 = boxes.length;
      s.scene.create({ chapter, step, stepIndex: 0, onDone });
      const box = boxes[box0]!;
      expect(box.parent).toBe(uiRoot.el);
      expect(box.shown).toBe(lines);
      expect(box.opts.reducedMotion).toBe(true);
      box.opts.onDone();
      box.opts.onDone();
      expect(onDone).toHaveBeenCalledTimes(i + 1);
      s.shutdown();
      expect(box.destroy).toHaveBeenCalledOnce();
    }
    expect(s.tweenAdd).not.toHaveBeenCalled();
    expect(s.killAll).toHaveBeenCalledTimes(3);
  });

  it('a missing beat finishes at once via an empty run', () => {
    const s = makeScene();
    const onDone = vi.fn();
    s.scene.create({ chapter, step: { kind: 'story', beatId: 'zzz' }, stepIndex: 0, onDone });
    expect(boxes.at(-1)!.shown).toEqual([]);
  });
});
