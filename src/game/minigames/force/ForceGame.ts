import { FORCE_LINES, forceProgressLine, forceQuestionLine } from '../../../story/miniGameLines';
import Phaser from 'phaser';
import { DESIGN_HEIGHT } from '../../../core/design';
import { DIRS, makeRound, type Dir, type ForceQuestion } from '../../../core/force';
import { HIT_CSS, uiFont } from '../../../core/uiScale';
import { introLine } from '../introLine';
import { MiniGameScene } from '../MiniGameScene';
import { stillArt, type StillArt, type StillBox } from '../stillArt';
import { winSparkle } from '../winSparkle';

export const FORCE_SCENE_KEY = 'minigame-force';

export const ROUND_LENGTH = 5;
/** Questions in a round after "Try it easier". */
export const GENTLE_ROUND_LENGTH = 3;

const CX = 640;
const CY = 250;
/** How far the wire reaches from the middle, at most: the panel starts below this. */
const WIRE_LEN = 150;
const WOBBLE_PX = 14;
const WOBBLE_MS = 220;
/**
 * The bottom panel starts below the wire's lowest point. The six buttons stay at its foot; the text
 * above them scrolls when it needs more room.
 */
const PANEL_BOTTOM_PX = 12;
const TIGHT_BOTTOM_PX = 2;
const PANEL_ROOM = (100 * (DESIGN_HEIGHT - CY - WIRE_LEN)) / DESIGN_HEIGHT;
const panelMaxHeight = (bottom: number): string => `calc(${PANEL_ROOM.toFixed(2)}% - ${bottom}px)`;

/**
 * Button sizes: the usual ones, the small ones for when the text would get under two lines, the
 * cramped ones for when the small ones leave not even one line, and the squeezed ones for when the
 * cramped panel still reaches over the mission line.
 */
type Size = 'roomy' | 'tight' | 'cramped' | 'squeezed';
/**
 * What only the cramped buttons set, cleared by the other two sizes. It goes last in each: assigning
 * `font` resets the line height.
 */
const UNCRAMPED = { lineHeight: '', verticalAlign: '', textWrap: '' };
const ROOMY_BUTTON = {
  font: 'inherit',
  margin: '4px',
  padding: '10px 16px',
  minWidth: HIT_CSS,
  minHeight: HIT_CSS,
  ...UNCRAMPED,
};
const TIGHT_BUTTON = {
  font: `${uiFont(1)} sans-serif`,
  margin: '1px 4px',
  padding: '0 8px',
  minWidth: '44px',
  minHeight: '44px',
  ...UNCRAMPED,
};
/** The same text size as the small ones, with less space round it. */
const CRAMPED_BUTTON = {
  ...TIGHT_BUTTON,
  margin: '1px 2px',
  padding: '0 6px',
  lineHeight: '1.05',
  verticalAlign: 'top',
  textWrap: 'balance',
};
/**
 * Cramped, with the spare height taken out. The margin under the buttons stays: with the panel's
 * padding and bottom gap it is the room their focus ring needs.
 */
const SQUEEZED_BUTTON = { ...CRAMPED_BUTTON, margin: '0 2px 1px', lineHeight: '0.95' };
/** Cramped, the two long labels wrap, so that the six buttons take two rows and not three. */
const LONG_DIRS: readonly Dir[] = ['into', 'out'];
const WRAPPED_WIDTH = '7em';
/** Two lines of the status text (line-height 1.25), in multiples of its font size. */
const TWO_LINES_EM = 2.5;
/** The least that shows one line of it: the letters, without all of the space between lines. */
const ONE_LINE_EM = 1.15;
/** The line height of the question and the status in the small layouts. */
const LINE_HEIGHT = '1.25';

const LABEL: Record<Dir, string> = {
  up: 'Up',
  down: 'Down',
  left: 'Left',
  right: 'Right',
  into: 'Into the screen',
  out: 'Out of the screen',
};

const SPOKEN: Record<Dir, string> = {
  up: 'up',
  down: 'down',
  left: 'left',
  right: 'right',
  into: 'into the screen',
  out: 'out of the screen',
};

/** Screen directions (y grows downwards) for the in-plane ones. */
const SCREEN: Partial<Record<Dir, readonly [number, number]>> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

const NUMBER_KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX'] as const;
const ARROW_KEYS: readonly [string, number][] = [
  ['UP', -1],
  ['LEFT', -1],
  ['DOWN', 1],
  ['RIGHT', 1],
];

const LEGEND_LINE =
  'A dot ● means the field or current points out of the screen, at you. A cross ✕ means it points into the screen.';

export const WRONG_HINT =
  'Not quite. Make a corner with your left hand. Pointer: field, N to S. Middle: current. Thumb: which way the wire moves.';

export const RETRY_LEAD = 'No problem, try this one again. ';

const ASK = 'Which way is the wire pushed?';
/** Status line when the miss panel opens: its focused button already reads the hint out. */
const WRONG_SHORT = 'Not quite.';
/** The page's colour (index.html), for the one solid back the panel ever has. */
const PAGE_COLOUR = '#0b0e2a';

/** Off the screen for the eyes, still read by screen readers. */
const HEARD_ONLY =
  'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;';

// --- pictures -------------------------------------------------------------------------------

type Graphics = Phaser.GameObjects.Graphics;
type Point = readonly [number, number];

const FIELD_SPACING = 90;
/** The rows of a field that points up or down, drawn closer to leave room for the poles. */
const CLOSE_ROWS = 78;
const FIELD_ROWS = [-1, 0, 1] as const;
const FIELD_COLS = [-3, -2, -1, 0, 1, 2, 3] as const;
/** Radius of a dot or cross marker; an arrow marker is twice this long. */
const MARK_R = 19;
const MARK_BOX: StillBox = { x: -26, y: -26, width: 52, height: 52 };

/** The drawn wire is a little shorter than WIRE_LEN, to stay off the mission line in small windows. */
const TUBE_HALF = 138;
const TUBE_WIDTH = 22;
/** Radius of a wire seen end on. */
const END_R = 30;
const END_BOX: StillBox = { x: -40, y: -40, width: 80, height: 80 };
const ALONG_BOX: StillBox = { x: -148, y: -32, width: 296, height: 64 };
const UPRIGHT_BOX: StillBox = { x: -32, y: -148, width: 64, height: 296 };

