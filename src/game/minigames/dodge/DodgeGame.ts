import { uiFont } from '../../../core/uiScale';
import Phaser from 'phaser';
import { SOUND_CUE_EVENT } from '../../../core/audio/cueEvents';
import { progressNoteId } from '../../../core/audio/progressNotes';
import {
  DODGE_PLAY_H,
  DODGE_PLAY_W,
  PLAYER_RADIUS,
  RANGE_RADIUS,
  circlesOverlap,
  configFor,
  hazardGone,
  hintFor,
  inRange,
  keyTarget,
  leaderPos,
  moveHazard,
  moveToward,
  newDodge,
  progressFraction,
  progressStep,
  progressText,
  spawnGapMs,
  spawnHazard,
  stepDodge,
  variantFor,
  type DodgeConfig,
  type DodgeState,
  type Hazard,
  type Vec,
} from '../../../core/dodge';
import { mulberry32 } from '../../../core/rng';
import { MiniGameScene } from '../MiniGameScene';
import { winSparkle } from '../winSparkle';
import { introLine } from '../introLine';
import { CAST_GLYPHS, drawCastGlyph } from '../castGlyph';
import { stillArt, type StillArt, type StillBox, type StillPaint } from '../stillArt';

export const DODGE_SCENE_KEY = 'minigame-dodge';

const PLAYER_SPEED = 420;
const STAR_COUNT = 60;
/** One rising note on passing each of these fractions of the way. */
const NOTE_AT = [0.25, 0.5, 0.75] as const;
/** Range ring line widths: thick when in range, thin when out (a shape cue, not only colour). */
export const RING_NEAR_W = 6;
export const RING_FAR_W = 2;
/** Halo on the slowed player. */
export const HALO_W = 3;
export const HALO_GAP = 6;
/** High contrast: white outlines at least this wide, and nothing translucent. */
export const HC_OUTLINE_W = 3;
/** The widest the message line gets. */
const LINE_MAX = 640;
/** The space left between the message and the Privacy link. */
const LINK_GAP = 4;
/** Size of the distant star's round core. */
const FAR_STAR_R = 30;
/** Bumps around a hazard's edge, and the points drawn along each. */
const LUMPS = 9;
const LUMP_STEPS = 5;
/** How much larger than their circles the characters are drawn (not in high contrast). */
const PLAYER_ART = 1.15; // close to the hit circle, so no near miss looks like a hit
const TERA_ART = 1.6; // Tera is never hit: only the range ring counts
/**
 * A pale rim inside the edge of what flies, so it stays easy to see through the words panel. Not
 * in high contrast, which has its own outlines.
 */
const PALE_RIM = 0xfff6dc;
/** Its width in the world; wider where that would show as less than RIM_PX CSS px. */
const RIM_W = 3;
const RIM_PX = 2;
/** The characters' rim is this much thinner: their bodies are brighter. */
const CHAR_RIM_LESS = 0.5;
/** A clump's dark body edge inside the rim, as a part of its radius: it is no pickup. */
const CLUMP_EDGE = 0.14;
/** The progress bar: along the bottom, under the words, as the sound caption has the top. */
export const BAR_Y = 711;
/** The panel behind the words. See-through, so nothing flying under it is lost. */
const PANEL = 'rgba(11,14,42,0.58)';
const PANEL_HC = 'rgba(0,0,0,0.65)';
/** The panel stands this far above its usual place, clear of the progress bar. */
const PANEL_LIFT = '8px';
const PANEL_PAD = '6px 10px 0';
const PANEL_MAX = 'calc(100% - 10px)';
const PANEL_CORNER = '16px';
/** With no padding, a round corner would cut into the words. */
const BARE_CORNER = '4px';
/** Holds the mission line, which has no panel, over a pale rim flying behind it. */
const TEXT_HALO = '0 0 2px #0b0e2a,0 0 3px #0b0e2a,0 0 6px #0b0e2a';

/** A right or ctrl press opens a menu, which can swallow the release: it never steers. */
const opensMenu = (button: number | undefined, ctrlKey: boolean | undefined): boolean =>
  ctrlKey === true || (button ?? 0) > 0;

interface Star {
  x: number;
  y: number;
  s: number;
}

/** A hazard's own random numbers. Only its x changes as it flies, so its shape never does. */
const shapeRng = (h: Hazard): (() => number) =>
  mulberry32(Math.round(h.r * 997 + h.y * 7919 + h.speed * 131));

/** A soft lumpy outline around (0, 0), close to the hit circle of radius r. */
function lumps(pick: () => number, r: number): Vec[] {
  const knots = Array.from({ length: LUMPS }, () => 0.9 + pick() * 0.17);
  const count = LUMPS * LUMP_STEPS;
  return Array.from({ length: count }, (_, j) => {
    const i = Math.floor(j / LUMP_STEPS);
    const ease = (1 - Math.cos((Math.PI * (j % LUMP_STEPS)) / LUMP_STEPS)) / 2;
    const from = knots[i] ?? 1;
    const size = from + ((knots[(i + 1) % LUMPS] ?? 1) - from) * ease;
    const a = (j / count) * Math.PI * 2;
    return { x: Math.cos(a) * r * size, y: Math.sin(a) * r * size };
  });
}

