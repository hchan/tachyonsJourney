import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } },
}));

const boxes: { opts: { onDone: () => void; reducedMotion: boolean }; shown: unknown; destroy: ReturnType<typeof vi.fn> }[] = [];
vi.mock('../ui/DialogueBox', () => ({
  DialogueBox: class {
    shown: unknown;
    destroy = vi.fn();
    constructor(
      _p: unknown,
      public opts: { onDone: () => void; reducedMotion: boolean },
    ) {
      boxes.push(this);
    }
    show(lines: unknown): void {
      this.shown = lines;
    }
  },
}));

const { StoryScene, STORY_DONE } = await import('./StoryScene');

describe('StoryScene', () => {
  it('shows the beat, emits done once, and destroys the box on shutdown', () => {
    const emitted: string[] = [];
    let shutdown: (() => void) | undefined;
    const scene = new StoryScene() as unknown as Record<string, unknown> & { create(d: unknown): void };
    scene['game'] = { canvas: { parentElement: {} } };
    scene['cameras'] = { main: { setBackgroundColor: vi.fn() } };
    scene['registry'] = { get: (k: string) => (k === 'reducedMotion' ? true : undefined) };
    scene['events'] = {
      emit: (e: string) => emitted.push(e),
      once: (_e: string, f: () => void, c: unknown) => (shutdown = f.bind(c)),
    };
    const lines = [{ id: 'a', speaker: 'Tachyon', text: 'Hi' }];
    scene.create({ beat: { id: 'b', lines } });
    const box = boxes[0]!;
    expect(box.shown).toBe(lines);
    expect(box.opts.reducedMotion).toBe(true);
    box.opts.onDone();
    box.opts.onDone();
    expect(emitted).toEqual([STORY_DONE]);
    shutdown?.();
    expect(box.destroy).toHaveBeenCalledOnce();
  });
});