/** The picture's top and foot at full size: an upright wire, with its outline and shadow. */
const PICTURE_TOP = CY - TUBE_HALF - 2;
const PICTURE_BOTTOM = CY + TUBE_HALF + 8;
/** Design px kept clear between the mission line and the picture. */
const MISSION_GAP = 4;
/** Smaller than this the marks are hard to see: the mission line gets a solid back instead. */
const MIN_PICTURE_SCALE = 0.4;
/** Where the picture is drawn: how big, the height of its middle, and whether the magnet fits. */
const FULL_SIZE = { scale: 1, y: CY, magnet: true };

/**
 * A pole piece: from the picture's middle to its face, how deep it is, and half the face's length.
 * The poles stay inside the picture's top and foot, so they need no room of their own.
 */
const SIDE_POLE = { inner: 302, depth: 86, half: 124 };
const END_POLE = { inner: 101, depth: 39, half: 306 };
/** A field into or out of the screen: half the width and height of the pole face behind. */
const POLE_FACE = { x: 326, y: 136 };
const MAGNET_BOX: StillBox = { x: -396, y: -146, width: 792, height: 292 };

/** Soft blues for the field, warm copper for the wire, cream for what flows in it. */
const SHADOW = 0x040618;
const FIELD_RIM = 0x6f97e6;
const FIELD_FACE = 0x1a285a;
const FIELD_LIGHT = 0xc4d8ff;
const FIELD_SIGN = 0xdce8ff;
const FIELD_ARROW = 0x8db4f7;
const COPPER = 0xd07d39;
const COPPER_SHADE = 0x9c5124;
const COPPER_LIGHT = 0xffcf94;
const COPPER_EDGE = 0x3b1b10;
const COPPER_FACE = 0x6e3218;
const CREAM = 0xfff0bc;
const CREAM_SHADE = 0xf0c96e;
/** High contrast: white field and yellow wire on black, outlines only, no shade. */
const HC_FIELD = 0xffffff;
const HC_WIRE = 0xffff00;
const HC_BACK = 0x000000;

/**
 * The two ends of the magnet differ in shape and marks as well as colour: north has a round back
 * and one band, south a flatter back and two. The red is a soft one, well short of saturated.
 */
interface Pole {
  readonly body: number;
  readonly shade: number;
  readonly shine: number;
  /** The radius of the two corners away from the field: for a deep pole and for a thin one. */
  readonly back: { readonly deep: number; readonly thin: number };
  /** The pole face seen from the front: its corner radius. */
  readonly face: number;
  /** The bands near each end of the face: how far in from the end, and how wide. */
  readonly bands: readonly (readonly [number, number])[];
}
const NORTH: Pole = {
  body: 0xc8636b,
  shade: 0x9d4356,
  shine: 0xf0a9a6,
  back: { deep: 46, thin: 32 },
  face: 60,
  bands: [[40, 12]],
};
const SOUTH: Pole = {
  body: 0x4a78c2,
  shade: 0x32558f,
  shine: 0x9cc0f5,
  back: { deep: 18, thin: 12 },
  face: 14,
  bands: [
    [30, 6],
    [43, 6],
  ],
};
const STEEL = 0xd3d9e8;
const STEEL_SHADE = 0x99a3bd;
const BAND = 0xf3f4e0;
const OUTLINE = 0x15101f;
/** The corners next to the field. */
const FRONT_RADIUS = 6;

/** Graphics only reads x and y, though its types ask for Vector2. */
const vectors = (points: readonly Point[]): Phaser.Math.Vector2[] =>
  points.map(([x, y]) => ({ x, y })) as Phaser.Math.Vector2[];

/** A polygon grown by `r`, with round corners, in the current fill colour. */
function roundedShape(g: Graphics, points: readonly Point[], r: number): void {
  g.fillPoints(vectors(points), true);
  points.forEach(([x1, y1], i) => {
    const [x2, y2] = points[(i + 1) % points.length]!;
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const nx = (-(y2 - y1) / len) * r;
    const ny = ((x2 - x1) / len) * r;
    g.fillPoints(
      vectors([
        [x1 + nx, y1 + ny],
        [x2 + nx, y2 + ny],
        [x2 - nx, y2 - ny],
        [x1 - nx, y1 - ny],
      ]),
      true,
    );
    g.fillCircle(x1, y1, r);
  });
}

/** The cross for "into the screen", with round ends, in one colour. */
function cross(g: Graphics, reach: number, width: number, colour: number): void {
  g.lineStyle(width, colour, 1);
  g.lineBetween(-reach, -reach, reach, reach);
  g.lineBetween(-reach, reach, reach, -reach);
  g.fillStyle(colour, 1);
  for (const x of [-reach, reach]) for (const y of [-reach, reach]) g.fillCircle(x, y, width / 2);
}

/** A highlight round the upper left of a circle, where the light falls. */
function glint(g: Graphics, r: number, width: number, colour: number): void {
  g.lineStyle(width, colour, 0.95);
  g.beginPath();
  g.arc(0, 0, r, Math.PI * 1.02, Math.PI * 1.55);
  g.strokePath();
}

/** A field arrow centred on (dx, dy): a round-ended shaft and a soft-cornered head. */
function fieldArrow(g: Graphics, [vx, vy]: Point, dx: number, dy: number, colour: number): void {
  const at = (along: number, side: number): Point => [
    dx + vx * along - vy * side,
    dy + vy * along + vx * side,
  ];
  g.fillStyle(colour, 1);
  roundedShape(g, [at(-18, 0), at(5, 0)], 3.2);
  roundedShape(g, [at(16, 0), at(2, 10), at(2, -10)], 3);
}