/** Fills an outline scaled by k about (x, y). Graphics only reads x and y of each point. */
function fillShape(
  g: Phaser.GameObjects.Graphics,
  outline: Vec[],
  x: number,
  y: number,
  k = 1,
): void {
  const points = outline.map((p) => ({ x: x + p.x * k, y: y + p.y * k }));
  g.fillPoints(points as Phaser.Math.Vector2[], true);
}

/** ch11: a rounded asteroid, lit warm from the upper left with a cool rim, and a few craters. */
function drawRock(g: Phaser.GameObjects.Graphics, h: Hazard, hc: boolean, rimW: number): void {
  const pick = shapeRng(h);
  const outline = lumps(pick, h.r);
  const { x, y } = h;
  // The pale rim is the outer edge; all the rest fits inside it.
  const k = hc ? 1 : (h.r - rimW) / h.r;
  const r = h.r * k;
  if (!hc) {
    g.fillStyle(PALE_RIM, 1);
    fillShape(g, outline, x, y);
  }
  // The cool rim shows where the body, a little smaller and higher, does not cover it.
  g.fillStyle(0x84a8de, 1);
  fillShape(g, outline, x, y, k);
  g.fillStyle(0x5f5872, 1);
  fillShape(g, outline, x - r * 0.04, y - r * 0.045, 0.94 * k);
  g.fillStyle(0x7d7590, 1);
  fillShape(g, outline, x - r * 0.1, y - r * 0.11, 0.8 * k);
  g.fillStyle(0x968da2, 1);
  fillShape(g, outline, x - r * 0.17, y - r * 0.19, 0.62 * k);
  g.fillStyle(0xada2ab, 1);
  fillShape(g, outline, x - r * 0.24, y - r * 0.27, 0.42 * k);
  g.fillStyle(0xd3c6bd, 1);
  g.fillCircle(x - r * 0.4, y - r * 0.44, r * 0.11);
  // Three craters in an arc, each much smaller than the last, so they never look like a face.
  const turn = pick() * Math.PI * 2;
  for (const [i, part] of [0.2, 0.13, 0.08].entries()) {
    const a = turn + i * 0.85;
    const far = r * (0.45 + pick() * 0.08);
    const size = r * part;
    const cx = x + Math.cos(a) * far;
    const cy = y + Math.sin(a) * far;
    // The lit lip shows below and to the right of the dark hollow.
    g.fillStyle(0xbcb5cb, 1);
    g.fillCircle(cx + size * 0.18, cy + size * 0.22, size);
    g.fillStyle(0x4a445c, 1);
    g.fillCircle(cx, cy, size);
  }
}

/** ch01: a soft hot clump with a glowing heart (no glow in high contrast). No flashing. */
function drawClump(g: Phaser.GameObjects.Graphics, h: Hazard, hc: boolean, rimW: number): void {
  const outline = lumps(shapeRng(h), h.r);
  const { x, y } = h;
  // The orange body: inside the pale rim and a dark edge, or all of it in high contrast.
  const rim = (h.r - rimW) / h.r;
  const k = hc ? 1 : rim - CLUMP_EDGE;
  const r = h.r * k;
  if (hc) {
    // A dusky rose rim on the side away from the light.
    g.fillStyle(0xc25a72, 1);
    fillShape(g, outline, x, y);
  } else {
    // Six faint discs, so the glow fades out without reading as rings.
    for (let i = 0; i < 6; i++) {
      g.fillStyle(0xffa02f, 0.018 + i * 0.009);
      g.fillCircle(x, y, h.r * (1.62 - i * 0.11));
    }
    g.fillStyle(PALE_RIM, 1);
    fillShape(g, outline, x, y);
    g.fillStyle(0x7a3e2c, 1);
    fillShape(g, outline, x, y, rim);
  }
  g.fillStyle(0xe8781c, 1);
  fillShape(g, outline, x - r * 0.035, y - r * 0.04, 0.94 * k);
  g.fillStyle(0xf88f22, 1);
  fillShape(g, outline, x - r * 0.06, y - r * 0.07, 0.83 * k);
  g.fillStyle(0xffa62b, 1);
  fillShape(g, outline, x - r * 0.08, y - r * 0.09, 0.71 * k);
  g.fillStyle(0xffbd3c, 1);
  fillShape(g, outline, x - r * 0.1, y - r * 0.11, 0.57 * k);
  // The heart: rings of light, brightest in the middle.
  const cx = x - r * 0.12;
  const cy = y - r * 0.14;
  g.fillStyle(0xffd257, 1);
  g.fillCircle(cx, cy, r * 0.42);
  if (!hc) {
    g.fillStyle(0xffeb99, 0.6);
    g.fillCircle(cx, cy, r * 0.34);
  }
  g.fillStyle(0xfff3b8, 1);
  g.fillCircle(cx, cy, r * 0.22);
  g.fillStyle(0xfffdf0, 1);
  g.fillCircle(cx - r * 0.04, cy - r * 0.05, r * 0.11);
}

