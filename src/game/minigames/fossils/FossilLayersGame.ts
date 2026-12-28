import Phaser from 'phaser';
import {
  LAYER_FACT,
  dealFossils,
  judgeStack,
  type Fossil,
  type FossilId,
  type FossilMode,
} from '../../../core/fossilLayers';
import { DESIGN_HEIGHT } from '../../../core/design';
import { mulberry32 } from '../../../core/rng';
import { HIT_CSS, uiFont } from '../../../core/uiScale';
import { tagLabel } from '../../ui/FactCardView';
import {
  FOSSIL_LINES,
  fossilBackLine,
  fossilFactLine,
  fossilLayerLabel,
  fossilMissHint,
  fossilPickedLine,
  fossilPlacedLine,
} from '../../../story/miniGameLines';
import { introLine } from '../introLine';
import { MiniGameScene } from '../MiniGameScene';
import { stillArt, type StillArt, type StillBox } from '../stillArt';
import { winSparkle } from '../winSparkle';

export const FOSSIL_SCENE_KEY = 'minigame-fossils';
const FACT_ID = 'fossil-fact';

const CX = 640;
const TOP = 70;
const LAYER_H = 56;
const LAYER_W = 520;
/** Unpainted strip under each layer, so the layers read as separate. */
const LAYER_SEAM = 4;
/** Room, in screen pixels, between the painted layers and the mission line or the words. */
const PAINT_CLEAR_PX = 4;
/** A painted layer thinner than this on screen is not worth showing. */
export const MIN_LAYER_PX = 8;

/** Where the painted stack starts and how tall each layer is, in design units. */
export interface PaintedLayers {
  readonly top: number;
  readonly layerH: number;
}
const FULL_SIZE: PaintedLayers = { top: TOP, layerH: LAYER_H };

/**
 * Fits `count` painted layers between the mission line and the first words. Both are measured in
 * screen pixels from the top of the canvas; `pxPerUnit` is the canvas scale. The stack keeps its
 * usual size and place when there is room. Null when the layers would be too thin to show.
 */
export function fitPaintedLayers(
  count: number,
  missionBottom: number,
  wordsTop: number,
  pxPerUnit: number,
): PaintedLayers | null {
  const from = (missionBottom + PAINT_CLEAR_PX) / pxPerUnit;
  const to = (wordsTop - PAINT_CLEAR_PX) / pxPerUnit;
  const layerH = Math.min(LAYER_H, (to - from) / count);
  if (layerH * pxPerUnit < MIN_LAYER_PX) return null;
  return { top: Math.max(from, Math.min(TOP, to - count * layerH)), layerH };
}
/** Time each rock layer takes to be uncovered during the dig. */
const DIG_STEP_MS = 700;

/** How far the focus ring reaches past a button (index.html: 2px offset, 3px outline). */
const RING_PX = 5;
/**
 * Two columns: a box scrolled to one of its buttons stops short enough to show the ring, with a
 * pixel to spare because scrolling lands on whole pixels.
 */
const RING_SCROLL = `scroll-padding:${RING_PX + 1}px 0;`;
/** Room on the right of the two-column layout for the Menu and Hint buttons and the Privacy link. */
const COMPACT_SIDE = 'max(2.5rem + 48px, 3rem * var(--ui-scale,1) + 1rem)';
const BUTTON_LOOK = 'color:#fff;background:#1b1b3a;border:2px solid #fff;pointer-events:auto;';
/** Buttons in the one-column layout. */
const ROOMY = `font:inherit;margin:4px;padding:10px 16px;min-width:${HIT_CSS};min-height:${HIT_CSS};${BUTTON_LOOK}`;
/** Buttons in the two-column layout: the story text size and the smallest touch target. */
const TIGHT = `font:inherit;font-size:${uiFont(1)};line-height:1.15;margin:2px;padding:4px 8px;min-width:44px;min-height:44px;${BUTTON_LOOK}`;

/*
 * The pictures take the room the emoji they replaced took, so no card changes size, and paint a
 * little way into the card's padding. An emoji is as wide as its font size in large text and up
 * to a quarter wider in small text (measured on macOS).
 */
const EMOJI_ROOM = 'max(1em,min(1.25em,0.5em + 12px))';
/** Above the name, in the roomy layout: no wider in the line than the emoji, however short the name. */
const ROOMY_ART =
  'display:inline-block;vertical-align:top;width:2em;height:1.3125em;margin:0 -0.5em;';
/** Before the name, in the two-column layout. */
const TIGHT_ART = `display:inline-block;vertical-align:middle;width:calc(${EMOJI_ROOM} + 8px);height:calc((${EMOJI_ROOM} + 8px) * 0.71);margin:-0.3em -4px;`;
/**
 * Strength of a placed card's contents and colours. Never the button's own opacity, which would
 * fade its focus ring too. High contrast fades nothing: its CSS forces the colours back, the
 * contents stay at full strength, and "(placed)" says the state.
 */
const PLACED_FADE = 0.4;
/** Rock colours, bottom layer first; its button takes the same one. White text is 4.5:1 on each. */
const LAYER_FILL = [0x4a3b46, 0x6e4231, 0x5f5237, 0x855528, 0x8a6b45];
const PIT = 0xf2e6c8;
/** Room round the baked layers for the high contrast outline. */
const ART_PAD = 3;

type Point = { x: number; y: number };

// --- fossil drawings ------------------------------------------------------------------------

/**
 * Each fossil is drawn once, in a box 48 wide with its middle at (24, 16), as SVG paths that use
 * only absolute M, L, Q, C and Z. The cards show the paths as inline SVG and the dug-outs trace
 * them into the baked rock. `hole` is an opening or a groove that shows what lies behind.
 */
type Tone = 'bone' | 'mid' | 'shade' | 'hole';
interface Part {
  readonly d: string;
  readonly tone: Tone;
  /** Set for a line this wide; other parts are filled. */
  readonly width?: number;
}
const fill = (tone: Tone, d: string): Part => ({ tone, d });
const line = (tone: Tone, width: number, d: string): Part => ({ tone, width, d });

function oval(x: number, y: number, rx: number, ry: number): string {
  const a = rx * 0.55;
  const b = ry * 0.55;
  return `M${x - rx} ${y}C${x - rx} ${y - b} ${x - a} ${y - ry} ${x} ${y - ry}C${x + a} ${y - ry} ${x + rx} ${y - b} ${x + rx} ${y}C${x + rx} ${y + b} ${x + a} ${y + ry} ${x} ${y + ry}C${x - a} ${y + ry} ${x - rx} ${y + b} ${x - rx} ${y}Z`;
}

/** The trilobite's middle: five rounded segment ends that stick out past a narrow waist. */
function segments(): Part[] {
  const half = [10.5, 10.2, 9.6, 8.8, 7.8, 6.6];
  const y = (i: number): number => 12 + i * 2.6;
  let d = `M${24 - half[0]!} ${y(0)}`;
  for (let i = 1; i < 6; i++) {
    d += `Q${24 - half[i - 1]! - 4} ${y(i) - 0.9} ${24 - half[i]!} ${y(i)}`;
  }
  d += `L${24 + half[5]!} ${y(5)}`;
  for (let i = 4; i >= 0; i--) {
    d += `Q${24 + half[i]! + 4} ${y(i + 1) - 0.9} ${24 + half[i]!} ${y(i)}`;
  }
  const grooves = [1, 2, 3, 4].map((i) =>
    line('hole', 0.9, `M${24 - half[i]!} ${y(i)}Q24 ${y(i) + 1.6} ${24 + half[i]!} ${y(i)}`),
  );
  return [fill('bone', `${d}Z`), ...grooves];
}