/** One field marker about (0, 0): an arrow, a dot (out of the screen) or a cross (into it). */
function paintMark(g: Graphics, dir: Dir, plain: boolean): void {
  const v = SCREEN[dir];
  if (v) {
    if (!plain) {
      fieldArrow(g, v, 2, 3, SHADOW);
      fieldArrow(g, v, 0, 0, FIELD_ARROW);
      // The same shine as the other markers, along the shaft's upper or left side.
      const [sx, sy] = [-Math.abs(v[1]) * 1.3, -Math.abs(v[0]) * 1.3];
      g.lineStyle(1.8, FIELD_LIGHT, 1);
      g.lineBetween(v[0] * -16 + sx, v[1] * -16 + sy, sx, sy);
      return;
    }
    const at = (along: number, side: number): Point => [
      v[0] * along - v[1] * side,
      v[1] * along + v[0] * side,
    ];
    g.lineStyle(3, HC_FIELD, 1);
    for (const [from, to] of [
      [at(-MARK_R, 0), at(MARK_R, 0)],
      [at(MARK_R, 0), at(MARK_R / 2, MARK_R / 2)],
      [at(MARK_R, 0), at(MARK_R / 2, -MARK_R / 2)],
    ] as const)
      g.lineBetween(from[0], from[1], to[0], to[1]);
    return;
  }
  if (plain) {
    g.fillStyle(HC_BACK, 1);
    g.fillCircle(0, 0, MARK_R);
    g.lineStyle(3, HC_FIELD, 1);
    g.strokeCircle(0, 0, MARK_R - 2);
  } else {
    g.fillStyle(SHADOW, 0.5);
    g.fillCircle(2, 3, MARK_R);
    g.fillStyle(FIELD_RIM, 1);
    g.fillCircle(0, 0, MARK_R);
    g.fillStyle(FIELD_FACE, 1);
    g.fillCircle(0, 0, MARK_R - 3.5);
    glint(g, MARK_R - 1.8, 2, FIELD_LIGHT);
  }
  const sign = plain ? HC_FIELD : FIELD_SIGN;
  if (dir === 'out') {
    g.fillStyle(sign, 1);
    g.fillCircle(0, 0, 7);
  } else cross(g, 7, plain ? 3 : 4.5, sign);
}

/** One pole piece, painted already turned: `side` points from the field's middle to the pole. */
function paintPole(g: Graphics, pole: Pole, [sx, sy]: Point, plain: boolean): void {
  const flat = sx === 0;
  const { inner, depth, half } = flat ? END_POLE : SIDE_POLE;
  const back = flat ? pole.back.thin : pole.back.deep;
  const sign = flat ? sy : sx;
  /** The rectangle from `from` to `to` in depth, `a` to `b` along the face. */
  const rect = (
    from: number,
    to: number,
    a: number,
    b: number,
  ): [number, number, number, number] => {
    const near = sign > 0 ? from : -to;
    return flat ? [a, near, b - a, to - from] : [near, a, to - from, b - a];
  };
  /** Corner radii: `front` for the two next to the field, `rear` for the other two. */
  const radii = (
    front: number,
    rear: number,
  ): Phaser.Types.GameObjects.Graphics.RoundedRectRadius => {
    // The two corners at the low end of the depth axis, which is x or y.
    const low = sign > 0 ? front : rear;
    const high = sign > 0 ? rear : front;
    return flat
      ? { tl: low, tr: low, bl: high, br: high }
      : { tl: low, bl: low, tr: high, br: high };
  };
  const whole = rect(inner, inner + depth, -half, half);
  const corners = radii(FRONT_RADIUS, back);
  /** How deep the steel end is. */
  const tip = Math.round(depth * 0.22) + 2;
  const steel = rect(inner, inner + tip, -half, half);
  const bands = pole.bands.flatMap(([inset, wide]) => [
    [-half + inset, wide] as const,
    [half - inset - wide, wide] as const,
  ]);
  if (plain) {
    g.fillStyle(HC_BACK, 1);
    g.fillRoundedRect(...whole, corners);
    g.lineStyle(3, HC_FIELD, 1);
    g.strokeRoundedRect(...whole, corners);
    g.strokeRoundedRect(...steel, radii(FRONT_RADIUS, 0));
    for (const [at, wide] of bands) {
      const [x, y, w, h] = rect(inner + tip, inner + depth, at + wide / 2, at + wide / 2);
      g.lineBetween(x, y, x + w, y + h);
    }
    return;
  }
  const [x, y, w, h] = whole;
  g.fillStyle(SHADOW, 0.5);
  g.fillRoundedRect(x + 3, y + 4, w, h, corners);
  g.fillStyle(OUTLINE, 1);
  g.fillRoundedRect(x - 2.5, y - 2.5, w + 5, h + 5, radii(FRONT_RADIUS + 2.5, back + 2.5));
  // One shadow step: the shade shows where the lit shape, short of it, leaves it bare.
  g.fillStyle(pole.shade, 1);
  g.fillRoundedRect(x, y, w, h, corners);
  g.fillStyle(pole.body, 1);
  g.fillRoundedRect(x, y, w - (flat ? 3 : 7), h - (flat ? 6 : 4), corners);
  // The shine, high or left, between the bands.
  g.fillStyle(pole.shine, 1);
  if (flat) g.fillRoundedRect(-half + 66, y + (sign > 0 ? tip + 3 : 4), 150, 5, 2.5);
  else g.fillRoundedRect(x + (sign > 0 ? tip + 10 : 12), y + 62, 10, 44, 5);
  g.fillStyle(BAND, 1);
  for (const [at, wide] of bands) g.fillRect(...rect(inner + tip, inner + depth, at, at + wide));
  // The steel end that faces the field.
  g.fillStyle(STEEL_SHADE, 1);
  g.fillRoundedRect(...steel, radii(FRONT_RADIUS, 0));
  g.fillStyle(STEEL, 1);
  g.fillRoundedRect(
    steel[0],
    steel[1],
    steel[2] - 4,
    steel[3] - (flat ? 3 : 4),
    radii(FRONT_RADIUS, 0),
  );
}

/** A field into or out of the screen: one faint pole face behind the marks. */
function paintFace(g: Graphics, pole: Pole, plain: boolean): void {
  /** One ring for north, two for south. */
  const rings = pole.bands.map((_, i) => i * 11);
  const rect = (inset: number): [number, number, number, number, number] => [
    inset - POLE_FACE.x,
    inset - POLE_FACE.y,
    2 * (POLE_FACE.x - inset),
    2 * (POLE_FACE.y - inset),
    pole.face - inset / 2,
  ];
  if (plain) {
    g.lineStyle(3, HC_FIELD, 1);
    for (const inset of rings) g.strokeRoundedRect(...rect(inset));
    return;
  }
  g.fillStyle(pole.body, 0.17);
  g.fillRoundedRect(...rect(0));
  g.lineStyle(5, pole.body, 0.75);
  for (const inset of rings) g.strokeRoundedRect(...rect(inset));
}

/**
 * The magnet: a north pole where the field starts and a south pole where it ends. Into or out of
 * the screen the near pole would hide the picture, so only the far one is drawn, behind it.
 */
