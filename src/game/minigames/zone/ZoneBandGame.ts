import { uiFont, UI_SCALE_MIN } from '../../../core/uiScale';
import Phaser from 'phaser';
import { ZONE_LINES, zoneStrengthLine } from '../../../story/miniGameLines';
import { MiniGameScene, MISSION_CLEAR } from '../MiniGameScene';
import { winSparkle } from '../winSparkle';
import { introLine } from '../introLine';
import { stillArt, type StillArt, type StillBox, type StillPaint } from '../stillArt';
import { CAST_GLYPHS, drawCastGlyph } from '../castGlyph';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../../core/design';
import {
  inBand,
  newZone,
  shoot,
  startHold,
  stepHold,
  stepPush,
  zoneConfig,
  zoneEdgeCue,
  zoneHint,
  type ZoneMode,
  type ZoneState,
} from '../../../core/zone';

export const ZONE_SCENE_KEY = 'minigame-zone';

const W = DESIGN_WIDTH;
const H = DESIGN_HEIGHT;
const X0 = 160;
const X1 = 1120;
const Y = 380;
const MIN_STRENGTH = 1;
const MAX_STRENGTH = 15;
const DEFAULT_STRENGTH = 5;
const ZONE_ANNOUNCE_GAP_MS = 1500;
const STEAM_CYCLE_MS = 1600;
/** How far the picture reaches above and below its middle (design units): the band's edge lines. */
const PICTURE_HALF = 90;
/** In the fitted layout the picture may be drawn flatter, but no smaller than this. */
const MIN_PICTURE_SCALE = 0.6;
/** And flatter still where it must be, to leave one line of the how-to (480x270, largest text). */
const SQUEEZED_PICTURE_SCALE = 0.33;
/** Space (CSS px) kept between the lines, the picture and the buttons in the fitted layout. */
const LAYOUT_GAP = 4;
/** Below this frame height (CSS px) text stops shrinking with the picture, so it crowds it. */
const SHORT_FRAME = DESIGN_HEIGHT * UI_SCALE_MIN;
/** Below this frame height the largest text leaves no two lines of the how-to: it is capped. */
const CAPPED_FRAME = 450;
/** The largest the capped text is (CSS px) in a frame this tall: see capText. */
const capPx = (height: number): number => Math.max(16, height / 9 - 20);
/** A paragraph's own 1em at normal text size, smaller as text grows. */
const LINE_MARGIN = 'clamp(4px, calc((32px - 0.75rem) * var(--ui-scale,1)), 1em) 0';
/** How far in from its own side, and how far down, a corner button reaches (CSS px). */
type Reach = { in: number; down: number };
/** Draft for the owner. */
const ROUND_NOTE_MS = 2500;
export const ROUND_TWO_TEXT = ZONE_LINES.roundTwo;

type Gfx = Phaser.GameObjects.Graphics;

/** The star's middle: left of the band, its glow still inside the canvas. */
const STAR_X = X0 - 80;
const BAND_HALF = 80;
/** Earth (ch07) is drawn larger than the plain planet: its middle is what the rules judge. */
const EARTH_R = 32;
const PLANET_R = 28;
const TACHYON_R = 18;
/** His dark outline, so that he stands clear of the band's pale side. */
const TACHYON_RIM = 2.5;
const TACHYON_GAP = 5;
/** How far below the planet's path his middle is: the judged point of each side stays in sight. */
const TACHYON_DROP = 30;
/** How far the star and its flames reach from its middle. */
const STAR_REACH = 66;
const INK = 0x10163a;
/** The band is a piece of a ring round the star: how tightly its two sides curve. */
const BAND_CURVE_R = 200;
/** The young Earth's bare rock (no plants yet), and a lighter patch of it. */
const LAND = 0x736760;
const LAND_LIGHT = 0x93867c;
const MOON = 0xaaaaaa;
const TEAL = 0x2a9d8f;
/** The band's near side, from its edge inwards, and its far side likewise. */
const WARM = [0xff9d47, 0xf4d06f] as const;
const ICY = [0xe2f5ff, 0x58a9e0] as const;

/**
 * How far the band's sides lie back towards the star, `y` above or below the planet's path.
 * Nothing on the path itself, so there each side is exactly on the edge the rules judge.
 */
export function bandBend(y: number): number {
  return BAND_CURVE_R - Math.sqrt(BAND_CURVE_R * BAND_CURVE_R - y * y);
}

/** The colour `t` of the way from one to the other. */
function mix(from: number, to: number, t: number): number {
  const part = (shift: number): number => {
    const a = (from >> shift) & 0xff;
    return Math.round(a + (((to >> shift) & 0xff) - a) * t) << shift;
  };
  return part(16) | part(8) | part(0);
}

// Still art. Each function paints one picture round (0, 0) in design units, no taller than
// PICTURE_HALF either way. It is baked once (stillArt): the scene then only moves, scales and
// turns it. Each box is tight round its paint: every see-through pixel in it costs time too.
const around = (r: number): StillBox => ({ x: -r, y: -r, width: 2 * r, height: 2 * r });
const TRACK_BOX: StillBox = { x: -(X1 - X0) / 2, y: -2, width: X1 - X0 + 4, height: 4 };
/** Earth's box also holds the Moon, up and to the right. */
const EARTH_BOX: StillBox = { x: -35, y: -40, width: 93, height: 76 };
/** Whole numbers, so that the band's rows land on whole pixels and leave no seams. */
const bandBox = (width: number): StillBox => {
  // Rounded first: a width worked out again from the edges can be a hair off.
  const half = Math.ceil(Math.round(width) / 2);
  const bulge = Math.ceil(bandBend(BAND_HALF)) + 1;
  return { x: -half - bulge, y: -BAND_HALF, width: 2 * half + bulge, height: 2 * BAND_HALF };
};

/** A faint dashed line: the planet's way from the star out into the cold. */
export function paintTrack(g: Gfx): void {
  g.fillStyle(0xffffff, 0.22);
  for (let x = -(X1 - X0) / 2; x < (X1 - X0) / 2; x += 28) g.fillRect(x, -1.5, 12, 3);
}

/**
 * The liquid-water band, a piece of a ring round the star: warm on the near side, icy on the far
 * side, soft at the top and bottom. Its two sides cross the planet's path exactly on the rules'
 * edges. Ripples and drops say "water" without words.
 */
