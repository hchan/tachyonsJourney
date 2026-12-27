import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ built: 0 }));
const mountForScene = vi.hoisted(() => vi.fn());

vi.mock('../../../three/ThreeHost', () => ({
  getThreeHost: async () => ({ three: {}, mountForScene, unmount: vi.fn() }),
}));
vi.mock('../../../three/stages/StringStage', () => ({
  StringStage: class {
    dispose = vi.fn();
    constructor() {
      state.built++;
    }
  },
}));

const { mountStringStage } = await import('./stringStage');

const request = () => ({
  game: {} as never,
  events: {} as never,
  reducedMotion: false,
  isCurrent: () => true,
});

const loseContext = vi.fn();
const context = () => ({
  getExtension: (name: string) => (name === 'WEBGL_lose_context' ? { loseContext } : null),
});

function installDocument(getContext: () => unknown): void {
  vi.stubGlobal('document', { createElement: () => ({ getContext }) });
}

beforeEach(() => {
  state.built = 0;
  mountForScene.mockReset();
  loseContext.mockReset();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('mountStringStage: asking about WebGL2', () => {
  it('releases the context it made to ask, and asks only once after a yes', async () => {
    const getContext = vi.fn(context);
    installDocument(getContext);
    expect(await mountStringStage(request())).toBeDefined();
    expect(await mountStringStage(request())).toBeDefined();
    expect(getContext).toHaveBeenCalledOnce();
    expect(loseContext).toHaveBeenCalledOnce();
    expect(mountForScene).toHaveBeenCalledTimes(2);
  });

  it('plays in 2D without WebGL2, and asks again next time', async () => {
    const getContext = vi.fn<() => unknown>(context).mockReturnValueOnce(null);
    installDocument(getContext);
    expect(await mountStringStage(request())).toBeUndefined();
    expect(state.built).toBe(0);
    expect(await mountStringStage(request())).toBeDefined();
    expect(getContext).toHaveBeenCalledTimes(2);
  });

  it('plays in 2D when asking throws', async () => {
    installDocument(() => {
      throw new Error('no canvas');
    });
    expect(await mountStringStage(request())).toBeUndefined();
    expect(state.built).toBe(0);
    expect(mountForScene).not.toHaveBeenCalled();
  });
});
