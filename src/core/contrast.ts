/** Pure WCAG 2.x contrast helpers. No phaser, three or DOM. */

function channel(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function parseHex(hex: string): [number, number, number] {
  let h = hex.trim().replace(/^#/, '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error(`Bad hex colour: ${hex}`);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG contrast ratio, 1 to 21. */
export function contrastRatio(fgHex: string, bgHex: string): number {
  const a = relativeLuminance(fgHex);
  const b = relativeLuminance(bgHex);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export interface PalettePair {
  readonly fg: string;
  readonly bg: string;
}

/** Normal UI pairs used in scene inline styles (text on its background). */
export const UI_PALETTE: Readonly<Record<string, PalettePair>> = {
  title: { fg: '#ffe14d', bg: '#000000' },
  bigBangText: { fg: '#ffe84a', bg: '#000000' },
  overlayText: { fg: '#ffffff', bg: '#000000' },
  colourPickButton: { fg: '#ffffff', bg: '#101028' },
};

/** Pairs written by the high-contrast CSS in index.html. Each must reach 7:1 (AAA). */
export const HIGH_CONTRAST_PALETTE: Readonly<Record<string, PalettePair>> = {
  text: { fg: '#ffffff', bg: '#000000' },
  buttonBorder: { fg: '#ffffff', bg: '#000000' },
  focus: { fg: '#ffe14d', bg: '#000000' },
};
