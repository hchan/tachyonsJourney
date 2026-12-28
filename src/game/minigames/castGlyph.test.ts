import { describe, expect, it } from 'vitest';
import type Phaser from 'phaser';
import { CAST_IDS, CAST_LOOKS } from '../../three/cast/castLooks';
import { BOWTIE_NAVY } from '../../three/cast/castMaterial';
import { CAST_GLYPHS, drawCastGlyph, type CastLook } from './castGlyph';

interface Shape {
  m: string;
  a: unknown[];
  fill: number;
  alpha: number;
}
type Point = { x: number; y: number };

const X = 100;
const Y = 200;
const R = 50;
const ACORN = 0xc08a3e;
const EYE_WHITE = 0xf3f4e0;
const BLUSH = 0xff8fa3;
const VEIL = 0xf5f0ff;
const RIM = 0x8cb3ff;
const INK = 0x10163a;
const CREAM = 0xf7dbad;
const EAR_PINK = 0xf2b29e;
const NOSE = 0x2a1620;

/** Records every drawing call with the fill style in force. */
function record(look: CastLook, alpha?: number, r = R): Shape[] {
  const calls: Shape[] = [];
  let fill = -1;
  let fillAlpha = 1;
  const g: unknown = new Proxy(
    {},
    {
      get:
        (_t, m) =>
        (...a: unknown[]) => {
          if (m === 'fillStyle') [fill, fillAlpha] = [a[0] as number, (a[1] as number) ?? 1];
          calls.push({ m: String(m), a, fill, alpha: fillAlpha });
          return g;
        },
    },
  );
  drawCastGlyph(g as Phaser.GameObjects.Graphics, X, Y, r, look, alpha);
  return calls;
}

/** Every point a filled shape reaches, as [x, y] pairs. */
function reach(s: Shape): Point[] {
  const n = s.a as number[];
  if (s.m === 'fillPoints') return s.a[0] as Point[];
  if (s.m === 'fillCircle' || s.m === 'fillEllipse') {
    const [cx, cy] = n as [number, number];
    const rx = s.m === 'fillCircle' ? n[2]! : n[2]! / 2;
    const ry = s.m === 'fillCircle' ? n[2]! : n[3]! / 2;
    return [
      { x: cx - rx, y: cy },
      { x: cx + rx, y: cy },
      { x: cx, y: cy - ry },
      { x: cx, y: cy + ry },
    ];
  }
  return [];
}

const centre = (points: Point[]): Point => ({
  x: points.reduce((n, p) => n + p.x, 0) / points.length,
  y: points.reduce((n, p) => n + p.y, 0) / points.length,
});

const plain: CastLook = { body: 0x123456, eyes: 2 };