export function paintBand(g: Gfx, width: number): void {
  const half = width / 2;
  const span = Math.round(width);
  const reach = span * 0.46;
  for (let y = -BAND_HALF; y < BAND_HALF; y += 2) {
    const t = Math.min(1, (BAND_HALF - Math.abs(y + 1)) / 36);
    // Eased, so the fade has no visible start.
    const soft = t * (2 - t);
    const left = Math.round(-half - bandBend(y + 1));
    g.fillStyle(TEAL, 0.04 + 0.58 * soft).fillRect(left, y, span, 2);
    for (let x = 0; x < reach; x += 4) {
      const u = (x + 2) / reach;
      const alpha = Math.max(0, 1 - u) * (0.06 + 0.88 * soft);
      g.fillStyle(mix(WARM[0], WARM[1], u), alpha).fillRect(left + x, y, 4, 2);
      g.fillStyle(mix(ICY[0], ICY[1], u), alpha).fillRect(left + span - x - 4, y, 4, 2);
    }
  }
  const at = (part: number, y: number): number => -half + width * part - bandBend(y);
  for (const [row, alpha] of [
    [42, 0.75],
    [59, 0.45],
  ] as const) {
    const wave: { x: number; y: number }[] = [];
    for (let x = 16; x <= width - 16; x += 6) {
      const y = row + 3.5 * Math.sin(x / 11);
      wave.push({ x: -half + x - bandBend(y), y });
    }
    g.lineStyle(3.5, 0xd4fff6, alpha).strokePoints(wave as Phaser.Math.Vector2[], false, false);
  }
  for (const [part, y, r] of [
    [0.22, -46, 6],
    [0.63, -57, 4.5],
    [0.79, -38, 5],
  ] as const) {
    const x = at(part, y);
    g.fillStyle(0xd4fff6, 0.92).fillCircle(x, y, r);
    g.fillTriangle(x - r * 0.9, y - r * 0.45, x, y - r * 2.3, x + r * 0.9, y - r * 0.45);
    g.fillStyle(0xffffff, 0.9).fillCircle(x - r * 0.3, y - r * 0.1, r * 0.28);
  }
  // Glints of sunshine on the near side and of frost on the far side, apart by shape.
  g.fillStyle(0xfff0b8, 0.8);
  for (const [part, y, r] of [
    [0.1, -18, 3.5],
    [0.16, 16, 2.5],
  ] as const)
    g.fillCircle(at(part, y), y, r);
  g.fillStyle(0xffffff, 0.9);
  for (const [part, y, r] of [
    [0.89, -14, 7],
    [0.83, 19, 5],
  ] as const) {
    const x = at(part, y);
    const star: { x: number; y: number }[] = [];
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      const long = i % 2 === 0 ? r : r * 0.28;
      star.push({ x: x + Math.cos(a) * long, y: y + Math.sin(a) * long });
    }
    g.fillPoints(star as Phaser.Math.Vector2[], true);
  }
}

/** The star's glow: rings of faint light, one inside the next. */
export function paintStarHalo(g: Gfx): void {
  for (let r = 76; r > 52; r -= 3) g.fillStyle(0xffb347, 0.045).fillCircle(0, 0, r);
}

/** Round, soft flames round the star's edge (no spikes): long and short by turns. */
export function paintStarCorona(g: Gfx): void {
  const ring = (at: number, r: number, turn: number): void => {
    for (let i = 0; i < 12; i += 1) {
      const a = ((i + turn) / 12) * Math.PI * 2;
      g.fillCircle(Math.cos(a) * at, Math.sin(a) * at, r);
    }
  };
  // Solid, and the star's own orange: where they overlap nothing shows.
  g.fillStyle(0xff9a3c, 1);
  ring(46, 12, 0);
  ring(52, 7, 0.5);
  g.fillStyle(0xffc046, 0.45);
  ring(63, 3.5, 0);
}

/** The star itself: a warm ball, brightest up and to the left. */
export function paintStar(g: Gfx): void {
  for (const [r, at, colour] of [
    [52, 0, 0xff9a3c],
    [47, -2, 0xffab42],
    [39, -5, 0xffbe4a],
    [29, -9, 0xffd45a],
    [17, -13, 0xffe685],
    [7, -17, 0xfff6cc],
  ] as const)
    g.fillStyle(colour, 1).fillCircle(at, at, r);
  g.fillStyle(0xff9a3c, 0.55);
  for (const [x, y, r] of [
    [22, 8, 7],
    [6, 28, 5],
    [32, -14, 4],
    [-20, 24, 4],
  ] as const)
    g.fillCircle(x, y, r);
  g.fillStyle(0xffe685, 0.6).fillCircle(14, -6, 4).fillCircle(-6, 12, 3);
}

/** A soft round planet lit from the star's side; Earth has land, clouds and its Moon. */
export function paintPlanet(g: Gfx, earth: boolean): void {
  const R = earth ? EARTH_R : PLANET_R;
  // The features were laid out on a radius of 24.
  const k = R / 24;
  const dot = (x: number, y: number, r: number): void => {
    g.fillCircle(x * k, y * k, r * k);
  };
  g.fillStyle(0x3f8fd0, 1).fillCircle(0, 0, R);
  g.fillStyle(0x66ccff, 1).fillCircle(-3 * k, -k, R - 3 * k);
  g.fillStyle(0x9fe0ff, 0.7);
  dot(-9, -8, 10);
  if (earth) {
    g.fillStyle(LAND, 1);
    for (const [x, y, r] of [
      [-9, -5, 8],
      [-3, -10, 5],
      [-13, 1, 4],
      [8, 4, 7],
      [4, 10, 5],
      [12, -3, 4],
      [-6, 15, 4],
    ] as const)
      dot(x, y, r);
    g.fillStyle(LAND_LIGHT, 1);
    dot(-10, -7, 4);
    dot(7, 3, 3);
  }
  // Clouds: little rows of puffs.
  g.fillStyle(0xffffff, earth ? 0.85 : 0.75);
  for (const [x, y, r] of [
    [-13, 9, 3],
    [-8, 8, 4],
    [-3, 10, 3],
    [3, -14, 3],
    [8, -13, 3.5],
    [13, -11, 2.5],
  ] as const)
    dot(x, y, r);
  // The side away from the star is in shadow.
  const shade: { x: number; y: number }[] = [];
  for (let d = -90; d <= 90; d += 10) {
    const a = (d * Math.PI) / 180;
    shade.push({ x: Math.cos(a) * R, y: Math.sin(a) * R });
  }
  for (let d = 80; d >= -80; d -= 10) {
    const a = (d * Math.PI) / 180;
    shade.push({ x: Math.cos(a) * R * 0.4, y: Math.sin(a) * R });
  }
  g.fillStyle(0x0b1540, 0.32).fillPoints(shade as Phaser.Math.Vector2[], true);
  g.fillStyle(0xffffff, 0.9);
  dot(-12, -11, 3);
  // A pale rim of air keeps the edge clear against the band and the sky.
  g.lineStyle(2, 0xd6f2ff, 1).strokeCircle(0, 0, R);
  if (!earth) return;
  g.fillStyle(MOON, 1);
  dot(35, -22, 7);
  g.fillStyle(0x80808c, 1);
  dot(37, -24, 2);
  dot(33, -19, 1.5);
  dot(39, -20, 1.2);
}

/** Tachyon, who does the pushing in ch07, with a dark outline. */
export function paintTachyon(g: Gfx): void {
  g.fillStyle(INK, 1).fillCircle(0, 0, TACHYON_R + TACHYON_RIM);
  drawCastGlyph(g, 0, 0, TACHYON_R, CAST_GLYPHS.tachyon);
}

type Art = Record<'track' | 'band' | 'glow' | 'star' | 'planet', StillArt> & {
  /** Only in push mode. */
  tachyon?: StillArt;
};

