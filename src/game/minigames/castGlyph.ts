import type Phaser from 'phaser';
import { CAST_LOOKS, type CastId } from '../../three/cast/castLooks';
import { BOWTIE_NAVY } from '../../three/cast/castMaterial';

/** How a cast member looks as a drawn orb. Colours are code, not story text. */
export interface CastLook {
  readonly body: number;
  readonly eyes: 1 | 2;
  readonly blush?: boolean;
  /** Harry's bow tie, Helen's veil. */
  readonly accessory?: 'bowtie' | 'veil';
  /** Molly's round ears, muzzle, nose and tummy. */
  readonly animal?: 'mouse';
  /** Molly's acorn, held at the lower right and reaching just past the body. */
  readonly acorn?: boolean;
}

/** A ready-made look for every cast member, in the 3D cast's colours (three/cast/castLooks.ts). */
export const CAST_GLYPHS: Readonly<Record<CastId, CastLook>> = {
  ...CAST_LOOKS,
  molly: { ...CAST_LOOKS.molly, acorn: true },
};

const INK = 0x10163a;
const EYE_WHITE = 0xf3f4e0;
const PUPIL = 0x0a0a14;
const RIM = 0x8cb3ff;
const BLUSH = 0xff8fa3;
const VEIL = 0xf5f0ff;
const WHITE = 0xffffff;
const CREAM = 0xf7dbad;
const EAR_PINK = 0xf2b29e;
const NOSE = 0x2a1620;
/** Points along each edge of a shade: smooth at radius 60. */
const STEPS = 24;

type Point = { x: number; y: number };

/** Graphics only reads x and y, though its types ask for Vector2. */
const vectors = (points: Point[]): Phaser.Math.Vector2[] => points as Phaser.Math.Vector2[];

/** The body colour on the side away from the light: darker and a little cooler. */
function shade(colour: number): number {
  const red = Math.round(((colour >> 16) & 0xff) * 0.5);
  const green = Math.round(((colour >> 8) & 0xff) * 0.42);
  const blue = Math.round((colour & 0xff) * 0.55);
  return (red << 16) | (green << 8) | blue;
}

/**
 * The lower right crescent of a circle: what stays uncovered by the same circle moved `d`
 * towards the upper left. It never leaves the circle.
 */
function crescent(x: number, y: number, r: number, d: number): Point[] {
  const toward = Math.PI / 4;
  const wide = Math.acos(-d / (2 * r));
  const narrow = Math.PI - wide;
  const ox = x - d * Math.cos(toward);
  const oy = y - d * Math.sin(toward);
  const points: Point[] = [];
  for (let i = 0; i <= STEPS; i += 1) {
    const a = toward - wide + (2 * wide * i) / STEPS;
    points.push({ x: x + r * Math.cos(a), y: y + r * Math.sin(a) });
  }
  for (let i = 1; i < STEPS; i += 1) {
    const a = toward + narrow - (2 * narrow * i) / STEPS;
    points.push({ x: ox + r * Math.cos(a), y: oy + r * Math.sin(a) });
  }
  return points;
}

/**
 * A filled band along an arc (angles in radians clockwise from the right), `width(t)` wide at
 * the fraction t of the way, lying inside radius r + width / 2. The glyph draws no lines, so a
 * caller's line style (its high contrast outlines) is never touched.
 */
function arcBand(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  r: number,
  from: number,
  to: number,
  width: (t: number) => number,
): void {
  const outer: Point[] = [];
  const inner: Point[] = [];
  for (let i = 0; i <= STEPS; i += 1) {
    const t = i / STEPS;
    const a = from + (to - from) * t;
    const half = width(t) / 2;
    outer.push({ x: x + (r + half) * Math.cos(a), y: y + (r + half) * Math.sin(a) });
    inner.push({ x: x + (r - half) * Math.cos(a), y: y + (r - half) * Math.sin(a) });
  }
  g.fillPoints(vectors([...outer, ...inner.reverse()]), true);
}