describe('drawCastGlyph', () => {
  it('draws the body first, as the only circle of the full radius', () => {
    const fills = record(plain).filter((s) => s.m === 'fillCircle');
    expect(fills[0]).toMatchObject({ a: [X, Y, R], fill: 0x123456, alpha: 1 });
    for (const s of fills.slice(1)) expect(s.a[2] as number).toBeLessThan(R);
  });

  it.each(CAST_IDS.filter((id) => id !== 'molly'))('keeps every part of %s inside the body', (id) => {
    for (const p of record(CAST_GLYPHS[id]).flatMap(reach))
      expect(Math.hypot(p.x - X, p.y - Y)).toBeLessThanOrEqual(R + 1e-6);
  });

  it('shades the side away from the upper left light with a darker body colour', () => {
    const shades = record({ body: 0x808080, eyes: 2 }).filter(
      (s) => s.m === 'fillPoints' && s.fill < 0x808080 && s.alpha < 0.5,
    );
    expect(shades.length).toBeGreaterThanOrEqual(2);
    for (const s of shades) {
      const c = centre(s.a[0] as Point[]);
      expect(c.x).toBeGreaterThan(X);
      expect(c.y).toBeGreaterThan(Y);
    }
  });

  it('adds a cool light rim along the lower right and a smile below the middle', () => {
    const shapes = record(plain).filter((s) => s.m === 'fillPoints');
    const rim = centre(shapes.find((s) => s.fill === RIM)!.a[0] as Point[]);
    expect(rim.x).toBeGreaterThan(X);
    expect(rim.y).toBeGreaterThan(Y);
    for (const p of shapes.find((s) => s.fill === INK)!.a[0] as Point[])
      expect(p.y).toBeGreaterThan(Y);
  });

  it.each(CAST_IDS)('draws %s without lines, leaving a caller\'s outline style alone', (id) => {
    const calls = record(CAST_GLYPHS[id]);
    expect(calls.map((s) => s.m).filter((m) => /line|stroke/i.test(m))).toEqual([]);
  });

  it('gives Tachyon one eye and the others two, each with a glint', () => {
    const count = (look: CastLook, colour: number): number =>
      record(look).filter((s) => /^fill(Circle|Ellipse)$/.test(s.m) && s.fill === colour).length;
    expect(count(CAST_GLYPHS.tachyon, EYE_WHITE)).toBe(1);
    expect(count(CAST_GLYPHS.tera, EYE_WHITE)).toBe(2);
    const glints = (look: CastLook): number =>
      record(look).filter((s) => s.m === 'fillCircle' && s.fill === 0xffffff && s.alpha === 1)
        .length;
    expect(glints(CAST_GLYPHS.tachyon)).toBe(1);
    expect(glints(CAST_GLYPHS.tera)).toBe(2);
  });

  it('blushes only when the look says so', () => {
    const blushes = (look: CastLook): boolean => record(look).some((s) => s.fill === BLUSH);
    expect(blushes(CAST_GLYPHS.tera)).toBe(true);
    expect(blushes(CAST_GLYPHS.garry)).toBe(false);
  });

  it('ties a dark blue bow tie low on Harry only', () => {
    const tie = (look: CastLook): Shape[] =>
      record(look).filter((s) => s.m === 'fillPoints' && s.fill === BOWTIE_NAVY);
    expect(tie(CAST_GLYPHS.harry)).toHaveLength(2);
    for (const s of tie(CAST_GLYPHS.harry))
      expect(centre(s.a[0] as Point[]).y).toBeGreaterThan(Y + R / 2);
    expect(tie(CAST_GLYPHS.helen)).toHaveLength(0);
  });

  it.each([13, 29, 50])('edges the bow tie with white, in step with a radius of %i', (r) => {
    const calls = record(CAST_GLYPHS.harry, 1, r);
    const navy = calls.findIndex((s) => s.fill === BOWTIE_NAVY && s.m === 'fillPoints');
    const box = (s: Shape): number[] => {
      const xs = reach(s).map((p) => p.x);
      const ys = reach(s).map((p) => p.y);
      return [Math.min(...xs), -Math.max(...xs), Math.min(...ys), -Math.max(...ys)];
    };
    const tie = (colour: number, m: string): Shape[] =>
      calls.filter((s) => s.m === m && s.fill === colour && centre(reach(s)).y > Y + r / 2);
    // Two wings and a knot.
    for (const [m, count] of [['fillPoints', 2], ['fillCircle', 1]] as const) {
      const dark = tie(BOWTIE_NAVY, m);
      const white = tie(0xffffff, m);
      expect(dark).toHaveLength(count);
      expect(white).toHaveLength(count);
      white.forEach((w, i) => {
        // Under the tie, and past it on the left, right, top and bottom.
        expect(calls.indexOf(w)).toBeLessThan(navy);
        const out = box(w);
        const inner = box(dark[i]!);
        out.forEach((side, k) => expect(inner[k]! - side).toBeCloseTo(r * 0.05));
      });
    }
  });

  it('puts a veil over the top of Helen only, clear of her eyes', () => {
    const veil = (look: CastLook): Shape[] =>
      record(look).filter((s) => s.m === 'fillPoints' && s.fill === VEIL);
    const [hers] = veil(CAST_GLYPHS.helen);
    const eyeTop = Math.min(
      ...record(CAST_GLYPHS.helen)
        .filter((s) => s.fill === EYE_WHITE)
        .flatMap(reach)
        .map((p) => p.y),
    );
    for (const p of hers!.a[0] as Point[]) expect(p.y).toBeLessThan(eyeTop);
    expect(veil(CAST_GLYPHS.harry)).toHaveLength(0);
  });

  it('gives Molly an acorn and Garry none', () => {
    const acorn = (look: CastLook): boolean => record(look).some((s) => s.fill === ACORN);
    expect(acorn(CAST_GLYPHS.molly)).toBe(true);
    expect(acorn(CAST_GLYPHS.garry)).toBe(false);
  });

  it('gives Molly two round ears with pink insides, up at the top corners', () => {
    const inner = record(CAST_GLYPHS.molly).filter(
      (s) => s.m === 'fillCircle' && s.fill === EAR_PINK,
    );
    expect(inner).toHaveLength(2);
    const xs = inner.map((s) => s.a[0] as number).sort((a, b) => a - b);
    expect(xs[0]).toBeLessThan(X - R / 2);
    expect(xs[1]).toBeGreaterThan(X + R / 2);
    for (const s of inner) expect(s.a[1] as number).toBeLessThan(Y - R / 2);
    // The ears stick out of the body, so the silhouette is not a plain ball.
    const far = record(CAST_GLYPHS.molly)
      .filter((s) => s.m === 'fillCircle' && (s.a[1] as number) < Y)
      .map((s) => Math.hypot((s.a[0] as number) - X, (s.a[1] as number) - Y) + (s.a[2] as number));
    expect(Math.max(...far)).toBeGreaterThan(R * 1.25);
  });

  it('keeps all of Molly inside the square the games keep for her picture', () => {
    // String game: a box of r + 2 px for r = 19. Platform game: 4 px past r = 12.
    for (const p of record(CAST_GLYPHS.molly).flatMap(reach)) {
      expect(Math.abs(p.x - X)).toBeLessThanOrEqual(R * 1.1);
      expect(Math.abs(p.y - Y)).toBeLessThanOrEqual(R * 1.1);
    }
  });

  it('gives Molly a muzzle and a nose below her eyes, and a pale tummy under them', () => {
    const calls = record(CAST_GLYPHS.molly);
    const ellipses = (colour: number): number[] =>
      calls.filter((s) => s.m === 'fillEllipse' && s.fill === colour).map((s) => s.a[1] as number);
    const [tummy, muzzle] = ellipses(CREAM).sort((a, b) => b - a);
    const [nose] = ellipses(NOSE);
    const [eye] = ellipses(EYE_WHITE);
    expect(muzzle).toBeGreaterThan(eye!);
    expect(nose).toBeGreaterThan(eye!);
    expect(nose).toBeLessThan(muzzle!);
    expect(tummy).toBeGreaterThan(muzzle!);
  });

  it.each(CAST_IDS.filter((id) => id !== 'molly'))('gives %s no animal parts', (id) => {
    expect(CAST_GLYPHS[id].animal).toBeUndefined();
    const colours = record(CAST_GLYPHS[id]).map((s) => s.fill);
    for (const colour of [CREAM, EAR_PINK, NOSE]) expect(colours).not.toContain(colour);
  });

  it('fades every part of Molly too', () => {
    const alphas = (calls: Shape[]): number[] =>
      calls.filter((s) => s.m === 'fillStyle').map((s) => (s.a[1] as number) ?? 1);
    const full = alphas(record(CAST_GLYPHS.molly));
    alphas(record(CAST_GLYPHS.molly, 0.5)).forEach((a, i) => expect(a).toBeCloseTo(full[i]! / 2));
  });

  it('fades every part by the alpha given', () => {
    const alphas = (calls: Shape[]): number[] =>
      calls
        .filter((s) => s.m === 'fillStyle')
        .map((s) => (s.a[1] as number) ?? 1);
    const full = alphas(record(CAST_GLYPHS.tera));
    const half = alphas(record(CAST_GLYPHS.tera, 0.5));
    expect(half).toHaveLength(full.length);
    half.forEach((a, i) => expect(a).toBeCloseTo(full[i]! / 2));
  });
});

describe('CAST_GLYPHS', () => {
  it('has a look for every 3D cast member, in the same colours and features', () => {
    expect(Object.keys(CAST_GLYPHS).sort()).toEqual([...CAST_IDS].sort());
    for (const id of CAST_IDS) {
      const { body, eyes, blush, accessory } = CAST_LOOKS[id];
      expect(CAST_GLYPHS[id]).toMatchObject({ body, eyes, blush });
      expect(CAST_GLYPHS[id].accessory).toBe(accessory);
    }
    expect(CAST_GLYPHS.molly.acorn).toBe(true);
    expect(CAST_GLYPHS.molly.animal).toBe(CAST_LOOKS.molly.animal);
  });
});