function paintMagnet(g: Graphics, field: Dir, plain: boolean): void {
  const v = SCREEN[field];
  if (!v) {
    paintFace(g, field === 'out' ? NORTH : SOUTH, plain);
    return;
  }
  paintPole(g, NORTH, [-v[0], -v[1]], plain);
  paintPole(g, SOUTH, v, plain);
}

/** A wire seen end on: a copper ring, with a big dot or cross for the way the current goes. */
function paintWireEnd(g: Graphics, current: Dir, plain: boolean): void {
  if (plain) {
    g.fillStyle(HC_BACK, 1);
    g.fillCircle(0, 0, END_R + 3);
    g.lineStyle(6, HC_WIRE, 1);
    g.strokeCircle(0, 0, END_R);
  } else {
    g.fillStyle(SHADOW, 0.5);
    g.fillCircle(3, 6, END_R + 3);
    g.fillStyle(COPPER_EDGE, 1);
    g.fillCircle(0, 0, END_R + 3);
    // One shadow step: the shade shows where the lit disc, moved up and left, leaves it bare.
    g.fillStyle(COPPER_SHADE, 1);
    g.fillCircle(0, 0, END_R);
    g.fillStyle(COPPER, 1);
    g.fillCircle(-2.5, -2.5, END_R - 3.5);
    g.fillStyle(COPPER_FACE, 1);
    g.fillCircle(0, 0, END_R - 10);
    glint(g, END_R - 5, 4, COPPER_LIGHT);
  }
  const sign = plain ? HC_WIRE : CREAM;
  if (current === 'out') {
    g.fillStyle(sign, 1);
    g.fillCircle(0, 0, 9.5);
  } else cross(g, 9, plain ? 6 : 6.5, sign);
}

/** A straight wire along the screen direction `v`, with a big arrowhead on it. */
function paintWire(g: Graphics, v: Point, plain: boolean): void {
  const upright = v[0] === 0;
  /** A rounded bar from `from` to `to` along the wire, `near` to `far` across it. */
  const bar = (from: number, to: number, near: number, far: number): void => {
    const long = to - from;
    const wide = far - near;
    g.fillRoundedRect(
      upright ? near : from,
      upright ? from : near,
      upright ? wide : long,
      upright ? long : wide,
      Math.min(long, wide) / 2,
    );
  };
  const half = TUBE_WIDTH / 2;
  /** Where the tube's own rounded rectangle lies, for the shadow and the outline. */
  const rect: readonly [number, number, number, number] = upright
    ? [-half, -TUBE_HALF, TUBE_WIDTH, TUBE_HALF * 2]
    : [-TUBE_HALF, -half, TUBE_HALF * 2, TUBE_WIDTH];
  if (plain) {
    g.fillStyle(HC_BACK, 1);
    bar(-TUBE_HALF, TUBE_HALF, -half, half);
    g.lineStyle(6, HC_WIRE, 1);
    g.strokeRoundedRect(...rect, half);
  } else {
    g.fillStyle(SHADOW, 0.45);
    g.fillRoundedRect(rect[0] + 3, rect[1] + 7, rect[2], rect[3], half);
    g.fillStyle(COPPER, 1);
    bar(-TUBE_HALF, TUBE_HALF, -half, half);
    // Lit from the upper left: the shade lies low or right, the shine high or left.
    g.fillStyle(COPPER_SHADE, 1);
    bar(-TUBE_HALF + 4, TUBE_HALF - 4, 2, half);
    g.fillStyle(COPPER_LIGHT, 1);
    bar(-TUBE_HALF + 9, TUBE_HALF - 30, -half + 3.5, -half + 8);
    bar(TUBE_HALF - 24, TUBE_HALF - 11, -half + 3.5, -half + 8);
    g.lineStyle(3.5, COPPER_EDGE, 1);
    g.strokeRoundedRect(...rect, half);
  }
  // The current: tip ahead, two wings wider than the wire, a notch behind.
  const at = (along: number, side: number): Point => [
    v[0] * along - v[1] * side,
    v[1] * along + v[0] * side,
  ];
  const head: Point[] = [at(27, 0), at(-18, 24), at(-6, 0), at(-18, -24)];
  if (plain) {
    g.fillStyle(HC_BACK, 1);
    roundedShape(g, head, 6);
    g.fillStyle(HC_WIRE, 1);
    roundedShape(g, head, 1);
    return;
  }
  g.fillStyle(COPPER_EDGE, 1);
  roundedShape(g, head, 4.5);
  g.fillStyle(CREAM, 1);
  roundedShape(g, head, 1);
  // The wing that faces down or right is in shade.
  const low = v[0] - v[1] > 0 ? 24 : -24;
  g.fillStyle(CREAM_SHADE, 1);
  g.fillPoints(vectors([at(25, 0), at(-6, 0), at(-17, low * 0.95)]), true);
}

/** True when the marker at this place in the grid lies behind the wire, so it is not shown. */
function behindWire(current: Dir, col: number, row: number): boolean {
  const v = SCREEN[current];
  if (!v) return col === 0 && row === 0;
  return v[0] === 0 ? col === 0 : row === 0 && Math.abs(col) * FIELD_SPACING < TUBE_HALF;
}

interface Pictures {
  readonly magnet: StillArt;
  readonly mark: StillArt;
  /** The marker's images, one for each place in the grid. */
  readonly field: readonly { col: number; row: number; image: Phaser.GameObjects.Image }[];
  readonly wire: StillArt;
  /** What the pictures show now. */
  shown: { field: Dir; current: Dir };
}

/**
 * Ch09 motor push: each question shows a wire with a current and a magnetic field; the child
 * picks the push direction from six buttons (or keys 1 to 6). Five right answers win (three after
 * "Try it easier"). The first wrong push in an attempt is free: it only shows the hint. The next
 * one opens the shared miss panel; Try again keeps the question the child was on.
 */
