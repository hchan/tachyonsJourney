import Phaser from 'phaser';
import { SOUND_CUE_EVENT, SOUND_CUE_STOP_EVENT } from '../../../core/audio/cueEvents';
import { WORMHOLE_CUES, type WormholeCueId } from '../../../core/audio/wormholeCue';
import { isSaturatedRed } from '../../../core/bigbangBeats';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../../core/design';
import { HIT_CSS, uiFont } from '../../../core/uiScale';
import { bodyFontStack, displayFontStack } from '../../ui/fonts';
import { CAPTION_CLEAR } from '../../ui/SoundCaption';
import { stillArt, type StillBox, type StillPaint } from '../../minigames/stillArt';
import { otherModalOpen } from '../../ui/modalOpen';
import { uiRootFor } from '../../ui/uiRoot';
import { SceneKey } from '../keys';
import { REDUCED_MOTION_REGISTRY_KEY, endFadeMs } from './BigBangScene';
import { readReducedMotion } from '../../reducedMotionRead';

export const WORMHOLE_CAPTION = 'The wormhole glows, and a heart takes shape.';
/** The heart starts forming here and is complete `HEART_FORM_MS` later. */
export const HEART_START_MS = 3500;
export const HEART_FORM_MS = 2500;
/** The set piece fades out and ends here (full motion). */
export const WORMHOLE_END_MS = 8500;
/** Reduced motion: a calm still frame is held this long, then a short plain fade. */
export const WORMHOLE_REDUCED_HOLD_MS = 4000;
export const HEART_COLOUR = 0xffb3d1;
const RING_COUNT = 14;
/** A tunnel band takes this long to travel from the far end to past the viewer. */
const RING_FLOW_MS = 7000;
const RING_COLOURS = [0x7c4dff, 0x4a6cf0, 0x2fb4e0] as const;
const SPACE_COLOUR = 0x070620;
/** Colours of the still pictures; the heart is lit warm from the upper left. */
const ART_COLOURS = {
  farCore: 0xf4eeff,
  farMid: 0xa48cf4,
  farEdge: 0x3c2a9a,
  heartShade: 0xee7fc0,
  heartLight: 0xfff1ea,
  heartRim: 0xffd6ea,
  glowInner: 0x7e2c88,
  glowOuter: 0x5a32b0,
} as const;
const STAR_TINTS = [0xffffff, 0xfff4b8, 0xc4e2ff] as const;
const STAR_COUNT = 44;
const SPARKLE_COUNT = 12;
/** Heart half-size as a fraction of the screen height. */
const HEART_SIZE = 0.2;
/** Radius of a tunnel band in its own picture space; a band is scaled from this. */
const BAND_RADIUS = 256;
const BAND_HEIGHT = 48;
/** The inner and outer edge of a band's strip, as shares of its radius. */
const BAND_INNER = 1 - BAND_HEIGHT / 2 / BAND_RADIUS;
const BAND_OUTER = 1 + BAND_HEIGHT / 2 / BAND_RADIUS;
/**
 * Angle between a band's first two points (and its last two). The strip turns to its neighbours
 * there; with a shorter step it folds over itself and draws a hair-thin scratch.
 */
const SEAM_STEP = 0.012;
/** Half-width of the dimmed patch behind the caption. */
const SHADE_HALF_WIDTH = DESIGN_WIDTH * 0.62;
const GOLDEN_ANGLE = 2.39996;
/** The sound caption at the bottom of the stage: its letters, box and edge, in CSS pixels. */
const LOW_FONT = 16;
const LOW_PAD = 2;
const LOW_SIDE = 8;
const LOW_EDGE = 4;
const LOW_LINE = LOW_FONT * 1.2 + LOW_PAD * 2;
/** A very small stage takes a thinner box and, if it must, smaller letters (T-2094). */
const TIGHT_PAD = 1;
const TIGHT_SIDE = 4;
/** The size the caption has there with normal text. */
const TIGHT_FONT_MIN = 12;
/** A stage shorter than this has too little room for the usual places (T-2097). */
const SMALL_STAGE_HEIGHT = 270;
/** The story words' largest and smallest letters there; the player's size still caps them. */
const STORY_FONT_MAX = 48;
const STORY_FONT_MIN = 12;
/** Where the story words usually sit. */
const STORY_PLACE = { top: '', bottom: '12%', left: '0', right: '0', fontSize: uiFont(2) };
const LONGEST_CUE_CAPTION = WORMHOLE_CUES.map((c) => c.caption).reduce((a, b) =>
  b.length > a.length ? b : a,
);

/** A one-line sound caption box at the bottom of the stage, in CSS pixels. */
interface LowLine {
  font: number;
  pad: number;
  side: number;
  /** The gap below it. */
  edge: number;
  width: number;
  /** Set for a box that may take two lines. */
  wraps?: boolean;
}

/**
 * Puts the sound caption on that line, in the middle of a `stageWidth` wide stage, or left of it by
 * as much as it takes to stay `taken` pixels clear of the right edge.
 */
function lowCaptionCss(line: LowLine, stageWidth: number, taken: number): string {
  const shift = Math.ceil(Math.max(0, line.width / 2 + taken - stageWidth / 2));
  return (
    '.ui-root > .sound-caption{top:auto !important;right:auto !important;' +
    `bottom:${line.edge}px !important;left:calc(50% - ${shift}px) !important;` +
    'transform:translateX(-50%) !important;' +
    (line.wraps
      ? `max-width:${line.width}px !important;white-space:normal !important;box-sizing:border-box !important;`
      : 'max-width:none !important;white-space:nowrap !important;') +
    `font-size:${line.font}px !important;padding:${line.pad}px ${line.side}px !important;}`
  );
}