const DRAWING: Record<FossilId, { readonly turn: number; readonly parts: readonly Part[] }> = {
  // Head shield, segmented middle with its two long furrows, and tail shield.
  trilobite: {
    turn: -32,
    parts: [
      ...segments(),
      fill('bone', 'M17 24.5C16 29 20 31.5 24 31.5C28 31.5 32 29 31 24.5Q24 27 17 24.5Z'),
      line('hole', 0.8, 'M19.5 28Q24 30 28.5 28'),
      fill('bone', 'M9.5 11C9.5 4 16 0.5 24 0.5C32 0.5 38.5 4 38.5 11C39 14 39 17 38 20Q35.5 14.5 31 13Q24 11.5 17 13Q12.5 14.5 10 20C9 17 9 14 9.5 11Z'),
      line('hole', 1, 'M20.5 12C19 3 29 3 27.5 12'),
      line('hole', 1, 'M20.8 13.5L22.5 28'),
      line('hole', 1, 'M27.2 13.5L25.5 28'),
      fill('hole', oval(15.8, 8.4, 1.8, 2.5)),
      fill('hole', oval(32.2, 8.4, 1.8, 2.5)),
    ],
  },
  // A tall sail on long spines, a big round head and short sprawling legs.
  dimetrodon: {
    turn: 0,
    parts: [
      fill('mid', 'M13 21C13 9 18 2.5 25 2.5C32 2.5 37 9 36.5 22Z'),
      ...[
        'M16 21L13.4 10',
        'M19 21L16.6 4.6',
        'M22 21L21 2',
        'M25 21L25.6 1.4',
        'M28 21L30.2 2.2',
        'M31 21L34.4 5.6',
        'M34 21L36.8 11.5',
      ].map((d) => line('bone', 1.6, d)),
      fill('mid', 'M17 23L21 23L20 29L22 30.5L16.5 30.5Z'),
      fill('mid', 'M34 23L37.5 23L37 28.5L39.5 30L33.5 30Z'),
      fill('bone', 'M10 19C15 17.5 32 17.5 37 20C41 22 44 23.5 47 22.5C45 26 40 27 36 26C30 28 17 28 11 24.5Z'),
      fill('bone', 'M1.5 19.5C1.5 15 6.5 13 10.5 14.5C14 16 15.5 19.5 14.5 23C11 26 2 25 1.5 19.5Z'),
      fill('bone', 'M13 23.5L17 25L15.5 29.5L17.5 31L11.5 31L12.5 29.5Z'),
      fill('bone', 'M30 24L34 24.5L33 29.5L35 31L29 31L30 29.5Z'),
      fill('hole', oval(7.5, 18, 1.5, 1.5)),
    ],
  },
  // A high back with separate leaf-shaped plates, a small low head and two tail spikes.
  stegosaurus: {
    turn: 0,
    parts: [
      fill('mid', 'M38 20Q39 15 39.5 12.5Q42 16 42.5 20Z'),
      fill('bone', 'M41 20.5Q44 16 46.5 14Q46.5 18 45 21Z'),
      fill('mid', 'M18 22L22 22L21.5 29.5L17.5 29.5Z'),
      fill('mid', 'M34 21L38 21L37.5 29L33.5 29Z'),
      fill('bone', 'M8 21.5C11 21 13 20 15 17.5C19 12.5 29 12 34 16C38 19 41 19.5 46.5 19C43.5 23 39 24 35 23.5C30 26.5 19 27 14 24C12 26 10 27 8.5 26.5Z'),
      fill('bone', 'M1.5 24C1.5 21 5 19.5 8 21L11 22.5L10 26.5C7 28 1.5 27 1.5 24Z'),
      fill('bone', 'M11.5 18.5Q9.5 14.5 11.5 11.5Q15 13 15.5 16.5Z'),
      fill('bone', 'M16 15.5Q14.5 9.5 17.5 6Q21 9 21 13.8Z'),
      fill('bone', 'M21.8 12.8Q20.8 6 25 1.5Q29 6 28.2 12.8Z'),
      fill('bone', 'M29.2 13.2Q30 7 33.8 4.8Q36 9.5 34.2 15.5Z'),
      fill('bone', 'M35.5 16.5Q37.5 12 41 11.5Q41.5 15.5 39.5 18.5Z'),
      fill('bone', 'M13.5 22L18 23L17 31L13 31Z'),
      fill('bone', 'M29 22L35 22L33.5 31L29 31Z'),
      fill('hole', oval(5, 23.3, 1.1, 1.1)),
    ],
  },
  // A skull from the side: jaws with rounded teeth and the big openings.
  trex: {
    turn: 0,
    parts: [
      fill('mid', 'M5.5 25.5C13 26 22 25.5 30 22.5C35 20.5 40 18 43.5 17C46 22 41 28.5 34 30C25 31.5 12 31 7.5 29.5C5 28.5 4.5 26.5 5.5 25.5Z'),
      ...[9, 13.5, 18].map((x) =>
        fill('bone', `M${x - 1.6} 27Q${x - 1.4} 22.8 ${x} 22.8Q${x + 1.4} 22.8 ${x + 1.6} 27Z`),
      ),
      ...(
        [
          [6.5, 3.8],
          [11, 4.6],
          [15.8, 5],
          [20.6, 4.6],
          [25.2, 3.8],
        ] as const
      ).map(([x, drop]) =>
        fill(
          'bone',
          `M${x - 2} 18Q${x - 1.8} ${19.5 + drop} ${x} ${19.5 + drop}Q${x + 1.8} ${19.5 + drop} ${x + 2} 18Z`,
        ),
      ),
      fill('bone', 'M2.5 16C2 10 7 8.5 13 8C18 7.5 22 6 26 3.5C31 0.5 41 0.5 45 6C48 11 46 17 42 20L37 19.5C30 18.5 20 20 5 20C3 19.5 2.5 18 2.5 16Z'),
      fill('hole', oval(33, 8.5, 3.4, 4.2)),
      fill('hole', 'M17 15C18 11 23 9.5 26.5 11C28 14 25 16.5 21 16.5C18 16.5 16.5 16.5 17 15Z'),
      fill('hole', oval(41, 10.5, 2, 3.8)),
      fill('hole', oval(7.5, 12.5, 2, 1.3)),
      fill('hole', oval(35, 25.5, 3, 1.6)),
    ],
  },
  // A skull from the front: a high crown, one wide nose opening, two eye sockets and the tusks.
  mammoth: {
    turn: 0,
    parts: [
      fill('bone', 'M17 10C15.5 3.5 19 0.5 21.5 1Q24 2.5 26.5 1C29 0.5 32.5 3.5 31 10Q35 11.5 34 15Q33 17.5 30 17L29 21Q24 22.5 19 21L18 17Q15 17.5 14 15Q13 11.5 17 10Z'),
      // Each tusk drops from its socket, sweeps out and tapers to a tip that turns back in.
      fill('bone', 'M23 19.5C23 26 17 31.5 10.5 31.5C4.5 31.5 1 26.5 1.5 20.5C2 15 6 11.5 12 11C8.5 13.5 6.5 17 7 20.5C7.5 24 9.5 26 12.5 26C16 26 19 23.5 19 19.5Z'),
      fill('bone', 'M25 19.5C25 26 31 31.5 37.5 31.5C43.5 31.5 47 26.5 46.5 20.5C46 15 42 11.5 36 11C39.5 13.5 41.5 17 41 20.5C40.5 24 38.5 26 35.5 26C32 26 29 23.5 29 19.5Z'),
      // The rims of the sockets the tusks grow from.
      line('shade', 1, 'M19 20L23 20'),
      line('shade', 1, 'M25 20L29 20'),
      fill('hole', oval(24, 8.5, 3.4, 2.4)),
      fill('hole', oval(18, 13.5, 1.9, 2)),
      fill('hole', oval(30, 13.5, 1.9, 2)),
    ],
  },
};

/** The one soft shadow step, down and to the right of the bones: light comes from upper left. */
const SHADOW = { x: 0.9, y: 1.1 };
const casts = (part: Part): boolean => part.tone === 'bone' || part.tone === 'mid';
/** Bone colours on a card. */
const CARD_TONES: Record<Tone, string> = {
  bone: '#f4e8c8',
  mid: '#c29a6a',
  shade: '#8a6c4a',
  hole: '#33263a',
};
/** A fossil in the rock, on the sandy floor of its dug-out. */
export const PIT_TONES: Record<Tone, number> = {
  bone: 0x6b4836,
  mid: 0x8c684a,
  shade: 0xbfa57a,
  hole: 0xf2e6c8,
};
/** High contrast: a black shape on the pale floor. */
export const PLAIN_PIT_TONES: Record<Tone, number> = {
  bone: 0x000000,
  mid: 0x000000,
  shade: 0x000000,
  hole: 0xf2e6c8,
};