/** Chooses the mode from the spec id: ch07 pushes, everything else holds. */
export function zoneModeFor(specId: string): ZoneMode {
  return specId.startsWith('ch07') ? 'push' : 'hold';
}

/**
 * ZoneBand kit: hold a planet in the liquid-water band (steer with left/right keys or
 * the on-screen buttons), or slingshot it into the band (drag back and release).
 * A miss goes through missed(): the shared panel (hint, Retry, Skip from the 2nd miss). No game over.
 */
export class ZoneBandGame extends MiniGameScene {
  private mode: ZoneMode = 'hold';
  private zone!: ZoneState;
  /** What changes every frame: the edge marks and the cues round the planet. */
  private gfx!: Gfx;
  /** The still pictures, baked once. None in high contrast, which is drawn plainly on `gfx`. */
  private art: Art | null = null;
  /** Width the band was last painted at. */
  private bandPainted = 0;
  private steer = 0;
  /** The way of the last shot: 1 out into the cold, -1 towards the star. */
  private pushWay = 1;
  /** True when a pointer on a steer button started the steering: only then does lifting stop it. */
  private pointerSteer = false;
  private steerPointer: number | undefined;
  private dragStart: number | null = null;
  private dom!: HTMLElement;
  /** The intro and how-to: the only part that scrolls when large text leaves too little room. */
  private about!: HTMLElement;
  private how!: HTMLElement;
  /** Line height (CSS px) while that box is one line tall; else 0, and the browser scrolls it. */
  private lineStep = 0;
  /** The status region: the hint line and "In the zone". */
  private live!: HTMLElement;
  private bar!: HTMLElement;
  /** The concept line, when the spec has one. */
  private intro: HTMLElement | null = null;
  /** Where the picture is drawn: middle (design units) and size. Moved only in the fitted layout. */
  private pictureY = Y;
  private pictureScale = 1;
  /** Tallest status region seen at this frame and font size, so the picture does not bob. */
  private statusRoom = 0;
  private statusRoomFor = '';
  /** The Hint button's reach as last seen shown: the room stays while it is hidden. */
  private hintReach: Reach | undefined;
  private firstControl: HTMLElement | null = null;
  private msg!: HTMLElement;
  /** Non-colour cue: DOM text while the planet is inside the band. */
  private zoneEl!: HTMLElement;
  private reduced = false;
  /** html[data-high-contrast="true"], read at build and kept up to date while running. */
  private highContrast = false;
  private clock = 0;
  private wasInside = false;
  /** Scene-clock time of the last "In the zone" announcement (null: none yet). */
  private announcedAt: number | null = null;
  private failed = false;
  /** Scene-clock time until which the "next hold" note stays on screen. */
  private noteUntil = 0;
  /** Shape cue last drawn for the planet's side of the band (steam puffs or ice marks). */
  private edgeCue: 'steam' | 'ice' | null = null;
  /** Keyboard shot strength in tenths (1..15); the pull is strength / 10. */
  private strength = DEFAULT_STRENGTH;
  private strengthEl: HTMLElement | null = null;
  /** Visually hidden line in the status region: the strength, only after the player changes it. */
  private heardEl: HTMLElement | null = null;

  constructor() {
    super(ZONE_SCENE_KEY);
  }