/** Whether a line of the words is under the link, by more than the room below its letters. */
function underLink(words: HTMLElement, link: DOMRect): boolean {
  if (typeof document.createRange !== 'function') return false;
  const range = document.createRange();
  range.selectNodeContents(words);
  return Array.from(range.getClientRects()).some(
    (r) =>
      r.right > link.left &&
      r.left < link.right &&
      r.bottom > link.top + r.height / 4 &&
      r.top < link.bottom,
  );
}

/** 0 before the heart starts forming, 1 once formed; smooth in between. Pure, time-based. */
export function heartProgress(elapsedMs: number): number {
  const t = Math.min(1, Math.max(0, (elapsedMs - HEART_START_MS) / HEART_FORM_MS));
  return t * t * (3 - 2 * t);
}

/** Ring radius fractions (0 = far end of the tunnel, 1 = near) at a time. Rings flow toward the viewer. */
export function ringFractions(elapsedMs: number, count = RING_COUNT): number[] {
  const flow = (elapsedMs / RING_FLOW_MS) % 1;
  return Array.from({ length: count }, (_v, i) => (i / count + flow) % 1);
}

/** Outline points of a plump, round-tipped heart around (0,0) with the given half-size. */
export function heartPoints(size: number, steps = 48): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < steps; i += 1) {
    const t = (i / steps) * Math.PI * 2;
    // The plain sine share rounds off the bottom tip, which a cube alone draws as a needle.
    const x = 16 * (0.65 * Math.sin(t) ** 3 + 0.35 * Math.sin(t));
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    pts.push({ x: (x / 17) * size, y: (y / 17) * size });
  }
  return pts;
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const wrap01 = (v: number): number => v - Math.floor(v);

/** Colour `t` of the way from `a` to `b`, channel by channel. */
function mix(a: number, b: number, t: number): number {
  const at = (shift: number): number => {
    const from = (a >> shift) & 255;
    return Math.round(from + (((b >> shift) & 255) - from) * t) << shift;
  };
  return at(16) | at(8) | at(0);
}

/** One stop of a soft gradient: how far out (0 to 1), its colour and how solid it is there. */
type Stop = readonly [at: number, colour: number, alpha: number];

/**
 * Lays filled shapes on each other, outermost first, so the colour and alpha at each distance
 * come out as the stops say. A still picture cannot use a real gradient.
 */
function softFill(
  g: Phaser.GameObjects.Graphics,
  stops: readonly Stop[],
  steps: number,
  shape: (at: number) => void,
): void {
  let laid = 0;
  for (let k = steps; k >= 0; k -= 1) {
    const at = k / steps;
    const next = Math.max(
      1,
      stops.findIndex((s) => s[0] >= at),
    );
    const [from, fromColour, fromAlpha] = stops[next - 1]!;
    const [to, toColour, toAlpha] = stops[next]!;
    const t = clamp01((at - from) / (to - from));
    const alpha = fromAlpha + (toAlpha - fromAlpha) * t;
    if (alpha <= laid) continue;
    g.fillStyle(mix(fromColour, toColour, t), (alpha - laid) / (1 - laid));
    laid = alpha;
    shape(at);
  }
}

function fillPoints(g: Phaser.GameObjects.Graphics, pts: readonly { x: number; y: number }[]): void {
  g.beginPath();
  pts.forEach((q, i) => (i === 0 ? g.moveTo(q.x, q.y) : g.lineTo(q.x, q.y)));
  g.closePath();
  g.fillPath();
}

/** A round glow of the given radius around (0,0). */
function paintGlow(radius: number, stops: readonly Stop[]): StillPaint {
  const steps = Math.min(96, Math.max(24, radius / 2));
  return (g) =>
    softFill(g, stops, steps, (at) => void g.fillCircle(0, 0, Math.max(1, radius * at)));
}

const square = (half: number): StillBox => ({
  x: -half,
  y: -half,
  width: half * 2,
  height: half * 2,
});

/** The cross-section of a tunnel band: a bright thread inside a wide faint glow. */
const paintBand: StillPaint = (g) => {
  for (let row = 0; row < BAND_HEIGHT; row += 1) {
    const d = Math.abs(row + 0.5 - BAND_HEIGHT / 2) / (BAND_HEIGHT / 2);
    g.fillStyle(0xffffff, 0.45 * (1 - d) ** 2 + 0.55 * Math.exp(-((d / 0.26) ** 2)) * (1 - d));
    g.fillRect(0, row, 16, 1);
  }
};

/** A glow with the heart's shape close in, turning round as it spreads. */
function paintHeartGlow(size: number): StillPaint {
  const outline = heartPoints(size, 72);
  return (g) =>
    softFill(
      g,
      [
        [0, ART_COLOURS.glowInner, 0.92],
        [0.14, ART_COLOURS.glowInner, 0.82],
        [0.5, ART_COLOURS.glowOuter, 0.42],
        [1, ART_COLOURS.glowOuter, 0],
      ],
      40,
      (at) => {
        const round = Math.sqrt(at);
        const reach = size * (1 + 0.6 * at);
        fillPoints(
          g,
          outline.map((q) => {
            const a = Math.atan2(q.y, q.x);
            return {
              x: q.x * (1 + 0.5 * at) * (1 - round) + Math.cos(a) * reach * round,
              y: q.y * (1 + 0.5 * at) * (1 - round) + Math.sin(a) * reach * round,
            };
          }),
        );
      },
    );
}

