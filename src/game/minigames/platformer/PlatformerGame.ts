import {
  PLATFORMER_LINES,
  platformerEnergyLine,
  platformerLedgeLine,
  platformerStageLine,
} from '../../../story/miniGameLines';
import { SOUND_CUE_EVENT } from '../../../core/audio/cueEvents';
import { progressNoteId } from '../../../core/audio/progressNotes';
import { uiFont } from '../../../core/uiScale';
import { textScale } from '../../../core/settings';
import type { TextSize } from '../../../story/types';
import type Phaser from 'phaser';
import {
  createPlayer,
  platformAt,
  stepPlayer,
  PLAYER_WIDTH,
  type PlayerState,
} from '../../../core/platformer';
import { levelFor, stageIndexAt, type Level } from '../../../core/platformerLevels';
import { MiniGameScene, MISSION_CLEAR } from '../MiniGameScene';
import { winSparkle } from '../winSparkle';
import { introLine } from '../introLine';
import { stillArt, type StillArt, type StillBox, type StillPaint } from '../stillArt';
import { drawCastGlyph, CAST_GLYPHS, type CastLook } from '../castGlyph';
import { askCaptionAside } from '../../ui/SoundCaption';
import { askWinLineClear, type ArtBox } from '../../ui/WinMoment';

export const PLATFORMER_SCENE_KEY = 'minigame-platformer';

const VIEW_W = 1280;
const VIEW_H = 720;
/** Screen height of the take-off surface when the view is at its lowest. */
const GROUND_SCREEN_Y = 600;
const PLATFORM_THICKNESS = 14;
/** The flag pole where there is room: the cloth then flies clear over the winner's head. */
const FLAG_HEIGHT = 88;
const FLAG_CLOTH = 28;
/** The least screen height of the pole's top, so the flag stays off the top edge. */
const FLAG_TOP_ROOM = 14;
/**
 * The radius the hero is drawn at: half as big again as the body the physics has, which stays
 * PLAYER_WIDTH wide. The drawn feet stay on the ledge; only the picture is larger.
 */
const HERO_RADIUS = 18;
/** The light rim round the drawn hero, so they stand out at 3:1 or more over any scenery. */
const HERO_RIM = 3.5;
const RIM_COLOUR = 0xfff6dc;
/** Where castGlyph.ts draws Molly's ears and acorn: [right, down, radius], in orb radii. */
const MOLLY_PARTS = [
  [-0.65, -0.65, 0.445],
  [0.65, -0.65, 0.445],
  [0.75, 0.45, 0.3],
] as const;
/**
 * The high contrast ring: its radius, and how far above the orb's middle it is centred. Molly's
 * ears reach further than her orb, so her ring is wider and a little higher.
 */
const RINGS = { up: { r: HERO_RADIUS + 3, lift: 0 }, sideways: { r: 26, lift: 3 } } as const;
const RING_WIDTH = 3;
/**
 * On-screen buttons, and the margin round them and gap between them, in CSS px. buildDom() writes
 * the same numbers out, where accessibilityDoc.test.ts reads them.
 */
const BUTTON_PX = 72;
const EDGE_PX = 12;
/** Largest arrow font, in CSS px: larger ones spill out of the 72px button. */
const ARROW_MAX_PX = 56;
/** Picture px left between the words and the nearest place a ledge or player can be. */
const LEDGE_GAP = 8;
/** A frame shorter than this, in CSS px, has no room for large text: see wordCap(). */
const CAPPED_FRAME = 450;
/** CSS px between the words and what is above them, in such a frame. */
const CAPPED_GAP = 4;
/** Height of one line of words, per px of their font. */
const LINE_HEIGHT = 1.25;
/**
 * A centred sound caption covers the flag or the flag ledge in a climb shorter than this, in CSS px
 * per unit of text size.
 */
const CAPTION_ASIDE_FRAME = 460;
/** CSS px a button's focus ring (index.html) reaches past its box. */
const FOCUS_RING_PX = 5;
/** Every this-many falls counts as one miss (shared hint / Retry / Skip panel). */
export const FALLS_PER_MISS = 2;
/** How long one screen-reader click on a move button walks, on the scene clock. */
const STEP_MS = 250;

/**
 * How far right and how low on screen the ledges, and a player standing on them, ever get over
 * their whole motion, in picture px. Read from the moving level even under reduced motion, so the
 * live toggle does not move the words. `bottom` holds only for a view that does not scroll up.
 */
function ledgeReach(id: string, gentle: boolean): { right: number; bottom: number } {
  const { platforms } = levelFor(id, { gentle });
  const right = Math.max(...platforms.map((p) => p.x + p.width + Math.abs(p.move?.ax ?? 0)));
  const lowest = Math.min(...platforms.map((p) => p.y - Math.abs(p.move?.ay ?? 0)));
  return {
    // A player half a body past the end of a ledge still stands on it, drawn out to their rim.
    right: right + PLAYER_WIDTH / 2 + HERO_RADIUS + HERO_RIM,
    bottom: GROUND_SCREEN_Y - lowest + PLATFORM_THICKNESS,
  };
}

/**
 * The furthest left any ledge that gets higher than `down` on screen ever goes, in picture px;
 * Infinity when none does. A ledge is highest with the view at its lowest. The view follows Garry
 * up, so he is never that high: only an empty ledge is.
 */
function ledgeLeft(id: string, gentle: boolean, down: number): number {
  const high = levelFor(id, { gentle }).platforms.filter(
    (p) => GROUND_SCREEN_Y - p.y - Math.abs(p.move?.ay ?? 0) < down,
  );
  return Math.min(...high.map((p) => p.x - Math.abs(p.move?.ax ?? 0)));
}

/** The pole's length on a goal ledge at screen height `y`. */
const flagHeight = (y: number): number => Math.min(FLAG_HEIGHT, y - FLAG_TOP_ROOM);

const percent = (part: number, whole: number): string => `${((part / whole) * 100).toFixed(2)}%`;

/*
 * Scenery, all drawn in code (docs/art/STYLE-BIBLE.md). Solid shapes stay dim, so white words and
 * the light ledges stand out over them at 3:1 or better; nothing is a large saturated red. Each
 * picture is painted once (stillArt) and then only moved. Pictures are kept few and small: in
 * software drawing every see-through pixel of every picture costs time, painted on or not.
 */
type Pen = Phaser.GameObjects.Graphics;

/** Slow drift in px a second, round a loop `wrap` px long that starts `lead` px before 0. */
interface Drift {
  x: number;
  y: number;
  wrap: number;
  lead: number;
}

/** A still picture behind the ledges, and how it moves. */
interface Scenery {
  image: Phaser.GameObjects.Image;
  /** Share of the view's travel it follows: 0 stays put, 1 is fixed to the level. */
  follow: number;
  /** Where it stands before the view and the drift move it. */
  x: number;
  y: number;
  /** Still under reduced motion. */
  drift?: Drift;
}

type LedgeKind = 'window' | 'light' | 'branch' | 'goal';

/** Inside a star, from the cooler outer layers in towards the core below. */
const STAR_STOPS = [0x1b0a2b, 0x331440, 0x4c2630, 0x633818, 0x755016, 0x85621c];
/** Evening on Earth, from the top of the sky down to the horizon. */
const SKY_STOPS = [0x0f1a42, 0x1c3864, 0x2e5a7a, 0x4a6a80, 0x6e6070];
const LEAF_DARK = 0x2f6b3c;
const LEAF_LIGHT = 0x3d7a44;
const BARK = 0x6a452a;
const DRIFT_WRAP = 1600;
/** Behind the ledges' Graphics (depth 0), also for pictures made after it. */
const SCENERY_DEPTH = -1;
/** The clouds pass to the left and the motes rise; each comes round again from the far side. */
const CLOUD_DRIFT: Drift = { x: 7, y: 0, wrap: DRIFT_WRAP, lead: 200 };
const MOTE_DRIFT: Drift = { x: 0, y: 12, wrap: DRIFT_WRAP, lead: 20 };
const CLOUDS = [
  [140, 210],
  [560, 130],
  [900, 250],
  [1330, 170],
] as const;
const MOTES = 34;
/** The largest mote; the others are this picture scaled down. */
const MOTE_R = 3.5;
/*
 * How much of each picture is kept, in the places its paint function draws at. The wide ones reach
 * past the screen by as far as the view ever takes them.
 */
