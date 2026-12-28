import { uiFont, UI_SCALE_MIN } from '../../../core/uiScale';
import Phaser from 'phaser';
import { ZONE_LINES, zoneStrengthLine } from '../../../story/miniGameLines';
import { MiniGameScene, MISSION_CLEAR } from '../MiniGameScene';
import { winSparkle } from '../winSparkle';
import { introLine } from '../introLine';
import { stillArt, type StillArt, type StillBox, type StillPaint } from '../stillArt';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../../core/design';
import {
  inBand,
  newZone,
  shoot,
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
/** Space (CSS px) kept between the lines, the picture and the buttons in the fitted layout. */
const LAYOUT_GAP = 4;
/** Below this frame height (CSS px) text stops shrinking with the picture, so it crowds it. */
const SHORT_FRAME = DESIGN_HEIGHT * UI_SCALE_MIN;
/** Below this frame height the largest text leaves no two lines of the how-to: it is capped. */
const CAPPED_FRAME = 450;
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
const PLANET_R = 24;
const LAND = 0x2e8b57;
const MOON = 0xaaaaaa;

// Still art. Each function paints one picture round (0, 0) in design units, no taller than
// PICTURE_HALF either way. It is baked once (stillArt): the scene then only moves, scales and
// turns it. Each box is tight round its paint: every see-through pixel in it costs time too.
const around = (r: number): StillBox => ({ x: -r, y: -r, width: 2 * r, height: 2 * r });
const TRACK_BOX: StillBox = { x: -(X1 - X0) / 2, y: -2, width: X1 - X0 + 4, height: 4 };
/** Earth's box also holds the Moon, up and to the right. */
const EARTH_BOX: StillBox = { x: -26, y: -30, width: 69, height: 57 };
const bandBox = (width: number): StillBox => ({
  x: -width / 2,
  y: -BAND_HALF,
  width,
  height: 2 * BAND_HALF,
});

/** A faint dashed line: the planet's way from the star out into the cold. */
export function paintTrack(g: Gfx): void {
  g.fillStyle(0xffffff, 0.22);
  for (let x = -(X1 - X0) / 2; x < (X1 - X0) / 2; x += 28) g.fillRect(x, -1.5, 12, 3);
}

/**
 * The liquid-water band: soft at the top and bottom, sharp at its two sides, which are the
 * rules' edges. Ripples and drops say "water" without words.
 */
export function paintBand(g: Gfx, width: number): void {
  const left = -width / 2;
  for (let y = -BAND_HALF; y < BAND_HALF; y += 2) {
    const t = Math.min(1, (BAND_HALF - Math.abs(y + 1)) / 36);
    // Eased, so the fade has no visible start.
    g.fillStyle(0x2a9d8f, 0.04 + 0.58 * t * (2 - t)).fillRect(left, y, width, 2);
  }
  for (const [row, alpha] of [
    [42, 0.65],
    [60, 0.4],
  ] as const) {
    const wave: { x: number; y: number }[] = [];
    for (let x = 14; x <= width - 14; x += 6)
      wave.push({ x: left + x, y: row + 3.5 * Math.sin(x / 11) });
    g.lineStyle(3, 0xa8f0e6, alpha).strokePoints(wave as Phaser.Math.Vector2[], false, false);
  }
  for (const [at, y, r] of [
    [0.18, -48, 6],
    [0.68, -58, 4.5],
    [0.84, -38, 5],
  ] as const) {
    const x = left + width * at;
    g.fillStyle(0xa8f0e6, 0.85).fillCircle(x, y, r);
    g.fillTriangle(x - r * 0.9, y - r * 0.45, x, y - r * 2.3, x + r * 0.9, y - r * 0.45);
    g.fillStyle(0xffffff, 0.8).fillCircle(x - r * 0.3, y - r * 0.1, r * 0.28);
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
  const R = PLANET_R;
  g.fillStyle(0x3f8fd0, 1).fillCircle(0, 0, R);
  g.fillStyle(0x66ccff, 1).fillCircle(-3, -1, R - 3);
  g.fillStyle(0x9fe0ff, 0.7).fillCircle(-9, -8, 10);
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
      g.fillCircle(x, y, r);
    g.fillStyle(0x58b872, 1).fillCircle(-10, -7, 4).fillCircle(7, 3, 3);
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
    g.fillCircle(x, y, r);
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
  g.fillStyle(0xffffff, 0.9).fillCircle(-12, -11, 3);
  // A pale rim of air keeps the edge clear against the band and the sky.
  g.lineStyle(2, 0xd6f2ff, 1).strokeCircle(0, 0, R);
  if (!earth) return;
  g.fillStyle(MOON, 1).fillCircle(35, -22, 7);
  g.fillStyle(0x80808c, 1).fillCircle(37, -24, 2).fillCircle(33, -19, 1.5).fillCircle(39, -20, 1.2);
}

type Art = Record<'track' | 'band' | 'glow' | 'star' | 'planet', StillArt>;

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
  /** True when a pointer on a steer button started the steering: only then does lifting stop it. */
  private pointerSteer = false;
  private steerPointer: number | undefined;
  private dragStart: number | null = null;
  private dom!: HTMLElement;
  /** The intro and how-to: the only part that scrolls when large text leaves too little room. */
  private about!: HTMLElement;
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
          if (this.pointerSteer) this.steer = 0;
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
          if (e.key === 'Enter' || e.key === ' ') this.steer = 0;
        });
        // A mouse press moves focus to its button, blurring the other: only key steering ends here.
        b.addEventListener('blur', () => {
          if (!this.pointerSteer) this.steer = 0;
        });
        return b;
      };
      bar.append(
        hold(-1)(mk(ZONE_LINES.towardStar, 'ArrowLeft Enter Space', () => undefined)),
        hold(1)(mk(ZONE_LINES.awayFromStar, 'ArrowRight Enter Space', () => undefined)),
      );
      // A button gone from the page gets no pointerup: the window still does.
      const released = (e: PointerEvent): void => {
        if (this.pointerSteer && e.pointerId === this.steerPointer) this.steer = 0;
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
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') this.steer = 0;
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
    const px = Math.max(16, height / 9 - 20);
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
    if (overflows()) {
      // Still too much: slim the bar, then let the intro and how-to scroll in what is left.
      this.setBarTight(true);
      this.clearPrivacyLink();
      about.style.cssText = scrollCss();
      if (overflows()) {
        about.style.cssText += 'pointer-events:auto;';
        about.tabIndex = 0;
        about.scrollTop = scrolled;
      }
    }

    const liveBox = live.getBoundingClientRect();
    const slotTop = (liveBox.top + liveBox.height - box.top + LAYOUT_GAP) / k;
    const slotBottom = (barTop() - LAYOUT_GAP) / k;
    const fits = (slotBottom - slotTop) / (2 * PICTURE_HALF);
    this.pictureScale = Math.min(1, Math.max(MIN_PICTURE_SCALE, fits));
    const half = PICTURE_HALF * this.pictureScale;
    this.pictureY =
      fits < MIN_PICTURE_SCALE
        ? (slotTop + slotBottom) / 2
        : Math.min(slotBottom - half, Math.max(slotTop + half, Y));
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

  /**
   * One steam puff: it rises 24 px over STEAM_CYCLE_MS and fades to nothing at the top, so
   * the wrap back to the bottom is invisible (no flicker). Reduced motion: no lift, steady.
   */
  private steamPuff(i: number): { lift: number; alpha: number } {
    if (this.reduced) return { lift: 0, alpha: 0.8 };
    const t = (this.clock / STEAM_CYCLE_MS + i / 3) % 1;
    return { lift: t * 24, alpha: 0.8 * (1 - t) };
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
    return {
      track: still('track', -7, TRACK_BOX, paintTrack),
      band: still('band', -6, bandBox(this.bandPainted), (g) => paintBand(g, this.bandPainted)),
      // Glow and flames are one picture: the glow is round, so its turning never shows.
      glow: still('glow', -4, around(76), (g) => {
        paintStarHalo(g);
        paintStarCorona(g);
      }),
      star: still('star', -3, around(53), paintStar),
      planet: still('planet', -1, earth ? EARTH_BOX : around(26), (g) => paintPlanet(g, earth)),
    };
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
      g.fillStyle(0x2a9d8f, 1).fillRect(e0, y - BAND_HALF * s, e1 - e0, 2 * BAND_HALF * s);
      g.lineStyle(3, 0xffffff, 1).strokeRect(e0, y - BAND_HALF * s, e1 - e0, 2 * BAND_HALF * s);
    }
    // Edge marks: the band reads by shape, not only by teal. They pulse unless motion is reduced.
    const a = this.reduced || !art ? 1 : 0.85 + 0.15 * Math.sin(this.clock / 400);
    g.lineStyle(4, 0xffffff, a);
    g.lineBetween(e0, y - PICTURE_HALF * s, e0, y + PICTURE_HALF * s);
    g.lineBetween(e1, y - PICTURE_HALF * s, e1, y + PICTURE_HALF * s);
    if (art) {
      // Pointers at both ends of each edge, turned inwards: "stay between these".
      g.fillStyle(0xffffff, a);
      for (const [x, inward] of [
        [e0, 1],
        [e1, -1],
      ] as const) {
        for (const up of [-1, 1]) {
          const tip = y + up * PICTURE_HALF * s;
          g.fillTriangle(x, tip, x + inward * 14 * s, tip, x, tip - up * 14 * s);
        }
      }
      // A ring round the planet while it is inside: a shape to go with "In the zone".
      if (inBand(c, this.zone.position))
        g.lineStyle(3, 0xffffff, 0.8).strokeCircle(px, y, (PLANET_R + 7) * s);
    }
    this.drawWaterCue(px, y, s);
    if (art) return;
    g.fillStyle(0x66ccff, 1).fillCircle(px, y, PLANET_R * s);
    if (this.mode === 'push') {
      // Earth-like look: fixed offsets from the planet, so land and moon travel with it.
      g.fillStyle(LAND, 1);
      g.fillCircle(px - 8 * s, y - 6 * s, 8 * s);
      g.fillCircle(px + 8 * s, y + 5 * s, 7 * s);
      g.fillCircle(px - 4 * s, y + 12 * s, 5 * s);
      g.fillStyle(MOON, 1).fillCircle(px + 36 * s, y - 20 * s, 6 * s);
    }
    g.lineStyle(3, 0xffffff, 1);
    g.strokeRect(0, 0, W, H);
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
  }

  /**
   * Water-state cue by shape (static under reduced motion): steam puffs rise when hot,
   * snowflakes sit above the planet when cold.
   */
  private drawWaterCue(px: number, y: number, s: number): void {
    const g = this.gfx;
    this.edgeCue = zoneEdgeCue(this.zone);
    if (this.edgeCue === 'steam') {
      for (let i = 0; i < 3; i += 1) {
        const puff = this.steamPuff(i);
        const x = px + (i * 20 - 20) * s;
        const py = y - (40 + i * 8 + puff.lift) * s;
        g.fillStyle(0xffffff, puff.alpha).fillCircle(x, py, (8 - i) * s);
        g.fillCircle(x - (7 - i) * s, py + 3 * s, (5 - i * 0.6) * s);
        g.fillCircle(x + (7 - i) * s, py + 2 * s, (5.5 - i * 0.6) * s);
      }
    } else if (this.edgeCue === 'ice') {
      g.lineStyle(2.5, 0xe6f6ff, 1);
      for (let i = 0; i < 3; i += 1) {
        const ix = px + (i * 24 - 24) * s;
        const iy = y - (i === 1 ? 50 : 39) * s;
        for (let arm = 0; arm < 3; arm += 1) {
          const dx = Math.cos((arm * Math.PI) / 3) * 8.5 * s;
          const dy = Math.sin((arm * Math.PI) / 3) * 8.5 * s;
          g.lineBetween(ix - dx, iy - dy, ix + dx, iy + dy);
        }
      }
    }
  }
}