/** Fills the inside of an outline row by row, colouring each cell by where it is. */
function shadeInside(
  g: Phaser.GameObjects.Graphics,
  outline: readonly { x: number; y: number }[],
  colourAt: (x: number, y: number) => number,
): void {
  const cell = 2;
  // Whole pixels only: strips that meet part-way through a pixel leave faint seams.
  const top = Math.floor(Math.min(...outline.map((q) => q.y)));
  const bottom = Math.max(...outline.map((q) => q.y));
  for (let y = top; y < bottom; y += cell) {
    const mid = y + cell / 2;
    const cuts: number[] = [];
    outline.forEach((q, i) => {
      const r = outline[(i + 1) % outline.length]!;
      if (q.y <= mid !== r.y <= mid) cuts.push(q.x + ((mid - q.y) / (r.y - q.y)) * (r.x - q.x));
    });
    cuts.sort((m, n) => m - n);
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const end = Math.ceil(cuts[i + 1]!);
      let from = Math.floor(cuts[i]!);
      let colour = colourAt(from, mid);
      // Neighbouring cells of one colour are filled as one strip.
      for (let x = from + cell; ; x += cell) {
        const next = x < end ? colourAt(x, mid) : -1;
        if (next === colour) continue;
        g.fillStyle(colour, 1);
        g.fillRect(from, y, Math.min(x, end) - from, cell);
        if (next < 0) break;
        from = x;
        colour = next;
      }
    }
  }
}

/** The heart: shade at the lower right, warm light from the upper left, a pale rim. */
function paintHeart(size: number): StillPaint {
  return (g) => {
    const outline = heartPoints(size, 128);
    shadeInside(g, outline, (x, y) => {
      // Nearness to the lamp, in steps too fine to see.
      const far = Math.hypot(x + 0.38 * size, y + 0.24 * size) / (1.22 * size);
      const lit = Math.round(clamp01(1 - far) * 96) / 96;
      return lit < 0.6
        ? mix(ART_COLOURS.heartShade, HEART_COLOUR, lit / 0.6)
        : mix(HEART_COLOUR, ART_COLOURS.heartLight, ((lit - 0.6) / 0.4) ** 1.5);
    });
    g.lineStyle(size * 0.025, ART_COLOURS.heartRim, 0.9);
    g.beginPath();
    outline.forEach((q, i) => (i === 0 ? g.moveTo(q.x, q.y) : g.lineTo(q.x, q.y)));
    g.closePath();
    g.strokePath();
    // A small soft shine, tilted along the upper left of the lobe.
    for (let k = 4; k >= 1; k -= 1) {
      g.fillStyle(0xffffff, 0.2);
      const grow = 0.55 + k * 0.15;
      fillPoints(
        g,
        Array.from({ length: 24 }, (_v, i) => {
          const a = (i / 24) * Math.PI * 2;
          const u = Math.cos(a) * 0.17 * size * grow;
          const v = Math.sin(a) * 0.08 * size * grow;
          return { x: -0.56 * size + (u + v) * 0.71, y: -0.36 * size + (v - u) * 0.71 };
        }),
      );
    }
  };
}

/** Where things go this frame, in the 1280x720 world (the buffer may be bigger). */
interface Layout {
  /** The far end of the tunnel, where the heart forms. */
  cx: number;
  cy: number;
  /** Heart half-size. */
  heart: number;
  /** Distance from the far end to the furthest corner. */
  reach: number;
  /** Middle and height of the dimmed patch behind the caption. */
  shadeY: number;
  shadeHeight: number;
  /** The rule that puts the sound caption at the bottom (see `lowCaption`), or null. */
  soundCss: string | null;
}

/** The still pictures of one run of the scene. */
interface Art {
  far: Phaser.GameObjects.Image;
  bands: Phaser.GameObjects.Rope[];
  stars: Phaser.GameObjects.Image[];
  glow: Phaser.GameObjects.Image;
  shade: Phaser.GameObjects.Image;
  heart: Phaser.GameObjects.Image;
  sparkles: Phaser.GameObjects.Image[];
}

/**
 * Chapter 12 finale set piece: a swirling tunnel, then a heart forms at its end. Everything is a
 * function of elapsed scene time: the pictures are painted once and only moved, turned, scaled
 * and faded. Caption and skip are DOM nodes. Reduced motion holds one calm frame.
 * Sound is requested with SOUND_CUE_EVENT; skip and shutdown stop it, the natural end lets it ring out.
 */