const STAR_BOX: StillBox = { x: -20, y: -140, width: VIEW_W + 40, height: VIEW_H + 180 };
const SKY_BOX: StillBox = { x: 0, y: 0, width: VIEW_W, height: VIEW_H };
/** From the treetops down to where the ground covers them. */
const NEAR_BOX: StillBox = { x: -20, y: 480, width: 2200, height: 214 };
const GROUND_BOX: StillBox = { x: -200, y: 676, width: 3200, height: VIEW_H - 676 };
const CLOUD_BOX: StillBox = { x: -32, y: -44, width: 152, height: 72 };
const MOTE_BOX: StillBox = { x: -12, y: -12, width: 24, height: 24 };
const HALO_REACH = HERO_RADIUS + 14;
const HALO_BOX: StillBox = {
  x: -HALO_REACH,
  y: -HALO_REACH,
  width: HALO_REACH * 2,
  height: HALO_REACH * 2,
};
/** How far above the goal ledge the middle of the way out is. */
const WAY_OUT_RISE = 60;
/** The least height of that middle on screen, so the whole window is in the picture. */
const WAY_OUT_ROOM = 164;
/** The hint of Molly's home, its middle on the screen's right edge. */
const WAY_HINT_BOX: StillBox = { x: -84, y: -84, width: 84, height: 168 };
/** The home ledge counts as in sight once this much of it is in the picture. */
const IN_SIGHT = 60;
/** How far above its ledge the home door's middle is. */
const DOOR_RISE = 30;
/** How far down the evening sky keeps changing colour. */
const SKY_DEPTH = 540;

/** The colour `t` (0 to 1) of the way along `stops`. */
function along(stops: readonly number[], t: number): number {
  const place = Math.min(Math.max(t, 0), 1) * (stops.length - 1);
  const i = Math.min(Math.floor(place), stops.length - 2);
  let out = 0;
  for (const bits of [16, 8, 0]) {
    const from = (stops[i]! >> bits) & 255;
    const to = (stops[i + 1]! >> bits) & 255;
    out |= Math.round(from + (to - from) * (place - i)) << bits;
  }
  return out;
}

