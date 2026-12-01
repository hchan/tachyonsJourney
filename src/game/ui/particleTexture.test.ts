import { describe, expect, it, vi } from 'vitest';
import type { ParticleHost } from './particleTexture';
import { PARTICLE_KEY, ensureParticleTexture } from './particleTexture';

function host(exists: boolean) {
  const g = { fillStyle: vi.fn(), fillCircle: vi.fn(), generateTexture: vi.fn(), destroy: vi.fn() };
  const graphics = vi.fn(() => g);
  return {
    g,
    graphics,
    scene: { textures: { exists: () => exists }, make: { graphics } } as unknown as ParticleHost,
  };
}

describe('ensureParticleTexture', () => {
  it('draws and registers the texture once, then frees the graphics', () => {
    const h = host(false);
    expect(ensureParticleTexture(h.scene)).toBe(PARTICLE_KEY);
    expect(h.g.generateTexture).toHaveBeenCalledWith(PARTICLE_KEY, 32, 32);
    expect(h.g.destroy).toHaveBeenCalledTimes(1);
  });

  it('reuses an existing texture without recreating it', () => {
    const h = host(true);
    expect(ensureParticleTexture(h.scene)).toBe(PARTICLE_KEY);
    expect(h.graphics).not.toHaveBeenCalled();
  });
});