/** A card's picture of a fossil. The name beside it says which it is, so it is decoration. */
function fossilSvg(id: FossilId): SVGElement {
  const node = (tag: string, attrs: Record<string, string>): SVGElement => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
    return el;
  };
  const { turn, parts } = DRAWING[id];
  const svg = node('svg', {
    viewBox: '0 -1 48 34',
    'aria-hidden': 'true',
    focusable: 'false',
    'pointer-events': 'none',
  });
  for (const shadow of [true, false]) {
    const move = shadow ? `translate(${SHADOW.x} ${SHADOW.y}) ` : '';
    const group = node('g', { transform: `${move}rotate(${turn} 24 16)` });
    for (const part of parts) {
      if (shadow && !casts(part)) continue;
      const colour = CARD_TONES[shadow ? 'shade' : part.tone];
      group.appendChild(
        node(
          'path',
          part.width
            ? {
                d: part.d,
                fill: 'none',
                stroke: colour,
                'stroke-width': String(part.width),
                'stroke-linecap': 'round',
                'stroke-linejoin': 'round',
              }
            : { d: part.d, fill: colour },
        ),
      );
    }
    svg.appendChild(group);
  }
  return svg;
}

/** The points along a drawing's path: ends of straight lines, and eight steps of each curve. */
function trace(d: string): Point[] {
  const out: Point[] = [];
  for (const [command] of d.matchAll(/[MLQC][^MLQCZ]*/g)) {
    const numbers = command.slice(1).trim().split(/[\s,]+/).map(Number);
    const to: Point[] = [];
    for (let i = 0; i < numbers.length; i += 2) to.push({ x: numbers[i]!, y: numbers[i + 1]! });
    if (command[0] === 'M' || command[0] === 'L') {
      out.push(...to);
      continue;
    }
    const curve = [out[out.length - 1]!, ...to];
    for (let step = 1; step <= 8; step++) {
      const t = step / 8;
      let points = curve;
      while (points.length > 1) {
        points = points.slice(1).map((b, i) => {
          const a = points[i]!;
          return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
        });
      }
      out.push(points[0]!);
    }
  }
  return out;
}

/** Draws a fossil with its middle at (`x`, `y`), `scale` design units to one of the drawing's. */
function paintFossil(
  g: Phaser.GameObjects.Graphics,
  id: FossilId,
  x: number,
  y: number,
  scale: number,
  plain: boolean,
): void {
  const tones = plain ? PLAIN_PIT_TONES : PIT_TONES;
  const { turn, parts } = DRAWING[id];
  const cos = Math.cos((turn * Math.PI) / 180);
  const sin = Math.sin((turn * Math.PI) / 180);
  // The high contrast shape is flat: a shadow of the same black would only blur its outline.
  for (const shadow of plain ? [false] : [true, false]) {
    const off = shadow ? SHADOW : { x: 0, y: 0 };
    for (const part of parts) {
      if (shadow && !casts(part)) continue;
      const colour = tones[shadow ? 'shade' : part.tone];
      const points = trace(part.d).map(({ x: px, y: py }) => ({
        x: x + ((px - 24) * cos - (py - 16) * sin + off.x) * scale,
        y: y + ((px - 24) * sin + (py - 16) * cos + off.y) * scale,
      })) as Phaser.Math.Vector2[];
      if (!part.width) {
        g.fillStyle(colour, 1);
        g.fillPoints(points, true);
        continue;
      }
      g.lineStyle(part.width * scale, colour, 1);
      g.strokePoints(points);
      g.fillStyle(colour, 1);
      for (const end of [points[0]!, points[points.length - 1]!]) {
        g.fillCircle(end.x, end.y, (part.width * scale) / 2);
      }
    }
  }
}

/** `colour` moved the fraction `t` of the way to `toward`. */
function mix(colour: number, toward: number, t: number): number {
  const part = (shift: number): number => {
    const from = (colour >> shift) & 0xff;
    return Math.round(from + (((toward >> shift) & 0xff) - from) * t) << shift;
  };
  return part(16) | part(8) | part(0);
}

const hex = (colour: number): string => `#${colour.toString(16).padStart(6, '0')}`;

/** A dug-open layer's words. */
const ageLabel = (f: Fossil): string => `${f.name}: ${f.ageText}`;

/** 0 at both ends of a span, rounding up to 1 within `corner` of them: a soft corner. */
function rounded(x: number, from: number, to: number, corner: number): number {
  const near = Math.max(0, Math.min(x - from, to - x, corner)) / corner;
  return Math.sqrt(1 - (1 - near) ** 2);
}

/** A slow, uneven wave between 0.2 and 1; each seed gives another one. */
const wave = (x: number, seed: number): number =>
  0.6 + 0.28 * Math.sin(x * 0.027 + seed * 2.1) + 0.12 * Math.sin(x * 0.071 + seed * 4.7);

/** Fills the shape between two edges over a span. */
function between(
  g: Phaser.GameObjects.Graphics,
  from: number,
  to: number,
  top: (x: number) => number,
  bottom: (x: number) => number,
): void {
  const upper: Point[] = [];
  const lower: Point[] = [];
  const steps = Math.ceil((to - from) / 5);
  for (let i = 0; i <= steps; i++) {
    const x = from + ((to - from) * i) / steps;
    upper.push({ x, y: top(x) });
    lower.push({ x, y: bottom(x) });
  }
  // Graphics only reads x and y, though its types ask for Vector2.
  g.fillPoints([...upper, ...lower.reverse()] as Phaser.Math.Vector2[], true);
}

/** A round stone lit from the upper left, with its shadow. */
function pebble(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  r: number,
  colour: number,
): void {
  g.fillStyle(0x000000, 0.35);
  g.fillEllipse(x + r * 0.25, y + r * 0.25, r * 2.5, r * 1.6);
  g.fillStyle(colour, 1);
  g.fillEllipse(x, y, r * 2.5, r * 1.6);
  g.fillStyle(0xffffff, 0.22);
  g.fillEllipse(x - r * 0.35, y - r * 0.25, r * 1.2, r * 0.6);
}

/** How each layer's rock is made up, bottom first: flat flakes, stones, grains and cracks. */
const GRAIN = [
  { flakes: 22, stones: 5, grains: 0, cracks: 0 },
  { flakes: 0, stones: 17, grains: 16, cracks: 0 },
  { flakes: 5, stones: 7, grains: 70, cracks: 0 },
  { flakes: 0, stones: 9, grains: 14, cracks: 7 },
  { flakes: 4, stones: 10, grains: 60, cracks: 0 },
] as const;

/**
 * One rock layer of a cross section, from `y` down `h`, with its own stones and grain. Its wavy
 * top is lit and is painted over the foot of the layer above, which hangs down to meet it, so the
 * strata touch. Only the outside of the whole stack has big soft corners. The plain rect in its
 * middle is the layer's full width.
 */