/** ch11: the distant star, a glowing ball with four short rounded twinkle points and no face. */
function drawFarStar(g: Phaser.GameObjects.Graphics, at: Vec, r: number, hc: boolean): void {
  const points = Array.from({ length: 96 }, (_, i) => {
    const a = (i / 96) * Math.PI * 2;
    const size = r * (1.08 + 0.72 * Math.abs(Math.cos(2 * a)) ** 10);
    return { x: Math.cos(a) * size, y: Math.sin(a) * size };
  });
  if (!hc) {
    g.fillStyle(0xffd866, 0.1);
    g.fillCircle(at.x, at.y, r * 2.3);
    g.fillStyle(0xffe27a, 0.18);
    g.fillCircle(at.x, at.y, r * 1.6);
  }
  g.fillStyle(0xffd34d, hc ? 1 : 0.75);
  fillShape(g, points, at.x, at.y);
  g.fillStyle(0xffee88, 1);
  g.fillCircle(at.x, at.y, r);
  g.fillStyle(0xfff8cc, 1);
  g.fillCircle(at.x - r * 0.12, at.y - r * 0.14, r * 0.7);
  g.fillStyle(0xffffff, 1);
  g.fillCircle(at.x - r * 0.28, at.y - r * 0.32, r * 0.28);
}

/** Draws `paint` larger by k about `at`. */
function larger(g: Phaser.GameObjects.Graphics, at: Vec, k: number, paint: () => void): void {
  if (k === 1) return paint();
  g.save();
  g.translateCanvas(at.x * (1 - k), at.y * (1 - k));
  g.scaleCanvas(k, k);
  paint();
  g.restore();
}

/** A pale ring out to `outer`, lapping just under a glyph of radius `inner`. */
function paleRing(
  g: Phaser.GameObjects.Graphics,
  at: Vec,
  inner: number,
  outer: number,
  alpha: number,
): void {
  const circle = (r: number): Vec[] =>
    Array.from({ length: 49 }, (_, i) => {
      const a = (i / 48) * Math.PI * 2;
      return { x: at.x + Math.cos(a) * r, y: at.y + Math.sin(a) * r };
    });
  g.fillStyle(PALE_RIM, alpha);
  const ring = [...circle(outer), ...circle(inner - 0.5).reverse()];
  g.fillPoints(ring as Phaser.Math.Vector2[], true);
}

/** A soft round light: rings that add up to about `alpha` in the middle and fade to nothing. */
function softLight(
  g: Phaser.GameObjects.Graphics,
  at: Vec,
  inner: number,
  outer: number,
  color: number,
  alpha: number,
): void {
  const rings = 14;
  g.fillStyle(color, 1 - (1 - alpha) ** (1 / rings));
  for (let i = 0; i < rings; i += 1) {
    g.fillCircle(at.x, at.y, outer - ((outer - inner) * i) / rings);
  }
}

/** A still twinkle: four thin points and a dot. */
function twinkle(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number): void {
  g.fillStyle(0xdfe8ff, 0.55);
  g.fillTriangle(x - r, y, x, y - r * 0.14, x, y + r * 0.14);
  g.fillTriangle(x + r, y, x, y - r * 0.14, x, y + r * 0.14);
  g.fillTriangle(x, y - r, x - r * 0.14, y, x + r * 0.14, y);
  g.fillTriangle(x, y + r, x - r * 0.14, y, x + r * 0.14, y);
  g.fillCircle(x, y, r * 0.2);
}

interface Scenery {
  name: string;
  box: StillBox;
  paint: StillPaint;
}

