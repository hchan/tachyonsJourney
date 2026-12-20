import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { osPrefersReducedMotion, readReducedMotion } from './reducedMotionRead';

function stubMedia(matches: boolean): void {
  vi.stubGlobal('window', { matchMedia: () => ({ matches }) });
}

describe('reducedMotionRead', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('prefers a boolean registry value over the OS', () => {
    stubMedia(true);
    expect(readReducedMotion({ get: () => false })).toBe(false);
    stubMedia(false);
    expect(readReducedMotion({ get: () => true })).toBe(true);
  });

  it('falls back to the OS when the registry has no boolean', () => {
    stubMedia(true);
    expect(readReducedMotion({ get: () => undefined })).toBe(true);
    stubMedia(false);
    expect(readReducedMotion({ get: () => undefined })).toBe(false);
  });

  it('falls back to the OS when the registry get returns null', () => {
    stubMedia(true);
    expect(readReducedMotion({ get: () => null })).toBe(true);
    stubMedia(false);
    expect(readReducedMotion({ get: () => null })).toBe(false);
  });

  it('is false when matchMedia is missing', () => {
    vi.stubGlobal('window', {});
    expect(osPrefersReducedMotion()).toBe(false);
  });
});

describe('scenes use the shared reduced-motion reader', () => {
  it('no scene file calls matchMedia for prefers-reduced-motion itself', () => {
    const dir = new URL('./scenes/', import.meta.url);
    const offenders = readdirSync(dir)
      .filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))
      .filter((f) =>
        readFileSync(new URL(f, dir), 'utf8').includes("matchMedia('(prefers-reduced-motion"),
      );
    expect(offenders).toEqual([]);
  });
});