export class ForceGame extends MiniGameScene {
  private questions: ForceQuestion[] = [];
  private index = 0;
  private art: Pictures | null = null;
  private highContrast = false;
  private wobble = { k: 0 };
  /** The way the wobble goes: the push just found, never the one still being asked for. */
  private nudge: Point = [0, 0];
  private place = FULL_SIZE;
  /** The question just answered, still in the picture while its wire wobbles. */
  private held: ForceQuestion | null = null;
  private root: HTMLElement | null = null;
  private status: HTMLElement | null = null;
  private questionEl: HTMLElement | null = null;
  private progressEl: HTMLElement | null = null;
  private dirBtns: HTMLButtonElement[] = [];
  /** The part of the panel that scrolls, above the buttons. */
  private textEl: HTMLElement | null = null;
  /** The line last scrolled into view. */
  private shown: HTMLElement | null = null;
  /** The button size in use; smaller ones leave room for the text. */
  private size: Size = 'roomy';
  /** True while the shared miss panel is open: picks are ignored then. */
  private panelOpen = false;
  /** The first wrong push in each attempt is free (hint only, no panel). */
  private freeMissUsed = false;

  constructor() {
    super(FORCE_SCENE_KEY);
  }

  protected build(): void {
    this.questions = makeRound(this.miniInit.seed, this.roundLength);
    this.index = 0;
    this.panelOpen = false;
    this.freeMissUsed = false;
    this.wobble = { k: 0 };
    this.nudge = [0, 0];
    this.place = FULL_SIZE;
    this.held = null;
    this.size = 'roomy';
    this.highContrast =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
    this.art = this.paintPictures();
    this.placeField();
    this.buildDom();
    // A closed hint leaves the focus on the Hint button.
    this.scrollFrom('[data-hint-button]');
    this.bindInput();
    this.onTeardown(() => {
      this.tweens.killTweensOf(this.wobble);
      // The baked pictures remove themselves on shutdown (stillArt).
      this.art = this.held = null;
      this.root = this.status = this.questionEl = this.progressEl = null;
      this.textEl = this.shown = null;
      this.dirBtns = [];
    });
    this.showQuestion('');
    this.focusFirst();
  }

  protected resetAttempt(): void {
    this.endWobble();
    this.panelOpen = false;
    this.freeMissUsed = false;
    // "Try it easier" shortens the round: the first questions of the same seed stay the same.
    const len = this.roundLength;
    if (this.questions.length > len) this.questions = this.questions.slice(0, len);
    this.index = Math.min(this.index, this.questions.length - 1);
    this.showQuestion(RETRY_LEAD);
    this.focusFirst();
  }

  protected override onReducedMotionChange(on: boolean): void {
    if (on) this.endWobble();
    else this.draw();
  }

  /** Switched from the pause menu: paint the pictures again, and any back behind the words. */
  protected override onHighContrastChange(on: boolean): void {
    this.highContrast = on;
    // Mid-wobble this repaints the answered picture where it stands, and the wobble goes on.
    this.draw(true);
    // Only recolour a back that is there: measuring again could move the picture.
    const mission = this.missionNode();
    if (mission?.style.background) this.backLine(mission, true);
    if (this.root && this.isCramped) this.root.style.background = this.backColour;
  }

  // --- play ---------------------------------------------------------------------------------

  private get roundLength(): number {
    return this.miniInit.difficulty === 'gentle' ? GENTLE_ROUND_LENGTH : ROUND_LENGTH;
  }

  private get question(): ForceQuestion {
    return this.questions[Math.min(this.index, this.questions.length - 1)]!;
  }

  private choose(dir: Dir): void {
    if (this.isFinished || this.panelOpen) return;
    // A press while the answered picture is still up only brings in the new one: nothing is judged
    // against a picture the child has not seen.
    const unseen = this.held !== null;
    this.endWobble();
    if (unseen) return;
    const q = this.question;
    if (dir !== q.answer) {
      if (!this.freeMissUsed) {
        // The first wrong push in each attempt is free: hint only, no panel.
        this.freeMissUsed = true;
        this.say(`${WRONG_HINT} `, ASK);
        this.revealHint();
        return;
      }
      this.say(WRONG_SHORT);
      this.panelOpen = true;
      this.missed();
      return;
    }
    this.index += 1;
    this.pushWire(q);
    if (this.index >= this.questions.length) {
      this.syncProgress();
      this.draw();
      this.say(FORCE_LINES.won);
      this.reveal(this.status);
      winSparkle(this, CX, this.place.y, !!this.miniInit.reducedMotion);
      this.win();
      // The win moved the focus to Keep going.
      this.scrollFrom('[data-keep-going]');
      return;
    }
    this.showQuestion(`Yes! The wire is pushed ${SPOKEN[q.answer]}. `);
  }

  /**
   * A small wobble of the wire the way it is pushed; reduced motion changes state instantly. A wire
   * that visibly moves keeps its own picture until it is still, though the words move on at once.
   */
  private pushWire(q: ForceQuestion): void {
    if (this.miniInit.reducedMotion) return;
    const v = SCREEN[q.answer];
    this.nudge = v ?? [0, 0];
    // Into or out of the screen nothing moves, and after the last question there is no next one.
    if (v && this.index < this.questions.length) this.held = q;
    this.tweens.add({
      targets: this.wobble,
      k: 1,
      duration: WOBBLE_MS,
      yoyo: true,
      onUpdate: () => this.draw(),
      onComplete: () => this.settle(),
    });
  }

  /** Stops a wobble part way and shows the picture of the question being asked. */
  private endWobble(): void {
    this.tweens.killTweensOf(this.wobble);
    this.settle();
  }

  private settle(): void {
    this.wobble.k = 0;
    this.held = null;
    this.draw();
  }

  private describe(q: ForceQuestion): string {
    return `The current flows ${SPOKEN[q.current]}. The magnetic field points ${SPOKEN[q.field]}. ${ASK}`;
  }

  private showQuestion(lead: string): void {
    const q = this.question;
    if (this.questionEl) this.questionEl.textContent = this.describe(q);
    this.syncProgress();
    // The description is already on screen in the question line, so the status only voices it.
    this.say(forceQuestionLine(lead, this.index + 1, this.questions.length, ''), this.describe(q));
    this.reveal(this.questionEl);
    this.draw();
  }

  /** Scrolls long text so `el` is at its top; does nothing while everything fits. */
  private reveal(el: HTMLElement | null): void {
    this.shown = el;
    if (this.textEl && el) this.textEl.scrollTop = el.offsetTop ?? 0;
  }

  /** Keeps the question in view with the hint when there is room for both. */
  private revealHint(): void {
    const { textEl: text, questionEl: q, status: s } = this;
    if (!text || !q || !s) return;
    const both = s.offsetTop + s.offsetHeight - q.offsetTop <= text.clientHeight;
    this.reveal(both ? q : s);
  }