/** Two corners of haze each, not the whole screen, which would cost many frames. */
const HAZE: Record<'range' | 'star', Scenery[]> = {
  // ch01: the young universe, still warm all over.
  range: [
    {
      name: 'hazeLow',
      box: { x: 0, y: 340, width: 500, height: 380 },
      paint: (g) => {
        softLight(g, { x: 120, y: 650 }, 20, 300, 0xff8a3d, 0.22);
        softLight(g, { x: 300, y: 710 }, 10, 200, 0xd9608c, 0.17);
      },
    },
    {
      name: 'hazeHigh',
      box: { x: 850, y: 0, width: 430, height: 400 },
      paint: (g) => {
        softLight(g, { x: 1170, y: 130 }, 20, 265, 0xffa04d, 0.17);
        softLight(g, { x: 1020, y: 60 }, 10, 170, 0xc86bb0, 0.13);
      },
    },
  ],
  // ch11: far, cool clouds and a few still twinkles.
  star: [
    {
      name: 'hazeLow',
      box: { x: 0, y: 340, width: 500, height: 380 },
      paint: (g) => {
        softLight(g, { x: 130, y: 640 }, 20, 290, 0x4f74d8, 0.2);
        softLight(g, { x: 320, y: 700 }, 10, 180, 0x8a63c8, 0.14);
        twinkle(g, 90, 450, 11);
        twinkle(g, 420, 560, 7);
      },
    },
    {
      name: 'hazeHigh',
      box: { x: 850, y: 0, width: 430, height: 400 },
      paint: (g) => {
        softLight(g, { x: 1180, y: 110 }, 20, 250, 0x7a62cc, 0.17);
        softLight(g, { x: 1030, y: 40 }, 10, 160, 0x4f8fd0, 0.12);
        twinkle(g, 940, 140, 9);
        twinkle(g, 1190, 270, 13);
      },
    },
  ],
};

/** A soft halo about (0, 0), under a character. */
function halo(name: string, inner: number, outer: number, color: number, alpha: number): Scenery {
  return {
    name,
    box: { x: -outer, y: -outer, width: outer * 2, height: outer * 2 },
    paint: (g) => softLight(g, { x: 0, y: 0 }, inner, outer, color, alpha),
  };
}

/** ch11: the goal's beacon, short soft rays about a warm light. */
const BEACON: Scenery = {
  name: 'leaderHalo',
  box: { x: -160, y: -160, width: 320, height: 320 },
  paint: (g) => {
    softLight(g, { x: 0, y: 0 }, 30, 135, 0xffd866, 0.3);
    g.fillStyle(0xfff0b0, 0.22);
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      const long = i % 2 === 0 ? 84 : 66;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      g.fillTriangle(cos * long, sin * long, -sin * 11, cos * 11, sin * 11, -cos * 11);
    }
  },
};

/**
 * Dodge family: ch01 'ch01.game' (keep Girl Tachyon in range) and ch11 'ch11.game'
 * (dodge the receding star's pull). Drag/touch or arrow keys steer. Hits only slow progress.
 */
export class DodgeGame extends MiniGameScene {
  private cfg!: DodgeConfig;
  private state: DodgeState = newDodge();
  private player: Vec = { x: 200, y: DODGE_PLAY_H / 2 };
  private hazards: Hazard[] = [];
  private stars: Star[] = [];
  private rng: () => number = mulberry32(1);
  /** Stars have their own rng so a mid-game toggle never shifts obstacle spawns. */
  private starRng: () => number = mulberry32(1);
  private spawnIn = 0;
  private elapsed = 0;
  private target: Vec | null = null;
  private dragging = false;
  private ended = false;
  /** html[data-high-contrast="true"], read at create and on each change. */
  private highContrast = false;
  /** The leader's place and whether the player is close to it, as last worked out. */
  private leader: Vec = { x: 0, y: 0 };
  private near = false;
  private gfx: Phaser.GameObjects.Graphics | null = null;
  /** The baked pictures under everything that moves. None shows in high contrast. */
  private scenery: StillArt[] = [];
  private playerHalo: StillArt | null = null;
  private leaderHalo: StillArt | null = null;
  /** The focusable game group that holds the words. */
  private root: HTMLElement | null = null;
  /** True while the words have their own scrolling box under the mission line. */
  private boxed = false;
  private msg: HTMLElement | null = null;
  private progressEl: HTMLElement | null = null;
  /** The 10% step last written to the DOM line, so it is rewritten only when it changes. */
  private shownStep = -1;
  /** Progress notes played this attempt: also the index of the next one. */
  private notesPlayed = 0;
  private readonly keys = { left: false, right: false, up: false, down: false };

  constructor() {
    super(DODGE_SCENE_KEY);
  }

  private get reduced(): boolean {
    return this.miniInit.reducedMotion;
  }

  protected build(): void {
    this.highContrast =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
    // Before the live graphics, so the pictures lie under it.
    this.buildScenery();
    this.gfx = this.add.graphics();
    this.boxed = false;
    this.buildDom();
    this.dress();
    this.bindInput();
    this.resetAttempt();
    this.watchSize();
    // Behind the Menu the scene is paused before its first update: place everything now.
    this.draw(0);
  }

  private buildScenery(): void {
    const variant = variantFor(this.miniInit.spec.id);
    const bake = (s: Scenery): StillArt => stillArt(this, s.name, s.box, s.paint);
    const haze = HAZE[variant].map(bake);
    this.leaderHalo = bake(
      variant === 'star' ? BEACON : halo('leaderHalo', 20, 58, 0xff9ad5, 0.4),
    );
    this.playerHalo = bake(halo('playerHalo', 18, 46, 0xf4f32d, 0.45));
    this.scenery = [...haze, this.leaderHalo, this.playerHalo];
  }

