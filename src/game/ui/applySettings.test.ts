import { describe, expect, it } from 'vitest';
import { applySettings, readOsReducedMotion, watchOsReducedMotion } from './applySettings';
import { plainDisplayFontStack } from './fonts';
import type { Settings } from '../../story/types';

const base: Settings = { reducedMotion: false, textSize: 'normal', soundOn: true, musicOn: true, effectsOn: true, volume: 0.8, highContrast: false, plainFont: false };

function fakeRoot() {
  const attrs = new Map<string, string>();
  const props = new Map<string, string>();
  return {
    style: {
      fontSize: '',
      setProperty: (k: string, v: string) => void props.set(k, v),
      removeProperty: (k: string) => void props.delete(k),
    },
    props,
    setAttribute: (k: string, v: string) => void attrs.set(k, v),
    attrs,
  };
}

describe('applySettings', () => {
  it('sets --tj-display-font with plainFont on and removes it when off', () => {
    const r = fakeRoot();
    applySettings(r as unknown as HTMLElement, { ...base, plainFont: true }, false);
    expect(r.props.get('--tj-display-font')).toBe(plainDisplayFontStack());
    applySettings(r as unknown as HTMLElement, base, false);
    expect(r.props.has('--tj-display-font')).toBe(false);
  });
  it('huge gives 150%', () => {
    const r = fakeRoot();
    applySettings(r as unknown as HTMLElement, { ...base, textSize: 'huge' }, false);
    expect(r.style.fontSize).toBe('150%');
    expect(r.attrs.get('data-text-size')).toBe('huge');
  });
  it('max gives 200%', () => {
    const r = fakeRoot();
    applySettings(r as unknown as HTMLElement, { ...base, textSize: 'max' }, false);
    expect(r.style.fontSize).toBe('200%');
    expect(r.attrs.get('data-text-size')).toBe('max');
  });
  it('sets high contrast', () => {
    const r = fakeRoot();
    applySettings(r as unknown as HTMLElement, { ...base, highContrast: true }, false);
    expect(r.attrs.get('data-high-contrast')).toBe('true');
    applySettings(r as unknown as HTMLElement, base, false);
    expect(r.attrs.get('data-high-contrast')).toBe('false');
  });
  it('sets plain font', () => {
    const r = fakeRoot();
    applySettings(r as unknown as HTMLElement, { ...base, plainFont: true }, false);
    expect(r.attrs.get('data-plain-font')).toBe('true');
    applySettings(r as unknown as HTMLElement, base, false);
    expect(r.attrs.get('data-plain-font')).toBe('false');
  });
  it('OS reduced wins over a false setting', () => {
    const r = fakeRoot();
    applySettings(r as unknown as HTMLElement, base, true);
    expect(r.attrs.get('data-reduced-motion')).toBe('true');
    applySettings(r as unknown as HTMLElement, base, false);
    expect(r.attrs.get('data-reduced-motion')).toBe('false');
  });
});

describe('OS reduced motion', () => {
  it('is false without matchMedia', () => {
    expect(readOsReducedMotion({} as Window)).toBe(false);
  });
  it('is false when matchMedia throws', () => {
    const w = { matchMedia: () => { throw new Error('x'); } } as unknown as Window;
    expect(readOsReducedMotion(w)).toBe(false);
  });
  it('reads matches', () => {
    const w = { matchMedia: () => ({ matches: true }) } as unknown as Window;
    expect(readOsReducedMotion(w)).toBe(true);
  });
  it('watcher forwards changes and the remover removes the listener', () => {
    const listeners = new Set<(e: { matches: boolean }) => void>();
    const mql = {
      addEventListener: (_: string, l: (e: { matches: boolean }) => void) => listeners.add(l),
      removeEventListener: (_: string, l: (e: { matches: boolean }) => void) => listeners.delete(l),
    };
    const w = { matchMedia: () => mql } as unknown as Window;
    const seen: boolean[] = [];
    const off = watchOsReducedMotion(w, (v) => seen.push(v));
    expect(listeners.size).toBe(1);
    listeners.forEach((l) => l({ matches: true }));
    expect(seen).toEqual([true]);
    off();
    expect(listeners.size).toBe(0);
  });
  it('watcher without matchMedia returns a no-op remover', () => {
    expect(() => watchOsReducedMotion({} as Window, () => {})()).not.toThrow();
  });
  it('watcher falls back to addListener/removeListener', () => {
    const listeners = new Set<(e: { matches: boolean }) => void>();
    const mql = {
      addListener: (l: (e: { matches: boolean }) => void) => listeners.add(l),
      removeListener: (l: (e: { matches: boolean }) => void) => listeners.delete(l),
    };
    const w = { matchMedia: () => mql } as unknown as Window;
    const seen: boolean[] = [];
    let off: () => void = () => {};
    expect(() => {
      off = watchOsReducedMotion(w, (v) => seen.push(v));
    }).not.toThrow();
    listeners.forEach((l) => l({ matches: true }));
    expect(seen).toEqual([true]);
    off();
    expect(listeners.size).toBe(0);
  });
  it('watcher with a bare matchMedia result returns a no-op remover', () => {
    const w = { matchMedia: () => ({}) } as unknown as Window;
    expect(() => watchOsReducedMotion(w, () => {})()).not.toThrow();
  });
});