export class WormholeScene extends Phaser.Scene {
  private elapsedMs = 0;
  private finished = false;
  private reduced = false;
  private heartCued = false;
  private art?: Art;
  private uiParent?: HTMLElement;
  /** The layout of the last draw, so a calm frame is redrawn only when the caption moves. */
  private drawnLayout = '';
  private caption?: HTMLElement;
  /** A hidden box that measures the sound caption, and the rule that moves it (T-2055). */
  private captionProbe?: HTMLElement;
  private captionRule?: HTMLElement;
  /** A second hidden box, as wide as the centred sound caption (T-2097). */
  private centredProbe?: HTMLElement;
  /** The sizes the story words were last placed for. */
  private fitted = '';
  private skipButton?: HTMLButtonElement;
  /** Set by a fresh non-repeat keydown on Skip; a key held from the previous screen never arms it (T-1099). */
  private skipArmed = false;
  /** Set when a dialog was open at the start, so Skip still has to take the focus (T-2037). */
  private focusOwed = false;
  /** The pause menu has closed: give Skip the focus it did not take at the start. */
  private readonly onResume = (): void => {
    if (!this.focusOwed || otherModalOpen(document)) return;
    this.focusOwed = false;
    this.skipButton?.focus();
  };
  private readonly onSkip = (): void => {
    // Only a skip cuts the sound short; the natural end lets the heart chord fade with the scene.
    if (!this.finished) this.refs?.events.emit(SOUND_CUE_STOP_EVENT);
    this.finish();
  };
  /**
   * The click itself is never filtered: assistive technology sends a click with no key press
   * (T-1859). A key held from the previous screen is stopped at the key events instead.
   * Space clicks on keyup and Enter on keypress, which gets here without a keydown when that keydown
   * moved focus to Skip: cancel both until a fresh keydown on Skip.
   */
  private readonly onSkipActivate = (e: KeyboardEvent): void => {
    if (!this.skipArmed) e.preventDefault();
  };
  /** A held key from the previous screen auto-repeats keydown; it must not press Skip (T-0968). */
  private readonly onSkipKey = (e: KeyboardEvent): void => {
    if (e.repeat) e.preventDefault();
    else this.skipArmed = true;
  };
  private onDone: (() => void) | null = null;
  private refs?: {
    cam: Phaser.Cameras.Scene2D.Camera;
    tweens: Phaser.Tweens.TweenManager;
    time: Phaser.Time.Clock;
    events: Phaser.Events.EventEmitter;
  };

  constructor() {
    super(SceneKey.Wormhole);
  }

  init(data?: { onDone?: () => void }): void {
    this.onDone = data?.onDone ?? null;
  }

  create(): void {
    this.elapsedMs = 0;
    this.finished = false;
    this.heartCued = false;
    this.reduced = this.readReducedMotion();
    this.refs = {
      cam: this.cameras.main,
      tweens: this.tweens,
      time: this.time,
      events: this.game.events,
    };
    this.cameras.main.setBackgroundColor(SPACE_COLOUR);
    this.createDom();
    this.art = this.createArt();
    // Reduced motion: one calm frame (heart formed), no flow.
    this.draw(this.reduced ? HEART_START_MS + HEART_FORM_MS : 0);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    // off before on: never two listeners, even if a restart skipped shutdown.
    const reg = this.registry.events;
    reg.off(`changedata-${REDUCED_MOTION_REGISTRY_KEY}`, this.onReducedMotionChanged, this);
    reg.on(`changedata-${REDUCED_MOTION_REGISTRY_KEY}`, this.onReducedMotionChanged, this);
    this.emitCue('wormhole-swell');
    // Reduced motion shows the heart from the first frame.
    if (this.reduced) this.emitHeartCue();
  }

  /** A mid-scene settings change: reduced holds the calm frame and uses the short fade. */
  private onReducedMotionChanged(_parent: unknown, value: unknown): void {
    if (typeof value !== 'boolean' || value === this.reduced) return;
    this.reduced = value;
    if (this.finished) return;
    this.draw(value ? HEART_START_MS + HEART_FORM_MS : this.elapsedMs);
    if (value) this.emitHeartCue();
  }

  update(_time: number, delta: number): void {
    if (this.finished) return;
    this.elapsedMs += delta;
    if (this.reduced) {
      // Zoom or a new text size moves the caption; the calm frame follows it.
      if (JSON.stringify(this.layout()) !== this.drawnLayout) {
        this.draw(HEART_START_MS + HEART_FORM_MS);
      }
      if (this.elapsedMs >= WORMHOLE_REDUCED_HOLD_MS) this.finish();
      return;
    }
    this.draw(this.elapsedMs);
    if (this.elapsedMs >= HEART_START_MS) this.emitHeartCue();
    if (this.elapsedMs >= WORMHOLE_END_MS) this.finish();
  }