  private get overflows(): boolean {
    const text = this.textEl;
    return !!text && text.scrollHeight > text.clientHeight;
  }

  /** The rendered lines of the text box, top to bottom, measured from the top of its content. */
  private lines(text: HTMLElement): { top: number; bottom: number }[] {
    const from = text.getBoundingClientRect().top - text.scrollTop;
    const range = document.createRange();
    return Array.from(text.children)
      .flatMap((p) => {
        // The status's second part is heard only.
        const seen = p === this.status ? p.firstElementChild : p;
        if (!seen) return [];
        range.selectNodeContents(seen);
        return Array.from(range.getClientRects(), (r) => ({
          top: r.top - from,
          bottom: r.bottom - from,
        }));
      })
      .sort((a, b) => a.top - b.top);
  }

  /**
   * Scrolls on or back by a box less about a line, to the top of a line, so that no line is skipped
   * even where the box holds only one. 1px allows for rounded scroll positions.
   */
  private page(way: 1 | -1): void {
    const text = this.textEl;
    if (!text) return;
    const now = text.scrollTop;
    const room = text.clientHeight + 1;
    const lines = this.lines(text);
    if (way > 0) {
      const ahead = lines.filter((l) => l.top > now + 1);
      // The last line that is whole in the box goes to its head.
      const next = ahead.filter((l) => l.bottom <= now + room).at(-1) ?? ahead[0];
      if (next) text.scrollTop = next.top;
      return;
    }
    const behind = lines.filter((l) => l.top < now - 1);
    // The line at the head of the box goes to its foot.
    const head = lines.find((l) => l.top >= now - 1);
    const next = behind.find((l) => head && head.bottom - l.top <= room) ?? behind.at(-1);
    text.scrollTop = next?.top ?? 0;
  }

  /** Page Down and Page Up on the game's buttons, which cannot scroll themselves, scroll the text. */
  private readonly scrollByKey = (event: KeyboardEvent): void => {
    const way = event.key === 'PageDown' ? 1 : event.key === 'PageUp' ? -1 : 0;
    if (!way || event.altKey || event.ctrlKey || event.metaKey || !this.overflows) return;
    event.preventDefault();
    this.page(way);
  };

  /**
   * One notch of a mouse wheel is more than a small box holds, so it moves as Page Down does. A
   * step of a line or less (a touchpad), or one that keeps a line of a tall box in view, scrolls
   * as usual; Ctrl and wheel zooms.
   */
  private readonly scrollByWheel = (event: WheelEvent): void => {
    const text = this.textEl;
    if (!text || !event.deltaY || event.ctrlKey || !this.overflows) return;
    // deltaMode 0 counts pixels; Firefox counts lines.
    if (event.deltaMode === 0) {
      const tallest = Math.max(0, ...this.lines(text).map((l) => l.bottom - l.top));
      if (Math.abs(event.deltaY) <= Math.max(text.clientHeight - tallest, tallest)) return;
    }
    event.preventDefault();
    this.page(event.deltaY > 0 ? 1 : -1);
  };

  /** The Page keys work on a button outside this game's panel too, one the base puts on the stage. */
  private scrollFrom(selector: string): void {
    const button = this.root?.parentElement?.querySelectorAll<HTMLElement>(selector)[0];
    button?.addEventListener('keydown', this.scrollByKey);
    this.onTeardown(() => button?.removeEventListener('keydown', this.scrollByKey));
  }

  /** Focus a button without moving the text the child is reading. */
  private focusFirst(): void {
    this.dirBtns[0]?.focus({ preventScroll: true });
    this.reveal(this.questionEl);
  }

  /** Picks the button size that fits. The text takes the pointer only while it scrolls. */
  private fitPanel(): void {
    const { textEl: text, status } = this;
    if (!text || !status) return;
    const top = text.scrollTop;
    const wasSize = this.size;
    const em =
      typeof getComputedStyle === 'function' ? parseFloat(getComputedStyle(status).fontSize) : 0;
    const under = (lines: number): boolean =>
      text.clientHeight < Math.min(text.scrollHeight, lines * em);
    this.layOut('roomy');
    if (under(TWO_LINES_EM)) this.layOut('tight');
    if (under(ONE_LINE_EM)) this.layOut('cramped');
    if (this.size === 'cramped' && this.overMissionLine()) this.layOut('squeezed');
    // Measuring can move the scroll position: put it back, or find the line again in a new layout.
    if (this.size === wasSize) text.scrollTop = top;
    else this.reveal(this.shown);
    text.style.pointerEvents = text.scrollHeight > text.clientHeight ? 'auto' : 'none';
    this.fitPicture();
  }

  private missionNode(): HTMLElement | undefined {
    return this.root?.parentElement?.querySelectorAll<HTMLElement>('[data-mission]')[0];
  }

  private get isCramped(): boolean {
    return this.size === 'cramped' || this.size === 'squeezed';
  }

  /** True when the panel starts above the mission line's bottom edge. */
  private overMissionLine(): boolean {
    const root = this.root;
    const mission = this.missionNode();
    // False in a test double with no layout.
    return !!root && !!mission && root.offsetTop < mission.offsetTop + mission.offsetHeight;
  }

  private backLine(mission: HTMLElement, backed: boolean): void {
    mission.style.background = backed ? this.backColour : '';
    // Only behind the words, not the side padding under Hint and Menu. Set after `background`,
    // which resets it.
    mission.style.backgroundClip = backed ? 'content-box' : '';
  }

  /** The solid colour put behind words that would otherwise lie on the picture. */
  private get backColour(): string {
    return this.highContrast ? '#000' : PAGE_COLOUR;
  }