function paintRock(
  g: Phaser.GameObjects.Graphics,
  slot: number,
  y: number,
  h: number,
  ground: boolean,
): void {
  const colour = LAYER_FILL[slot % LAYER_FILL.length]!;
  const left = CX - LAYER_W / 2;
  const right = left + LAYER_W;
  const edge = Math.min(6, h * 0.16);
  const lowest = slot === 0;
  const over = (x: number): number => rounded(x, left, right, ground ? 18 : 6);
  const under = (x: number): number => rounded(x, left, right, lowest ? 18 : 6);
  // The boundary with the layer above runs through the middle of the seam between them.
  const top = (x: number): number =>
    ground
      ? y + edge - edge * over(x) * wave(x, slot)
      : y - LAYER_SEAM / 2 + edge * (1 - over(x)) + edge * (wave(x, slot) - 0.6) * 1.8;
  const hang = lowest ? 0 : LAYER_SEAM + edge;
  const bottom = (x: number): number =>
    y + h + hang - edge * (1 - under(x)) - (lowest ? edge * (1 - wave(x, slot + 3)) : 0);
  g.fillStyle(colour, 1);
  g.fillRect(left, y + edge, LAYER_W, h - 2 * edge);
  between(g, left, right, top, bottom);
  // The one shadow step, along the foot.
  g.fillStyle(mix(colour, 0x000000, 0.28), 1);
  between(
    g,
    left,
    right,
    (x) => y + h - h * 0.22 * under(x) - edge * (wave(x, slot + 5) - 0.6),
    bottom,
  );
  g.fillStyle(mix(colour, 0xffe2b0, 0.38), 1);
  between(g, left, right, top, (x) => top(x) + Math.min(3, h * 0.12) * over(x));

  const random = mulberry32(1956 + slot);
  const grain = GRAIN[slot % GRAIN.length]!;
  /** The `i`th of `count` places spread along the layer, jittered so they do not line up. */
  const place = (i: number, count: number): Point => ({
    x: left + 14 + ((i + random()) * (LAYER_W - 28)) / count,
    y: y + h * (0.28 + 0.46 * random()),
  });
  for (let i = 0; i < grain.grains; i++) {
    const p = place(i, grain.grains);
    g.fillStyle(mix(colour, i % 2 ? 0x000000 : 0xffe2b0, 0.4), 1);
    g.fillCircle(p.x, p.y, Math.min(1.6, h * 0.05) * (0.6 + random()));
  }
  for (let i = 0; i < grain.flakes; i++) {
    const p = place(i, grain.flakes);
    g.fillStyle(mix(colour, i % 3 ? 0x000000 : 0xffe2b0, 0.32), 1);
    const wide = 14 + 22 * random();
    const reach = wide / 2 + 1;
    g.fillEllipse(Math.min(right - reach, Math.max(left + reach, p.x)), p.y, wide, h * 0.09);
  }
  g.fillStyle(mix(colour, 0x000000, 0.3), 1);
  for (let i = 0; i < grain.cracks; i++) {
    const p = place(i, grain.cracks);
    const lean = (random() < 0.5 ? -1 : 1) * h * (0.3 + 0.3 * random());
    const points = [
      { x: p.x - lean, y: p.y - h * 0.18 },
      { x: p.x, y: p.y },
      { x: p.x + lean * 0.4, y: p.y + h * 0.2 },
      { x: p.x + 1, y: p.y - 1.5 },
    ].map(({ x, y: at }) => ({ x: Math.min(right - 2, Math.max(left + 2, x)), y: at }));
    g.fillPoints(points as Phaser.Math.Vector2[], true);
  }
  for (let i = 0; i < grain.stones; i++) {
    const p = place(i, grain.stones);
    const tone = mix(colour, i % 3 ? 0xd9bd94 : 0x1c1210, 0.25 + 0.25 * random());
    pebble(g, p.x, p.y, h * (0.07 + 0.08 * random()), tone);
  }
  if (!ground) return;
  // Turf on the ground at the top, with a scalloped lower edge.
  const turf = (x: number): number =>
    top(x) + h * (0.14 + 0.1 * Math.abs(Math.sin(x * 0.11))) * over(x);
  g.fillStyle(0x4f7a35, 1);
  between(g, left, right, top, turf);
  g.fillStyle(0x86b556, 1);
  between(g, left, right, top, (x) => top(x) + h * 0.09 * over(x));
}

/**
 * A rough dug-out in the middle of a layer, down to sandy ground; the flat middle of its floor
 * lies inside the layer's own rect.
 */
function paintPit(g: Phaser.GameObjects.Graphics, slot: number, y: number, h: number): void {
  const colour = LAYER_FILL[slot % LAYER_FILL.length]!;
  const edge = Math.min(6, h * 0.16);
  const floorTop = y + edge + h * 0.04;
  const floorH = h - 2 * (floorTop - y);
  const middle = y + h / 2;
  const half = 125;
  const rough = Math.min(1.8, h * 0.055);
  /** Spade marks: a jagged edge that differs from layer to layer. */
  const jag = (x: number, seed: number): number =>
    rough * (Math.sin(x * 0.11 + seed * 3) * 0.65 + Math.sin(x * 0.29 + seed * 5) * 0.35);
  /** The dug-out's outline, `grow` units outside its floor. */
  const hollow = (grow: number, lift: number, tone: number): void => {
    const from = CX - half - grow;
    const to = CX + half + grow;
    const reach = (x: number, seed: number): number =>
      (floorH / 2 + grow + jag(x, seed)) * rounded(x, from, to, 24);
    g.fillStyle(tone, 1);
    between(
      g,
      from,
      to,
      (x) => middle - reach(x, slot) + lift * rounded(x, from, to, 24),
      (x) => middle + reach(x, slot + 2),
    );
  };
  const sand = mix(PIT, colour, 0.2);
  // Spoil round the rim, the dark wall, then the floor, lit below the shade of its lip.
  hollow(Math.min(5, h * 0.14), 0, mix(colour, 0xffe2b0, 0.3));
  hollow(Math.min(2.5, h * 0.07), 0, mix(colour, 0x000000, 0.45));
  hollow(0, 0, mix(sand, colour, 0.35));
  hollow(-1, floorH * 0.24, sand);
  g.fillRect(CX - half / 2, middle - floorH * 0.22, half, floorH * 0.56);
  // Grit and loose lumps of the layer's own rock.
  const random = mulberry32(56 + slot);
  for (let i = 0; i < 26; i++) {
    g.fillStyle(mix(sand, colour, 0.35 + 0.35 * random()), 1);
    const x = CX - half + 22 + ((i + random()) * (2 * half - 44)) / 26;
    g.fillCircle(x, middle + floorH * (0.5 * random() - 0.2), floorH * (0.025 + 0.035 * random()));
  }
  for (const [side, size] of [
    [-0.78, 0.17],
    [-0.62, 0.11],
    [0.72, 0.14],
  ] as const) {
    pebble(g, CX + side * half, middle + floorH * 0.17, floorH * size, mix(colour, PIT, 0.25));
  }
}

/**
 * The whole stack, index 0 at the bottom; `found` names the fossil in each layer that is dug open
 * and is null for the others. High contrast has flat layers with white outlines instead of rock.
 */
function paintLayers(
  g: Phaser.GameObjects.Graphics,
  { top, layerH }: PaintedLayers,
  found: readonly (FossilId | null)[],
  plain: boolean,
): void {
  const n = found.length;
  const height = layerH - LAYER_SEAM;
  const left = CX - LAYER_W / 2;
  const fossil = (id: FossilId, y: number): void =>
    paintFossil(g, id, CX, y + height / 2, (height * 0.74) / 34, plain);
  // Top layer first: each rock layer's top edge lies over the foot of the one above it.
  for (let slot = n - 1; slot >= 0; slot--) {
    const y = top + (n - 1 - slot) * layerH;
    const id = found[slot];
    if (!plain) {
      paintRock(g, slot, y, height, slot === n - 1);
      if (id) {
        paintPit(g, slot, y, height);
        fossil(id, y);
      }
      continue;
    }
    g.fillStyle(LAYER_FILL[slot % LAYER_FILL.length]!, 1);
    g.fillRect(left, y, LAYER_W, height);
    g.lineStyle(3, 0xffffff, 1);
    g.strokeRect(left, y, LAYER_W, height);
    if (id) {
      const inset = (8 * layerH) / LAYER_H;
      g.fillStyle(PIT, 1);
      g.fillRect(left + 8, y + inset, LAYER_W - 16, height - 2 * inset);
      fossil(id, y);
    }
  }
}

/**
 * A layer button in its layer's rock. The pebbles and the wavy foot are darker than the colour
 * behind them, so the white words keep their contrast. High contrast replaces the whole
 * background (index.html).
 */
function rockButton(slot: number): string {
  const colour = LAYER_FILL[slot % LAYER_FILL.length]!;
  const dark = hex(mix(colour, 0x000000, 0.25));
  const darker = hex(mix(colour, 0x000000, 0.45));
  const tile = (height: number, shapes: string): string =>
    `url("data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' width='260' height='${height}'>${shapes}</svg>`,
    )}")`;
  const oval = (cx: number, cy: number, rx: number, fill: string): string =>
    `<ellipse cx='${cx}' cy='${cy}' rx='${rx}' ry='${rx * 0.65}' fill='${fill}'/>`;
  const foot = tile(
    18,
    `<path d='M0 9Q33 3 65 9T130 9T195 9T260 9V18H0Z' fill='${dark}'/>` +
      oval(22, 12, 7, darker) +
      oval(34, 14, 3.5, darker) +
      oval(104, 13, 5, darker) +
      oval(168, 11, 3, darker) +
      oval(218, 13, 8, darker),
  );
  const head = tile(
    12,
    oval(14, 6, 2.5, dark) +
      oval(61, 4, 1.5, darker) +
      oval(93, 7, 4, dark) +
      oval(150, 5, 2, darker) +
      oval(197, 7, 1.5, darker) +
      oval(236, 4, 3.5, dark),
  );
  // Each button starts its tiles elsewhere, so no two look the same.
  const shift = slot * 71;
  const rim = hex(mix(colour, 0xffffff, 0.5));
  return `background:${foot} ${shift}px 100% / 260px 18px repeat-x,${head} ${-shift}px 0 / 260px 12px repeat-x ${hex(colour)};border:2px solid ${rim};`;
}