  /** Paints every picture once. stillArt removes its images and textures on shutdown. */
  private createArt(): Art {
    const size = DESIGN_HEIGHT * HEART_SIZE;
    const far = stillArt(
      this,
      'wh-far',
      square(192),
      paintGlow(192, [
        [0, ART_COLOURS.farCore, 0.95],
        [0.1, ART_COLOURS.farCore, 0.75],
        [0.3, ART_COLOURS.farMid, 0.42],
        [0.62, ART_COLOURS.farEdge, 0.2],
        [1, ART_COLOURS.farEdge, 0],
      ]),
    ).image.setDepth(1);

    const band = stillArt(
      this,
      'wh-band',
      { x: 0, y: 0, width: 16, height: BAND_HEIGHT },
      paintBand,
    );
    band.image.setVisible(false);
    // Two extra points hug the seam, so the band's ends meet squarely.
    const steps = 56;
    const angles = Array.from({ length: steps + 1 }, (_v, i) => (i / steps) * Math.PI * 2);
    angles.splice(1, 0, SEAM_STEP);
    angles.splice(-1, 0, Math.PI * 2 - SEAM_STEP);
    const points = angles.map((a) => ({
      x: Math.cos(a) * BAND_RADIUS,
      y: Math.sin(a) * BAND_RADIUS,
    }));
    // Those two sit on the tangent at the seam, so the strip's ends are exactly square to the
    // ring and meet with no gap, which would show as a fine dashed line.
    points[1] = { x: BAND_RADIUS, y: BAND_RADIUS * SEAM_STEP };
    points[points.length - 2] = { x: BAND_RADIUS, y: -BAND_RADIUS * SEAM_STEP };
    const bands = Array.from({ length: RING_COUNT }, (_v, i) => {
      const colour = RING_COLOURS[i % RING_COLOURS.length]!;
      const next = RING_COLOURS[(i + 1) % RING_COLOURS.length]!;
      const rope = this.add.rope(0, 0, band.key, undefined, points, true);
      // Brighter and dimmer stretches, offset from band to band, read as a spiral.
      rope.setColors(angles.map((a) => mix(colour, next, 0.5 + 0.5 * Math.cos(2 * a + i))));
      rope.setAlphas(angles.map((a) => 0.14 + 0.86 * (0.5 + 0.5 * Math.cos(3 * a + i * 0.9)) ** 2));
      return rope.setDepth(2).setBlendMode('ADD');
    });

    const star = stillArt(
      this,
      'wh-star',
      square(12),
      paintGlow(12, [
        [0, 0xffffff, 1],
        [0.22, 0xffffff, 0.9],
        [0.45, 0xffffff, 0.28],
        [1, 0xffffff, 0],
      ]),
    );
    const stars = [star.image];
    while (stars.length < STAR_COUNT) stars.push(star.copy());
    stars.forEach((s, i) => s.setDepth(3).setTint(STAR_TINTS[i % STAR_TINTS.length]!));

    const glow = stillArt(
      this,
      'wh-glow',
      square(Math.ceil(size * 1.65)),
      paintHeartGlow(size),
    ).image.setDepth(4);
    const shade = stillArt(
      this,
      'wh-shade',
      square(96),
      paintGlow(96, [
        [0, SPACE_COLOUR, 0.88],
        [0.55, SPACE_COLOUR, 0.76],
        [1, SPACE_COLOUR, 0],
      ]),
    ).image.setDepth(5);
    const pad = Math.ceil(size * 0.04);
    const above = Math.ceil(size * 0.85) + pad;
    const half = Math.ceil(size) + pad;
    const heart = stillArt(
      this,
      'wh-heart',
      { x: -half, y: -above, width: half * 2, height: above + half },
      paintHeart(size),
    ).image.setDepth(6);
    const sparkles = Array.from({ length: SPARKLE_COUNT }, (_v, i) =>
      star
        .copy()
        .setDepth(7)
        .setTint(STAR_TINTS[i % STAR_TINTS.length]!),
    );
    return { far, bands, stars, glow, shade, heart, sparkles };
  }

  /**
   * The far end sits mid-screen with a full-size heart. When large text or a small window makes
   * the caption tall, both move up and the heart shrinks, so the words never cover it. A heart
   * up against the top sends the sound caption to the bottom.
   */
  private layout(): Layout {
    this.fitStory();
    // The page's caption box is in CSS pixels of a root that covers the canvas.
    const rootHeight = this.uiParent?.clientHeight;
    const toWorld = rootHeight ? DESIGN_HEIGHT / rootHeight : 0;
    const top = toWorld ? (this.caption?.offsetTop ?? 0) * toWorld : 0;
    const tall = toWorld ? (this.caption?.offsetHeight ?? 0) * toWorld : 0;
    const captionTop = top > 0 ? top : DESIGN_HEIGHT * 0.82;
    const captionHeight = tall > 0 ? tall : DESIGN_HEIGHT * 0.06;
    // The heart spans 0.75 of its half-size above the middle and 1 below, plus its pulse.
    const gap = DESIGN_HEIGHT * 0.012;
    const heart = Math.max(
      DESIGN_HEIGHT * 0.05,
      Math.min(DESIGN_HEIGHT * HEART_SIZE, (captionTop - gap * 2) / 1.8),
    );
    const cx = DESIGN_WIDTH / 2;
    const cy = Math.min(DESIGN_HEIGHT / 2, captionTop - gap - heart * 1.04);
    return {
      cx,
      cy,
      heart,
      reach: Math.hypot(cx, Math.max(cy, DESIGN_HEIGHT - cy)),
      shadeY: captionTop + captionHeight / 2,
      shadeHeight: captionHeight * 1.5 + DESIGN_HEIGHT * 0.11,
      // 0.78: the heart's top, at the height of its pulse.
      soundCss: this.lowCaption(cy - heart * 0.78),
    };
  }

