import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({ default: { Scene: class {} } }));

const { END_FADE_MS, END_FADE_REDUCED_MS, endFadeMs } = await import('./BigBangScene');

describe('BigBangScene end fade', () => {
  it('fades for at least 300 ms, longer when motion is allowed', () => {
    expect(endFadeMs(true)).toBe(END_FADE_REDUCED_MS);
    expect(END_FADE_REDUCED_MS).toBeGreaterThanOrEqual(300);
    expect(END_FADE_MS).toBeGreaterThanOrEqual(600);
    expect(END_FADE_MS).toBeLessThanOrEqual(900);
    expect(endFadeMs(false)).toBe(END_FADE_MS);
  });

  it('finish fades the camera, reports done after it, and cleans up', () => {
    const src = readFileSync(new URL('./BigBangScene.ts', import.meta.url), 'utf8');
    expect(src).toMatch(/cam\.fadeOut\(endFadeMs\(this\.reduced\)/);
    expect(src).toMatch(/FADE_OUT_COMPLETE, this\.complete/);
    expect(src).toMatch(/off\(Phaser\.Cameras\.Scene2D\.Events\.FADE_OUT_COMPLETE/);
    expect(src).not.toMatch(/setZoom/);
  });
});