const KEYS: readonly [string, number][] = [
  ['UP', -1],
  ['LEFT', -1],
  ['DOWN', 1],
  ['RIGHT', 1],
];

export const LAYER_NOTE = FOSSIL_LINES.layerNote;

export const LIFT_HINT = FOSSIL_LINES.liftHint;

/**
 * Ch08 fossil layers: pick a fossil, then a layer (cards and layer buttons, arrow keys move the
 * focus and Enter or a click chooses). Filling every layer judges the stack: a wrong stack gives a
 * kind hint through missed(); a right one digs the layers open and reveals each age, then wins.
 */
export class FossilLayersGame extends MiniGameScene {
  private deck: Fossil[] = [];
  /** Index 0 is the bottom layer. */
  private stack: (FossilId | null)[] = [];
  private selected: FossilId | null = null;
  private awaitingRetry = false;
  /** True once this attempt's free first miss has been spent (reset on retry and restart). */
  private freeTryUsed = false;
  /** True while the words are the hint of that free miss. */
  private missHint = false;
  /** Where the words scroll returns to when the focus comes back to the hint; 0, its first line. */
  private hintPlace = 0;
  private digging = false;
  private dig = { k: 0 };
  private pending: Phaser.Time.TimerEvent[] = [];
  /** The painted layers, baked; repainted only when `artKey` changes. */
  private art: StillArt | null = null;
  private artKey = '';
  /** Size and place of the painted layers, fitted to the room above the words. */
  private painted = FULL_SIZE;
  /** html[data-high-contrast="true"], read at build and when the menu switches it. */
  private highContrast = false;
  private status: HTMLElement | null = null;
  private factEl: HTMLElement | null = null;
  private cards = new Map<FossilId, HTMLButtonElement>();
  private layerBtns: HTMLButtonElement[] = [];

  constructor() {
    super(FOSSIL_SCENE_KEY);
  }

  private get mode(): FossilMode {
    return this.miniInit.difficulty === 'gentle' ? 'gentle' : 'full';
  }

  protected build(): void {
    this.selected = null;
    this.awaitingRetry = false;
    this.freeTryUsed = false;
    this.digging = false;
    this.dig = { k: 0 };
    this.pending = [];
    this.cards = new Map();
    this.layerBtns = [];
    this.painted = FULL_SIZE;
    this.deal();
    this.highContrast =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
    this.artKey = this.layersKey();
    this.art = stillArt(this, 'fossil-layers', this.artBox(), this.paintNow);
    this.buildDom();
    this.bindInput();
    this.onTeardown(() => {
      this.clearPending();
      this.art?.destroy();
      this.art = null;
      this.status = this.factEl = null;
      this.cards = new Map();
      this.layerBtns = [];
    });
    this.refresh();
    this.say(FOSSIL_LINES.pickToStart);
    this.draw();
    this.focusFirstCard();
    this.watchLayout();
  }

  protected resetAttempt(): void {
    this.clearPending();
    this.awaitingRetry = false;
    this.freeTryUsed = false;
    this.digging = false;
    this.selected = null;
    this.dig.k = 0;
    // "Try it easier" changes the fossil count, so rebuild the cards and layers.
    if (this.deck.length !== dealFossils(this.miniInit.seed, this.mode).length) {
      this.deal();
      this.rebuildDom();
    } else {
      this.stack = this.deck.map(() => null);
    }
    this.refresh();
    this.say(FOSSIL_LINES.freshStart);
    this.draw();
    this.focusFirstCard();
  }

  protected override onReducedMotionChange(on: boolean): void {
    if (on) {
      this.tweens.killTweensOf(this.dig);
      if (this.digging && !this.isFinished) {
        // Finish the dig now: no more motion, same reveal and win.
        this.clearPending();
        this.dig.k = 1;
        this.revealAll();
        this.finishDig();
        return;
      }
      if (this.digging) this.dig.k = 1;
    }
    this.draw();
  }

  /**
   * Switched from the pause menu. The page's CSS colours the cards, but their fade is inline, so
   * they are marked again; the rock is painted again.
   */
  protected override onHighContrastChange(on: boolean): void {
    this.highContrast = on;
    for (const [id, b] of this.cards) this.markCard(id, b);
    this.artKey = ''; // The key leaves contrast out.
    this.draw();
  }

  /** The science fact sits outside the live line: Keep going reads it too. */
  protected override winDetailId(): string | null {
    return this.factEl?.hidden === false ? FACT_ID : null;
  }

  // --- helpers ------------------------------------------------------------------------------

  private deal(): void {
    this.deck = dealFossils(this.miniInit.seed, this.mode);
    this.stack = this.deck.map(() => null);
  }

  private clearPending(): void {
    for (const t of this.pending) t.remove();
    this.pending = [];
    this.tweens.killTweensOf(this.dig);
  }

  private later(ms: number, fn: () => void): void {
    const timer: Phaser.Time.TimerEvent = this.time.delayedCall(ms, () => {
      this.pending = this.pending.filter((t) => t !== timer);
      fn();
    });
    this.pending.push(timer);
  }

  private say(text: string): void {
    if (!this.status) return;
    // New words: the hint is no longer a focus stop (see holdHint), and its place is gone.
    this.missHint = false;
    this.hintPlace = 0;
    this.status.removeAttribute?.('tabindex');
    this.status.style.padding = '';
    this.status.textContent = text;
    // Read from the top, whichever box scrolls the words.
    if (this.textBox) this.textBox.scrollTop = 0;
    if (this.root) this.root.scrollTop = 0;
    this.fit();
  }

  private nameOf(id: FossilId): string {
    return this.deck.find((f) => f.id === id)?.name ?? id;
  }

  private placed(id: FossilId): boolean {
    return this.stack.includes(id);
  }

  // --- choosing -----------------------------------------------------------------------------

  private pick(id: FossilId): void {
    if (this.isFinished || this.awaitingRetry || this.digging || this.placed(id)) return;
    this.selected = this.selected === id ? null : id;
    this.refresh();
    this.say(this.selected ? fossilPickedLine(this.nameOf(id)) : FOSSIL_LINES.pickToStart);
    if (this.selected) this.layerBtns[this.layerBtns.length - 1]?.focus();
  }

  private chooseLayer(slot: number): void {
    if (this.isFinished || this.awaitingRetry || this.digging) return;
    const here = this.stack[slot] ?? null;
    if (!this.selected) {
      // No fossil in hand: lift the one in this layer back to the cards.
      if (here) {
        this.stack[slot] = null;
        this.refresh();
        this.say(fossilBackLine(this.nameOf(here)));
        this.focusFirstCard();
      }
      return;
    }
    const id = this.selected;
    const lead = here ? `${this.nameOf(here)} is back with the cards. ` : '';
    this.stack[slot] = id;
    this.selected = null;
    this.refresh();
    if (this.stack.every((s) => s !== null)) {
      this.judge();
      return;
    }
    this.say(fossilPlacedLine(lead, this.nameOf(id), slot + 1));
    this.focusFirstCard();
  }

  private judge(): void {
    const full = this.stack as FossilId[];
    const { solved, misplaced } = judgeStack(full);
    if (solved) {
      this.startDig();
      return;
    }
    const n = misplaced.length;
    const hint = fossilMissHint(n);
    if (!this.freeTryUsed) {
      // Free first miss: hint only; the stack stays (lift a fossil to change it), nothing is reported.
      this.freeTryUsed = true;
      this.say(`${hint} ${LIFT_HINT}`);
      this.missHint = true;
      this.focusFirstCard();
      this.holdHint();
      return;
    }
    this.awaitingRetry = true;
    this.say(`${hint} ${FOSSIL_LINES.tryAgainTail}`);
    this.missed();
  }