  /**
   * In a very small stage the story words go under Skip and Menu, and left of the Privacy link, in
   * the largest letters that leave the sound caption room below them (T-2097). Words that are
   * already clear stay where they are. Redone only when a size changes.
   */
  private fitStory(): void {
    const { uiParent: parent, caption: words, skipButton: skip } = this;
    const width = parent?.clientWidth;
    const height = parent?.clientHeight;
    if (!parent || !words || !skip || !width || !height) return;
    const probe = (this.captionProbe ??= this.createCaptionProbe(parent));
    const stage = parent.getBoundingClientRect();
    const link = document.getElementById('privacy-link')?.getBoundingClientRect();
    // Where the link is in the stage: a new window width alone moves it sideways.
    const sizes = (): string =>
      [
        width,
        height,
        skip.offsetHeight,
        probe.offsetHeight,
        link && link.top - stage.top,
        link && stage.right - link.left,
        words.offsetHeight,
      ].join();
    if (sizes() === this.fitted) return;
    Object.assign(words.style, STORY_PLACE);
    if (height < SMALL_STAGE_HEIGHT) {
      // Menu's box ends a little under Skip's.
      const top = skip.offsetTop + skip.offsetHeight + LOW_EDGE;
      if (words.offsetTop < top || (link && underLink(words, link))) {
        const linkTop = link ? link.top - stage.top : height;
        const aside = link ? Math.ceil(Math.max(0, stage.right - link.left)) + 2 : 0;
        // Below the words: one line for the sound caption, or two small ones beside the link.
        const smallest =
          ((probe.offsetWidth - LOW_SIDE * 2) * TIGHT_FONT_MIN) / LOW_FONT + TIGHT_SIDE * 2;
        const below =
          smallest <= width - aside - LOW_EDGE
            ? LOW_LINE + LOW_EDGE
            : TIGHT_FONT_MIN * 2.4 + TIGHT_PAD * 2 + 2;
        Object.assign(words.style, { top: `${top}px`, bottom: 'auto' });
        for (let font = STORY_FONT_MAX; font >= STORY_FONT_MIN; font -= 1) {
          // The whole width, unless the words would reach down to the link.
          Object.assign(words.style, { fontSize: `min(${uiFont(2)}, ${font}px)`, right: '0' });
          if (top + words.offsetHeight > linkTop) words.style.right = `${aside}px`;
          if (top + words.offsetHeight <= height - below) break;
        }
      }
    }
    this.fitted = sizes();
  }

  /** Whether the centred sound caption, one line at the top, would run into Skip. */
  private reachesSkip(parent: HTMLElement, width: number): boolean {
    const skip = this.skipButton;
    if (!skip) return false;
    this.centredProbe ??= this.createProbe(parent, 'wormhole-centred-probe', {
      fontSize: uiFont(1),
      padding: '0 0.75rem',
    });
    return (width - this.centredProbe.offsetWidth) / 2 < skip.offsetLeft + skip.offsetWidth;
  }

  /**
   * The rule for where the sound caption goes (T-2055). Null leaves it centred at the top: wherever
   * that line ends above the heart and the story words, or no line fits at the bottom. The bottom
   * line stays left of the Privacy link, and in a very small stage it is smaller (T-2094). There
   * it also leaves the top when it would run into Skip, and may take two lines (T-2097).
   */
  private lowCaption(heartTop: number): string | null {
    const parent = this.uiParent;
    const width = parent?.clientWidth;
    const height = parent?.clientHeight;
    if (!parent || !width || !height) return null;
    const probe = (this.captionProbe ??= this.createCaptionProbe(parent));
    const storyTop = this.caption?.offsetTop ?? height;
    const storyEnd = this.caption ? storyTop + this.caption.offsetHeight : 0;
    const small = height < SMALL_STAGE_HEIGHT;
    // The probe ends where the centred line ends.
    const above = probe.offsetHeight <= Math.min((heartTop / DESIGN_HEIGHT) * height, storyTop);
    if (above && !(small && this.reachesSkip(parent, width))) return null;
    // The story caption must leave room for the line under it.
    const room = height - storyEnd;
    // The Privacy link is fixed to the window's corner and can reach into the stage.
    const stage = parent.getBoundingClientRect();
    const link = document.getElementById('privacy-link')?.getBoundingClientRect();
    const taken = (tall: number, edge: number): number =>
      link && link.top < stage.bottom - edge && link.bottom > stage.bottom - edge - tall
        ? Math.max(0, stage.right - link.left + LOW_EDGE)
        : 0;
    const wide = probe.offsetWidth;
    const usual = { font: LOW_FONT, pad: LOW_PAD, side: LOW_SIDE, edge: LOW_EDGE, width: wide };
    const beside = taken(LOW_LINE, LOW_EDGE);
    if (room >= LOW_LINE + LOW_EDGE && wide + beside <= width) {
      return lowCaptionCss(usual, width, beside);
    }
    // A thinner box, with a pixel to spare for the page's whole-pixel measures.
    const highest = Math.min(LOW_FONT, Math.floor((room - TIGHT_PAD * 2 - 1) / 1.2));
    const clear = taken(highest * 1.2 + TIGHT_PAD * 2, 0);
    const letters = wide - LOW_SIDE * 2;
    const widest = Math.floor(((width - clear - TIGHT_SIDE * 2) * LOW_FONT) / letters);
    const font = Math.min(highest, widest);
    if (font < TIGHT_FONT_MIN) {
      // Two lines of the smallest letters, in what the link leaves of the width.
      const tall = TIGHT_FONT_MIN * 2.4 + TIGHT_PAD * 2;
      if (!small || room < tall + 1) return null;
      const beside = taken(tall, 0);
      const two = {
        font: TIGHT_FONT_MIN,
        pad: TIGHT_PAD,
        side: TIGHT_SIDE,
        edge: Math.min(LOW_EDGE, Math.floor(room - tall) - 1),
        // A pixel to spare for the shift, which is rounded up.
        width: Math.floor(width - beside) - 1,
        wraps: true,
      };
      return lowCaptionCss(two, width, beside);
    }
    const tight = {
      font,
      pad: TIGHT_PAD,
      side: TIGHT_SIDE,
      edge: Math.min(LOW_EDGE, Math.floor(room - font * 1.2 - TIGHT_PAD * 2) - 1),
      width: (letters * font) / LOW_FONT + TIGHT_SIDE * 2,
    };
    return lowCaptionCss(tight, width, clear);
  }

