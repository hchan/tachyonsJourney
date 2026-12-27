import { mulberry32 } from '../../core/rng';
import type { MiniGameFamily } from '../../story/types';

/*
 * The shared sky behind the mini-games: a navy gradient, two faint glows and still stars, drawn
 * in code. It is a DOM layer under both canvases, not Phaser objects, so it fills the whole
 * window (no bars beside the 1280x720 canvas) and is behind every game object.
 */

/**
 * Families that get no sky: the platformer paints its whole canvas and the string game has a 3D
 * scene behind it. A game that starts to do either adds its family here.
 */
const OWN_BACKDROP: ReadonlySet<MiniGameFamily> = new Set(['platformer', 'follow-string']);

/** One star tile, in CSS px: large enough that usual windows never show a repeat. */
const TILE_W = 2560;
const TILE_H = 1440;
/** One star at most in each cell, so they spread out without clumps or a visible grid. */
const COLS = 28;
const ROWS = 16;
/** White, pale blue, warm cream, pale violet; white twice as often. */
const TINTS = ['#ffffff', '#ffffff', '#a9d4f5', '#ffe9c7', '#cdbdf7'];

function starTile(): string {
  const random = mulberry32(1941);
  const between = (lo: number, hi: number): number => lo + (hi - lo) * random();
  const circle = (x: number, y: number, r: number, fill: string, opacity: number): string =>
    `<circle cx='${x.toFixed(0)}' cy='${y.toFixed(0)}' r='${r.toFixed(1)}' fill='${fill}' fill-opacity='${opacity.toFixed(2)}'/>`;
  let stars = '';
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLS; col++) {
      // Some cells stay empty: an even spread looks printed.
      if (random() < 0.12) continue;
      const x = (col + between(0.1, 0.9)) * (TILE_W / COLS);
      const y = (row + between(0.1, 0.9)) * (TILE_H / ROWS);
      const fill = TINTS[Math.floor(random() * TINTS.length)]!;
      const size = random();
      if (size < 0.68) stars += circle(x, y, between(0.6, 0.9), fill, between(0.24, 0.45));
      else if (size < 0.94) stars += circle(x, y, between(1, 1.3), fill, between(0.36, 0.55));
      // A few brighter ones with a soft round halo; no spikes or flares.
      else
        stars +=
          circle(x, y, 5, fill, 0.08) + circle(x, y, between(1.5, 1.8), fill, between(0.5, 0.65));
    }
  return `<svg xmlns='http://www.w3.org/2000/svg' width='${TILE_W}' height='${TILE_H}'>${stars}</svg>`;
}

/** Top layer first: stars, a violet and a blue glow, then the gradient. */
function skyBackground(): string {
  return [
    `url("data:image/svg+xml,${encodeURIComponent(starTile())}") center/${TILE_W}px ${TILE_H}px repeat`,
    'radial-gradient(ellipse 60vmax 40vmax at 12% 92%,rgba(104,76,196,0.14),rgba(104,76,196,0) 70%)',
    'radial-gradient(ellipse 55vmax 36vmax at 90% 30%,rgba(52,124,204,0.11),rgba(52,124,204,0) 70%)',
    'linear-gradient(180deg,#0b0e2a 0%,#10143a 55%,#181d4a 100%)',
  ].join(',');
}

let background: string | undefined;

/**
 * Mounts the sky for a mini-game of `family` and returns the nodes it added, for the caller to
 * remove on shutdown; none for a family with its own backdrop.
 */
export function mountMiniGameSky(doc: Document, family: MiniGameFamily): HTMLElement[] {
  // Unit tests run mini-games on stub pages with no body or head to mount into.
  if (OWN_BACKDROP.has(family) || !doc.body?.prepend || !doc.head) return [];
  background ??= skyBackground();
  const sky = doc.createElement('div');
  sky.setAttribute('data-mini-sky', '');
  sky.setAttribute('aria-hidden', 'true');
  // z 0 and first in the body: under #three-layer (also z 0) and #game (z 1).
  sky.style.cssText = `position:fixed;inset:0;z-index:0;pointer-events:none;background:${background};`;
  // A rule, not an inline value, so switching high contrast mid-game takes effect at once.
  const highContrast = doc.createElement('style');
  highContrast.textContent =
    'html[data-high-contrast="true"] [data-mini-sky]{background:#000000 !important}';
  doc.body.prepend(sky);
  doc.head.append(highContrast);
  return [sky, highContrast];
}