  // --- the dig and reveal -------------------------------------------------------------------

  private startDig(): void {
    this.digging = true;
    this.refresh();
    const n = this.stack.length;
    if (this.miniInit.reducedMotion) {
      this.dig.k = 1;
      this.revealAll();
      this.finishDig();
      return;
    }
    this.say(FOSSIL_LINES.gotIt);
    this.dig.k = 0;
    this.tweens.add({
      targets: this.dig,
      k: 1,
      duration: n * DIG_STEP_MS,
      onUpdate: () => this.draw(),
    });
    // Top layer first: the dig goes down. Slot n-1 is the top.
    for (let i = 0; i < n; i++) {
      this.later((i + 1) * DIG_STEP_MS, () => {
        this.revealSlot(n - 1 - i);
        if (i === n - 1) this.finishDig();
      });
    }
  }

  private revealSlot(slot: number): void {
    const id = this.stack[slot];
    const btn = this.layerBtns[this.layerBtns.length - 1 - slot];
    const fossil = this.deck.find((f) => f.id === id);
    if (btn && fossil) btn.textContent = ageLabel(fossil);
  }

  private revealAll(): void {
    for (let s = 0; s < this.stack.length; s++) this.revealSlot(s);
  }

  private finishDig(): void {
    this.say(FOSSIL_LINES.stackedRight);
    if (this.factEl) {
      this.factEl.textContent = fossilFactLine(
        LAYER_FACT.text,
        tagLabel(LAYER_FACT.tag).toLowerCase(),
      );
      this.factEl.hidden = false;
      this.fit();
    }
    this.draw();
    const middle = this.painted.top + (this.stack.length * this.painted.layerH) / 2;
    winSparkle(this, CX, middle, !!this.miniInit.reducedMotion);
    this.win();
  }

  // --- drawing and DOM ----------------------------------------------------------------------

  /** Which layers are dug open, bottom first. */
  private openedLayers(): boolean[] {
    const n = this.stack.length;
    const k = this.miniInit.reducedMotion ? (this.digging ? 1 : 0) : this.dig.k;
    return this.stack.map((_, slot) => this.digging && k * n > n - 1 - slot);
  }

  /** The fossil in each layer that is dug open, bottom first; null where the rock is whole. */
  private foundFossils(): (FossilId | null)[] {
    return this.openedLayers().map((open, slot) => (open ? this.stack[slot]! : null));
  }

  /** Everything the painted layers depend on. */
  private layersKey(): string {
    const { top, layerH } = this.painted;
    return `${top}:${layerH}:${this.foundFossils().join()}`;
  }

  private artBox(): StillBox {
    const { top, layerH } = this.painted;
    return {
      x: CX - LAYER_W / 2 - ART_PAD,
      y: Math.floor(top) - ART_PAD,
      width: LAYER_W + 2 * ART_PAD,
      height: Math.ceil(this.stack.length * layerH) + 2 * ART_PAD,
    };
  }

  private paintNow = (g: Phaser.GameObjects.Graphics): void =>
    paintLayers(g, this.painted, this.foundFossils(), this.highContrast);

  private draw(): void {
    const key = this.layersKey();
    if (!this.art || key === this.artKey) return;
    this.artKey = key;
    this.art.repaint(this.paintNow, this.artBox());
  }

  /** Re-labels every card and layer from the state. Text and ARIA carry the state, not colour. */
  private refresh(): void {
    const n = this.stack.length;
    for (const f of this.deck) {
      const b = this.cards.get(f.id);
      if (!b) continue;
      const on = this.selected === f.id;
      const used = this.placed(f.id);
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-disabled', String(used));
      this.markCard(f.id, b);
      const note = used ? ' (placed)' : on ? ' (picked)' : '';
      const label = b.querySelectorAll('[data-fossil-name]')[0];
      if (label) label.textContent = `${f.name}${note}`;
    }
    this.layerBtns.forEach((b, i) => {
      const slot = n - 1 - i;
      const id = this.stack[slot];
      const where = slot === 0 ? ', bottom' : slot === n - 1 ? ', top' : '';
      const what = id ? this.nameOf(id) : 'empty';
      if (!this.digging) b.textContent = fossilLayerLabel(slot + 1, where, what);
      b.setAttribute('aria-label', `Layer ${slot + 1} of ${n}${where}: ${what}`);
    });
  }

  /** Fade and border of a card. Set again after a layout change, which rewrites the style. */
  private markCard(id: FossilId, b: HTMLButtonElement): void {
    const used = this.placed(id);
    const edge = used ? `rgba(255,255,255,${PLACED_FADE})` : '#fff';
    b.style.border = this.selected === id ? '4px solid #ffee88' : `2px solid ${edge}`;
    b.style.background = used ? `rgba(27,27,58,${PLACED_FADE})` : '#1b1b3a';
    const strength = used && !this.highContrast ? String(PLACED_FADE) : '1';
    for (const part of Array.from(b.children)) {
      (part as HTMLElement).style.opacity = strength;
    }
  }

  private focusFirstCard(): void {
    const next = this.deck.find((f) => !this.placed(f.id));
    if (next) this.cards.get(next.id)?.focus();
    else this.layerBtns[0]?.focus();
  }

  /**
   * In a very short window the words and the layers share one scroll, where the hint may not be
   * seen whole with the focused layer, or that layer may be out of sight itself. The focus then
   * waits on the hint, from its first line: the arrows scroll it, and Tab, Enter or Space goes on
   * to that layer. Until new words come, Shift+Tab leads back to it.
   */
  private holdHint(): void {
    const { root, status } = this;
    const next = this.layerBtns[0];
    if (!this.oneScroll || !root || !status || !next) return;
    const view = root.getBoundingClientRect();
    const hint = status.getBoundingClientRect();
    const fits =
      hint.top >= view.top - 1 &&
      hint.bottom <= view.bottom + 1 &&
      next.getBoundingClientRect().bottom <= view.bottom + 1;
    if (fits) return;
    this.makeHintStop('0');
    status.focus();
    root.scrollTop = 0;
  }

  private makeHintStop(tabindex: '0' | '-1'): void {
    const { status } = this;
    if (!status) return;
    status.setAttribute('tabindex', tabindex);
    // The focus ring is drawn inside the hint; this keeps the words clear of it.
    status.style.padding = '0 5px';
  }

