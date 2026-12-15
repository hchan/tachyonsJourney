import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Scene: class {},
    Scenes: { Events: { SHUTDOWN: 'shutdown' } },
    Cameras: { Scene2D: { Events: { FADE_OUT_COMPLETE: 'camerafadeoutcomplete' } } },
  },
}));
vi.mock('../../ui/uiRoot', () => ({ uiRootFor: () => ({ el: undefined }) }));

const { advanceElapsed } = await import('./BigBangScene');

describe('advanceElapsed', () => {
  it('adds a normal delta', () => {
    expect(advanceElapsed(100, 16)).toBe(116);
  });
  it('skips NaN and infinite deltas, then keeps advancing', () => {
    let t = 100;
    t = advanceElapsed(t, NaN);
    expect(t).toBe(100);
    t = advanceElapsed(t, Infinity);
    expect(t).toBe(100);
    t = advanceElapsed(t, 16);
    expect(t).toBe(116);
  });
});