  /**
   * It is as tall as where the centred caption ends, and as wide as the scene's longest caption
   * in the bottom line's letters.
   */
  private createCaptionProbe(parent: HTMLElement): HTMLElement {
    return this.createProbe(parent, 'wormhole-caption-probe', {
      minHeight: `calc(${CAPTION_CLEAR} - 0.25rem)`,
      fontSize: `${LOW_FONT}px`,
      padding: `${LOW_PAD}px ${LOW_SIDE}px`,
    });
  }

  /** A box that holds the longest caption to be measured, never seen or read out. */
  private createProbe(
    parent: HTMLElement,
    className: string,
    style: Partial<CSSStyleDeclaration>,
  ): HTMLElement {
    const probe = document.createElement('div');
    probe.className = className;
    probe.setAttribute('aria-hidden', 'true');
    probe.textContent = LONGEST_CUE_CAPTION;
    Object.assign(probe.style, {
      position: 'absolute',
      left: '0',
      top: '0',
      visibility: 'hidden',
      pointerEvents: 'none',
      boxSizing: 'border-box',
      whiteSpace: 'nowrap',
      fontFamily: bodyFontStack(),
      lineHeight: '1.2',
      ...style,
    });
    parent.append(probe);
    return probe;
  }

  /** Adds, changes or takes back the rule that puts the sound caption at the bottom. */
  private placeCaption(css: string | null): void {
    if (css === null) {
      this.captionRule?.remove();
      this.captionRule = undefined;
      return;
    }
    if (!this.captionRule) {
      this.captionRule = document.createElement('style');
      this.uiParent?.append(this.captionRule);
    }
    if (this.captionRule.textContent !== css) this.captionRule.textContent = css;
  }

  /** Places every picture for a moment of the scene. Reduced motion: one fixed calm moment. */
  private draw(atMs: number): void {
    const art = this.art;
    if (!art) return;
    const at = this.layout();
    this.drawnLayout = JSON.stringify(at);
    this.placeCaption(at.soundCss);
    const { cx, cy, reach } = at;
    const still = this.reduced;
    const moving = still ? 0 : atMs;
    const p = heartProgress(atMs);
    const pulse = still ? 1 : 1 + 0.035 * Math.sin(atMs / 400);

    // The heart's glow takes over from the far light, which is then not drawn at all.
    art.far
      .setPosition(cx, cy)
      .setScale(((DESIGN_HEIGHT * 0.48) / 192) * (1 + 0.04 * Math.sin(moving / 900)))
      .setAlpha(1 - p)
      .setVisible(p < 1);

    ringFractions(moving).forEach((f, i) => {
      const band = art.bands[i];
      if (!band) return;
      // At f = 1 a band is wholly off screen, so it can start again unseen.
      const r = reach * 1.2 * f * f + 6;
      // Fades in at the far end and brightens on its way to the viewer.
      const alpha = clamp01(f / 0.2) * (0.35 + 0.65 * clamp01(f / 0.7));
      // Not drawn while too faint to see, past the corners, or behind the middle of the whole
      // heart: see-through pictures are the slow ones to draw.
      const unseen =
        alpha < 0.04 || r * BAND_INNER > reach || (p === 1 && r * BAND_OUTER < at.heart * 0.27);
      band
        .setPosition(cx, cy)
        .setScale(r / BAND_RADIUS)
        .setRotation((moving / 1500) * (0.3 + 0.4 * f) + i * 0.7)
        .setAlpha(alpha)
        .setVisible(!unseen);
    });

    art.stars.forEach((star, i) => {
      // A step unrelated to the angle's, or the stars line up in a spiral.
      const s = wrap01(i * 0.7549 + (still ? 0.3 : atMs / 6000));
      const angle = i * GOLDEN_ANGLE + moving / 9000;
      const r = 30 + s * s * reach * 1.1;
      const size = (0.35 + 0.85 * s) * (i % 5 === 0 ? 1.5 : 1);
      star
        .setPosition(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r)
        // Drawn out along its path, more as it comes near.
        .setRotation(angle)
        .setScale(size * (1 + 1.8 * s), size * 0.75)
        .setAlpha(clamp01(s / 0.25) * (0.4 + 0.6 * s));
    });

    const grown = at.heart / (DESIGN_HEIGHT * HEART_SIZE);
    art.glow
      .setPosition(cx, cy)
      .setScale(grown * (0.45 + 0.55 * p) * pulse)
      .setAlpha(p);
    art.shade
      .setPosition(DESIGN_WIDTH / 2, at.shadeY)
      .setScale(SHADE_HALF_WIDTH / 96, at.shadeHeight / 96);
    art.heart
      .setPosition(cx, cy)
      .setScale(grown * p * pulse)
      .setAlpha(p > 0 ? 0.4 + 0.6 * p : 0);

    // Little lights drift out from the heart as it becomes whole.
    const born = still ? 0.4 : clamp01((atMs - HEART_START_MS - HEART_FORM_MS * 0.7) / 3000);
    art.sparkles.forEach((spark, i) => {
      const angle = (i / SPARKLE_COUNT) * Math.PI * 2 + 0.35;
      const r = at.heart * (1.05 + 0.3 * (i % 3) + 0.45 * born);
      const size = grown * (i % 3 === 0 ? 1.25 : 0.8);
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r * 0.85;
      // Gone before it reaches the middle of the dimmed patch, so no light sits behind the words.
      const inPatch = Math.hypot(
        (x - DESIGN_WIDTH / 2) / SHADE_HALF_WIDTH,
        (y - at.shadeY) / at.shadeHeight,
      );
      const clear = clamp01((inPatch - 0.55) / 0.35);
      spark
        .setPosition(x, y)
        .setScale(size)
        .setAlpha(Math.sin(Math.PI * born) * (p > 0 ? 0.95 : 0) * clear);
    });
  }

