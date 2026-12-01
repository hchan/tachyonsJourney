import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeDocument, FakeEmitter } from '../minigames/testing/sceneHarness';
import type { ChapterArt } from '../../story/types';

interface BuiltStage {
  readonly art: ChapterArt | undefined;
  readonly options: { reducedMotion?: boolean } | undefined;
  disposed: number;
  dispose(): void;
}

const state = vi.hoisted(() => ({
  built: [] as unknown[],
  host: undefined as unknown,
  hostError: undefined as unknown,
}));

vi.mock('../../three/ThreeHost', () => ({
  getThreeHost: async () => {
    if (state.hostError) throw state.hostError;
    return state.host;
  },
}));

vi.mock('../../three/stages/ChapterStage', () => ({
  ChapterStage: class {
    disposed = 0;
    constructor(
      readonly three: unknown,
      readonly art: unknown,
      readonly options: unknown,
    ) {
      state.built.push(this);
    }
    dispose(): void {
      this.disposed++;
    }
  },
}));

const { mountStoryStage } = await import('./storyStage');

const art: ChapterArt = {
  backdrop: 'nebula',
  props: [{ id: 'rock', slot: 'left' }],
  cast: ['tachyon'],
};
const otherArt: ChapterArt = { backdrop: 'ocean', props: [], cast: [] };
const built = (): BuiltStage[] => state.built as BuiltStage[];

/** A host that mirrors ThreeHost: mountForScene disposes the stage on the scene's shutdown. */
function makeHost() {
  const host = {
    three: { tag: 'three' },
    mountForScene: vi.fn((events: FakeEmitter, stage: BuiltStage) => {
      events.once('shutdown', () => stage.dispose());
    }),
    unmount: vi.fn((stage: BuiltStage) => stage.dispose()),
  };
  return host;
}

function request(events: FakeEmitter, over: Record<string, unknown> = {}) {
  return {
    game: {} as never,
    events: events as never,
    art: undefined as ChapterArt | undefined,
    reducedMotion: false,
    isCurrent: () => true,
    ...over,
  };
}

function installDocument(getContext: () => unknown): void {
  const doc = new FakeDocument();
  doc.createElement = ((tag: string) => {
    const node = FakeDocument.prototype.createElement.call(doc, tag);
    Object.assign(node, { getContext });
    return node;
  }) as never;
  vi.stubGlobal('document', doc);
}

beforeEach(() => {
  state.built.length = 0;
  state.host = makeHost();
  state.hostError = undefined;
  installDocument(() => ({}));
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('mountStoryStage', () => {
  it('builds a chapter stage from the chapter art and mounts it for the scene', async () => {
    const events = new FakeEmitter();
    const stage = await mountStoryStage(request(events, { art, reducedMotion: true }));
    expect(built()).toHaveLength(1);
    expect(stage).toBe(built()[0]);
    expect(built()[0]!.art).toBe(art);
    expect(built()[0]!.options).toEqual({ reducedMotion: true });
    const host = state.host as ReturnType<typeof makeHost>;
    expect(host.mountForScene).toHaveBeenCalledWith(events, stage);
  });

  it('picks the stage for each chapter art, not a shared one', async () => {
    const a = await mountStoryStage(request(new FakeEmitter(), { art }));
    const b = await mountStoryStage(request(new FakeEmitter(), { art: otherArt }));
    expect(a).not.toBe(b);
    expect(built().map((s) => s.art)).toEqual([art, otherArt]);
  });

  it('falls back to the default stage when the chapter has no art', async () => {
    const stage = await mountStoryStage(request(new FakeEmitter(), { art: undefined }));
    expect(stage).toBeDefined();
    expect(built()[0]!.art).toBeUndefined();
    expect(built()[0]!.options).toEqual({ reducedMotion: false });
  });

  it('returns undefined (star field) without WebGL2 and builds nothing', async () => {
    installDocument(() => null);
    expect(await mountStoryStage(request(new FakeEmitter(), { art }))).toBeUndefined();
    expect(built()).toHaveLength(0);
  });

  it('returns undefined when probing WebGL2 throws', async () => {
    installDocument(() => {
      throw new Error('no canvas');
    });
    expect(await mountStoryStage(request(new FakeEmitter(), { art }))).toBeUndefined();
    expect(built()).toHaveLength(0);
  });

  it('returns undefined when the host fails to load', async () => {
    state.hostError = new Error('three failed');
    expect(await mountStoryStage(request(new FakeEmitter(), { art }))).toBeUndefined();
    expect(built()).toHaveLength(0);
  });

  it('never mounts a late stage once the scene is no longer current', async () => {
    const events = new FakeEmitter();
    const stage = await mountStoryStage(request(events, { art, isCurrent: () => false }));
    expect(stage).toBeUndefined();
    expect(built()).toHaveLength(0);
    expect((state.host as ReturnType<typeof makeHost>).mountForScene).not.toHaveBeenCalled();
    expect(events.listenerCount()).toBe(0);
  });

  it('frees a stage whose mount throws and returns undefined', async () => {
    const host = state.host as ReturnType<typeof makeHost>;
    host.mountForScene.mockImplementation(() => {
      throw new Error('mount failed');
    });
    const stage = await mountStoryStage(request(new FakeEmitter(), { art }));
    expect(stage).toBeUndefined();
    expect(host.unmount).toHaveBeenCalledWith(built()[0]);
    expect(built()[0]!.disposed).toBe(1);
  });

  it('leaves no listeners behind and disposes the stage on shutdown, across restarts', async () => {
    for (let i = 0; i < 2; i++) {
      const events = new FakeEmitter();
      const stage = (await mountStoryStage(request(events, { art }))) as unknown as BuiltStage;
      expect(events.listenerCount()).toBe(1);
      expect(stage.disposed).toBe(0);
      events.emit('shutdown');
      expect(stage.disposed).toBe(1);
      expect(events.listenerCount()).toBe(0);
    }
    expect(built()).toHaveLength(2);
  });
});