  /** What high contrast changes outside the live graphics: no pictures, and a darker panel. */
  private dress(): void {
    for (const art of this.scenery) art.image.setVisible(!this.highContrast);
    if (this.root) this.root.style.background = this.highContrast ? PANEL_HC : PANEL;
    const mission = this.root?.parentElement?.querySelectorAll<HTMLElement>('[data-mission]')[0];
    if (mission) mission.style.textShadow = this.highContrast ? '' : TEXT_HALO;
  }

  protected resetAttempt(): void {
    // Re-read the difficulty: "Try it easier" switches it between attempts.
    this.cfg = configFor(variantFor(this.miniInit.spec.id), this.miniInit.difficulty);
    this.rng = mulberry32(this.miniInit.seed + this.failedAttempts);
    this.state = newDodge();
    this.player = { x: 200, y: DODGE_PLAY_H / 2 };
    this.hazards = [];
    this.spawnIn = 800;
    this.elapsed = 0;
    this.followLeader();
    this.releaseHeldInput();
    this.ended = false;
    this.notesPlayed = 0;
    this.starRng = mulberry32(this.miniInit.seed + this.failedAttempts + 7919);
    this.stars = [];
    this.setStarCount(this.starTarget());
    // The progress line first, so the words are measured with it in place.
    this.showProgress();
    this.say(this.miniInit.spec.howToPlay);
  }

  private starTarget(): number {
    return this.reduced ? Math.floor(STAR_COUNT / 4) : STAR_COUNT;
  }

  /** Trim from the end, or grow with the star rng, so the field changes at once. */
  private setStarCount(count: number): void {
    if (this.stars.length > count) this.stars.length = count;
    while (this.stars.length < count) {
      this.stars.push({
        x: this.starRng() * DODGE_PLAY_W,
        y: this.starRng() * DODGE_PLAY_H,
        s: 0.5 + this.starRng() * 1.5,
      });
    }
  }

  protected override releaseHeldInput(): void {
    this.keys.left = this.keys.right = this.keys.up = this.keys.down = false;
    // A pointer that comes up while blurred sends no pointerup: drop the drag too.
    this.dragging = false;
    this.target = null;
  }

  /** The menu pauses the scene, so repaint now: dt 0 leaves the stars where they are. */
  protected override onHighContrastChange(on: boolean): void {
    this.highContrast = on;
    this.dress();
    this.draw(0);
  }

  private followLeader(): void {
    this.leader = leaderPos(this.elapsed, this.reduced);
    this.near = this.cfg.variant === 'star' ? true : inRange(this.player, this.leader);
  }

  protected override onReducedMotionChange(on: boolean): void {
    this.setStarCount(on ? Math.floor(STAR_COUNT / 4) : STAR_COUNT);
  }

  update(_time: number, deltaMs: number): void {
    if (!this.gfx || this.ended || this.isFinished || this.hintOpen) return;
    const dt = Math.min(deltaMs, 50);
    this.elapsed += dt;
    const slowMotion = this.reduced;

    // Steering: arrow keys win while held, otherwise follow the finger/pointer.
    const dx = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    const dy = (this.keys.down ? 1 : 0) - (this.keys.up ? 1 : 0);
    const aim = dx !== 0 || dy !== 0 ? keyTarget(this.player, dx, dy) : this.target;
    const speed = slowMotion ? PLAYER_SPEED * 0.7 : PLAYER_SPEED;
    if (aim) this.player = moveToward(this.player, aim, speed, dt);

    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.hazards.push(spawnHazard(this.rng, slowMotion));
      this.spawnIn = spawnGapMs(this.rng, slowMotion);
    }
    this.hazards = this.hazards.map((h) => moveHazard(h, dt)).filter((h) => !hazardGone(h));

    this.followLeader();
    const hit = this.hazards.some((h) => circlesOverlap(this.player, PLAYER_RADIUS, h, h.r));
    this.state = stepDodge(this.state, dt, { hit, inRange: this.near }, this.cfg);
    this.draw(dt);
    this.showProgress();