  protected build(): void {
    this.mode = zoneModeFor(this.miniInit.spec.id);
    this.zone = newZone(zoneConfig(this.mode, this.miniInit.difficulty));
    this.failed = false;
    this.noteUntil = 0;
    this.steer = 0;
    this.pushWay = 1;
    this.dragStart = null;
    this.strength = DEFAULT_STRENGTH;
    this.strengthEl = null;
    this.heardEl = null;
    this.pictureY = Y;
    this.pictureScale = 1;
    this.statusRoom = 0;
    this.statusRoomFor = '';
    this.hintReach = undefined;
    this.reduced = this.miniInit.reducedMotion;
    this.clock = 0;
    this.wasInside = false;
    this.announcedAt = null;
    this.highContrast =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
    // Below the win sparkle (depth 0 and up), planet on top.
    this.gfx = this.add.graphics().setDepth(-2);
    this.art = this.highContrast ? null : this.paintArt();

    this.dom = this.trackDom(document.createElement('div'));
    this.dom.style.cssText = `position:absolute;inset:0;pointer-events:none;color:#fff;font:${uiFont(1.25)} sans-serif;text-align:center;padding:16px;`;
    // All the text starts below the mission line; the intro, when there is one, leads.
    this.dom.style.cssText += `padding-top:${MISSION_CLEAR};`;
    // At large text the lines must still end above the bottom buttons: the intro gets wider.
    this.about = document.createElement('div');
    const intro = introLine(this.miniInit.spec, this.about);
    this.intro = intro;
    if (intro) intro.style.maxWidth = 'max(720px, 30em)';
    const how = document.createElement('p');
    this.how = how;
    how.textContent = this.miniInit.spec.howToPlay;
    this.msg = document.createElement('p');
    this.zoneEl = document.createElement('p');
    // And the gaps close up: a paragraph's own 1em at normal text size, smaller as text grows.
    for (const p of [how, this.msg, this.zoneEl]) p.style.margin = LINE_MARGIN;
    // One polite status region wraps both lines; the "In the zone" debounce is unchanged.
    const live = document.createElement('div');
    live.setAttribute('role', 'status');
    live.setAttribute('aria-live', 'polite');
    // role=status is atomic by default: a strength change would re-read the hint too.
    live.setAttribute('aria-atomic', 'false');
    live.append(this.msg, this.zoneEl);
    this.live = live;
    this.about.append(how);
    this.about.addEventListener('wheel', (e: WheelEvent) => this.onWheel(e));
    this.dom.append(this.about, live);
    const bar = document.createElement('div');
    this.bar = bar;
    bar.style.cssText =
      'position:absolute;bottom:24px;left:0;right:0;display:flex;gap:12px;justify-content:center;pointer-events:auto;';
    const mk = (label: string, keys: string, onClick: () => void): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-keyshortcuts', keys);
      b.textContent = label;
      b.style.cssText = 'font:inherit;padding:10px 20px;min-height:44px;min-width:44px;';
      // A key held over from the hint's Close button must not repeat into shots.
      b.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
      });
      b.addEventListener('click', onClick);
      return b;
    };
    let shootBtn: HTMLButtonElement | null = null;
    if (this.mode === 'hold') {
      const hold = (v: number) => (b: HTMLButtonElement) => {
        b.style.touchAction = 'none';
        b.addEventListener('pointerdown', (e?: PointerEvent) => {
          // A right or ctrl press opens a menu, which can swallow the release: it never steers.
          if (e?.ctrlKey || (e?.button ?? 0) > 0) return;
          this.steerPointer = e?.pointerId;
          this.startSteer(v, true);
        });
        const lift = (): void => {
          if (this.pointerSteer) this.letGo();
        };
        b.addEventListener('pointercancel', lift);
        b.addEventListener('pointerup', lift);
        b.addEventListener('pointerleave', lift);
        // Keyboard: hold Enter or Space on the focused button to steer.
        b.addEventListener('keydown', (e: KeyboardEvent) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          // Only a fresh press starts steering; it lasts until the key is let go.
          if (!e.repeat) this.startSteer(v, false);
        });
        b.addEventListener('keyup', (e: KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') this.letGo();
        });
        // A mouse press moves focus to its button, blurring the other: only key steering ends here.
        b.addEventListener('blur', () => {
          if (!this.pointerSteer) this.steer = 0;
        });
        return b;
      };
      bar.append(
        hold(-1)(mk(ZONE_LINES.towardStar, 'ArrowLeft Enter Space', () => this.startAttempt())),
        hold(1)(mk(ZONE_LINES.awayFromStar, 'ArrowRight Enter Space', () => this.startAttempt())),
      );
      // A button gone from the page gets no pointerup: the window still does.
      const released = (e: PointerEvent): void => {
        if (this.pointerSteer && e.pointerId === this.steerPointer) this.letGo();
      };
      window.addEventListener('pointerup', released);
      window.addEventListener('pointercancel', released);
      this.onTeardown(() => {
        window.removeEventListener('pointerup', released);
        window.removeEventListener('pointercancel', released);
      });
    } else {
      this.strengthEl = document.createElement('span');
      // The readout is not a live region: the buttons reference it, so its value is exposed on
      // focus. A change is announced by a hidden line inside the game's one status region.
      this.strengthEl.setAttribute('id', 'zone-strength');
      this.strengthEl.style.cssText = 'align-self:center;';
      this.showStrength();
      this.heardEl = document.createElement('p');
      this.heardEl.style.cssText =
        'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);';
      live.append(this.heardEl);
      shootBtn = mk(ZONE_LINES.shoot, 'Enter Space', () => this.fire(this.strength / 10));
      const weaker = mk(ZONE_LINES.weaker, 'ArrowLeft ArrowDown', () =>
        this.setStrength(this.strength - 1),
      );
      const stronger = mk(ZONE_LINES.stronger, 'ArrowRight ArrowUp', () =>
        this.setStrength(this.strength + 1),
      );
      shootBtn.setAttribute('aria-describedby', 'zone-strength');
      weaker.setAttribute('aria-describedby', 'zone-strength');
      stronger.setAttribute('aria-describedby', 'zone-strength');
      bar.append(weaker, this.strengthEl, stronger, shootBtn);
    }
    this.dom.append(bar);
    this.mountOverlay(this.dom);
    // Push mode focuses Shoot, so Space shoots; hold mode focuses its first steer button.
    this.firstControl =
      this.mode === 'push' ? shootBtn : (bar.firstElementChild as HTMLElement | null);
    this.firstControl?.focus();

    const kb = this.input.keyboard;
    if (kb) {
      const down = (e: KeyboardEvent): void => this.onKeyDown(e);
      const up = (e: KeyboardEvent): void => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') this.letGo();
      };
      window.addEventListener('keydown', down);
      window.addEventListener('keyup', up);
      this.onTeardown(() => {
        window.removeEventListener('keydown', down);
        window.removeEventListener('keyup', up);
      });
    }
    if (this.mode === 'push') {
      const onDown = (p: Phaser.Input.Pointer): void => {
        // No drag starts under the hint, so letting go after it closes shoots nothing.
        if (this.hintOpen) return;
        this.dragStart = p.worldX;
      };
      const onUp = (p: Phaser.Input.Pointer): void => {
        if (this.dragStart === null) return;
        this.fire((p.worldX - this.dragStart) / (X1 - X0));
        this.dragStart = null;
      };
      this.input.on('pointerdown', onDown);
      this.input.on('pointerup', onUp);
      this.input.on('pointerupoutside', onUp);
      this.onTeardown(() =>
        this.input.off('pointerdown', onDown).off('pointerup', onUp).off('pointerupoutside', onUp),
      );
    }
    this.showZone();
    this.say(zoneHint(this.zone));
    this.watchLayout();
  }

  /** Refits on text size, zoom, window and status changes; all of it stops on shutdown. */
  private watchLayout(): void {
    let frame = 0;
    const later = (): void => {
      // A frame later: resizing what is observed inside the callback raises a window error.
      if (typeof requestAnimationFrame !== 'function') return this.fit();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => this.fit());
    };
    // After the stage frame's own listener, so the frame is already on the new canvas box.
    const scale = this.game.scale;
    scale.on('resize', later);
    let watch: ResizeObserver | undefined;
    if (typeof ResizeObserver === 'function') {
      watch = new ResizeObserver(later);
      for (const node of [this.dom, this.about, this.live, this.bar]) watch.observe(node);
    }
    this.onTeardown(() => {
      scale.off('resize', later);
      watch?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    });
    this.fit();
  }

  /**
   * At a larger text size, or in a short window, the lines cover the planet and the band. So the
   * text starts right under the mission line and the picture is drawn in the room between the
   * status line and the buttons. Normal text in a taller window is left alone.
   */
  private fit(): void {
    const scrolled = this.about.scrollTop;
    // Every measure starts from the normal layout.
    this.layoutNormal();
    const size = document.documentElement?.getAttribute?.('data-text-size');
    const height = this.dom.getBoundingClientRect?.().height ?? 0;
    if ((size && size !== 'normal') || (height > 0 && height < SHORT_FRAME))
      this.layoutFitted(scrolled);
    this.draw();
  }

  private layoutNormal(): void {
    this.dom.style.paddingTop = MISSION_CLEAR;
    this.dom.style.fontSize = uiFont(1.25);
    if (this.intro) this.intro.style.fontSize = uiFont(1);
    this.about.style.cssText = '';
    if (this.about.tabIndex === 0) this.about.tabIndex = -1;
    this.live.style.cssText = '';
    for (const p of [this.msg, this.zoneEl]) {
      p.style.display = '';
      p.style.margin = LINE_MARGIN;
    }
    this.lineStep = 0;
    this.how.style.margin = LINE_MARGIN;
    this.how.style.lineHeight = '';
    if (this.intro) {
      this.intro.style.margin = '0 auto 6px';
      this.intro.style.lineHeight = '';
    }
    this.setBarTight(false);
    this.bar.style.paddingRight = '';
    this.pictureY = Y;
    this.pictureScale = 1;
  }

  /** A short window needs the bar low and slim. Its buttons stay at least 44px. */
  private setBarTight(tight: boolean): void {
    this.bar.style.bottom = tight ? '4px' : '24px';
    this.bar.style.gap = tight ? '6px' : '12px';
    for (const b of this.bar.querySelectorAll<HTMLElement>('button')) {
      b.style.padding = tight ? '4px 6px' : '10px 20px';
      // A squeezed button lets its word spill out: the strength readout wraps instead.
      b.style.flexShrink = tight ? '0' : '';
    }
  }

  /** Keeps the buttons out from under the fixed Privacy link in the bottom-right corner. */
  private clearPrivacyLink(): void {
    this.bar.style.paddingRight = '';
    const link = document.getElementById?.('privacy-link')?.getBoundingClientRect();
    if (!link) return;
    const under = [...this.bar.querySelectorAll('button')].some((button) => {
      const b = button.getBoundingClientRect();
      return (
        b.left + b.width > link.left &&
        b.left < link.left + link.width &&
        b.top + b.height > link.top &&
        b.top < link.top + link.height
      );
    });
    if (!under) return;
    const bar = this.bar.getBoundingClientRect();
    this.bar.style.paddingRight = `${Math.ceil(bar.left + bar.width - link.left)}px`;
  }

  /**
   * A very short window has no room for the largest text: this game's lines and buttons stop
   * at 20px in a 360px frame, rising to 30px at 450px. Normal text is already smaller.
   */
  private capText(height: number): void {
    const px = capPx(height);
    this.dom.style.fontSize = `min(${uiFont(1.25)}, ${px}px)`;
    // The concept line stays a step smaller than the how-to, as at full size.
    if (this.intro) this.intro.style.fontSize = `min(${uiFont(1)}, ${px * 0.8}px)`;
  }

  private layoutFitted(scrolled: number): void {
    const { dom, about, live, bar } = this;
    const mission = dom.parentElement?.querySelectorAll<HTMLElement>('[data-mission]')[0];
    const box = dom.getBoundingClientRect?.();
    if (!mission || !box || box.height <= 0) return;
    const style = typeof getComputedStyle === 'function' ? getComputedStyle(mission) : undefined;
    const line = mission.getBoundingClientRect();
    const top = line.top + line.height - box.top + LAYOUT_GAP;
    dom.style.paddingTop = `${top}px`;
    if (box.height < CAPPED_FRAME) this.capText(box.height);

    // The two status lines run on as one, and keep the tallest height they have needed.
    live.style.cssText = `margin:${LAYOUT_GAP}px 0;`;
    this.msg.style.display = this.zoneEl.style.display = 'inline';
    this.zoneEl.style.marginLeft = '0.5em';
    const seenFor = `${box.width}x${box.height} ${style?.fontSize}`;
    if (seenFor !== this.statusRoomFor) {
      this.statusRoom = 0;
      this.hintReach = undefined;
    }
    this.statusRoomFor = seenFor;
    this.statusRoom = Math.max(this.statusRoom, live.getBoundingClientRect().height);
    live.style.cssText = `margin:${LAYOUT_GAP}px 0;min-height:${this.statusRoom}px;`;

    // The intro and how-to stay clear of Hint or Keep going and Menu, in whichever corner each is.
    const reachOf = (button: Element | null | undefined): Reach | undefined => {
      const r = button?.getBoundingClientRect();
      if (!r || !(r.width > 0)) return undefined;
      const onLeft = r.left + r.width / 2 < box.left + box.width / 2;
      return {
        in: onLeft ? r.left + r.width - box.left : box.left + box.width - r.left,
        down: r.top + r.height - box.top,
      };
    };
    const hint = dom.parentElement?.querySelectorAll<HTMLElement>('[data-hint-button]')[0];
    this.hintReach = reachOf(hint) ?? this.hintReach;
    // After a win Keep going stands where Hint was, and can reach further.
    const keep = reachOf(dom.parentElement?.querySelectorAll<HTMLElement>('[data-keep-going]')[0]);
    // The pause menu's Menu button belongs to the shell, outside this overlay.
    const menu = reachOf(document.querySelector?.('[aria-haspopup="dialog"]'));
    // Only a button that reaches down beside the text needs room; the same is kept on both sides.
    const side = Math.max(
      0,
      ...[this.hintReach, keep, menu].map((r) => (r && r.down > top ? r.in + LAYOUT_GAP - 16 : 0)),
    );

    // Design units to CSS px.
    const k = box.height / H;
    const least = 2 * PICTURE_HALF * MIN_PICTURE_SCALE * k;
    const barTop = (): number => bar.getBoundingClientRect().top - box.top;
    const rest = this.statusRoom + least + 4 * LAYOUT_GAP;
    const scrollCss = (): string =>
      `max-height:${Math.max(0, barTop() - top - rest)}px;overflow:auto;margin:0 ${side}px;`;
    const overflows = (): boolean => about.scrollHeight > about.clientHeight;
    this.clearPrivacyLink();
    about.style.cssText = scrollCss();
    let gap = LAYOUT_GAP;
    let smallest = MIN_PICTURE_SCALE;
    if (overflows()) {
      // Still too much: slim the bar, then let the intro and how-to scroll in what is left.
      this.setBarTight(true);
      this.clearPrivacyLink();
      about.style.cssText = scrollCss();
      if (overflows()) {
        // Less than a line left: with no gaps and a flatter picture there may be room for one.
        const oneLine = Math.ceil(1.25 * capPx(box.height));
        const under = top - LAYOUT_GAP;
        if (
          box.height < CAPPED_FRAME &&
          barTop() - top - rest < oneLine &&
          barTop() - under - oneLine - this.statusRoom >=
            2 * PICTURE_HALF * SQUEEZED_PICTURE_SCALE * k
        ) {
          this.showOneLine(oneLine, under, side);
          gap = 0;
          smallest = SQUEEZED_PICTURE_SCALE;
        }
        about.style.cssText += 'pointer-events:auto;';
        about.tabIndex = 0;
        // In the one-line box, back to the start of the line it was on: never two half lines.
        about.scrollTop = this.lineStep
          ? Math.floor((scrolled + 1) / this.lineStep) * this.lineStep
          : scrolled;
      }
    }

    const liveBox = live.getBoundingClientRect();
    const slotTop = (liveBox.top + liveBox.height - box.top + gap) / k;
    const slotBottom = (barTop() - gap) / k;
    const fits = (slotBottom - slotTop) / (2 * PICTURE_HALF);
    this.pictureScale = Math.min(1, Math.max(smallest, fits));
    const half = PICTURE_HALF * this.pictureScale;
    this.pictureY =
      fits < smallest
        ? (slotTop + slotBottom) / 2
        : Math.min(slotBottom - half, Math.max(slotTop + half, Y));
  }

  /**
   * The intro and how-to from `top` down as one line: every line in the box is as tall as the box,
   * with no gaps, so each step of a key or the wheel shows the next one whole.
   */
  private showOneLine(line: number, top: number, side: number): void {
    this.lineStep = line;
    this.dom.style.paddingTop = `${top}px`;
    this.live.style.cssText = `margin:0;min-height:${this.statusRoom}px;`;
    for (const p of this.intro ? [this.intro, this.how] : [this.how]) {
      p.style.margin = '0 auto';
      p.style.lineHeight = `${line}px`;
    }
    this.about.style.cssText = `max-height:${line}px;overflow:auto;margin:0 ${side}px;`;
    // Slim, so that beside one line it does not look like a white block.
    this.about.style.cssText +=
      'scrollbar-width:thin;scrollbar-color:rgba(255,255,255,0.7) transparent;';
    // The page's focus ring reaches 5px out, across the status line: this one hugs the box.
    this.about.style.cssText += 'outline-offset:-1px !important;';
  }

  /** A wheel notch is several of those lines tall: it moves one. Ctrl and wheel is zoom. */
  private onWheel(e: WheelEvent): void {
    if (!this.lineStep || e.ctrlKey || !e.deltaY) return;
    e.preventDefault();
    // Firefox counts a notch in lines, not px.
    const far = e.deltaMode ? this.lineStep : Math.min(Math.abs(e.deltaY), this.lineStep);
    this.about.scrollTop += Math.sign(e.deltaY) * far;
  }

  /** Which way a key scrolls the how-to: 1 down, -1 up, 0 not one of its line keys. */
  private lineKey(e: KeyboardEvent): number {
    // With these held it is the browser's shortcut, such as Cmd and Down.
    if (e.ctrlKey || e.metaKey || e.altKey) return 0;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') return 1;
    if (e.key === 'ArrowUp' || e.key === 'PageUp') return -1;
    return e.key === ' ' ? (e.shiftKey ? -1 : 1) : 0;
  }

  protected override releaseHeldInput(): void {
    this.steer = 0;
    this.dragStart = null;
  }

  /** Window keydown. A focused button keeps its own Enter and Space; arrows always count. */
  private onKeyDown(e: KeyboardEvent): void {
    // Not while paused or asleep, and not for keys aimed at a dialog (the pause menu).
    const sys = this.sys as Phaser.Scenes.Systems | undefined;
    if (sys && !sys.isActive()) return;
    const target = e.target as { closest?: (sel: string) => unknown } | null;
    if (target?.closest?.('[role=dialog]')) return;
    // In the one-line box the browser's own steps would jump over lines.
    const way = this.lineStep && e.target === this.about ? this.lineKey(e) : 0;
    if (way) {
      e.preventDefault();
      // The next line start that way, also from part-way through a line (a touchpad's scroll).
      // The added px is leeway: a scroll position can be a fraction off.
      const at = (this.about.scrollTop + way) / this.lineStep;
      const line = way > 0 ? Math.floor(at) + 1 : Math.ceil(at) - 1;
      this.about.scrollTop = line * this.lineStep;
      return;
    }
    const onButton = (e.target as HTMLElement | null)?.tagName === 'BUTTON';
    const activate = e.key === ' ' || e.key === 'Enter';
    // On the scrolling text these keys scroll it: they never shoot or change the strength.
    const scrolls = activate || e.key === 'ArrowUp' || e.key === 'ArrowDown';
    if (scrolls && e.target === this.about) return;
    if (onButton && activate) return;
    if (this.mode === 'push') {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') this.setStrength(this.strength - 1);
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') this.setStrength(this.strength + 1);
      else if (activate && !e.repeat) this.fire(this.strength / 10);
    } else if (e.key === 'ArrowLeft') this.startSteer(-1, false);
    else if (e.key === 'ArrowRight') this.startSteer(1, false);
  }

  private startSteer(v: number, byPointer: boolean): void {
    // After a win the game rests while "Keep going" waits.
    if (this.isFinished) return;
    this.steer = v;
    this.pointerSteer = byPointer;
  }

  /** The child let go. A press that no frame has seen still starts the attempt. */
  private letGo(): void {
    if (this.steer !== 0) this.startAttempt();
    this.steer = 0;
  }

  /** Starts a waiting attempt. A bare click (voice or switch control) does only this. */
  private startAttempt(): void {
    if (this.isFinished || this.hintOpen) return;
    this.zone = startHold(this.zone);
  }

  private setStrength(n: number): void {
    // A new strength must not be announced over the win message.
    if (this.isFinished) return;
    const next = Math.min(MAX_STRENGTH, Math.max(MIN_STRENGTH, n));
    if (next === this.strength) return;
    this.strength = next;
    this.showStrength();
    if (this.heardEl) this.heardEl.textContent = zoneStrengthLine(next, MAX_STRENGTH);
  }

  private showStrength(): void {
    if (this.strengthEl)
      this.strengthEl.textContent = zoneStrengthLine(this.strength, MAX_STRENGTH);
  }

  protected override playFocus(): HTMLElement | null {
    return this.firstControl;
  }

  protected resetAttempt(): void {
    // Space acts on the focused button: keep focus on the first control, not the Hint button.
    this.playFocus()?.focus();
    // Retry keeps the current hold (round).
    this.zone = newZone(zoneConfig(this.mode, this.miniInit.difficulty), this.zone.round);
    this.failed = false;
    this.pushWay = 1;
    this.noteUntil = 0;
    this.wasInside = false;
    this.announcedAt = null;
    this.clearHeard();
    this.clearZone();
    this.showZone();
    this.say(zoneHint(this.zone));
  }

  /** Drag right (positive) pulls back from the target, shooting toward cold. */
  private fire(pull: number): void {
    if (this.hintOpen || this.isFinished) return;
    this.zone = shoot(this.zone, -pull);
    if (this.zone.velocity !== 0) this.pushWay = Math.sign(this.zone.velocity);
    this.clearHeard();
  }

  private clearHeard(): void {
    if (this.heardEl) this.heardEl.textContent = '';
  }

  /** Live setting change: stop the edge-mark pulse at once (marks stay, drawn steady). */
  protected override onReducedMotionChange(on: boolean): void {
    this.reduced = on;
    if (this.gfx && this.zone) this.draw();
  }

  /** The Menu pauses the scene, so the look is changed and drawn here and now. */
  protected override onHighContrastChange(on: boolean): void {
    this.highContrast = on;
    if (on) for (const art of Object.values(this.art ?? {})) art.destroy();
    this.art = on ? null : this.paintArt();
    this.draw();
  }

  /** Announce only on entry, at least ZONE_ANNOUNCE_GAP_MS apart; clear on exit. */
  private showZone(): void {
    const inside = inBand(this.zone.config, this.zone.position);
    if (!inside) this.clearZone();
    else if (!this.wasInside) {
      const due =
        this.announcedAt === null || this.clock - this.announcedAt >= ZONE_ANNOUNCE_GAP_MS;
      if (due) {
        this.zoneEl.textContent = ZONE_LINES.inTheZone;
        this.announcedAt = this.clock;
      }
    }
    this.wasInside = inside;
  }

  private clearZone(): void {
    if (this.zoneEl.textContent !== '') this.zoneEl.textContent = '';
  }

  private say(text: string): void {
    if (this.msg.textContent !== text) this.msg.textContent = text;
  }

  override update(time: number, delta: number): void {
    if (this.isFinished || this.failed) return;
    if (this.hintOpen) {
      // A note still on screen keeps the time it had left.
      if (this.noteUntil > this.clock) this.noteUntil += delta;
      return;
    }
    const dt = Math.min(delta, 100);
    this.clock = time;
    const prevRound = this.zone.round;
    this.zone =
      this.mode === 'hold' ? stepHold(this.zone, dt, this.steer) : stepPush(this.zone, dt);
    if (this.zone.round !== prevRound) {
      this.draw();
      this.noteUntil = time + ROUND_NOTE_MS;
      this.say(ROUND_TWO_TEXT);
      return;
    }
    this.draw();
    this.showZone();
    if (this.zone.status === 'won') {
      this.clearZone();
      this.clearHeard();
      this.say(ZONE_LINES.won);
      this.win();
      this.restButtons();
      // Keep going is up now: make room for it, then sparkle where the planet ends up.
      this.fit();
      const x = X0 + (X1 - X0) * this.zone.position;
      winSparkle(this, x, this.pictureY, this.miniInit.reducedMotion);
    } else if (this.zone.status === 'failed') {
      this.failed = true;
      this.clearZone();
      this.say(zoneHint(this.zone));
      this.missed();
    } else if (time >= this.noteUntil) {
      this.say(zoneHint(this.zone));
    }
  }

  /**
   * After a win the bar's buttons do nothing, and say and show it. Not `disabled`: they keep focus
   * and their place in the tab order. A restart builds new ones. index.html draws the faded button
   * for aria-disabled, in colours, never the button's opacity, which would fade its focus ring too.
   */
  private restButtons(): void {
    for (const b of this.bar.querySelectorAll<HTMLElement>('button')) {
      b.setAttribute('aria-disabled', 'true');
      // High contrast forces `color` and leaves this alone, so the word still greys there.
      b.style.webkitTextFillColor = 'color-mix(in srgb, currentColor 70%, black)';
    }
  }

  /** Where one curl of steam is in its STEAM_CYCLE_MS, 0 to 1. Still under reduced motion. */
  private steamTurn(i: number): number {
    return this.reduced ? 0 : (this.clock / STEAM_CYCLE_MS + i / 3) % 1;
  }

  /**
   * One steam puff: it lifts 12 px and settles again over STEAM_CYCLE_MS, brightest at the top
   * and never faint, so there is no jump and no flicker. Reduced motion: no lift, steady.
   */
  private steamPuff(i: number): { lift: number; alpha: number } {
    if (this.reduced) return { lift: 0, alpha: 0.8 };
    const up = (1 - Math.cos(this.steamTurn(i) * Math.PI * 2)) / 2;
    return { lift: 12 * up, alpha: 0.7 + 0.25 * up };
  }

  /** Bakes the still pictures; each removes itself on shutdown. */
  private paintArt(): Art {
    const still = (name: string, depth: number, box: StillBox, paint: StillPaint): StillArt => {
      const art = stillArt(this, name, box, paint);
      art.image.setDepth(depth);
      return art;
    };
    const c = this.zone.config;
    this.bandPainted = (X1 - X0) * (c.bandMax - c.bandMin);
    const earth = this.mode === 'push';
    const art: Art = {
      track: still('track', -7, TRACK_BOX, paintTrack),
      band: still('band', -6, bandBox(this.bandPainted), (g) => paintBand(g, this.bandPainted)),
      // Glow and flames are one picture: the glow is round, so its turning never shows.
      glow: still('glow', -4, around(76), (g) => {
        paintStarHalo(g);
        paintStarCorona(g);
      }),
      star: still('star', -3, around(53), paintStar),
      planet: still('planet', -1, earth ? EARTH_BOX : around(30), (g) => paintPlanet(g, earth)),
    };
    if (earth) art.tachyon = still('tachyon', -1, around(TACHYON_R + 4), paintTachyon);
    return art;
  }

  /** The planet's drawn radius, at full size. */
  private planetR(): number {
    return this.mode === 'push' ? EARTH_R : PLANET_R;
  }

  /**
   * Where Tachyon is: behind and a little below Earth, on the side the last shot pushed from,
   * falling a little back while it rolls fast. All from the play state.
   */
  private tachyonAt(px: number): { x: number; y: number } {
    const s = this.pictureScale;
    const far = EARTH_R + TACHYON_R + TACHYON_GAP;
    const trail = Math.min(10, Math.abs(this.zone.velocity) * 20);
    let back = Math.sqrt(far * far - TACHYON_DROP * TACHYON_DROP) + trail;
    // Next to the star there is no room behind Earth: he slides round underneath instead.
    if (this.pushWay > 0)
      back = Math.min(back, (px - STAR_X) / s - STAR_REACH - TACHYON_R - TACHYON_RIM);
    const drop = Math.max(TACHYON_DROP, Math.sqrt(Math.max(0, far * far - back * back)));
    const bob = this.reduced ? 0 : 2 * Math.sin(this.clock / 350);
    return { x: px - this.pushWay * back * s, y: this.pictureY + (drop + bob) * s };
  }

  private draw(): void {
    const g = this.gfx;
    const c = this.zone.config;
    g.clear();
    // The picture's middle and size; 380 and 1 at normal text.
    const y = this.pictureY;
    const s = this.pictureScale;
    const e0 = X0 + (X1 - X0) * c.bandMin;
    const e1 = X0 + (X1 - X0) * c.bandMax;
    const px = X0 + (X1 - X0) * this.zone.position;
    const art = this.art;
    if (art) this.placeArt(art, e0, e1, px);
    else {
      g.fillStyle(0xffb347, 1).fillCircle(STAR_X, y, 60 * s);
      g.fillStyle(TEAL, 1).fillRect(e0, y - BAND_HALF * s, e1 - e0, 2 * BAND_HALF * s);
      g.lineStyle(3, 0xffffff, 1).strokeRect(e0, y - BAND_HALF * s, e1 - e0, 2 * BAND_HALF * s);
    }
    // Edge marks: the band reads by shape, not only by colour. They pulse unless motion is reduced.
    const a = this.reduced || !art ? 1 : 0.85 + 0.15 * Math.sin(this.clock / 400);
    g.lineStyle(4, 0xffffff, a);
    if (art) {
      for (const e of [e0, e1]) this.drawEdge(e, y, s);
      // Pointers at both ends of each edge, turned inwards: "stay between these".
      g.fillStyle(0xffffff, a);
      for (const [e, inward] of [
        [e0, 1],
        [e1, -1],
      ] as const) {
        for (const up of [-1, 1]) {
          const tip = y + up * PICTURE_HALF * s;
          const x = e - bandBend(PICTURE_HALF);
          g.fillTriangle(
            x,
            tip,
            x + inward * 14 * s,
            tip,
            e - bandBend(PICTURE_HALF - 14),
            tip - up * 14 * s,
          );
        }
      }
      // A ring round the planet while it is inside: a shape to go with "In the zone".
      if (inBand(c, this.zone.position))
        g.lineStyle(3, 0xffffff, 0.8).strokeCircle(px, y, (this.planetR() + 7) * s);
    } else {
      g.lineBetween(e0, y - PICTURE_HALF * s, e0, y + PICTURE_HALF * s);
      g.lineBetween(e1, y - PICTURE_HALF * s, e1, y + PICTURE_HALF * s);
    }
    this.drawWaterCue(px, y, s);
    if (this.mode === 'push') this.drawDashes(px, s);
    if (art) return;
    const R = this.planetR();
    g.fillStyle(0x66ccff, 1).fillCircle(px, y, R * s);
    if (this.mode === 'push') {
      // Earth-like look: fixed offsets from the planet, so land and moon travel with it.
      const k = (R / 24) * s;
      g.fillStyle(LAND, 1);
      g.fillCircle(px - 8 * k, y - 6 * k, 8 * k);
      g.fillCircle(px + 8 * k, y + 5 * k, 7 * k);
      g.fillCircle(px - 4 * k, y + 12 * k, 5 * k);
      g.fillStyle(MOON, 1).fillCircle(px + 36 * k, y - 20 * k, 6 * k);
      this.drawPlainTachyon(px, s);
    }
    // A ring round the planet: blue on the teal band is faint without it.
    g.lineStyle(3, 0xffffff, 1).strokeCircle(px, y, R * s + 1.5);
    g.lineStyle(3, 0xffffff, 1);
    g.strokeRect(0, 0, W, H);
  }

  /** Tachyon for high contrast: a flat body and a plain eye, cheap to draw every frame. */
  private drawPlainTachyon(px: number, s: number): void {
    const g = this.gfx;
    const at = this.tachyonAt(px);
    const r = TACHYON_R * s;
    g.fillStyle(CAST_GLYPHS.tachyon.body, 1).fillCircle(at.x, at.y, r);
    g.fillStyle(0xffffff, 1).fillCircle(at.x, at.y - r * 0.18, r * 0.4);
    // He looks at Earth.
    g.fillStyle(0x000000, 1).fillCircle(at.x + this.pushWay * r * 0.1, at.y - r * 0.18, r * 0.2);
    g.lineStyle(TACHYON_RIM, INK, 1).strokeCircle(at.x, at.y, r);
  }

  /** One curved side of the band, in the line style in force: at `e` on the planet's path. */
  private drawEdge(e: number, y: number, s: number): void {
    const points: { x: number; y: number }[] = [];
    for (let t = -PICTURE_HALF; t <= PICTURE_HALF; t += 10)
      points.push({ x: e - bandBend(t), y: y + t * s });
    this.gfx.strokePoints(points as Phaser.Math.Vector2[], false, false);
  }

  /** Little dashes behind Tachyon while Earth rolls: he is the one pushing. */
  private drawDashes(px: number, s: number): void {
    const speed = Math.abs(this.zone.velocity);
    if (speed < 0.05) return;
    const at = this.tachyonAt(px);
    this.gfx.fillStyle(CAST_GLYPHS.tachyon.body, Math.min(0.9, speed * 3));
    for (const [back, down, r] of [
      [27, -8, 3.5],
      [37, -8, 2.5],
      [29, 9, 3],
      [38, 9, 2],
    ] as const) {
      const x = at.x - this.pushWay * back * s;
      // Next to the star there is no room for them.
      if (x - r * s < STAR_X + STAR_REACH * s) continue;
      this.gfx.fillCircle(x, at.y + down * s, r * s);
    }
  }

  /** Moves the baked pictures to their places; the star's flames turn and breathe slowly. */
  private placeArt(art: Art, e0: number, e1: number, px: number): void {
    const y = this.pictureY;
    const s = this.pictureScale;
    // "Try it easier" widens the band without a new scene.
    if (Math.abs(e1 - e0 - this.bandPainted) > 0.5) {
      this.bandPainted = e1 - e0;
      art.band.repaint((g) => paintBand(g, this.bandPainted), bandBox(this.bandPainted));
    }
    art.track.image.setPosition((X0 + X1) / 2, y);
    // Never scaled sideways: the painted sides stay on the rules' edges.
    art.band.image.setPosition((e0 + e1) / 2, y).setScale(1, s);
    const breath = this.reduced ? 1 : 1 + 0.04 * Math.sin(this.clock / 900);
    art.glow.image
      .setPosition(STAR_X, y)
      .setScale(s * breath)
      .setRotation(this.reduced ? 0 : this.clock / 9000);
    art.star.image.setPosition(STAR_X, y).setScale(s);
    art.planet.image.setPosition(px, y).setScale(s);
    if (art.tachyon) {
      const at = this.tachyonAt(px);
      // He looks at Earth, from whichever side.
      art.tachyon.image
        .setPosition(at.x, at.y)
        .setScale(s)
        .setFlipX(this.pushWay < 0);
    }
  }

  /**
   * Water-state cue by shape (static under reduced motion): curls of steam rise when hot,
   * snowflakes sit above the planet when cold. Both stay clear of the planet's face.
   */
  private drawWaterCue(px: number, y: number, s: number): void {
    this.edgeCue = zoneEdgeCue(this.zone);
    const R = this.planetR();
    if (this.edgeCue === 'steam') {
      for (let i = 0; i < 3; i += 1) {
        const puff = this.steamPuff(i);
        const foot = y - (R + 4 + puff.lift) * s;
        const tall = (i === 1 ? 36 : 30) * s;
        this.drawCurl(px + (i - 1) * 22 * s, foot, tall, s, puff.alpha, this.steamTurn(i));
      }
    } else if (this.edgeCue === 'ice') {
      for (let i = 0; i < 3; i += 1) {
        const up = R + (i === 1 ? 28 : 16);
        this.drawFlake(px + (i - 1) * 30 * s, y - up * s, (i === 1 ? 13 : 11) * s, s);
      }
    }
  }

  /**
   * A soft white curl of steam rising from (x, foot): an S, thin at both ends. As `flow` goes
   * from 0 to 1 the wave climbs it once.
   */
  private drawCurl(
    x: number,
    foot: number,
    tall: number,
    s: number,
    alpha: number,
    flow: number,
  ): void {
    const swing = 5.5 * s;
    // A faint wider curl first, so that the edges are soft.
    for (const [grow, part] of [
      [1.6 * s, 0.3],
      [0, 1],
    ] as const) {
      const left: { x: number; y: number }[] = [];
      const right: { x: number; y: number }[] = [];
      for (let i = 0; i <= 16; i += 1) {
        const u = i / 16;
        const turn = (u - flow) * Math.PI * 2;
        const at = { x: x + swing * Math.sin(turn), y: foot - tall * u };
        const half = (0.8 + 3.6 * Math.sqrt(Math.sin(Math.PI * u))) * s + grow;
        // Across the curl, square to the way it is going.
        const dx = swing * Math.PI * 2 * Math.cos(turn);
        const long = Math.hypot(dx, tall);
        const nx = (tall / long) * half;
        const ny = (dx / long) * half;
        left.push({ x: at.x - nx, y: at.y - ny });
        right.unshift({ x: at.x + nx, y: at.y + ny });
      }
      this.gfx.fillStyle(0xffffff, alpha * part);
      this.gfx.fillPoints([...left, ...right] as Phaser.Math.Vector2[], true);
    }
  }

  /** A small snowflake: six arms, each with a round tip and two short twigs. */
  private drawFlake(x: number, y: number, r: number, s: number): void {
    const g = this.gfx;
    g.lineStyle(3.2 * s, 0xf2fbff, 1);
    g.fillStyle(0xf2fbff, 1).fillCircle(x, y, 3.2 * s);
    for (let arm = 0; arm < 6; arm += 1) {
      const a = (arm * Math.PI) / 3 + Math.PI / 6;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      g.lineBetween(x, y, x + cos * r, y + sin * r);
      g.fillCircle(x + cos * r, y + sin * r, 2.3 * s);
      const fork = { x: x + cos * r * 0.55, y: y + sin * r * 0.55 };
      for (const turn of [-1, 1]) {
        const b = a + (turn * Math.PI) / 4;
        g.lineBetween(
          fork.x,
          fork.y,
          fork.x + Math.cos(b) * r * 0.32,
          fork.y + Math.sin(b) * r * 0.32,
        );
      }
    }
  }
}