/** Soft toy-like body: warm light from the upper left, a cool rim on the far side. */
function drawBody(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  r: number,
  body: number,
  alpha: number,
): void {
  g.fillStyle(body, alpha);
  g.fillCircle(x, y, r);
  // Thin layers on top of each other: the shade and the highlight fade in small steps.
  g.fillStyle(shade(body), 0.085 * alpha);
  for (const d of [0.9, 0.7, 0.52, 0.37, 0.25, 0.15]) {
    g.fillPoints(vectors(crescent(x, y, r, d * r)), true);
  }
  g.fillStyle(WHITE, 0.075 * alpha);
  [0.48, 0.4, 0.32, 0.24, 0.16].forEach((size, i) => {
    g.fillCircle(x - r * (0.29 + i * 0.02), y - r * (0.37 + i * 0.022), r * size);
  });
  // The rim tapers to nothing at both ends.
  const rim = Math.max(1.2, r * 0.1);
  g.fillStyle(RIM, 0.8 * alpha);
  arcBand(g, x, y, r - rim / 2, -Math.PI / 8, (Math.PI * 5) / 8, (t) => rim * Math.sin(Math.PI * t));
}

/** Big eyes with a glint, a smile and, if the look has them, blush cheeks. */
function drawFace(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  r: number,
  look: CastLook,
  alpha: number,
): void {
  const one = look.eyes === 1;
  const eyeY = y - r * (one ? 0.18 : 0.2);
  const glint = Math.max(0.8, r * (one ? 0.07 : 0.055));
  for (const side of one ? [0] : [-1, 1]) {
    const ex = x + side * r * 0.31;
    g.fillStyle(EYE_WHITE, alpha);
    if (one) g.fillCircle(ex, eyeY, r * 0.37);
    else g.fillEllipse(ex, eyeY, r * 0.38, r * 0.48);
    // Tachyon looks a touch ahead; a pair of eyes look a touch inwards.
    const px = ex + r * (one ? 0.05 : -side * 0.01);
    const py = eyeY + r * (one ? 0 : 0.03);
    g.fillStyle(PUPIL, alpha);
    if (one) g.fillCircle(px, py, r * 0.18);
    else g.fillEllipse(px, py, r * 0.24, r * 0.3);
    g.fillStyle(WHITE, alpha);
    g.fillCircle(px - r * (one ? 0.07 : 0.04), py - r * 0.07, glint);
  }
  if (look.blush) {
    g.fillStyle(BLUSH, 0.85 * alpha);
    g.fillEllipse(x - r * 0.6, y + r * 0.13, r * 0.28, r * 0.17);
    g.fillEllipse(x + r * 0.6, y + r * 0.13, r * 0.28, r * 0.17);
  }
  if (look.animal) {
    drawMuzzle(g, x, y, r, alpha);
    return;
  }
  const lip = Math.max(1, r * 0.085);
  const mouthY = y + r * (one ? 0.12 : 0.05);
  const mouth = r * (one ? 0.32 : 0.28);
  // A wide curve, so it still reads as a smile on the smallest orbs.
  const from = Math.PI * 0.18;
  const to = Math.PI - from;
  g.fillStyle(INK, alpha);
  arcBand(g, x, mouthY, mouth, from, to, () => lip);
  // Round ends to the smile.
  for (const a of [from, to]) {
    g.fillCircle(x + mouth * Math.cos(a), mouthY + mouth * Math.sin(a), lip / 2);
  }
}

/** An animal's pale muzzle and tummy, small dark nose and little smile. */
function drawMuzzle(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  r: number,
  alpha: number,
): void {
  g.fillStyle(CREAM, 0.75 * alpha);
  g.fillEllipse(x, y + r * 0.74, r * 0.9, r * 0.42);
  g.fillStyle(CREAM, alpha);
  // Two cheek puffs side by side, as on a mouse.
  for (const side of [-1, 1]) {
    g.fillEllipse(x + side * r * 0.14, y + r * 0.32, r * 0.48, r * 0.42);
  }
  g.fillStyle(NOSE, alpha);
  g.fillEllipse(x, y + r * 0.18, r * 0.2, r * 0.15);
  const lip = Math.max(0.8, r * 0.06);
  const mouth = r * 0.14;
  const from = Math.PI * 0.2;
  const to = Math.PI - from;
  arcBand(g, x, y + r * 0.27, mouth, from, to, () => lip);
  for (const a of [from, to]) {
    g.fillCircle(x + mouth * Math.cos(a), y + r * 0.27 + mouth * Math.sin(a), lip / 2);
  }
}