  private emitHeartCue(): void {
    if (this.heartCued) return;
    this.heartCued = true;
    this.emitCue('wormhole-heart');
  }

  /** Ask the synth for a sound. Silent once the scene has finished or shut down. */
  private emitCue(id: WormholeCueId): void {
    if (this.finished) return;
    this.refs?.events.emit(SOUND_CUE_EVENT, id);
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    const cam = this.cameras.main;
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, this.complete, this);
    cam.fadeOut(endFadeMs(this.reduced), 0, 0, 0);
  }

  private complete(): void {
    this.onDone?.();
  }

  private readReducedMotion(): boolean {
    return readReducedMotion(this.registry);
  }

  private createDom(): void {
    const parent = uiRootFor(this.game).el as unknown as HTMLElement;
    this.uiParent = parent;
    const caption = document.createElement('div');
    caption.setAttribute('role', 'status');
    caption.textContent = WORMHOLE_CAPTION;
    Object.assign(caption.style, {
      position: 'absolute',
      ...STORY_PLACE,
      textAlign: 'center',
      color: '#ffe0ee',
      // A soft dark edge around the letters; the picture behind is dimmed as well.
      textShadow: '0 0 0.15em #070620, 0 0 0.4em #070620, 0 0 0.8em #070620',
      fontFamily: displayFontStack(),
      pointerEvents: 'none',
    });
    const skip = document.createElement('button');
    skip.type = 'button';
    skip.textContent = 'Skip';
    skip.setAttribute('aria-label', 'Skip the wormhole');
    Object.assign(skip.style, {
      position: 'absolute',
      // Top-left: the shell's Menu button owns the top-right corner (T-0197).
      left: 'calc(16px * var(--ui-scale,1))',
      top: 'calc(16px * var(--ui-scale,1))',
      minWidth: HIT_CSS,
      minHeight: HIT_CSS,
      fontSize: uiFont(1.25),
      pointerEvents: 'auto',
    });
    skip.addEventListener('click', this.onSkip);
    skip.addEventListener('keydown', this.onSkipKey);
    skip.addEventListener('keypress', this.onSkipActivate);
    skip.addEventListener('keyup', this.onSkipActivate);
    this.skipArmed = false;
    parent.append(caption, skip);
    // Keyboard users land on Skip at once instead of tabbing while the animation runs, unless a
    // dialog is already open (a pause pressed while the scene loaded): its focus stays put.
    this.events.off(Phaser.Scenes.Events.RESUME, this.onResume);
    this.focusOwed = otherModalOpen(document);
    if (this.focusOwed) this.events.on(Phaser.Scenes.Events.RESUME, this.onResume);
    else skip.focus();
    this.caption = caption;
    this.skipButton = skip;
  }

  private teardown(): void {
    this.registry?.events?.off(
      `changedata-${REDUCED_MOTION_REGISTRY_KEY}`,
      this.onReducedMotionChanged,
      this,
    );
    const refs = this.refs;
    this.refs = undefined;
    this.finished = true;
    refs?.events.emit(SOUND_CUE_STOP_EVENT);
    this.events.off(Phaser.Scenes.Events.RESUME, this.onResume);
    this.caption?.remove();
    this.placeCaption(null);
    this.captionProbe?.remove();
    this.captionProbe = undefined;
    this.centredProbe?.remove();
    this.centredProbe = undefined;
    this.fitted = '';
    this.skipButton?.removeEventListener('click', this.onSkip);
    this.skipButton?.removeEventListener('keydown', this.onSkipKey);
    this.skipButton?.removeEventListener('keypress', this.onSkipActivate);
    this.skipButton?.removeEventListener('keyup', this.onSkipActivate);
    // Release focus before the node goes, so it does not drop to a removed element.
    if (this.skipButton && document.activeElement === this.skipButton) this.skipButton.blur();
    this.skipButton?.remove();
    this.caption = undefined;
    this.skipButton = undefined;
    // The images and their textures go with stillArt's own shutdown listener.
    for (const band of this.art?.bands ?? []) band.destroy();
    this.art = undefined;
    this.uiParent = undefined;
    refs?.cam?.off(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, this.complete, this);
    refs?.cam?.resetFX?.();
    refs?.tweens?.killAll();
    refs?.time?.removeAllEvents();
  }
}

/** Guard: the heart and tunnel colours are never a large saturated red. */
export const WORMHOLE_COLOURS_SAFE = [
  HEART_COLOUR,
  ...RING_COLOURS,
  ...Object.values(ART_COLOURS),
  ...STAR_TINTS,
].every((c) => !isSaturatedRed(c));