  /**
   * Keeps the picture off the mission line: moved down, and made smaller where the panel leaves too
   * little room. Where no readable picture would fit, the line gets a solid back instead.
   */
  private fitPicture(): void {
    const root = this.root;
    const overlay = root?.parentElement;
    const mission = this.missionNode();
    if (!root || !overlay || !mission) return;
    // The overlay covers the canvas exactly, so its pixels scale straight to design pixels.
    const k = DESIGN_HEIGHT / overlay.clientHeight;
    const top = (mission.offsetTop + mission.offsetHeight) * k + MISSION_GAP;
    const bottom = Math.min(CY + WIRE_LEN, root.offsetTop * k);
    if (!Number.isFinite(top + bottom)) return;
    let place = FULL_SIZE;
    let backed = false;
    if (top > PICTURE_TOP) {
      const scale = Math.min(1, (bottom - top) / (PICTURE_BOTTOM - PICTURE_TOP));
      if (scale >= MIN_PICTURE_SCALE)
        place = { scale, y: top + (CY - PICTURE_TOP) * scale, magnet: true };
      // No room: the words lie over the picture, and the magnet is left out.
      else {
        backed = true;
        place = { ...FULL_SIZE, magnet: false };
      }
    }
    this.backLine(mission, backed);
    const { scale, y, magnet } = this.place;
    if (place.scale === scale && place.y === y && place.magnet === magnet) return;
    this.place = place;
    this.placeField();
    this.endWobble();
  }

  private layOut(size: Size): void {
    const { root, textEl, questionEl } = this;
    if (!root || !textEl || !questionEl) return;
    this.size = size;
    const small = size !== 'roomy';
    const cramped = this.isCramped;
    const squeezed = size === 'squeezed';
    const bottom = small ? TIGHT_BOTTOM_PX : PANEL_BOTTOM_PX;
    Object.assign(root.style, {
      bottom: `${bottom}px`,
      // Cramped, the panel is as tall as one line and the buttons need, over the foot of the wire.
      maxHeight: cramped ? 'none' : panelMaxHeight(bottom),
      // It may then reach the mission line too: a solid back keeps the two texts apart.
      background: cramped ? this.backColour : '',
      // The 2px of the panel's own style, but none above the words when squeezed.
      paddingTop: squeezed ? '0' : '2px',
    });
    // One line of the status text's size at its line height; the rest scrolls.
    const line = squeezed ? String(ONE_LINE_EM) : LINE_HEIGHT;
    Object.assign(textEl.style, {
      flex: cramped ? 'none' : '',
      height: cramped ? uiFont(Number(line)) : '',
    });
    Object.assign(questionEl.style, {
      fontSize: small ? uiFont(1) : '',
      lineHeight: small ? line : '',
    });
    if (this.status) this.status.style.lineHeight = line;
    const look = squeezed
      ? SQUEEZED_BUTTON
      : cramped
        ? CRAMPED_BUTTON
        : small
          ? TIGHT_BUTTON
          : ROOMY_BUTTON;
    this.dirBtns.forEach((b, i) => {
      const wrap = cramped && LONG_DIRS.includes(DIRS[i]!);
      Object.assign(b.style, look, { maxWidth: wrap ? WRAPPED_WIDTH : '' });
    });
    this.clearPrivacyLink();
  }

  /** Keeps the buttons out from under the fixed Privacy link in the bottom-right corner. */
  private clearPrivacyLink(): void {
    const box = this.dirBtns[0]?.parentElement;
    if (!box) return;
    box.style.paddingRight = '';
    const link = document.getElementById?.('privacy-link')?.getBoundingClientRect();
    if (!link) return;
    const under = this.dirBtns.some((b) => {
      const r = b.getBoundingClientRect();
      return (
        r.right > link.left && r.left < link.right && r.bottom > link.top && r.top < link.bottom
      );
    });
    if (under)
      box.style.paddingRight = `${Math.ceil(box.getBoundingClientRect().right - link.left)}px`;
  }