    if (this.state.status === 'won') {
      this.ended = true;
      this.say(
        this.cfg.variant === 'star'
          ? 'You made it to the furthest star!'
          : 'You kept up with her. Well flown!',
      );
      winSparkle(this, this.player.x, this.player.y, this.reduced);
      this.win();
    } else if (this.state.status === 'tired') {
      this.ended = true;
      this.say(hintFor(this.state, this.cfg));
      this.missed();
    } else {
      // Only while still playing: the win and miss cues cover the last step.
      this.playProgressNote();
    }
  }

  private playProgressNote(): void {
    const next = NOTE_AT[this.notesPlayed];
    if (next === undefined || progressFraction(this.state, this.cfg) < next) return;
    this.game.events.emit(SOUND_CUE_EVENT, progressNoteId(this.notesPlayed));
    this.notesPlayed += 1;
  }

  /** The pale rim's width in the world, for the size the game is shown at. */
  private rimWidth(): number {
    const shown = this.game.scale.displaySize?.width || DODGE_PLAY_W;
    return Math.max(RIM_W, (RIM_PX * DODGE_PLAY_W) / Math.max(shown, DODGE_PLAY_W / 3));
  }

  private draw(dt: number): void {
    const g = this.gfx;
    if (!g) return;
    const { leader, near } = this;
    g.clear();
    // Pixels per millisecond: 0.5 and 0.15 per frame at 60 Hz, times 60 per second.
    const drift = this.reduced ? 0.009 : 0.03;
    g.fillStyle(0xffffff, 0.7);
    for (const s of this.stars) {
      s.x -= s.s * drift * dt;
      if (s.x < 0) s.x += DODGE_PLAY_W;
      g.fillRect(s.x, s.y, s.s, s.s);
    }
    const star = this.cfg.variant === 'star';
    // Leader: Girl Tachyon (ch01) or the receding star (ch11). Soft ring, no flashing.
    // In range is also a shape cue: a thick solid ring, against a thin one when out of range.
    const hc = this.highContrast;
    const rimW = this.rimWidth();
    const charRim = rimW - CHAR_RIM_LESS;
    const ringW = near ? RING_NEAR_W : RING_FAR_W;
    g.lineStyle(hc ? Math.max(ringW, HC_OUTLINE_W) : ringW, near ? 0x66ffcc : 0xffcc66, hc ? 1 : 0.6);
    if (!star) g.strokeCircle(leader.x, leader.y, RANGE_RADIUS);
    const leaderR = star ? FAR_STAR_R : 16;
    this.leaderHalo?.image.setPosition(leader.x, leader.y);
    // ch01: the friend to keep near is Tera.
    if (star) drawFarStar(g, leader, leaderR, hc);
    else {
      // Out to TERA_ART, the pale rim included.
      const outer = leaderR * TERA_ART;
      const k = hc ? 1 : (outer - charRim) / leaderR;
      if (!hc) paleRing(g, leader, leaderR * k, outer, 1);
      larger(g, leader, k, () =>
        drawCastGlyph(g, leader.x, leader.y, leaderR, CAST_GLYPHS.tera),
      );
    }
    if (hc) {
      g.lineStyle(HC_OUTLINE_W, 0xffffff, 1);
      g.strokeCircle(leader.x, leader.y, leaderR);
    }
    for (const h of this.hazards) {
      if (star) drawRock(g, h, hc, rimW);
      else drawClump(g, h, hc, rimW);
      if (hc) {
        g.lineStyle(HC_OUTLINE_W, 0xffffff, 1);
        g.strokeCircle(h.x, h.y, h.r);
      }
    }
    // The player is Tachyon. The white halo below is the slowed cue; in ch11 it fades too.
    const faded = star && this.state.slowLeftMs > 0 && !hc;
    const alpha = faded ? 0.5 : 1;
    this.playerHalo?.image.setPosition(this.player.x, this.player.y).setAlpha(alpha);
    const outer = PLAYER_RADIUS * PLAYER_ART;
    const k = hc ? 1 : (outer - charRim) / PLAYER_RADIUS;
    if (!hc) paleRing(g, this.player, PLAYER_RADIUS * k, outer, alpha);
    larger(g, this.player, k, () =>
      drawCastGlyph(g, this.player.x, this.player.y, PLAYER_RADIUS, CAST_GLYPHS.tachyon, alpha),
    );
    if (hc) {
      g.lineStyle(HC_OUTLINE_W, 0xffffff, 1);
      g.strokeCircle(this.player.x, this.player.y, PLAYER_RADIUS);
    }
    if (this.state.slowLeftMs > 0) {
      // Slowed after a hit: a static white halo, so the fade is not the only cue.
      g.lineStyle(HALO_W, 0xffffff, 1);
      g.strokeCircle(this.player.x, this.player.y, PLAYER_RADIUS + HALO_GAP);
    }
    // Progress bar along the bottom.
    g.fillStyle(0xffffff, 0.2);
    g.fillRect(240, BAR_Y, 800, 8);
    g.fillStyle(0x66ffcc, 1);
    g.fillRect(240, BAR_Y, 800 * progressFraction(this.state, this.cfg), 8);
  }

  private bindInput(): void {
    const toWorld = (p: Phaser.Input.Pointer): Vec => ({ x: p.worldX, y: p.worldY });
    this.bindBoxSteering();
    const down = (p: Phaser.Input.Pointer): void => {
      if (opensMenu(p.button, (p.event as MouseEvent | undefined)?.ctrlKey)) return;
      this.dragging = true;
      this.target = toWorld(p);
    };
    const move = (p: Phaser.Input.Pointer): void => {
      if (this.dragging) this.target = toWorld(p);
    };
    const up = (): void => {
      this.dragging = false;
      this.target = null;
    };
    this.input.on('pointerdown', down);
    this.input.on('pointermove', move);
    this.input.on('pointerup', up);
    this.input.on('pointerupoutside', up);

    const kb = this.input.keyboard;
    const map: [string, keyof DodgeGame['keys']][] = [
      ['LEFT', 'left'],
      ['RIGHT', 'right'],
      ['UP', 'up'],
      ['DOWN', 'down'],
    ];
    const handlers: [string, (e?: KeyboardEvent) => void][] = [];
    for (const [name, k] of map) {
      const on = (e?: { target?: unknown; preventDefault?(): void }): void => {
        // On the focused scrolling box, an arrow that steers must not scroll the words too.
        const steering = !this.ended && !this.hintOpen;
        if (this.boxed && steering && e?.target === this.root) e?.preventDefault?.();
        this.keys[k] = true;
      };
      const off = (): void => {
        this.keys[k] = false;
      };
      kb?.on(`keydown-${name}`, on);
      kb?.on(`keyup-${name}`, off);
      handlers.push([`keydown-${name}`, on], [`keyup-${name}`, off]);
    }
    this.onTeardown(() => {
      this.input.off('pointerdown', down);
      this.input.off('pointermove', move);
      this.input.off('pointerup', up);
      this.input.off('pointerupoutside', up);
      for (const [ev, fn] of handlers) kb?.off(ev, fn);
      this.gfx?.destroy();
      this.gfx = null;
      // stillArt removes the pictures itself on shutdown.
      this.scenery = [];
      this.playerHalo = this.leaderHalo = null;
      this.root = null;
      this.msg = null;
      this.progressEl = null;
    });
  }

  /**
   * The scrolling box lies over the canvas, so a press or drag on it steers as one on the canvas
   * does. It takes the pointer only while it scrolls. The listeners leave with the node.
   */
  private bindBoxSteering(): void {
    const root = this.root;
    if (!root) return;
    const aimAt = (e: PointerEvent): void => {
      const r = this.game.canvas.getBoundingClientRect();
      this.target = {
        x: ((e.clientX - r.left) * DODGE_PLAY_W) / r.width,
        y: ((e.clientY - r.top) * DODGE_PLAY_H) / r.height,
      };
    };
    root.addEventListener('pointerdown', (e) => {
      if (opensMenu(e.button, e.ctrlKey)) return;
      // Not a press on its scroll bar.
      if (e.target === root && e.offsetX >= root.clientWidth) return;
      this.dragging = true;
      // The drag stays with the box when it leaves it.
      root.setPointerCapture?.(e.pointerId);
      aimAt(e);
    });
    // Also a drag that began on the canvas and crosses the words.
    root.addEventListener('pointermove', (e) => {
      if (this.dragging) aimAt(e);
    });
    const release = (): void => {
      this.dragging = false;
      this.target = null;
    };
    root.addEventListener('pointerup', release);
    root.addEventListener('pointercancel', release);
    // Only a drag that began on the box holds its capture. A normal lift loses it too.
    root.addEventListener('lostpointercapture', release);
  }

  /** Readable text is DOM text (screen readers, zoom), not canvas text. */
  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-dodge-ui', '');
    root.style.cssText =
      `position:absolute;left:0;right:0;bottom:12px;width:fit-content;max-width:${PANEL_MAX};margin:0 auto ${PANEL_LIFT};padding:${PANEL_PAD};box-sizing:border-box;border-radius:${PANEL_CORNER};text-align:center;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:none;`;
    const progress = document.createElement('p');
    progress.setAttribute('data-dodge-progress', '');
    progress.style.cssText = 'margin:0 auto 4px;max-width:640px;font-weight:bold;';
    introLine(this.miniInit.spec, root);
    root.append(progress);
    this.progressEl = progress;
    this.shownStep = -1;
    const msg = document.createElement('p');
    msg.setAttribute('aria-live', 'polite');
    msg.style.cssText = 'margin:0 auto 8px;max-width:640px;';
    root.append(msg);
    this.mountOverlay(root);
    this.msg = msg;
    // A focusable group: the game's keys already work, so focus here changes nothing in play.
    root.setAttribute('tabindex', '0');
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', 'Dodge game. Steer with the arrow keys or by dragging.');
    root.focus();
    this.root = root;
  }

  /** Writes the DOM line only when the 10% step changes, never every frame. */
  private showProgress(): void {
    if (!this.progressEl) return;
    const f = progressFraction(this.state, this.cfg);
    const step = progressStep(f);
    if (step === this.shownStep) return;
    this.shownStep = step;
    this.progressEl.textContent = progressText(f);
  }

  private say(text: string): void {
    if (this.msg) this.msg.textContent = text;
    this.fit();
  }

  /**
   * Words that would rise into the mission line (large text in a small window) get a scrolling
   * box from under that line down to the top of the Privacy link. The box then stays until the
   * window or the text size changes, so it does not jump about as the lines change.
   */
  private fit(): void {
    const root = this.root;
    if (!root) return;
    if (!this.boxed) {
      // Before measuring: a narrower message is a taller block.
      this.spacePanel(true);
      this.keepOffLink(root);
      const mission = root.parentElement?.querySelectorAll<HTMLElement>('[data-mission]')[0];
      if (!mission) return;
      const top = mission.offsetTop + mission.offsetHeight;
      if (!(root.offsetTop < top)) return;
      // The panel gives up its own room before the words are made to scroll.
      this.spacePanel(false);
      this.keepOffLink(root);
      if (!(root.offsetTop < top)) return;
      this.layOut({ top, bottom: this.privacyClearance(root) });
    }
    // The newest line is first in the box.
    root.scrollTop = 0;
  }

  /** The scrolling box between `room`'s edges, or (null) the usual block on the bottom edge. */
  private layOut(room: { top: number; bottom: number } | null): void {
    const { root, msg, progressEl } = this;
    if (!root || !msg || !progressEl) return;
    this.boxed = room !== null;
    // The box ends above the Privacy link, so it needs no room beside it.
    if (room) this.setMessageWidth(LINE_MAX);
    Object.assign(root.style, {
      top: room ? `${room.top}px` : '',
      bottom: room ? `${room.bottom}px` : '12px',
      display: room ? 'flex' : '',
      flexDirection: room ? 'column' : '',
      overflowY: room ? 'auto' : '',
      pointerEvents: room ? 'auto' : 'none',
      userSelect: room ? 'none' : '',
    });
    // On screen only: the line to act on, then the progress, then the fact to scroll down to.
    msg.style.order = room ? '-2' : '';
    progressEl.style.order = room ? '-1' : '';
  }

  /** The panel's padding, side gap and lift off the progress bar, or none of them. */
  private spacePanel(on: boolean): void {
    if (!this.root) return;
    Object.assign(this.root.style, {
      padding: on ? PANEL_PAD : '0',
      maxWidth: on ? PANEL_MAX : '100%',
      marginBottom: on ? PANEL_LIFT : '0',
      borderRadius: on ? PANEL_CORNER : BARE_CORNER,
    });
  }

  private setMessageWidth(px: number): void {
    if (this.msg) this.msg.style.maxWidth = `${px}px`;
  }

  /**
   * On the bottom edge the message keeps its full width, unless its words would then run under
   * the fixed Privacy link. Then it goes as far each side of the middle as the link's left edge.
   */
  private keepOffLink(root: HTMLElement): void {
    this.setMessageWidth(LINE_MAX);
    const link = document.getElementById?.('privacy-link')?.getBoundingClientRect();
    const frame = root.parentElement?.getBoundingClientRect();
    if (!link || !frame || !this.wordsUnder(link)) return;
    const beside = 2 * (link.left - LINK_GAP - frame.left) - frame.width;
    this.setMessageWidth(Math.min(LINE_MAX, Math.floor(beside)));
  }

  /** True when a line of the message reaches into `link`, or when the lines cannot be measured. */
  private wordsUnder(link: DOMRect): boolean {
    const range = document.createRange?.();
    if (!range || !this.msg) return true;
    range.selectNodeContents(this.msg);
    return Array.from(range.getClientRects()).some(
      (r) =>
        r.right > link.left &&
        r.left < link.left + link.width &&
        r.bottom > link.top &&
        r.top < link.top + link.height,
    );
  }

  /** How far off the frame's bottom edge the box must end to stay above the fixed Privacy link. */
  private privacyClearance(root: HTMLElement): number {
    const link = document.getElementById?.('privacy-link')?.getBoundingClientRect();
    const frame = root.parentElement?.getBoundingClientRect();
    if (!link || !frame) return 12;
    return Math.max(12, Math.ceil(frame.top + frame.height - link.top));
  }

  /** Lays the words out afresh, a frame later, when the window or the text size changes. */
  private watchSize(): void {
    let frame = 0;
    const again = (): void => {
      this.layOut(null);
      this.fit();
    };
    const later = (): void => {
      if (typeof requestAnimationFrame !== 'function') return again();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = 0;
        again();
      });
    };
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later);
    const stage = this.root?.parentElement;
    const mission = stage?.querySelectorAll<HTMLElement>('[data-mission]')[0];
    for (const node of [stage, mission]) if (node) watch?.observe(node);
    this.game.scale.on('resize', later);
    this.onTeardown(() => {
      watch?.disconnect();
      this.game.scale.off('resize', later);
      if (frame) cancelAnimationFrame(frame);
    });
  }
}
