import type Phaser from 'phaser';

/** How a cast member looks as a drawn orb. Colours are code, not story text. */
export interface CastLook {
  body: number;
  eyes: 1 | 2;
  blush?: boolean;
  acorn?: boolean;
}

/**
 * Draws a cast member (an orb with eyes and an optional blush or acorn) centred at (x, y) with
 * radius r. Graphics calls only: no textures, nothing to dispose beyond the Graphics itself.
 */
export function drawCastGlyph(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  r: number,
  look: CastLook,
): void {
  g.fillStyle(look.body, 1);
  g.fillCircle(x, y, r);
  const eyeY = y - r * 0.15;
  const xs = look.eyes === 2 ? [x - r * 0.38, x + r * 0.38] : [x];
  for (const ex of xs) {
    g.fillStyle(0xffffff, 1);
    g.fillCircle(ex, eyeY, r * 0.26);
    g.fillStyle(0x10163a, 1);
    g.fillCircle(ex, eyeY, r * 0.12);
  }
  if (look.blush) {
    g.fillStyle(0xff8fa3, 0.7);
    g.fillCircle(x - r * 0.6, y + r * 0.25, r * 0.15);
    g.fillCircle(x + r * 0.6, y + r * 0.25, r * 0.15);
  }
  if (look.acorn) {
    // A small acorn held at the side: a cap over a nut.
    const ax = x + r * 0.75;
    const ay = y + r * 0.45;
    g.fillStyle(0xc08a3e, 1);
    g.fillCircle(ax, ay, r * 0.3);
    g.fillStyle(0x5a3a1a, 1);
    g.fillRect(ax - r * 0.3, ay - r * 0.32, r * 0.6, r * 0.16);
  }
}