  /** Text size, zoom, window and status changes all resize the panel or one of its parts. */
  private watchPanel(nodes: HTMLElement[]): void {
    let frame = 0;
    const later = (): void => {
      // A frame later: resizing what is observed inside the callback raises a window error.
      if (typeof requestAnimationFrame !== 'function') return this.fitPanel();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => this.fitPanel());
    };
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later);
    for (const node of nodes) watch?.observe(node);
    // The observer ignores position changes, so a moved canvas is heard here. That is a window
    // resize, which also ends a wobble; the observer's own calls follow every new question.
    const moved = (): void => {
      this.endWobble();
      later();
    };
    this.game.scale.on('resize', moved);
    this.onTeardown(() => {
      watch?.disconnect();
      this.game.scale.off('resize', moved);
      if (frame) cancelAnimationFrame(frame);
    });
  }

  private syncProgress(): void {
    if (this.progressEl)
      this.progressEl.textContent = forceProgressLine(this.index, this.questions.length);
  }

  /** Speaks `shown` then `heardOnly` in the one live region; only `shown` appears on screen. */
  private say(shown: string, heardOnly = ''): void {
    if (!this.status) return;
    const parts = [shown, heardOnly].map((text) => {
      const span = document.createElement('span');
      span.textContent = text;
      return span;
    });
    parts[1]!.style.cssText = HEARD_ONLY;
    this.status.replaceChildren(...parts);
  }

  // --- drawing ------------------------------------------------------------------------------

  /**
   * Bakes the pictures of the first question: the magnet, a field marker, shown many times, and
   * the wire.
   */
  private paintPictures(): Pictures {
    const { field, current } = this.question;
    // The magnet, then the field, then the wire, each over the one before.
    const magnet = stillArt(this, 'force-magnet', MAGNET_BOX, (g) =>
      paintMagnet(g, field, this.highContrast),
    );
    const mark = stillArt(this, 'force-mark', MARK_BOX, (g) =>
      paintMark(g, field, this.highContrast),
    );
    const places = FIELD_ROWS.flatMap((row) => FIELD_COLS.map((col) => ({ col, row })));
    const grid = places.map(({ col, row }, i) => {
      const image = i === 0 ? mark.image : mark.copy();
      return { col, row, image };
    });
    const [box, paint] = this.wirePicture(current);
    const wire = stillArt(this, 'force-wire', box, paint);
    return { magnet, mark, field: grid, wire, shown: { field, current } };
  }

  /** Puts the magnet and the field marks in their places, at the picture's size and height. */
  private placeField(): void {
    const art = this.art;
    if (!art) return;
    const { scale, y, magnet } = this.place;
    art.magnet.image.setPosition(CX, y);
    art.magnet.image.setScale(scale);
    art.magnet.image.setVisible(magnet);
    const rows = SCREEN[art.shown.field]?.[0] === 0 ? CLOSE_ROWS : FIELD_SPACING;
    for (const { col, row, image } of art.field) {
      image.setPosition(CX + col * FIELD_SPACING * scale, y + row * rows * scale);
      image.setScale(scale);
    }
  }

  private wirePicture(current: Dir): [StillBox, (g: Graphics) => void] {
    const v = SCREEN[current];
    const plain = this.highContrast;
    if (!v) return [END_BOX, (g) => paintWireEnd(g, current, plain)];
    return [v[0] === 0 ? UPRIGHT_BOX : ALONG_BOX, (g) => paintWire(g, v, plain)];
  }

  /**
   * Shows the magnet, field and wire of the question asked, or of the one whose wire is still
   * wobbling. A picture is painted again only when it has changed, or when `anew` asks (high contrast).
   */
  private draw(anew = false): void {
    const art = this.art;
    if (!art) return;
    const q = this.held ?? this.question;
    const turned = q.field !== art.shown.field;
    if (anew || turned) {
      art.magnet.repaint((g) => paintMagnet(g, q.field, this.highContrast));
      art.mark.repaint((g) => paintMark(g, q.field, this.highContrast));
    }
    if (anew || q.current !== art.shown.current) {
      const [box, paint] = this.wirePicture(q.current);
      art.wire.repaint(paint, box);
    }
    art.shown = { field: q.field, current: q.current };
    if (turned) this.placeField();
    for (const { col, row, image } of art.field) image.setVisible(!behindWire(q.current, col, row));
    // The wire, nudged while it wobbles (in-plane pushes only).
    const { scale, y } = this.place;
    const off = this.miniInit.reducedMotion ? 0 : this.wobble.k * WOBBLE_PX * scale;
    art.wire.image.setScale(scale);
    art.wire.image.setPosition(CX + this.nudge[0] * off, y + this.nudge[1] * off);
  }

  // --- DOM and input ------------------------------------------------------------------------

  private makeButton(label: string, key: number): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    // aria-label keeps the accessible name the plain label; the visible "1 Up" text is aria-hidden.
    b.setAttribute('aria-label', label);
    b.setAttribute('aria-keyshortcuts', String(key));
    const visible = document.createElement('span');
    visible.setAttribute('aria-hidden', 'true');
    visible.textContent = `${key} ${label}`;
    b.append(visible);
    // A held Enter or Space must choose once: swallow the auto-repeats so no extra click follows.
    b.addEventListener('keydown', (e) => {
      if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
    });
    b.style.cssText = `font:inherit;margin:4px;padding:10px 16px;min-width:${HIT_CSS};min-height:${HIT_CSS};border-width:2px;pointer-events:auto;`;
    return b;
  }

  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-force-ui', '');
    root.style.cssText = `position:absolute;left:0;right:0;bottom:${PANEL_BOTTOM_PX}px;max-height:${panelMaxHeight(PANEL_BOTTOM_PX)};display:flex;flex-direction:column;box-sizing:border-box;padding:2px 0;text-align:center;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:none;`;
    const text = document.createElement('div');
    text.setAttribute('data-force-text', '');
    // Positioned, so each line's offsetTop counts from here.
    text.style.cssText = 'position:relative;min-height:0;overflow:hidden auto;pointer-events:none;';
    const para = (attr: string, extra = ''): HTMLElement => {
      const p = document.createElement('p');
      p.setAttribute(attr, '');
      p.style.cssText = `margin:0 auto 6px;max-width:720px;${extra}`;
      return p;
    };
    const how = para('data-force-howto', `font-size:${uiFont(1)};`);
    how.textContent = this.miniInit.spec.howToPlay;
    const legend = para('data-force-legend', `font-size:${uiFont(1)};`);
    legend.textContent = LEGEND_LINE;
    this.questionEl = para('data-force-question');
    this.progressEl = para('data-force-progress', `font-size:${uiFont(1)};`);
    // Two lines are reserved so the panel above the buttons does not jump.
    this.status = para(
      'data-force-status',
      `position:relative;font-size:${uiFont(1)};line-height:${LINE_HEIGHT};min-height:2.5em;`,
    );
    this.status.setAttribute('aria-live', 'polite');
    this.status.setAttribute('aria-atomic', 'true');
    const box = document.createElement('div');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Push direction');
    box.style.cssText = 'flex:none;';
    this.dirBtns = DIRS.map((dir, i) => {
      const b = this.makeButton(LABEL[dir], i + 1);
      b.setAttribute('data-force-dir', dir);
      b.addEventListener('click', () => this.choose(dir));
      box.append(b);
      return b;
    });
    introLine(this.miniInit.spec, text, 'data-force-intro');
    text.append(how, legend, this.questionEl, this.progressEl, this.status);
    root.append(text, box);
    root.addEventListener('keydown', this.scrollByKey);
    text.addEventListener('wheel', this.scrollByWheel);
    this.onTeardown(() => {
      root.removeEventListener('keydown', this.scrollByKey);
      text.removeEventListener('wheel', this.scrollByWheel);
    });
    this.root = root;
    this.textEl = text;
    this.mountOverlay(root);
    const mission = root.parentElement?.querySelectorAll<HTMLElement>('[data-mission]') ?? [];
    const lines = Array.from(text.children) as HTMLElement[];
    this.watchPanel([root, text, box, ...lines, ...Array.from(mission)]);
  }

  private bindInput(): void {
    const kb = this.input.keyboard;
    const handlers: [string, (e?: KeyboardEvent) => void][] = [
      ...NUMBER_KEYS.map((name, i): [string, (e?: KeyboardEvent) => void] => [
        `keydown-${name}`,
        (e) => {
          if (e?.repeat) return;
          const dir = DIRS[i];
          if (dir) this.choose(dir);
        },
      ]),
      ...ARROW_KEYS.map(([name, step]): [string, (e?: KeyboardEvent) => void] => [
        `keydown-${name}`,
        (e) => {
          // Arrows move focus here, so the page must not scroll.
          e?.preventDefault?.();
          this.moveFocus(step);
        },
      ]),
    ];
    for (const [ev, fn] of handlers) kb?.on(ev, fn);
    this.onTeardown(() => {
      for (const [ev, fn] of handlers) kb?.off(ev, fn);
    });
  }

  private moveFocus(step: number): void {
    if (this.isFinished || this.dirBtns.length === 0) return;
    const cur = this.dirBtns.indexOf(document.activeElement as HTMLButtonElement);
    const n = this.dirBtns.length;
    const next = cur < 0 ? (step > 0 ? 0 : n - 1) : (cur + step + n) % n;
    this.dirBtns[next]?.focus();
  }
}