/** A fixed scatter: the same number from 0 to 1 for the same `n`, so no picture ever changes. */
function scatter(n: number): number {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function disc(g: Pen, x: number, y: number, r: number, colour: number, alpha = 1): void {
  g.fillStyle(colour, alpha);
  g.fillCircle(x, y, r);
}

/** Warm glowing shells round the core, with long soft swirls of gas. */
function paintStar(g: Pen): void {
  g.fillStyle(STAR_STOPS[0]!, 1);
  g.fillRect(-20, -140, VIEW_W + 40, VIEW_H + 180);
  const shells = 26;
  for (let i = 0; i < shells; i++) {
    const colour = along(STAR_STOPS, i / (shells - 1));
    // A few shells are a little lighter: the edges between the star's layers. Filled discs,
    // since a wide see-through stroke shows a notch at every joint.
    const lift = i % 6 === 4 ? 0.09 : 0;
    disc(g, 430, 1180, 1390 - i * 36, along([colour, 0xffd98a], lift));
  }
  for (let i = 0; i < 40; i++) {
    const x = scatter(i) * VIEW_W;
    const y = scatter(i + 100) * (VIEW_H + 100) - 100;
    const width = 90 + scatter(i + 200) * 170;
    g.fillStyle(0xffb84d, 0.04);
    g.fillEllipse(x, y, width, width * 0.16, 48);
    g.fillStyle(0xffcf73, 0.04);
    g.fillEllipse(x + width * 0.16, y - 3, width * 0.5, width * 0.07, 48);
  }
}

/** One of the little lights that rise through the star. */
function paintMote(g: Pen): void {
  disc(g, 0, 0, MOTE_R * 3, 0xffd98a, 0.08);
  disc(g, 0, 0, MOTE_R, 0xffe7b0, 0.5);
}

/** The way out of the star: a ring of light round the dark of space, behind the goal ledge. */
function paintWayOut(g: Pen, level: Level): void {
  const goal = level.platforms[level.goal]!;
  const x = goal.x + goal.width / 2;
  const y = GROUND_SCREEN_Y - goal.y - WAY_OUT_RISE;
  for (const [r, alpha] of [
    [232, 0.04],
    [204, 0.06],
    [178, 0.09],
  ] as const) {
    disc(g, x, y, r, 0xffc766, alpha);
  }
  disc(g, x, y, 158, 0x8a681c);
  disc(g, x, y, 148, 0x5c3c24);
  disc(g, x, y, 140, 0x0b0e2a);
  disc(g, x - 24, y - 20, 90, 0x1a2150, 0.6);
  // Where the hero stands on the goal ledge, from the middle of the way out.
  const standing = WAY_OUT_RISE - HERO_RADIUS;
  for (let i = 0; i < 44; i++) {
    const a = scatter(i + 600) * Math.PI * 2;
    const d = Math.sqrt(scatter(i + 700)) * 128;
    const r = 1 + scatter(i + 800) * 1.6;
    const dx = Math.cos(a) * d;
    const dy = Math.sin(a) * d;
    // No star right beside the winner: a white dot there would blur their light rim.
    if (Math.hypot(dx, dy - standing) < HERO_RADIUS + 22) continue;
    disc(g, x + dx, y + dy, r, 0xffffff, 0.85);
  }
}

function paintSky(g: Pen): void {
  const bands = SKY_DEPTH / 5;
  for (let i = 0; i < bands; i++) {
    g.fillStyle(along(SKY_STOPS, i / (bands - 1)), 1);
    g.fillRect(0, i * 5, VIEW_W, 6);
  }
  g.fillStyle(SKY_STOPS[SKY_STOPS.length - 1]!, 1);
  g.fillRect(0, SKY_DEPTH, VIEW_W, VIEW_H - SKY_DEPTH);
  for (let i = 0; i < 50; i++) {
    const y = scatter(i + 900) * 260;
    disc(g, scatter(i + 1000) * VIEW_W, y, 1 + scatter(i + 1100), 0xffffff, 0.8 - y / 400);
  }
  // A low sun glow, and a small moon.
  for (let r = 300; r > 40; r -= 26) disc(g, 940, 540, r, 0xffc48a, 0.015);
  // High on the left: above the Mission line at every text size, and between the corner buttons.
  disc(g, 400, 22, 26, 0xdfe8ff, 0.08);
  disc(g, 400, 22, 14, 0xf4ecd0);
  disc(g, 394, 18, 3, 0xd8ceae);
  disc(g, 405, 28, 2, 0xd8ceae);
}

/** One cloud, to stand at height `y` in the sky. */
function paintCloud(g: Pen, y: number): void {
  // Solid, a little lighter than the sky behind: overlapping puffs make one soft shape.
  const colour = along([along(SKY_STOPS, y / SKY_DEPTH), 0xcfe0ff], 0.13);
  for (const [dx, dy, r] of [
    [0, 0, 22],
    [30, -12, 30],
    [64, -4, 25],
    [92, 4, 17],
  ] as const) {
    disc(g, dx, dy, r, colour);
  }
  g.fillStyle(colour, 1);
  g.fillRoundedRect(-30, 0, 148, 22, 11);
}

/** A round tree on a hill: trunk, then three soft balls of leaves, lit from the upper left. */
function paintTree(g: Pen, x: number, foot: number, size: number, leaf: number): void {
  g.fillStyle(0x3a2a22, 1);
  g.fillRect(x - size * 0.12, foot - size, size * 0.24, size * 1.3);
  disc(g, x, foot - size * 1.25, size * 0.66, leaf);
  disc(g, x - size * 0.45, foot - size * 0.95, size * 0.48, leaf);
  disc(g, x + size * 0.45, foot - size * 0.95, size * 0.48, leaf);
  disc(g, x - size * 0.2, foot - size * 1.45, size * 0.3, 0xbfe6a0, 0.08);
}

/** Far hills, blue with distance. */
function paintFarHills(g: Pen): void {
  for (let i = 0; i < 6; i++) {
    g.fillStyle(i % 2 ? 0x294f64 : 0x2d5668, 1);
    g.fillEllipse(i * 340 - 40, 590 + (i % 3) * 26, 560, 300, 64);
  }
  g.fillStyle(0x2b5366, 1);
  g.fillRect(-20, 620, 1900, VIEW_H - 620);
}

function paintNearHills(g: Pen): void {
  for (let i = 0; i < 7; i++) {
    const x = i * 340 + 130;
    const y = 640 + (i % 3) * 22;
    paintTree(g, x - 60 + (i % 2) * 110, y - 96, 30 + (i % 3) * 7, 0x1f4d3a);
    g.fillStyle(i % 2 ? 0x214b39 : 0x25533d, 1);
    g.fillEllipse(x, y, 480, 250, 64);
  }
  g.fillStyle(0x204837, 1);
  g.fillRect(-20, 660, 2200, VIEW_H - 660);
}

/** The oak the acorn comes from, at Molly's first ledge. */
function paintAcornTree(g: Pen, ledge: number): void {
  g.fillStyle(0x55361f, 1);
  g.fillRoundedRect(22, ledge - 150, 54, VIEW_H - ledge + 190, 22);
  g.fillTriangle(30, VIEW_H - 40, -30, VIEW_H, 60, VIEW_H);
  g.fillTriangle(68, VIEW_H - 40, 40, VIEW_H, 132, VIEW_H);
  g.fillTriangle(70, ledge - 40, 70, ledge - 66, 150, ledge - 118);
  const crown = ledge - 190;
  for (const [x, y, r, leaf] of [
    [-10, 30, 66, LEAF_DARK],
    [116, 28, 60, LEAF_DARK],
    [52, -14, 82, LEAF_LIGHT],
    [150, 62, 36, LEAF_LIGHT],
  ] as const) {
    disc(g, x, crown + y, r, leaf);
    disc(g, x - r * 0.25, crown + y - r * 0.3, r * 0.55, 0xbfe6a0, 0.07);
  }
  for (const [x, y] of [
    [22, 22],
    [70, -34],
    [100, 36],
    [142, 74],
    [46, 56],
    [8, -14],
  ] as const) {
    g.fillStyle(0xd59a48, 1);
    g.fillEllipse(x, crown + y, 12, 15);
    g.fillStyle(0x8a5c34, 1);
    g.fillEllipse(x, crown + y - 6, 14, 7);
  }
}

/** Molly's home: a big old tree with a round lit door that stands on the goal ledge. */
function paintTreeHome(g: Pen, x: number, ledge: number): void {
  g.fillStyle(BARK, 1);
  g.fillRoundedRect(x - 62, ledge - 190, 124, VIEW_H - ledge + 230, 36);
  g.fillTriangle(x - 50, VIEW_H - 50, x - 110, VIEW_H, x, VIEW_H);
  g.fillTriangle(x + 50, VIEW_H - 50, x, VIEW_H, x + 112, VIEW_H);
  for (const [dx, dy, r, leaf] of [
    [-66, -198, 62, LEAF_DARK],
    [70, -196, 70, LEAF_DARK],
    [0, -238, 92, LEAF_LIGHT],
  ] as const) {
    disc(g, x + dx, ledge + dy, r, leaf);
    disc(g, x + dx - r * 0.25, ledge + dy - r * 0.3, r * 0.55, 0xbfe6a0, 0.07);
  }
  // The round window.
  disc(g, x, ledge - 108, 40, 0xffc766, 0.1);
  disc(g, x, ledge - 108, 19, 0x3a2414);
  disc(g, x, ledge - 108, 13, 0xffd27a);
  g.fillStyle(0x3a2414, 1);
  g.fillRect(x - 13, ledge - 110, 26, 3);
  g.fillRect(x - 1.5, ledge - 121, 3, 26);
  // The door, warm inside and left open.
  disc(g, x, ledge - 30, 48, 0xffc766, 0.1);
  disc(g, x, ledge - 30, 33, 0x3a2414);
  g.fillStyle(0x3a2414, 1);
  g.fillRect(x - 33, ledge - 30, 66, 30);
  disc(g, x, ledge - 30, 26, 0xa06420);
  g.fillStyle(0xa06420, 1);
  g.fillRect(x - 26, ledge - 30, 52, 30);
  disc(g, x - 4, ledge - 22, 14, 0xffd27a, 0.16);
  disc(g, x + 15, ledge - 20, 4, 0xffe7a8);
}

/** The rest of the bough under a branch ledge, with a twig and leaves; all within its width. */
function paintSprig(g: Pen, x: number, y: number, width: number): void {
  const under = y + PLATFORM_THICKNESS;
  g.fillStyle(BARK, 1);
  g.fillRoundedRect(x + 6, under - 2, width - 12, 10, { tl: 0, tr: 0, bl: 10, br: 10 });
  g.fillTriangle(
    x + width * 0.42,
    under + 6,
    x + width * 0.56,
    under + 6,
    x + width * 0.68,
    under + 22,
  );
  for (const [at, dy, r, leaf] of [
    [0.13, 9, 10, LEAF_DARK],
    [0.22, 12, 8, LEAF_LIGHT],
    [0.69, 23, 7, LEAF_LIGHT],
    [0.75, 20, 6, LEAF_DARK],
    [0.88, 9, 9, LEAF_DARK],
  ] as const) {
    disc(g, x + width * at, under + dy, r, leaf);
  }
}

function paintGround(g: Pen): void {
  g.fillStyle(0x1a3d2a, 1);
  g.fillRect(-200, 692, 3200, VIEW_H - 692);
  for (let i = 0; i < 60; i++) disc(g, i * 48 - 120, 700, 14 + scatter(i + 1200) * 8, 0x1a3d2a);
}

/** One picture of what stands in the level. */
interface Piece {
  name: string;
  box: StillBox;
  paint: StillPaint;
}

/** What stands in the level itself and moves with the ledges, back to front. */
function levelPieces(level: Level): Piece[] {
  const ledges = level.platforms.map((p) => ({ ...p, top: GROUND_SCREEN_Y - p.y }));
  const goal = ledges[level.goal]!;
  if (level.direction === 'up') {
    const x = goal.x + goal.width / 2;
    const box = { x: x - 232, y: goal.top - WAY_OUT_RISE - 232, width: 464, height: 464 };
    return [{ name: 'way-out', box, paint: (g) => paintWayOut(g, level) }];
  }
  const oak = ledges[0]!.top;
  const door = goal.x + goal.width - 72;
  return [
    { name: 'ground', box: GROUND_BOX, paint: paintGround },
    {
      name: 'oak',
      box: { x: -80, y: oak - 290, width: 270, height: VIEW_H - oak + 290 },
      paint: (g) => paintAcornTree(g, oak),
    },
    {
      name: 'home',
      box: { x: door - 132, y: goal.top - 334, width: 276, height: VIEW_H - goal.top + 334 },
      paint: (g) => paintTreeHome(g, door, goal.top),
    },
    // A bough under every ledge but the goal, which is the last and stands on the tree home.
    ...ledges.slice(0, level.goal).map((p, i): Piece => {
      const under = p.top + PLATFORM_THICKNESS;
      return {
        name: `sprig-${i}`,
        box: { x: p.x - 4, y: under - 4, width: p.width + 8, height: 40 },
        paint: (g) => paintSprig(g, p.x, p.top, p.width),
      };
    }),
  ];
}

/**
 * One ledge. Its top and ends are exactly where the physics has them: a star ledge is a bar of
 * light (the moving ones in a soft glow), a branch is mossy wood, and the goal is teal in both.
 */
function drawLedge(g: Pen, kind: LedgeKind, x: number, y: number, width: number): void {
  const [body, top] =
    kind === 'goal'
      ? [0x66ffcc, 0xd8fff0]
      : kind === 'branch'
        ? [0xecca8e, 0xccee80]
        : [0xffdc8c, 0xfff5d6];
  g.fillStyle(body, 1);
  g.fillRoundedRect(x, y, width, PLATFORM_THICKNESS, { tl: 3, tr: 3, bl: 7, br: 7 });
  g.fillStyle(top, 1);
  g.fillRect(x + 2, y, width - 4, 4);
  if (kind !== 'branch') return;
  for (let at = x + 12; at < x + width - 14; at += 34) {
    g.fillStyle(top, 1);
    g.fillRect(at, y + 4, 8, 3);
    g.fillStyle(0xb98d58, 1);
    g.fillRect(at + 12, y + 9, 14, 2);
  }
}

/** The soft glow round a moving window `width` px wide, its middle at (0, 0). */
function paintGlow(g: Pen, width: number): void {
  g.fillStyle(0xffe7b0, 0.07);
  g.fillEllipse(0, 0, width + 56, 52, 48);
  g.fillStyle(0xffe7b0, 0.11);
  g.fillEllipse(0, 0, width + 24, 30, 48);
}

/** A soft glow round the hero, outside the light rim. */
function paintHalo(g: Pen): void {
  disc(g, 0, 0, HERO_RADIUS + 14, 0xfff0c8, 0.06);
  disc(g, 0, 0, HERO_RADIUS + 8, 0xfff0c8, 0.1);
}

/** The rim: the hero's outline a little larger, drawn before them. */
function drawRim(g: Pen, x: number, y: number, mouse: boolean): void {
  g.fillStyle(RIM_COLOUR, 1);
  g.fillCircle(x, y, HERO_RADIUS + HERO_RIM);
  if (!mouse) return;
  for (const [right, down, r] of MOLLY_PARTS) {
    g.fillCircle(x + right * HERO_RADIUS, y + down * HERO_RADIUS, r * HERO_RADIUS + HERO_RIM);
  }
}

/** Two arrow heads pointing right, just left of (x, y). */
function drawArrows(g: Pen, x: number, y: number, colour: number, behind: number): void {
  for (const [at, alpha] of [
    [-50, behind],
    [-30, 1],
  ] as const) {
    g.lineStyle(6, colour, alpha);
    g.beginPath();
    g.moveTo(x + at, y - 15);
    g.lineTo(x + at + 14, y);
    g.lineTo(x + at, y + 15);
    g.strokePath();
  }
}

/**
 * Light spilling in from off the right of the screen, with two arrow heads pointing that way, so
 * it does not rely on colour.
 */
function paintWayHint(g: Pen): void {
  disc(g, 0, 0, 82, 0xffc766, 0.08);
  disc(g, 0, 0, 58, 0xffc766, 0.12);
  disc(g, 0, 0, 36, 0xffd98a, 0.16);
  drawArrows(g, 0, 0, RIM_COLOUR, 0.7);
}

/**
 * Platformer family: ch03 'ch03.game' (Garry climbs the moving windows) and ch08
 * 'ch08.game' (Molly carries the acorn home). Physics are pure (core/platformer); this
 * scene only feeds input, draws with Graphics and reports. A fall respawns at the last
 * ledge; every second fall is one missed(). Nobody loses.
 */
export class PlatformerGame extends MiniGameScene {
  private level!: Level;
  private levelGentle = false;
  private player!: PlayerState;
  private gfx: Phaser.GameObjects.Graphics | null = null;
  /** The pictures behind the ledges, back to front. None in high contrast. */
  private scenery: Scenery[] = [];
  /** Every picture painted for the scenery, the halo and the glows too, to take them away by. */
  private arts: StillArt[] = [];
  /** Those of them that stand in the level itself, as levelPieces() lists them. */
  private levelArts: StillArt[] = [];
  private halo: Phaser.GameObjects.Image | null = null;
  /** The way out of the star on the climb, kept in the picture while the view is low. */
  private wayOut: Phaser.GameObjects.Image | null = null;
  /** The hint of Molly's home at the right edge, while that is off screen. */
  private wayHint: Phaser.GameObjects.Image | null = null;
  /** The glow behind each moving window, by the window's place in the level. */
  private readonly glows = new Map<number, Phaser.GameObjects.Image>();
  /** Time the drifting scenery has run, in ms. */
  private driftMs = 0;
  /** html[data-high-contrast="true"]: read in build(), then kept by onHighContrastChange(). */
  private highContrast = false;
  private msg: HTMLElement | null = null;
  private jumpButton: HTMLButtonElement | null = null;
  private falls = 0;
  private bestLedge = 0;
  private stageIdx = -1;
  private stageEl: HTMLElement | null = null;
  private ledgeEl: HTMLElement | null = null;
  /** The lines of text, in a box clear of the ledges that scrolls when they are too tall. */
  private notesEl: HTMLElement | null = null;
  /** True when that box is too tall for its room. Set by fit(). */
  private notesOver = false;
  private padEl: HTMLElement | null = null;
  /** The shared mission line, on the climb only: fit() moves it. Each run has a new one. */
  private missionEl: HTMLElement | null = null;
  /** That line's style as the shared scene made it. */
  private missionCss = '';
  /** The box of all this game's DOM, as tall as the picture. */
  private rootEl: HTMLElement | null = null;
  private introEl: HTMLElement | null = null;
  /** How far down the Hint button reached when last in sight (a miss panel hides it). */
  private hintDown = 0;
  /** Picture px the climb is drawn to the right of its place in the level: see hintShift(). */
  private shift = 0;
  /** Each line with its normal-size width. */
  private lines: [HTMLElement, string][] = [];
  private paused = false;
  private jumpQueued = false;
  private readonly held = { left: false, right: false };
  /** The timed step in progress: -1 left, 1 right, 0 none. */
  private stepDir = 0;
  private stepTimer: Phaser.Time.TimerEvent | null = null;

  constructor() {
    super(PLATFORMER_SCENE_KEY);
  }

  protected build(): void {
    this.levelGentle = this.miniInit.difficulty === 'gentle';
    this.level = levelFor(this.miniInit.spec.id, {
      gentle: this.levelGentle,
      reducedMotion: this.miniInit.reducedMotion,
    });
    this.player = createPlayer(this.level.start.x, this.level.start.y);
    this.falls = 0;
    this.bestLedge = 0;
    this.stageIdx = -1;
    this.paused = false;
    this.jumpQueued = false;
    this.held.left = this.held.right = false;
    this.stepDir = 0;
    this.stepTimer = null;
    this.hintDown = 0;
    this.shift = 0;
    this.driftMs = 0;
    this.highContrast =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
    this.buildScenery();
    this.gfx = this.add.graphics();
    this.buildDom();
    this.bindKeys();
    // A move with no change of size is silent to watchSizes(). The overlay's frame asked for
    // 'resize' first (in mountOverlay), so it has moved by the time this runs.
    const refit = (): void => this.fit();
    this.game.scale.on('resize', refit);
    this.onTeardown(() => this.game.scale.off('resize', refit));
    this.say(this.miniInit.spec.howToPlay);
    this.updateStage(false);
    this.updateLedge();
    this.fit();
    // After fit(): a button focused below a small window scrolls the page, which never goes back.
    this.jumpButton?.focus();
    this.onTeardown(askCaptionAside(() => this.captionAside()));
    this.onTeardown(askWinLineClear(() => this.winArt()));
    // Start at the top: a box too tall for its room has the live line and the ledge line there.
    if (this.notesEl) this.notesEl.scrollTop = 0;
    this.draw();
  }

  /**
   * Painted once, then only moved, behind the ledges; none in high contrast. Replaces what there
   * was, so it serves build() and a switch of high contrast alike.
   */
  private buildScenery(): void {
    for (const art of this.arts.splice(0)) art.destroy();
    this.scenery = [];
    this.levelArts = [];
    this.halo = null;
    this.wayOut = null;
    this.wayHint = null;
    this.glows.clear();
    if (this.highContrast) return;
    const paintArt = (name: string, box: StillBox, paint: StillPaint): StillArt => {
      const art = stillArt(this, name, box, paint);
      this.arts.push(art);
      return art;
    };
    const place = (
      image: Phaser.GameObjects.Image,
      follow: number,
      x = 0,
      y = 0,
      drift?: Drift,
    ): void => {
      this.scenery.push({ image, follow, x, y, ...(drift ? { drift } : {}) });
    };
    if (this.level.direction === 'up') {
      place(paintArt('star', STAR_BOX, paintStar).image, 0.25);
      const mote = paintArt('mote', MOTE_BOX, paintMote);
      for (let i = 0; i < MOTES; i++) {
        const image = i === 0 ? mote.image : mote.copy();
        image.setScale((1.5 + scatter(i + 500) * 2) / MOTE_R);
        const x = scatter(i + 300) * VIEW_W;
        place(image, 0, x, scatter(i + 400) * DRIFT_WRAP, MOTE_DRIFT);
      }
    } else {
      // The far hills are part of the sky's picture: one see-through pass over the screen less.
      const sky = paintArt('sky', SKY_BOX, (g) => {
        paintSky(g);
        paintFarHills(g);
      });
      place(sky.image, 0);
      CLOUDS.forEach(([x, y], i) => {
        const cloud = paintArt(`cloud-${i}`, CLOUD_BOX, (g) => paintCloud(g, y));
        place(cloud.image, 0, x, y, CLOUD_DRIFT);
      });
      place(paintArt('near-hills', NEAR_BOX, paintNearHills).image, 0.45);
    }
    this.levelArts = levelPieces(this.level).map(({ name, box, paint }) => {
      const art = paintArt(name, box, paint);
      place(art.image, 1);
      if (name === 'way-out') this.wayOut = art.image;
      return art;
    });
    if (this.level.direction === 'sideways') {
      this.wayHint = paintArt('way-hint', WAY_HINT_BOX, paintWayHint).image;
    }
    this.halo = paintArt('halo', HALO_BOX, paintHalo).image;
    // One picture for each width of window, copied for the others.
    const made = new Map<number, StillArt>();
    this.level.platforms.forEach((p, i) => {
      if (this.ledgeKind(i) !== 'window') return;
      const old = made.get(p.width);
      const reach = p.width / 2 + 28;
      const art =
        old ??
        paintArt(`glow-${p.width}`, { x: -reach, y: -28, width: reach * 2, height: 56 }, (g) =>
          paintGlow(g, p.width),
        );
      made.set(p.width, art);
      this.glows.set(i, old ? art.copy() : art.image);
    });
    const images = [...this.scenery.map((s) => s.image), this.halo, ...this.glows.values()];
    if (this.wayHint) images.push(this.wayHint);
    for (const image of images) image.setDepth(SCENERY_DEPTH);
  }

  /** The menu has the game paused, so the new look is drawn here and now. */
  protected override onHighContrastChange(on: boolean): void {
    this.highContrast = on;
    this.buildScenery();
    this.draw();
  }

  /** The level as it is now (easier, or standing still), painted over the old picture. */
  private repaintLevel(): void {
    const pieces = levelPieces(this.level);
    this.levelArts.forEach((art, i) => {
      const piece = pieces[i];
      // The easier level has a ledge fewer: the spare bough is hidden.
      art.image.setVisible(piece !== undefined);
      if (piece) art.repaint(piece.paint, piece.box);
    });
  }

  private ledgeKind(i: number): LedgeKind {
    if (i === this.level.goal) return 'goal';
    if (this.level.direction !== 'up') return 'branch';
    return i > 0 ? 'window' : 'light';
  }

  private placeScenery(): void {
    const view = this.view();
    const calm = this.miniInit.reducedMotion;
    const run = this.driftMs / 1000;
    const round = (at: number, { wrap, lead }: Drift): number =>
      ((((at + lead) % wrap) + wrap) % wrap) - lead;
    for (const { image, follow, x, y, drift } of this.scenery) {
      // Under reduced motion only the level itself moves with the view.
      const share = follow === 1 || !calm ? follow : 0;
      const atX = drift ? round(x - run * drift.x, drift) : x;
      const atY = drift ? round(y - run * drift.y, drift) : y;
      image.setPosition(
        (follow === 1 ? this.shift : 0) - view.x * share + atX,
        image === this.wayOut ? Math.max(view.y, this.wayOutDrop()) : view.y * share + atY,
      );
    }
    this.placeWayHint();
  }

  /** How far the way out is lowered from its place in the level for all of it to show. */
  private wayOutDrop(): number {
    const goal = this.level.platforms[this.level.goal]!;
    return WAY_OUT_ROOM - (GROUND_SCREEN_Y - goal.y - WAY_OUT_RISE);
  }

  /** The height of the way home, and whether the home ledge is still past the right edge. */
  private wayHome(): { off: boolean; y: number } {
    const goal = this.level.platforms[this.level.goal]!;
    return {
      off: goal.x - this.view().x > VIEW_W - IN_SIGHT,
      y: GROUND_SCREEN_Y - goal.y - DOOR_RISE,
    };
  }

  /** At the right edge while the home ledge is past it; else well out of the picture. */
  private placeWayHint(): void {
    if (!this.wayHint) return;
    const { off, y } = this.wayHome();
    this.wayHint.setPosition(off ? VIEW_W : VIEW_W * 2, y);
  }

  protected override playFocus(): HTMLElement | null {
    return this.jumpButton;
  }

  /** Retry: carry on from the last ledge (nothing is lost). */
  protected resetAttempt(): void {
    // Space jumps: it belongs to whichever button has focus, so keep focus on Jump.
    this.playFocus()?.focus();
    this.paused = false;
    this.jumpQueued = false;
    this.releaseHeldInput();
    if (!this.levelGentle && this.miniInit.difficulty === 'gentle') {
      // "Try it easier": the gentle level has other ledges, so start it from its first one.
      this.levelGentle = true;
      this.level = levelFor(this.miniInit.spec.id, {
        gentle: true,
        reducedMotion: this.miniInit.reducedMotion,
      });
      this.player = createPlayer(this.level.start.x, this.level.start.y);
      this.falls = 0;
      this.bestLedge = 0;
      this.stageIdx = -1;
      this.updateStage(false);
      this.updateLedge();
      this.repaintLevel();
    }
    const p = this.player;
    p.x = p.respawn.x;
    p.y = p.respawn.y;
    p.vy = 0;
    p.grounded = false;
    p.platform = -1;
    p.coyote = 0;
    p.buffer = 0;
    this.say(this.miniInit.spec.howToPlay);
  }

  /** Live toggle: stand the windows still (or let them move again) without moving the player. */
  protected override onReducedMotionChange(on: boolean): void {
    this.level = levelFor(this.miniInit.spec.id, { gentle: this.levelGentle, reducedMotion: on });
    this.repaintLevel();
    this.draw();
  }

  update(_time: number, deltaMs: number): void {
    if (!this.gfx || this.isFinished) return;
    this.showNotes();
    if (this.paused || this.hintOpen) {
      this.draw();
      return;
    }
    const right = this.held.right || this.stepDir === 1;
    const left = this.held.left || this.stepDir === -1;
    const move = (right ? 1 : 0) - (left ? 1 : 0);
    if (!this.miniInit.reducedMotion) this.driftMs += deltaMs;
    const jumpPressed = this.jumpQueued;
    this.jumpQueued = false;
    const res = stepPlayer(
      this.player,
      this.level.platforms,
      { move, jumpPressed },
      deltaMs / 1000,
    );
    // A jump pressed just before landing fires on the landing frame, so the player is
    // already airborne again: read that landing from the step's result.
    const ledge = res.landed ? (this.player.respawn.platform ?? -1) : this.player.platform;
    if (ledge > this.bestLedge) {
      this.bestLedge = ledge;
      this.updateStage(true);
      this.updateLedge();
      // Notes count from 0 at the first new ledge. The win cue covers the goal.
      if (this.bestLedge !== this.level.goal) {
        this.game.events.emit(SOUND_CUE_EVENT, progressNoteId(this.bestLedge - 1));
      }
    }
    // After the stage: the frame that wins is the last one drawn, in the colour the words name.
    this.draw();

    if (ledge === this.level.goal) {
      this.say(
        this.level.direction === 'up' ? PLATFORMER_LINES.reachedTop : PLATFORMER_LINES.homeAtLast,
      );
      const hero = this.heroOnScreen();
      winSparkle(this, hero.x, hero.y, this.miniInit.reducedMotion);
      this.win();
    } else if (res.respawned) {
      this.falls += 1;
      if (this.falls % FALLS_PER_MISS === 0) {
        this.paused = true;
        this.missed();
      } else {
        this.say(PLATFORMER_LINES.oops);
      }
    }
  }

  /** Jump on the next step. Ignored under the hint, so no jump waits for it to close. */
  private queueJump(): void {
    if (!this.hintOpen) this.jumpQueued = true;
  }

  protected override releaseHeldInput(): void {
    this.held.left = this.held.right = false;
    this.jumpQueued = false;
    this.endStep();
  }

  /**
   * Walks one short way, for a click that has no press to hold. A new step replaces the old one.
   * Ignored under the hint, so no step is left to walk when it closes.
   */
  private step(dir: -1 | 1): void {
    if (this.hintOpen) return;
    this.endStep();
    this.stepDir = dir;
    this.stepTimer = this.time.delayedCall(STEP_MS, () => this.endStep());
  }

  private endStep(): void {
    this.stepTimer?.remove();
    this.stepTimer = null;
    this.stepDir = 0;
  }

  private bindKeys(): void {
    const kb = this.input.keyboard;
    type Handler = (e?: KeyboardEvent) => void;
    const bind = (names: string[], down: Handler, up?: Handler): [string, Handler][] => {
      const out: [string, Handler][] = [];
      for (const n of names) {
        kb?.on(`keydown-${n}`, down);
        out.push([`keydown-${n}`, down]);
        if (up) {
          kb?.on(`keyup-${n}`, up);
          out.push([`keyup-${n}`, up]);
        }
      }
      return out;
    };
    const handlers = [
      ...bind(
        ['LEFT', 'A'],
        () => (this.held.left = true),
        () => (this.held.left = false),
      ),
      ...bind(
        ['RIGHT', 'D'],
        () => (this.held.right = true),
        () => (this.held.right = false),
      ),
      ...bind(['UP', 'W'], () => this.queueJump()),
      // Space on any other focused button (Hint, a move button) is that button's, not a jump.
      ...bind(['SPACE'], (e) => {
        const target = e?.target as HTMLElement | null | undefined;
        if (target?.tagName === 'BUTTON' && target !== this.jumpButton) return;
        this.queueJump();
      }),
    ];
    this.onTeardown(() => {
      for (const [ev, fn] of handlers) kb?.off(ev, fn);
      // The pictures take themselves away (stillArt).
      if (this.gfx?.scene) this.gfx.destroy();
      this.gfx = null;
      this.halo = null;
      this.wayOut = null;
      this.wayHint = null;
      this.arts = [];
      this.levelArts = [];
      this.scenery = [];
      this.glows.clear();
      this.msg = null;
      this.stageEl = null;
      this.ledgeEl = null;
      this.notesEl = null;
      this.padEl = null;
      this.missionEl = null;
      this.rootEl = null;
      this.introEl = null;
      this.lines = [];
      this.jumpButton = null;
    });
  }

  /** Readable text and on-screen touch buttons are DOM, inside the stage frame. */
  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-platformer-ui', '');
    root.style.cssText = `position:absolute;left:0;right:0;top:0;bottom:0;display:flex;flex-direction:column;padding-top:${MISSION_CLEAR};box-sizing:border-box;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:none;`;
    const msg = document.createElement('p');
    msg.setAttribute('aria-live', 'polite');
    msg.style.cssText = 'margin:12px auto 0;max-width:640px;text-align:center;';
    const pad = document.createElement('div');
    pad.style.cssText =
      'flex:none;margin:auto 12px 12px;display:flex;justify-content:space-between;align-items:flex-end;';
    const mk = (
      label: string,
      name: string,
      keys: string,
      on: {
        pointerDown: () => void;
        keyDown: (e: KeyboardEvent) => void;
        /** A click with no pointer or key press: a screen reader. */
        bareClick: () => void;
        release?: () => void;
      },
    ): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.setAttribute('aria-label', name);
      b.setAttribute('aria-keyshortcuts', keys);
      b.style.cssText = `min-width:44px;min-height:44px;width:72px;height:72px;font:min(${uiFont(1.75)}, ${ARROW_MAX_PX}px) sans-serif;border-radius:12px;touch-action:none;pointer-events:auto;`;
      b.addEventListener('pointerdown', on.pointerDown);
      // A press takes no focus, so Space after it still jumps. pointerdown cannot stop focus.
      b.addEventListener('mousedown', (e: MouseEvent) => e.preventDefault());
      // Enter and Space are handled here; preventDefault stops the browser's own click.
      const confirm = (e: KeyboardEvent): boolean => e.key === 'Enter' || e.key === ' ';
      b.addEventListener('keydown', (e: KeyboardEvent) => {
        if (!confirm(e)) return;
        e.preventDefault();
        on.keyDown(e);
      });
      b.addEventListener('keyup', (e: KeyboardEvent) => {
        if (!confirm(e)) return;
        e.preventDefault();
        on.release?.();
      });
      // A pointer click counts 1 or more in `detail`, and pointerdown has already acted on it.
      b.addEventListener('click', (e?: MouseEvent) => {
        if (!e?.detail) on.bareClick();
      });
      const release = on.release;
      if (release) {
        for (const ev of ['pointerup', 'pointercancel', 'pointerleave'])
          b.addEventListener(ev, release);
        b.addEventListener('blur', () => {
          release();
          this.endStep();
        });
      }
      return b;
    };
    const move = (label: string, name: string, keys: string, dir: 'left' | 'right') => {
      const hold = (): boolean => (this.held[dir] = true);
      return mk(label, name, keys, {
        pointerDown: hold,
        keyDown: hold,
        bareClick: () => this.step(dir === 'left' ? -1 : 1),
        release: () => (this.held[dir] = false),
      });
    };
    const queueJump = (): void => this.queueJump();
    this.jumpButton = mk('▲', 'Jump', 'Space ArrowUp W', {
      pointerDown: queueJump,
      // A held Space may jump again, as with no button focused; a held Enter counts once.
      keyDown: (e) => {
        if (e.key === ' ' || !e.repeat) queueJump();
      },
      bareClick: queueJump,
    });
    const dirs = document.createElement('div');
    dirs.style.cssText = 'display:flex;gap:12px;';
    dirs.append(
      move('◀', 'Move left', 'ArrowLeft A', 'left'),
      move('▶', 'Move right', 'ArrowRight D', 'right'),
    );
    pad.append(dirs, this.jumpButton);
    const goalNote = document.createElement('p');
    goalNote.setAttribute('data-platformer-goal', '');
    goalNote.textContent =
      this.level.direction === 'up' ? PLATFORMER_LINES.goalUp : PLATFORMER_LINES.goalHome;
    goalNote.style.cssText = 'margin:4px auto 0;max-width:640px;text-align:center;';
    const stage = document.createElement('p');
    stage.setAttribute('data-platformer-stage', '');
    stage.style.cssText = 'margin:4px auto 0;max-width:640px;text-align:center;';
    const ledge = document.createElement('p');
    ledge.setAttribute('data-platformer-ledge', '');
    ledge.style.cssText = 'margin:4px auto 0;max-width:640px;text-align:center;';
    const notes = document.createElement('div');
    notes.setAttribute('data-platformer-notes', '');
    // ch03 climbs: the words go above the buttons, right of the ledges. ch08 runs sideways with
    // ledges right across: the words go below them, between the buttons. fit() places the box.
    const place =
      this.level.direction === 'up'
        ? 'position:relative;flex:0 1 auto;min-height:0;'
        : `position:absolute;bottom:${EDGE_PX}px;`;
    notes.style.cssText = `${place}overflow-y:auto;display:flex;flex-direction:column;`;
    const intro = introLine(this.miniInit.spec, notes);
    notes.append(msg, goalNote, ledge, stage);
    root.append(notes, pad);
    this.mountOverlay(root);
    this.missionEl = root.parentElement?.querySelectorAll<HTMLElement>('[data-mission]')[0] ?? null;
    this.missionCss = this.missionEl?.style.cssText ?? '';
    this.msg = msg;
    this.stageEl = stage;
    this.ledgeEl = ledge;
    this.notesEl = notes;
    this.padEl = pad;
    this.rootEl = root;
    this.introEl = intro;
    this.lines = [msg, goalNote, ledge, stage].map((line) => [line, '640px']);
    if (intro) this.lines.push([intro, '720px']);
    // On the climb the words start under the mission line and the Hint button (see placeMission):
    // both can grow with the text size while capped words stay as they are.
    const above = this.level.direction === 'up' ? [this.missionEl, this.hintButtonEl()] : [];
    this.watchSizes([root, msg, ...above.filter((node) => !!node)]);
  }

  /** The shared Hint button, mounted before build() beside this game's own box. */
  private hintButtonEl(): HTMLElement | undefined {
    return this.rootEl?.parentElement?.querySelectorAll<HTMLElement>('[data-hint-button]')[0];
  }

  /** Text size, window and line changes all resize the overlay or the live line. */
  private watchSizes(nodes: HTMLElement[]): void {
    if (typeof ResizeObserver === 'undefined') return;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      // A frame later: resizing what is observed inside the callback raises a window error.
      if (typeof requestAnimationFrame !== 'function') return this.fit();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => this.fit());
    });
    for (const node of nodes) observer.observe(node);
    this.onTeardown(() => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    });
  }

  /**
   * Keeps the words off the ledges, and Jump clear of the fixed Privacy link. Large text also
   * gets wider lines. At any size the box scrolls only when it is too tall for its room.
   */
  private fit(): void {
    const notes = this.notesEl;
    const pad = this.padEl;
    if (!notes || !pad) return;
    const size = document.documentElement?.getAttribute?.('data-text-size');
    const big = size === 'large' || size === 'huge' || size === 'max';
    const cap = big ? this.wordCap() : null;
    notes.style.padding = cap !== null ? '0 4px' : big ? '0 12px' : '';
    for (const [line, width] of this.lines) line.style.maxWidth = big ? '100%' : width;
    this.capWords(notes, cap);
    pad.style.paddingRight = '';
    const link = document.getElementById?.('privacy-link')?.getBoundingClientRect();
    const jump = this.jumpButton?.getBoundingClientRect();
    if (
      link &&
      jump &&
      jump.right > link.left &&
      jump.left < link.right &&
      jump.bottom > link.top &&
      jump.top < link.bottom
    ) {
      // 4px more, so the two do not touch.
      pad.style.paddingRight = `${Math.ceil(pad.getBoundingClientRect().right - link.left) + 4}px`;
    }
    if (this.level.direction === 'up') {
      const shift = this.hintShift();
      if (shift !== this.shift) {
        this.shift = shift;
        // After a win nothing else draws.
        this.draw();
      }
    }
    this.placeNotes(notes, parseInt(pad.style.paddingRight || '0', 10));
    this.placeMission(notes, cap);
    const over = notes.scrollHeight > notes.clientHeight;
    // A box too tall for its room shows the live line, then the ledge line; the rest scrolls.
    if (this.msg) this.msg.style.order = over ? '-2' : '';
    if (this.ledgeEl) this.ledgeEl.style.order = over ? '-1' : '';
    this.notesOver = over;
    this.showNotes();
  }

  /**
   * A small window puts Hint, and later Keep going, in the top-left corner, over the path of the
   * ledges. The climb and the words are then drawn further right: the level itself is unchanged.
   * 0 with the button top right. A hidden button (miss panel, win) keeps the last answer. Keep
   * going needs no more room: by the win the view has taken every ledge far below it.
   */
  private hintShift(): number {
    const root = this.rootEl?.getBoundingClientRect();
    const hint = this.hintButtonEl()?.getBoundingClientRect();
    if (!root || !hint || !(root.width > 0) || !(hint.width > 0)) return this.shift;
    const end = hint.left + hint.width - root.left;
    if (end > root.width / 2) return 0;
    const scale = VIEW_W / root.width;
    const right = (end + FOCUS_RING_PX) * scale;
    const down = (hint.top + hint.height + FOCUS_RING_PX - root.top) * scale;
    const left = ledgeLeft(this.miniInit.spec.id, this.levelGentle, down);
    return Math.max(0, Math.ceil(right + LEDGE_GAP - left));
  }

  /**
   * Whether the sound caption goes beside Menu: at the largest text always, and on the climb also
   * where a centred line would cover the flag or its ledge.
   */
  private captionAside(): boolean {
    const size = (document.documentElement?.getAttribute?.('data-text-size') ??
      'normal') as TextSize;
    if (size === 'max') return true;
    if (this.level.direction !== 'up') return false;
    const height = this.rootEl?.getBoundingClientRect().height ?? 0;
    return height > 0 && height < CAPTION_ASIDE_FRAME * textScale(size);
  }

  /**
   * The largest text does not fit in a very short window (640x360 is 1280x720 at 200% zoom). In a
   * 360px frame the words stop at 16px on the climb, which has the least room, and 18px on the run;
   * the cap rises with the frame up to 450px. Null: no cap. Normal text is smaller than any cap.
   */
  private wordCap(): number | null {
    const height = this.rootEl?.getBoundingClientRect().height ?? 0;
    if (height <= 0 || height >= CAPPED_FRAME) return null;
    return Math.max(16, height / 9 - (this.level.direction === 'up' ? 24 : 22));
  }

  private capWords(notes: HTMLElement, cap: number | null): void {
    notes.style.fontSize = cap === null ? '' : `min(${uiFont(1.25)}, ${cap}px)`;
    // The concept line stays a step smaller than the how-to, as at full size.
    if (this.introEl)
      this.introEl.style.fontSize = cap === null ? uiFont(1) : `min(${uiFont(1)}, ${cap * 0.8}px)`;
    if (this.msg) this.msg.style.marginTop = cap === null ? '12px' : '0';
  }

  /**
   * The miss and hint panels let through what is under them, and ch08's words are under them: they
   * are out of sight and out of reach until the panel closes. Otherwise only a box that scrolls
   * takes the pointer and a Tab stop.
   */
  private showNotes(): void {
    const notes = this.notesEl;
    if (!notes) return;
    const covered = this.level.direction !== 'up' && (this.paused || this.hintOpen);
    // Opacity, not visibility, so a screen reader still has the lines.
    notes.style.opacity = covered ? '0' : '';
    const reachable = this.notesOver && !covered;
    notes.style.pointerEvents = reachable ? 'auto' : 'none';
    notes.tabIndex = reachable ? 0 : -1;
  }

  /** `jumpShift` is how far Jump has moved in from the right to clear the Privacy link. */
  private placeNotes(notes: HTMLElement, jumpShift: number): void {
    const reach = ledgeReach(this.miniInit.spec.id, this.levelGentle);
    if (this.level.direction === 'up') {
      notes.style.marginLeft = percent(reach.right + this.shift + LEDGE_GAP, VIEW_W);
      notes.style.marginRight = `${EDGE_PX}px`;
      return;
    }
    notes.style.top = percent(reach.bottom + LEDGE_GAP, VIEW_H);
    const moveButtons = EDGE_PX + BUTTON_PX + EDGE_PX + BUTTON_PX;
    const jump = EDGE_PX + jumpShift + BUTTON_PX;
    // As far in as the wider side needs, so the words stay in the middle.
    notes.style.left = notes.style.right = `${Math.max(moveButtons, jump) + EDGE_PX}px`;
  }

  /**
   * The flag ledge is at the top of the climb, where the shared mission line runs: the line moves
   * into the free side, above the other words. Where it would reach down into them (large text) it
   * stays right across, as the other games have it. In a capped frame it shrinks and stays at the
   * side, and the words start under it and the Hint button instead; it goes across there too where
   * at the side it wraps so far that no whole line of words fits above the buttons.
   *
   * On the run the ledges are right across, so the line stays where it is. A capped frame shrinks
   * it too, so that it ends above Molly on the highest ledge.
   */
  private placeMission(notes: HTMLElement, cap: number | null): void {
    const line = this.missionEl;
    const root = this.rootEl;
    if (!line || !root) return;
    const small = cap === null ? '' : `font-size:min(${uiFont(1.1)}, ${cap}px);`;
    if (this.level.direction !== 'up') {
      line.style.cssText = `${this.missionCss}${small}`;
      return;
    }
    // The left side padding clears buttons, and there are none beside the ledges. The whole style
    // is written each time: a browser cannot hand back one side of the shared `padding`.
    const aside = `${this.missionCss}left:${notes.style.marginLeft};padding-left:0;`;
    if (cap !== null) {
      line.style.cssText = `${aside}${small}`;
      const top = root.getBoundingClientRect().top;
      const hint = this.hintButtonEl()?.getBoundingClientRect();
      if (hint && hint.height > 0) this.hintDown = hint.top + hint.height - top;
      const under = (): number => {
        const box = line.getBoundingClientRect();
        return Math.ceil(Math.max(box.top + box.height - top, this.hintDown)) + CAPPED_GAP;
      };
      let start = under();
      const buttons = this.padEl?.getBoundingClientRect().height ?? 0;
      // Under one line and the words do not show. Much less and the buttons are out of the window,
      // where focusing one scrolls the whole page.
      const words = root.getBoundingClientRect().height - start - buttons - EDGE_PX;
      if (words < cap * LINE_HEIGHT) {
        line.style.cssText = `${this.missionCss}${small}`;
        start = under();
      }
      root.style.paddingTop = `${start}px`;
      return;
    }
    root.style.paddingTop = MISSION_CLEAR;
    line.style.cssText = aside;
    if (line.getBoundingClientRect().bottom > notes.getBoundingClientRect().top)
      line.style.cssText = this.missionCss;
  }

  /** Scrolls the text box to the live line when that line is out of sight. */
  private reveal(): void {
    const notes = this.notesEl;
    const msg = this.msg;
    if (!notes || !msg) return;
    const top = msg.offsetTop;
    const seen =
      top >= notes.scrollTop && top + msg.offsetHeight <= notes.scrollTop + notes.clientHeight;
    if (!seen) notes.scrollTop = top;
  }

  /** Shows Garry's current energy step as text; one live line per change (draft wording for the owner). */
  private updateStage(announce: boolean): void {
    const idx = stageIndexAt(this.level, this.bestLedge);
    if (idx === this.stageIdx) return;
    this.stageIdx = idx;
    const st = this.level.stages?.[idx];
    if (this.stageEl) this.stageEl.textContent = st ? platformerStageLine(st.label) : '';
    if (st && announce) this.say(platformerEnergyLine(st.phrase));
  }

  /** Persistent (not live) line: the highest ledge reached. Changes only on a higher landing (draft wording for the owner). */
  private updateLedge(): void {
    if (this.ledgeEl)
      this.ledgeEl.textContent = platformerLedgeLine(
        this.level.direction === 'up',
        this.bestLedge + 1,
        this.level.platforms.length,
      );
  }

  private say(text: string): void {
    if (this.msg) this.msg.textContent = text;
    this.fit();
    this.reveal();
  }

  /** How far the view has gone: it follows the player (time-free, no sway). */
  private view(): { x: number; y: number } {
    const sideways = this.level.direction === 'sideways';
    return {
      x: sideways ? Math.max(0, this.player.x - VIEW_W / 2) : 0,
      y: sideways ? 0 : Math.max(0, this.player.y - 260),
    };
  }

  /** A level point on screen; y points up. */
  private toScreen(x: number, y: number): { x: number; y: number } {
    const view = this.view();
    return { x: x - view.x + this.shift, y: GROUND_SCREEN_Y - (y - view.y) };
  }

  /** The middle of the drawn hero on screen. The level holds the place of their feet. */
  private heroOnScreen(): { x: number; y: number } {
    const feet = this.toScreen(this.player.x, this.player.y);
    return { x: feet.x, y: feet.y - HERO_RADIUS };
  }

  /** The flag and the hero as drawn, for the win line to keep off. */
  private winArt(): ArtBox[] {
    const root = this.rootEl?.getBoundingClientRect();
    if (!root || !(root.width > 0)) return [];
    const scale = root.width / VIEW_W;
    const box = (left: number, top: number, right: number, bottom: number): ArtBox => ({
      left: root.left + left * scale,
      top: root.top + top * scale,
      right: root.left + right * scale,
      bottom: root.top + bottom * scale,
    });
    const goal = this.level.platforms[this.level.goal]!;
    const at = platformAt(goal, this.player.time);
    const ledge = this.toScreen(at.x, at.y);
    const pole = ledge.x + goal.width / 2;
    const hero = this.heroOnScreen();
    // The high contrast ring is the widest thing drawn of the hero, so it boxes all the rest.
    const ring = RINGS[this.level.direction];
    const reach = ring.r + RING_WIDTH / 2;
    const middle = hero.y - ring.lift;
    return [
      box(pole - 2, ledge.y - flagHeight(ledge.y), pole + 2 + FLAG_CLOTH, ledge.y),
      box(hero.x - reach, middle - reach, hero.x + reach, middle + reach),
    ];
  }

  /** Garry is green from the last energy step, as the words say; Molly stays as she is. */
  private heroLook(): CastLook {
    if (this.level.direction !== 'up') return CAST_GLYPHS.molly;
    const { stages } = this.level;
    return CAST_GLYPHS[stages && this.stageIdx === stages.length - 1 ? 'garry-green' : 'garry'];
  }

  private draw(): void {
    const g = this.gfx;
    if (!g) return;
    g.clear();
    const { player, level } = this;
    const hc = this.highContrast;
    // Out of high contrast the scenery behind is the background.
    if (hc) {
      g.fillStyle(0x000000, 1);
      g.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    this.placeScenery();
    const hero = this.heroOnScreen();
    const mouse = level.direction !== 'up';
    // Before the ledges, so a ledge covers the rim under the hero's feet.
    if (!hc) drawRim(g, hero.x, hero.y, mouse);
    // High contrast has no picture of the way home: its arrow heads alone, plain white.
    if (hc && mouse) {
      const way = this.wayHome();
      if (way.off) drawArrows(g, VIEW_W, way.y, 0xffffff, 1);
    }
    level.platforms.forEach((p, i) => {
      const at = platformAt(p, player.time);
      const screen = this.toScreen(at.x, at.y);
      const isGoal = i === level.goal;
      if (hc) {
        g.fillStyle(isGoal ? 0x66ffcc : 0xffffff, 1);
        g.fillRect(screen.x, screen.y, p.width, PLATFORM_THICKNESS);
        g.lineStyle(3, isGoal ? 0xffff00 : 0xffffff, 1);
        g.strokeRect(screen.x, screen.y, p.width, PLATFORM_THICKNESS);
      } else {
        this.glows.get(i)?.setPosition(screen.x + p.width / 2, screen.y + PLATFORM_THICKNESS / 2);
        drawLedge(g, this.ledgeKind(i), screen.x, screen.y, p.width);
      }
      if (i === level.goal) {
        // A flag, so the goal does not rely on colour alone.
        const poleX = screen.x + p.width / 2;
        const height = flagHeight(screen.y);
        const top = screen.y - height;
        g.fillStyle(0xffffff, 1);
        g.fillRect(poleX - 2, top, 4, height);
        g.fillTriangle(
          poleX + 2,
          top,
          poleX + 2 + FLAG_CLOTH,
          top + FLAG_CLOTH / 2,
          poleX + 2,
          top + FLAG_CLOTH,
        );
      }
    });
    this.halo?.setPosition(hero.x, hero.y);
    drawCastGlyph(g, hero.x, hero.y, HERO_RADIUS, this.heroLook());
    if (hc) {
      const ring = RINGS[level.direction];
      g.lineStyle(RING_WIDTH, 0xff00ff, 1);
      g.strokeCircle(hero.x, hero.y - ring.lift, ring.r);
    }
  }
}