  private makeButton(): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    // A held Enter or Space must choose once: swallow the auto-repeats so no extra click follows.
    b.addEventListener('keydown', (e) => {
      if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
    });
    b.style.cssText = ROOMY;
    b.style.minHeight = HIT_CSS;
    // In a scrolling box focus() leaves a button that is partly cut off where it is; keyboard
    // players must see it all, with its ring. A mouse click must not move it from under them.
    b.addEventListener('focus', () => {
      // The player has moved on: coming back, the hint starts at its first line.
      this.hintPlace = 0;
      if (this.compactFor !== null && b.matches?.(':focus-visible')) this.reveal(b);
    });
    return b;
  }

  private reveal(b: HTMLButtonElement): void {
    // In the one shared scroll a card goes to the top: the next one then shows there is more.
    const toTop = this.oneScroll && b.parentElement === this.deckBox;
    b.scrollIntoView?.({ block: toTop ? 'start' : 'nearest' });
  }

  private root: HTMLElement | null = null;
  private textBox: HTMLElement | null = null;
  private noteEl: HTMLElement | null = null;
  private deckBox: HTMLElement | null = null;
  private layerBox: HTMLElement | null = null;
  /** Screen the two-column layout was chosen for; null while the one-column layout is in use. */
  private compactFor: string | null = null;
  /** Two columns only: the cards' box would be lower than a card, so the layer note makes room. */
  private lowDeck = false;
  /** Lower even then: the words and the cards scroll as one, to give a card the whole height. */
  private oneScroll = false;
  /** In one scroll, the layers' column is too narrow as well: layers and cards go full width. */
  private stacked = false;

  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-fossil-ui', '');
    const para = (attr: string, extra = ''): HTMLElement => {
      const p = document.createElement('p');
      p.setAttribute(attr, '');
      p.style.cssText = `margin:0 auto 6px;max-width:720px;${extra}`;
      return p;
    };
    const how = para('data-fossil-howto', `font-size:${uiFont(1)};`);
    how.textContent = this.miniInit.spec.howToPlay;
    this.status = para('data-fossil-status');
    this.status.setAttribute('aria-live', 'polite');
    // Inside its edges, or the scroll clips the ring (high contrast sets the offset too).
    this.status.style.cssText += 'outline-offset:-3px!important;';
    // Focusable only while held (holdHint). A held Enter from the last placement must not leave.
    this.status.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (!e.repeat) this.focusFirstCard();
    });
    // The Menu and a change of browser tab take the focus away and give it back: keep the place.
    this.status.addEventListener('blur', () => {
      this.hintPlace = this.root?.scrollTop ?? 0;
    });
    // The browser's own focus scroll shows the end of a hint taller than the view.
    this.status.addEventListener('focus', () => {
      if (this.root && this.status?.matches?.(':focus-visible')) {
        this.root.scrollTop = this.hintPlace;
      }
    });
    this.factEl = para('data-fossil-fact', `font-size:${uiFont(1)};`);
    this.factEl.hidden = true;
    this.factEl.setAttribute('id', FACT_ID);
    // Seen first when the text box is a scrolling column (no effect in the one-column layout).
    this.status.style.order = '-2';
    this.factEl.style.order = '-1';
    this.textBox = document.createElement('div');
    this.textBox.setAttribute('role', 'group');
    this.textBox.setAttribute('aria-label', 'Instructions and hints');
    // The browser makes a scrolling column a Tab stop by itself; the game's focus ring needs a
    // tabindex. Set only while the column has the focus, it adds no stop.
    this.textBox.addEventListener('focus', () => this.textBox?.setAttribute('tabindex', '0'));
    this.textBox.addEventListener('blur', () => this.textBox?.removeAttribute('tabindex'));
    this.layerBox = document.createElement('div');
    this.layerBox.setAttribute('role', 'group');
    this.layerBox.setAttribute('aria-label', 'Rock layers');
    this.deckBox = document.createElement('div');
    this.deckBox.setAttribute('role', 'group');
    this.deckBox.setAttribute('aria-label', 'Fossil cards');
    this.noteEl = para('data-fossil-layer-note');
    this.noteEl.textContent = LAYER_NOTE;
    introLine(this.miniInit.spec, this.textBox, 'data-fossil-intro');
    this.textBox.append(how, this.status, this.factEl);
    root.append(this.textBox, this.layerBox, this.noteEl, this.deckBox);
    this.root = root;
    this.compactFor = null;
    this.lowDeck = this.oneScroll = this.stacked = false;
    this.fillControls();
    this.applyLayout(null);
    this.mountOverlay(root);
    this.onTeardown(() => {
      this.root = this.textBox = this.noteEl = this.deckBox = this.layerBox = null;
    });
  }

  /**
   * The one-column layout sits on the bottom and grows upwards. When it would reach the mission
   * line (large text, zoom), use two columns between the mission line and the bottom edge. That
   * choice then holds until the screen or the mission line changes, so play does not jump about.
   */
  private fit(): void {
    const root = this.root;
    const stage = root?.parentElement;
    const mission = stage?.querySelectorAll('[data-mission]')[0];
    if (!root || !stage || !mission) return;
    const box = stage.getBoundingClientRect();
    const missionBottom = mission.getBoundingClientRect().bottom;
    const screen = `${box.width}x${box.height}:${missionBottom - box.top}`;
    const top = Math.ceil(missionBottom - box.top) + 4;
    if (this.compactFor === screen) return this.applyLayout(top);
    this.lowDeck = this.oneScroll = this.stacked = false;
    this.applyLayout(null);
    this.clearPrivacyLink();
    const covers = root.getBoundingClientRect().top < missionBottom;
    this.compactFor = covers ? screen : null;
    if (!covers) return this.fitPainted(box, missionBottom);
    this.applyLayout(top);
    this.holdWholeCard(top);
    // The focused button may now be out of sight.
    const buttons = [...this.cards.values(), ...this.layerBtns];
    const focused = buttons.find((b) => b === document.activeElement);
    if (focused) this.reveal(focused);
  }

  /**
   * In a very short window the layer note leaves the cards' box lower than a card, so no scrolling
   * shows one whole. There the note joins the scrolling words and the cards get its room. If that is
   * still too little (the words keep a line or two for themselves), words and cards scroll as one;
   * if a rock layer is then taller than its own column, the layers join that scroll too.
   * Buttons are measured at their fullest, so play does not switch the layout.
   */
  private holdWholeCard(top: number): void {
    const deck = this.deckBox;
    if (!deck) return;
    let tallest = 0;
    for (const f of this.deck) {
      const b = this.cards.get(f.id);
      const label = b?.querySelectorAll('[data-fossil-name]')[0];
      if (!b || !label) continue;
      label.textContent = `${f.name} (placed)`;
      b.style.border = '4px solid #ffee88';
      tallest = Math.max(tallest, b.getBoundingClientRect().height);
    }
    const need = tallest + 2 * RING_PX;
    this.lowDeck = deck.clientHeight < need;
    this.refresh();
    if (!this.lowDeck) return;
    this.applyLayout(top);
    this.oneScroll = deck.clientHeight < need;
    if (!this.oneScroll) return;
    this.applyLayout(top);
    this.stacked = this.layerTooTall();
    if (this.stacked) this.applyLayout(top);
  }

  /** Whether a layer button, with any words it can come to hold, is too tall for the layers' box. */
  private layerTooTall(): boolean {
    const view = this.layerBox?.clientHeight ?? 0;
    const b = this.layerBtns[0];
    // Nothing measurable (not laid out): leave the layers beside the words.
    if (!b || !(view > 0)) return false;
    const was = b.textContent;
    let tallest = 0;
    for (const f of this.deck) {
      for (const words of [ageLabel(f), fossilLayerLabel(1, ', bottom', f.name)]) {
        b.textContent = words;
        tallest = Math.max(tallest, b.getBoundingClientRect().height);
      }
    }
    b.textContent = was;
    return tallest + 2 * RING_PX > view;
  }

  /**
   * One-column layout: the painted layers go in the room between the mission line and the words.
   * They are on the canvas and move no DOM, so this cannot change what it measures.
   */
  private fitPainted(box: DOMRect, missionBottom: number): void {
    const { root, art } = this;
    if (!root || !art) return;
    const pxPerUnit = box.height / DESIGN_HEIGHT;
    const wordsTop = root.getBoundingClientRect().top;
    // Nothing measurable (not laid out): leave the layers as they are.
    if (!(pxPerUnit > 0) || !Number.isFinite(missionBottom + wordsTop)) return;
    const n = this.stack.length;
    const fit = fitPaintedLayers(n, missionBottom - box.top, wordsTop - box.top, pxPerUnit);
    art.image.setVisible(fit !== null);
    this.setPainted(fit ?? FULL_SIZE);
  }

  private setPainted(next: PaintedLayers): void {
    if (next.top === this.painted.top && next.layerH === this.painted.layerH) return;
    this.painted = next;
    this.draw();
  }

  /**
   * The fixed Privacy link (index.html) sits bottom right, above the game. When a card of the
   * one-column layout would be under it (a full stack on a small window), narrow the cards, then
   * if need be move their row left. Sideways only, so nothing jumps up or down during play.
   * applyLayout undoes both. The two-column layout already keeps room for the link.
   */
  private clearPrivacyLink(): void {
    const deck = this.deckBox;
    const link = document.getElementById?.('privacy-link')?.getBoundingClientRect();
    if (!deck || !link) return;
    const cards = [...this.cards.values()];
    const under = (): boolean =>
      cards.some((b) => {
        const r = b.getBoundingClientRect();
        return (
          r.right > link.left && r.left < link.right && r.bottom > link.top && r.top < link.bottom
        );
      });
    if (!under()) return;
    for (const b of cards) b.style.cssText += 'padding-left:8px;padding-right:8px;';
    if (under()) {
      const room = Math.ceil(deck.getBoundingClientRect().right - link.left);
      deck.style.cssText += `padding-right:${room}px;`;
    }
  }

  /** `top` null: one column on the bottom edge. A number: two columns starting that far down. */
  private applyLayout(top: number | null): void {
    const { root, textBox, noteEl, layerBox, deckBox } = this;
    if (!root || !textBox || !noteEl || !layerBox || !deckBox) return;
    const two = top !== null;
    const one = two && this.oneScroll;
    const stacked = one && this.stacked;
    // Two columns hide the painted layers; the win sparkle then keeps its usual place.
    if (two) this.setPainted(FULL_SIZE);
    const text = `text-align:center;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:none;`;
    const scroll = 'min-height:0;overflow:hidden auto;pointer-events:auto;';
    const place = `position:absolute;left:12px;right:${COMPACT_SIDE};top:${top}px;`;
    const columns = `display:grid;grid-template-columns:${stacked ? 'minmax(0,1fr)' : 'minmax(0,2fr) minmax(0,3fr)'};`;
    // As one scroll, the whole game is the box that scrolls, and takes a little more height.
    root.style.cssText = one
      ? `${place}bottom:4px;${columns}grid-auto-rows:max-content;column-gap:12px;container-type:size;${text}${scroll}${RING_SCROLL}`
      : two
        ? `${place}bottom:12px;${columns}grid-template-rows:minmax(2.5em,1fr) auto auto;gap:8px 12px;${text}`
        : `position:absolute;left:0;right:0;bottom:12px;${text}`;
    textBox.style.cssText = one
      ? 'display:contents;'
      : two
        ? `grid-column:2;grid-row:1;display:flex;flex-direction:column;${scroll}`
        : '';
    // The boxes clip at their padding edge, so each pads out to the ring and takes the same back
    // as negative margin: the buttons stay where they were. Cards add their own 2px margin, so
    // their 4px leaves the same spare pixel at the two ends of the scroll.
    // In one scroll the layers stick beside it, as high as the game, and scroll on their own.
    // Stacked, they are part of it, and come before the cards as they do for Tab.
    layerBox.style.cssText = stacked
      ? `order:-1;padding:${RING_PX}px;`
      : one
        ? `grid-column:1;grid-row:1 / span 6;position:sticky;top:0;align-self:start;box-sizing:border-box;height:100cqh;${scroll}padding:${RING_PX}px;margin:0 -1px;${RING_SCROLL}`
        : two
          ? `grid-column:1;grid-row:1 / span 3;${scroll}padding:${RING_PX}px;margin:-1px;${RING_SCROLL}`
          : '';
    noteEl.style.cssText = `margin:0 auto 6px;max-width:720px;font-size:${uiFont(1)};${two && !one ? 'grid-column:2;grid-row:2;' : ''}`;
    // The order puts the cards after the status line and the fact; Tab still goes layers, cards.
    deckBox.style.cssText = stacked
      ? `order:-1;padding:4px ${RING_PX}px;margin:-4px 0;`
      : one
        ? 'grid-column:2;order:-1;padding:4px;margin:-4px;'
        : two
          ? `grid-column:2;grid-row:3;${scroll}padding:4px;margin:-4px;${RING_SCROLL}`
          : '';
    // The note is a child of the game, or in a very short window the last of the words.
    if (two && this.lowDeck) {
      if (noteEl.parentElement !== textBox) textBox.append(noteEl);
    } else if (noteEl.parentElement !== root) {
      root.insertBefore(noteEl, deckBox);
    }
    for (const words of Array.from(textBox.children)) {
      (words as HTMLElement).style.gridColumn = one && !stacked ? '2' : '';
    }
    const base = two ? TIGHT : ROOMY;
    for (const [i, b] of this.layerBtns.entries()) {
      const rock = rockButton(this.layerBtns.length - 1 - i);
      b.style.cssText = `${base}display:block;margin:2px auto;width:${two ? '100%' : `${LAYER_W}px`};max-width:${LAYER_W}px;${rock}`;
    }
    for (const [id, b] of this.cards) {
      b.style.cssText = base;
      // In one scroll, a card at the top must not show the foot of the one before it.
      if (one) b.style.margin = '4px 2px';
      const pic = b.firstElementChild as HTMLElement | null;
      if (pic) {
        pic.style.cssText = two
          ? 'display:inline;margin-right:8px;'
          : `display:block;font-size:${uiFont(2)};`;
        const art = pic.firstElementChild as SVGElement | null;
        if (art) art.style.cssText = two ? TIGHT_ART : ROOMY_ART;
      }
      this.markCard(id, b);
    }
    // A held hint is a Tab stop only in the one scroll; elsewhere it just keeps any focus it has.
    // A miss whose window shrinks into one scroll afterwards gets the stop here, focus unmoved.
    if (this.status?.hasAttribute?.('tabindex') || (one && this.missHint)) {
      this.makeHintStop(one ? '0' : '-1');
    }
    // The painted rock layers would lie behind the text in two columns.
    this.art?.image.setVisible(!two);
  }

  /** Text size, zoom and window changes resize the stage, the mission line or the game's own box. */
  private watchLayout(): void {
    const root = this.root;
    const stage = root?.parentElement;
    if (!root || !stage) return;
    let frame = 0;
    const later = (): void => {
      // A frame later: resizing what is observed inside the callback raises a window error.
      if (typeof requestAnimationFrame !== 'function') return this.fit();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => this.fit());
    };
    // The canvas can move or rescale with no observed box changing size.
    const scale = this.game.scale;
    scale.on('resize', later);
    let watch: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      watch = new ResizeObserver(later);
      for (const node of [root, stage, ...stage.querySelectorAll('[data-mission]')]) {
        watch.observe(node);
      }
    }
    this.onTeardown(() => {
      scale.off('resize', later);
      watch?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    });
  }

  private fillControls(): void {
    const n = this.deck.length;
    this.cards = new Map();
    this.layerBtns = [];
    this.compactFor = null;
    this.deckBox?.replaceChildren();
    this.layerBox?.replaceChildren();
    // Layers listed top first, like the ground.
    for (let slot = n - 1; slot >= 0; slot--) {
      const b = this.makeButton();
      b.setAttribute('data-fossil-layer', String(slot));
      b.addEventListener('click', () => this.chooseLayer(slot));
      this.layerBtns.push(b);
      this.layerBox?.append(b);
    }
    for (const f of this.deck) {
      const b = this.makeButton();
      b.setAttribute('aria-label', `Fossil: ${f.name}`);
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-disabled', 'false');
      const pic = document.createElement('span');
      pic.setAttribute('aria-hidden', 'true');
      pic.appendChild(fossilSvg(f.id));
      const name = document.createElement('span');
      name.setAttribute('data-fossil-name', '');
      name.textContent = f.name;
      b.append(pic, name);
      b.addEventListener('click', () => this.pick(f.id));
      this.cards.set(f.id, b);
      this.deckBox?.append(b);
    }
  }

  private rebuildDom(): void {
    this.fillControls();
    this.applyLayout(null);
  }

  private bindInput(): void {
    const kb = this.input.keyboard;
    // Arrows only move focus. Enter and Space are left to the focused button, so they never double.
    const handlers: [string, (e?: KeyboardEvent) => void][] = KEYS.map(([name, step]) => [
      `keydown-${name}`,
      (e) => {
        // On words that scroll (the text column, or the held hint), the arrows are the browser's.
        const on = document.activeElement;
        if (this.compactFor !== null && (on === this.status || on === this.textBox)) return;
        // Arrows move focus here, so the page must not scroll.
        e?.preventDefault?.();
        this.moveFocus(step);
      },
    ]);
    for (const [ev, fn] of handlers) kb?.on(ev, fn);
    this.onTeardown(() => {
      for (const [ev, fn] of handlers) kb?.off(ev, fn);
    });
  }

  private moveFocus(step: number): void {
    if (this.isFinished || this.awaitingRetry || this.digging) return;
    const allPlaced = this.deck.every((f) => this.placed(f.id));
    const group: HTMLButtonElement[] =
      this.selected || allPlaced
        ? this.layerBtns
        : this.deck.filter((f) => !this.placed(f.id)).map((f) => this.cards.get(f.id)!);
    if (group.length === 0) return;
    const cur = group.indexOf(document.activeElement as HTMLButtonElement);
    const next =
      cur < 0 ? (step > 0 ? 0 : group.length - 1) : (cur + step + group.length) % group.length;
    group[next]?.focus();
  }
}