/** Two round ears with pale insides, over the top corners of the body. */
function drawEars(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  r: number,
  body: number,
  alpha: number,
): void {
  for (const side of [-1, 1]) {
    const ex = x + side * r * 0.65;
    const ey = y - r * 0.65;
    // A darker edge sets the ear apart from the body of the same fur.
    g.fillStyle(shade(body), alpha);
    g.fillCircle(ex, ey, r * 0.445);
    g.fillStyle(body, alpha);
    g.fillCircle(ex, ey, r * 0.395);
    g.fillStyle(EAR_PINK, alpha);
    g.fillCircle(ex, ey, r * 0.29);
  }
}

/** Harry's bow tie, dark blue with a white edge as in 3D: a larger white tie with the blue on it. */
function drawBowtie(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  r: number,
  alpha: number,
): void {
  const tieY = y + r * 0.66;
  // The edge is a share of the radius, and the waist is pinched deeply, so the tie still reads
  // as a bow tie and not a blob on the smallest orbs.
  for (const [colour, edge] of [[WHITE, r * 0.05], [BOWTIE_NAVY, 0]] as const) {
    const inner = r * 0.04 - edge;
    const outer = r * 0.38 + edge;
    const thin = r * 0.035 + edge;
    const wide = r * 0.18 + edge;
    g.fillStyle(colour, alpha);
    for (const side of [-1, 1]) {
      const wing = [
        { x: x + side * outer, y: tieY - wide },
        { x: x + side * inner, y: tieY - thin },
        { x: x + side * inner, y: tieY + thin },
        { x: x + side * outer, y: tieY + wide },
      ];
      g.fillPoints(vectors(wing), true);
    }
    g.fillCircle(x, tieY, r * 0.08 + edge);
  }
}

/** Helen's veil: a pale cap over the top of the orb with a scalloped hem above the eyes. */
function drawVeil(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  r: number,
  alpha: number,
): void {
  const hemY = 0.58;
  const hemX = Math.sqrt(1 - hemY * hemY);
  const from = Math.PI + Math.asin(hemY);
  const to = 2 * Math.PI - Math.asin(hemY);
  const crown: Point[] = [];
  const hem: Point[] = [];
  for (let i = 0; i <= STEPS; i += 1) {
    const a = from + ((to - from) * i) / STEPS;
    crown.push({ x: x + r * Math.cos(a), y: y + r * Math.sin(a) });
  }
  for (let i = 0; i <= STEPS; i += 1) {
    const t = i / STEPS;
    const scallop = 0.08 * Math.abs(Math.sin(4 * Math.PI * t));
    hem.push({ x: x + r * hemX * (1 - 2 * t), y: y - r * (hemY - scallop) });
  }
  g.fillStyle(VEIL, 0.8 * alpha);
  g.fillPoints(vectors([...crown, ...hem.slice(1, -1)]), true);
  // A white hem along the scallops.
  const stitch = Math.max(1, r * 0.05);
  g.fillStyle(WHITE, alpha);
  g.fillPoints(vectors([...hem, ...hem.map((p) => ({ x: p.x, y: p.y + stitch })).reverse()]), true);
}

/** Molly's acorn: nut, cap and stalk. */
function drawAcorn(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  r: number,
  alpha: number,
): void {
  const ax = x + r * 0.75;
  const ay = y + r * 0.45;
  g.fillStyle(0xc08a3e, alpha);
  g.fillCircle(ax, ay, r * 0.3);
  g.fillPoints(
    vectors([
      { x: ax - r * 0.27, y: ay + r * 0.13 },
      { x: ax, y: ay + r * 0.44 },
      { x: ax + r * 0.27, y: ay + r * 0.13 },
    ]),
    true,
  );
  g.fillStyle(0x5a3a1a, alpha);
  g.fillEllipse(ax, ay - r * 0.19, r * 0.7, r * 0.3);
  g.fillRect(ax - r * 0.05, ay - r * 0.46, r * 0.1, r * 0.16);
}

/**
 * A cast orb with a face, drawn into an existing Graphics at (x, y) with radius r. The first
 * shape is the body: a fillCircle of exactly r in the body colour. `alpha` fades all of it.
 */
export function drawCastGlyph(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  r: number,
  look: CastLook,
  alpha = 1,
): void {
  drawBody(g, x, y, r, look.body, alpha);
  if (look.animal) drawEars(g, x, y, r, look.body, alpha);
  drawFace(g, x, y, r, look, alpha);
  if (look.accessory === 'bowtie') drawBowtie(g, x, y, r, alpha);
  if (look.accessory === 'veil') drawVeil(g, x, y, r, alpha);
  if (look.acorn) drawAcorn(g, x, y, r, alpha);
}
