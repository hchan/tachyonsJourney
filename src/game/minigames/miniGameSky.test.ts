import { describe, expect, it } from 'vitest';
import type { MiniGameFamily } from '../../story/types';
import { mountMiniGameSky } from './miniGameSky';

interface FakeEl {
  tag: string;
  textContent: string;
  style: { cssText: string };
  attrs: Record<string, string>;
  setAttribute(k: string, v: string): void;
}

/** A page with one earlier body child, so "first" means something. */
function page() {
  const mk = (tag: string): FakeEl => {
    const el: FakeEl = {
      tag,
      textContent: '',
      style: { cssText: '' },
      attrs: {},
      setAttribute: (k, v) => void (el.attrs[k] = v),
    };
    return el;
  };
  const body: FakeEl[] = [mk('three-layer')];
  const head: FakeEl[] = [];
  const doc = {
    createElement: mk,
    body: { prepend: (n: FakeEl) => void body.unshift(n) },
    head: { append: (n: FakeEl) => void head.push(n) },
  };
  return { doc: doc as unknown as Document, body, head };
}

function mount(family: MiniGameFamily = 'tap-sync') {
  const p = page();
  const nodes = mountMiniGameSky(p.doc, family) as unknown as FakeEl[];
  const sky = p.body[0]!;
  return { ...p, nodes, sky, css: sky.style.cssText };
}

function starSvg(css: string): string {
  const url = /url\("data:image\/svg\+xml,([^"]+)"\)/.exec(css)?.[1];
  expect(url).toBeDefined();
  return decodeURIComponent(url!);
}

function circles(svg: string) {
  return [...svg.matchAll(/<circle ([^>]*)\/>/g)].map((m) => {
    const a = Object.fromEntries([...m[1]!.matchAll(/([\w-]+)='([^']*)'/g)].map((x) => [x[1], x[2]]));
    return {
      x: Number(a['cx']),
      y: Number(a['cy']),
      r: Number(a['r']),
      fill: a['fill']!,
      opacity: Number(a['fill-opacity']),
    };
  });
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

describe('mountMiniGameSky', () => {
  it('puts one hidden-from-readers sky first in the page, behind everything, taking no input', () => {
    const { body, head, nodes, sky, css } = mount();
    expect(body).toHaveLength(2);
    expect(sky.attrs['data-mini-sky']).toBe('');
    expect(sky.attrs['aria-hidden']).toBe('true');
    expect(sky.textContent).toBe('');
    expect(css).toMatch(/(^|;)position:fixed;/);
    expect(css).toMatch(/(^|;)inset:0;/);
    // #three-layer is also z 0 and comes after it; #game is z 1.
    expect(css).toMatch(/(^|;)z-index:0;/);
    expect(css).toMatch(/(^|;)pointer-events:none;/);
    // Both nodes come back, so the caller can remove them.
    expect(nodes).toEqual([sky, head[0]]);
  });

  it.each(['platformer', 'follow-string'] as const)('adds nothing for %s', (family) => {
    const { body, head, nodes } = mount(family);
    expect(nodes).toEqual([]);
    expect(body).toHaveLength(1);
    expect(head).toEqual([]);
  });

  it.each([
    'dodge',
    'tap-sync',
    'zone-hold',
    'colour-pick',
    'timing-ring',
    'ratio-mixer',
    'spin-pair',
    'merge-chain',
    'line-match',
    'layer-sort',
    'redshift-sort',
    'force-push',
  ] as const)('gives %s the sky', (family) => {
    expect(mount(family).nodes).toHaveLength(2);
  });

  it('does nothing on a page it cannot mount into (unit-test stubs)', () => {
    expect(mountMiniGameSky({} as Document, 'tap-sync')).toEqual([]);
  });

  it('draws the same still stars every time', () => {
    const { css } = mount();
    expect(mount().css).toBe(css);
    expect(starSvg(css)).not.toMatch(/<animate|<set|<style|<script/);
    expect(css).not.toMatch(/animation|transition/);
  });

  it('keeps the stars few, small, dim, varied and clear of the tile edges', () => {
    const svg = starSvg(mount().css);
    const [w, h] = [/ width='(\d+)'/, / height='(\d+)'/].map((re) => Number(re.exec(svg)?.[1]));
    const all = circles(svg);
    // Halos are the faint wide discs round the few brighter stars.
    const stars = all.filter((c) => c.opacity > 0.1);
    const halos = all.filter((c) => c.opacity <= 0.1);
    const per1280x720 = stars.length / ((w! * h!) / (1280 * 720));
    expect(per1280x720).toBeGreaterThan(60);
    expect(per1280x720).toBeLessThan(160);
    for (const s of stars) {
      expect(s.r).toBeLessThanOrEqual(1.8);
      expect(s.opacity).toBeLessThanOrEqual(0.65);
    }
    for (const s of halos) expect(s.r).toBeLessThanOrEqual(6);
    for (const s of all) {
      expect(s.x - s.r).toBeGreaterThanOrEqual(0);
      expect(s.y - s.r).toBeGreaterThanOrEqual(0);
      expect(s.x + s.r).toBeLessThanOrEqual(w!);
      expect(s.y + s.r).toBeLessThanOrEqual(h!);
    }
    expect(new Set(stars.map((s) => s.fill)).size).toBeGreaterThanOrEqual(3);
    expect(new Set(stars.map((s) => s.r)).size).toBeGreaterThanOrEqual(5);
    expect(new Set(stars.map((s) => s.opacity)).size).toBeGreaterThanOrEqual(5);
  });

  it('starts the gradient at deep navy and stays dark enough for white text', () => {
    const { css } = mount();
    const gradient = /linear-gradient\(180deg,([^)]+)\)/.exec(css)?.[1] ?? '';
    const stops = gradient.match(/#[0-9a-f]{6}/gi) ?? [];
    expect(stops[0]?.toLowerCase()).toBe('#0b0e2a');
    expect(stops.length).toBeGreaterThanOrEqual(2);
    for (const stop of stops) expect(1.05 / (luminance(stop) + 0.05)).toBeGreaterThanOrEqual(12);
  });

  it('turns plain black in high contrast, also when switched on mid-game', () => {
    const { head } = mount();
    // A style rule, not an inline value, so the page attribute is followed live.
    expect(head[0]?.tag).toBe('style');
    expect(head[0]?.textContent).toBe(
      'html[data-high-contrast="true"] [data-mini-sky]{background:#000000 !important}',
    );
  });
});
