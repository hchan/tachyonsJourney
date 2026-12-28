import { timingOnTimeLine, timingProgressLine } from '../../../story/miniGameLines';
import { SOUND_CUE_EVENT } from '../../../core/audio/cueEvents';
import { progressNoteId } from '../../../core/audio/progressNotes';
import { uiFont } from '../../../core/uiScale';
import Phaser from 'phaser';
import {
  FAR_PHASE,
  ORBIT_MS,
  TAPS_TO_ESCAPE,
  focusDistance,
  hintFor,
  isOnTime,
  newTiming,
  orbitPeriodMs,
  orbitPosition,
  windowForPeriod,
  phaseAt,
  tap,
  type TimingState,
} from '../../../core/timingRing';
import { MiniGameScene, type MiniGameSceneData } from '../MiniGameScene';
import { winSparkle } from '../winSparkle';
import { introLine } from '../introLine';
import { stillArt, type StillArt, type StillBox, type StillPaint } from '../stillArt';
import { CAST_GLYPHS, drawCastGlyph } from '../castGlyph';

export const TIMING_SCENE_KEY = 'minigame-timing';

/** Said on the winning tap, which happens at the far point of the orbit. */
export const WIN_LINE = 'Tachyon swung free, well away from the horizon! Phew ...';

/** The widest the progress and message lines get. */
const LINE_MAX = 640;
/** The space left between the message and the Privacy link. */
const LINK_GAP = 4;
/** The words' side room, in px, once the mission line has dropped below the corner buttons. */
const DROPPED_SIDE = 8;
/** The Menu button, which is not in the game's own layer. */
const MENU_SELECTOR = '.ui-root > [aria-haspopup="dialog"]';

/** The middle of the oval: between the mission line and the words along the bottom. */
const CENTRE = { x: 640, y: 330 };
const RX = 280;
const RY = 192;
/** Tachyon's drawn radius; his glow reaches a little further. Looks only: taps are timed. */
const TACHYON_R = 22;
const TACHYON_GLOW = 34;
/** The black hole's dark disc, and how far its glow of hot gas reaches. */
const HOLE_R = 32;
const GAS_R = 88;
/** At the focus away from the timing ring, as the heavy thing in a real orbit is. */
const HOLE = { x: CENTRE.x - focusDistance(RX, RY), y: CENTRE.y };
/** Straight pieces in the lit stretch of the path, and how far its end bars reach each side. */
const ZONE_STEPS = 48;
const ZONE_END = 15;
/** How far the four pointers reach outside the timing ring. */
const POINTER = 22;
/** How faint the orbit and black hole turn when words reach over the black hole. */
const BEHIND_WORDS = 0.4;
/** A dark edge for the words while they lie over the art: the lit stretch behind them stays bright. */
const TEXT_HALO = '0 0 2px #0b0e2a,0 0 3px #0b0e2a,0 0 6px #0b0e2a';

/** The lap on this oval: under reduced motion, slow enough for its fastest stretch. */
const lapMs = (reducedMotion: boolean): number => orbitPeriodMs(reducedMotion, RX, RY);

/** Point on the oval at a phase; the far point (phase 0.5) is the right-hand end. */
function ovalPoint(phase: number): { x: number; y: number } {
  const p = orbitPosition(phase, RX, RY);
  return { x: CENTRE.x + p.x, y: CENTRE.y + p.y };
}

type Point = { x: number; y: number };

/** Step `i` of ZONE_STEPS along the lit stretch, `half` of a lap either side of the far point. */
const zonePoint = (half: number, i: number): Point =>
  ovalPoint(FAR_PHASE + half * ((2 * i) / ZONE_STEPS - 1));

/** The bar across each end of the lit stretch, from one side of the path to the other. */
function zoneBars(half: number): [Point, Point][] {
  return [
    [0, 1],
    [ZONE_STEPS, ZONE_STEPS - 1],
  ].map(([end, inward]) => {
    const p = zonePoint(half, end!);
    const q = zonePoint(half, inward!);
    const length = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const across = { x: ((p.y - q.y) / length) * ZONE_END, y: ((q.x - p.x) / length) * ZONE_END };
    return [
      { x: p.x - across.x, y: p.y - across.y },
      { x: p.x + across.x, y: p.y + across.y },
    ];
  });
}

/** How far up and down the lit stretch is drawn, its end bars included. */
function zoneReach(half: number): { top: number; bottom: number } {
  const ys = zoneBars(half)
    .flat()
    .map((p) => p.y);
  return { top: Math.min(...ys), bottom: Math.max(...ys) };
}

/** Where the scrolling box for the words goes, in px in from the frame's edges. */
type Room = { top: number; bottom: number; left: number; right: number };

/*
 * The pictures, all drawn in code (docs/art/STYLE-BIBLE.md) and baked once (stillArt). In high
 * contrast they are plain white outlines on black, with no glows.
 */
type Pen = Phaser.GameObjects.Graphics;

/** The orbit and the black hole never move apart, so they are one picture. */
const ORBIT_BOX: StillBox = {
  x: CENTRE.x - RX - 16,
  y: CENTRE.y - RY - 16,
  width: (RX + 16) * 2,
  height: (RY + 16) * 2,
};

/** The oval path, with points close enough together that no corner shows. */
function paintOrbit(g: Pen, hc: boolean): void {
  const oval = (): void => {
    g.strokeEllipse(CENTRE.x, CENTRE.y, RX * 2, RY * 2, 256);
  };
  if (hc) {
    g.lineStyle(3, 0xffffff, 1);
    oval();
    return;
  }
  g.lineStyle(11, 0x6f86d6, 0.14);
  oval();
  g.lineStyle(3, 0x9db0f0, 0.7);
  oval();
}

/**
 * The stretch of path Tachyon is on while a tap counts: `half` of a lap either side of the far
 * point, so it matches what is judged (core/timingRing). A bar across each end shows where it
 * starts and stops.
 */
function paintZone(g: Pen, half: number, hc: boolean): void {
  const colour = hc ? 0xffffff : 0x66ddff;
  const run = (width: number, alpha: number): void => {
    g.lineStyle(width, colour, alpha);
    g.beginPath();
    const first = zonePoint(half, 0);
    g.moveTo(first.x, first.y);
    for (let i = 1; i <= ZONE_STEPS; i += 1) {
      const p = zonePoint(half, i);
      g.lineTo(p.x, p.y);
    }
    g.strokePath();
  };
  if (hc) {
    run(9, 1);
  } else {
    run(20, 0.22);
    run(8, 0.9);
  }
  g.lineStyle(5, colour, 1);
  for (const [a, b] of zoneBars(half)) g.lineBetween(a.x, a.y, b.x, b.y);
}

/**
 * A dark disc in a soft ring of hot gas, seen face on. It sits at a focus of the oval, the one
 * away from the timing ring: Tachyon is fastest close to it and slowest far from it.
 */
function paintHole(g: Pen, hc: boolean): void {
  const { x, y } = HOLE;
  if (hc) {
    g.fillStyle(0x000000, 1);
    g.fillCircle(x, y, HOLE_R);
    g.lineStyle(4, 0xffffff, 1);
    g.strokeCircle(x, y, HOLE_R);
    g.lineStyle(3, 0xffffff, 1);
    g.strokeCircle(x, y, HOLE_R + 12);
    return;
  }
  // Thin see-through discs on top of each other: the glow grows warmer towards the middle.
  for (let r = GAS_R; r > 54; r -= 3) {
    g.fillStyle(0xd9822b, 0.035);
    g.fillCircle(x, y, r);
  }
  for (let r = 54; r > 42; r -= 3) {
    g.fillStyle(0xffa63d, 0.14);
    g.fillCircle(x, y, r);
  }
  g.lineStyle(10, 0xffbe4d, 0.95);
  g.strokeCircle(x, y, HOLE_R + 7);
  g.lineStyle(5, 0xffe08a, 1);
  g.strokeCircle(x, y, HOLE_R + 4);
  // Soft streaks of gas going round, each a little off the next. Three arcs, each shorter than
  // the last, so that both ends fade away.
  const streak = (r: number, from: number, to: number, width: number, colour: number): void => {
    for (let i = 0; i < 3; i += 1) {
      g.lineStyle(width, colour, 0.3);
      g.beginPath();
      g.arc(x, y, r, from + i * 0.2, to - i * 0.2);
      g.strokePath();
    }
  };
  streak(HOLE_R + 12, 0.1, 2.3, 3, 0xffd27a);
  streak(HOLE_R + 12, 3.2, 5.2, 3, 0xffd27a);
  streak(HOLE_R + 15, 1.9, 3.7, 2, 0xf0a045);
  streak(HOLE_R + 15, 5.0, 6.8, 2, 0xf0a045);
  streak(HOLE_R + 8, 1.4, 3.8, 3, 0xffffff);
  streak(HOLE_R + 8, 4.4, 6.1, 3, 0xffffff);
  // Nothing comes out of the middle: plain black, with a thin bright edge.
  g.fillStyle(0x000000, 1);
  g.fillCircle(x, y, HOLE_R);
  g.lineStyle(2, 0xfff8e0, 0.9);
  g.strokeCircle(x, y, HOLE_R + 1);
}

/**
 * The timing ring round the far point, with four pointers aimed into it: it is told apart by its
 * shape, not only its colour.
 */
function paintRing(g: Pen, r: number, hc: boolean): void {
  const colour = hc ? 0xffffff : 0x66ddff;
  if (!hc) {
    g.fillStyle(colour, 0.14);
    g.fillCircle(0, 0, r);
    g.lineStyle(10, colour, 0.22);
    g.strokeCircle(0, 0, r);
  }
  g.lineStyle(5, colour, 1);
  g.strokeCircle(0, 0, r);
  g.fillStyle(colour, 1);
  // On the slants, clear of the path, which runs straight up and down here.
  for (let i = 0; i < 4; i += 1) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const tip = r + 5;
    const back = r + POINTER - 3;
    g.fillTriangle(
      tip * cos,
      tip * sin,
      back * cos - 10 * sin,
      back * sin + 10 * cos,
      back * cos + 10 * sin,
      back * sin - 10 * cos,
    );
  }
}

/** The box round the timing ring of radius r. */
function ringBox(r: number): StillBox {
  const reach = Math.ceil(r + POINTER);
  return { x: -reach, y: -reach, width: reach * 2, height: reach * 2 };
}

/** Tachyon as the whole cast is drawn, with a little glow of his own. */
function paintTachyon(g: Pen, hc: boolean): void {
  const look = CAST_GLYPHS.tachyon;
  if (!hc) {
    for (let r = TACHYON_GLOW; r > TACHYON_R; r -= 2) {
      g.fillStyle(look.body, 0.05);
      g.fillCircle(0, 0, r);
    }
  }
  drawCastGlyph(g, 0, 0, TACHYON_R, look);
  if (hc) {
    g.lineStyle(3, 0xffffff, 1);
    g.strokeCircle(0, 0, TACHYON_R);
  }
}

export class TimingRingGame extends MiniGameScene {
  private state: TimingState = newTiming();
  private startedAt = 0;
  /** The orbit period last used to place Tachyon, so a period change can keep his phase. */
  private lastPeriod = orbitPeriodMs(false);
  /** How far into the orbit he was when the Menu paused the game; null while it runs. */
  private frozenMs: number | null = null;
  /** The picture of the orbit and the black hole. */
  private backdrop: Phaser.GameObjects.Image | null = null;
  private tachyon: Phaser.GameObjects.Image | null = null;
  private ring: Phaser.GameObjects.Image | null = null;
  /** The four pictures' handles, to paint them again when high contrast changes. */
  private backdropArt: StillArt | null = null;
  private zoneArt: StillArt | null = null;
  private ringArt: StillArt | null = null;
  private tachyonArt: StillArt | null = null;
  /** The radius the timing ring was last painted at, so it is painted only when that changes. */
  private ringPainted = 0;
  /** The window (state.windowMs) the lit stretch of path was last painted for; 0 = none. */
  private zonePainted = 0;
  /** html[data-high-contrast="true"]: read at build and on a live switch. */
  private highContrast = false;
  private msg: HTMLElement | null = null;
  private progress: HTMLElement | null = null;
  /** True from a miss until Retry: taps then do nothing, so the panel cannot rack up misses. */
  private waitingOnPanel = false;
  /** The focusable game group; Try again returns focus here. */
  private gameArea: HTMLElement | null = null;
  /** True once this attempt's free first mistimed tap has been spent (reset on retry). */
  private freeTryUsed = false;
  /** True once the win fade has been started, so a live switch can snap it. */
  private flashed = false;
  /** True while the words have their own scrolling box under the mission line. */
  private boxed = false;
  /** The mission line's own place and padding, kept while it is below the corner buttons. */
  private missionHome: { line: HTMLElement; top: string; padding: string } | null = null;

  constructor() {
    super(TIMING_SCENE_KEY);
  }

  init(data: MiniGameSceneData): void {
    super.init(data);
    this.state = newTiming(data.init.difficulty);
    this.startedAt = 0;
    this.frozenMs = null;
    this.lastPeriod = lapMs(this.miniInit.reducedMotion);
    this.waitingOnPanel = false;
    this.freeTryUsed = false;
    this.flashed = false;
    this.boxed = false;
    this.missionHome = null;
  }

  /* What each picture shows now, for the build and for any later repaint. */
  private readonly paintBackdrop: StillPaint = (g) => {
    paintOrbit(g, this.highContrast);
    paintHole(g, this.highContrast);
  };
  /** The lit stretch is a picture of its own, so it stays bright when the rest fades (shade). */
  private readonly paintLit: StillPaint = (g) => {
    // windowMs is for the normal lap, and a calm lap stretches it alike: the same stretch.
    // None once he is free: there is nothing left to aim for.
    if (this.zonePainted > 0) paintZone(g, this.zonePainted / ORBIT_MS, this.highContrast);
  };
  private readonly paintTimingRing: StillPaint = (g) =>
    paintRing(g, this.ringPainted, this.highContrast);
  private readonly paintHero: StillPaint = (g) => paintTachyon(g, this.highContrast);

  protected build(): void {
    this.highContrast =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
    this.zonePainted = this.state.windowMs;
    this.backdropArt = stillArt(this, 'orbit', ORBIT_BOX, this.paintBackdrop);
    this.backdrop = this.backdropArt.image;
    this.zoneArt = stillArt(this, 'zone', ORBIT_BOX, this.paintLit);
    const far = ovalPoint(FAR_PHASE);
    const radius = this.ringRadius();
    this.ringPainted = radius;
    this.ringArt = stillArt(this, 'ring', ringBox(radius), this.paintTimingRing);
    this.ring = this.ringArt.image.setPosition(far.x, far.y);
    const reach = TACHYON_GLOW + 2;
    this.tachyonArt = stillArt(
      this,
      'tachyon',
      { x: -reach, y: -reach, width: reach * 2, height: reach * 2 },
      this.paintHero,
    );
    this.tachyon = this.tachyonArt.image;
    this.startedAt = this.time.now;

    // The scene's input, not a full-screen zone: this one fires only for a press on the canvas,
    // so a click on a DOM button above it (Hint, Close) is never a tap.
    this.input.on('pointerdown', this.onTap, this);
    const onSpace = (e?: {
      repeat?: boolean;
      target?: unknown;
      preventDefault?(): void;
    }): void => {
      // Space on the scrolling box is a tap (and, held, nothing): it must not scroll the box.
      if (this.boxed && e?.target === this.gameArea) e?.preventDefault?.();
      if (e?.repeat) return;
      // Space on a focused button (Hint, Close, the miss panel) presses that button; it is not a tap.
      const target = e?.target as { tagName?: string } | null | undefined;
      if (target?.tagName === 'BUTTON') return;
      this.onTap();
    };
    this.input.keyboard?.on('keydown-SPACE', onSpace);
    this.onTeardown(() => {
      this.input.off('pointerdown', this.onTap, this);
      this.input.keyboard?.off('keydown-SPACE', onSpace);
    });

    this.buildDom();
    this.showProgress();
    this.say(this.miniInit.spec.howToPlay);
    this.watchSize();
    this.placeTachyon();
  }

  update(): void {
    if (this.frozenMs !== null) {
      // The first frame after the Menu: the time it was open does not count.
      this.startedAt = this.time.now - this.frozenMs;
      this.frozenMs = null;
    }
    if (!this.isFinished) this.placeTachyon();
  }

  private elapsed(): number {
    return this.frozenMs ?? this.time.now - this.startedAt;
  }

  /** Puts the orbit `ms` in, as of now, or of when the Menu closes. */
  private setElapsed(ms: number): void {
    this.startedAt = this.time.now - ms;
    if (this.frozenMs !== null) this.frozenMs = ms;
  }

  /**
   * Called when the Menu pauses the scene, among other times. The clock jumps over the pause on
   * the first frame after it, so the time into the orbit is held until then.
   */
  protected override releaseHeldInput(): void {
    if ((this as { sys?: Phaser.Scenes.Systems }).sys?.isPaused()) this.frozenMs = this.elapsed();
  }

  private ringRadius(): number {
    // Sized by the short calm lap: the long one would make the ring too big for its place.
    const lap = orbitPeriodMs(this.miniInit.reducedMotion);
    return Math.max(14, windowForPeriod(this.state.windowMs, lap) / 8);
  }

  /** Paints the lit stretch and the timing ring again when their sizes have changed. */
  private sizeRing(): void {
    const zone = this.state.status === 'escaped' ? 0 : this.state.windowMs;
    if (zone !== this.zonePainted) {
      this.zonePainted = zone;
      this.zoneArt?.repaint(this.paintLit);
    }
    const radius = this.ringRadius();
    if (radius === this.ringPainted) return;
    this.ringPainted = radius;
    this.ringArt?.repaint(this.paintTimingRing, ringBox(radius));
  }

  /** Orbit period now: longer under reduced motion (read live, so a switch applies at once). */
  private period(): number {
    return lapMs(this.miniInit.reducedMotion);
  }

  private placeTachyon(): void {
    if (!this.tachyon) return;
    const p = ovalPoint(phaseAt(this.elapsed(), this.period()));
    this.tachyon.setPosition(p.x, p.y);
  }

  private onTap(): void {
    if (this.isFinished || this.hintOpen || this.waitingOnPanel) return;
    if (this.state.status === 'escaped') return;
    const t = this.elapsed();
    const hit = isOnTime(this.state, t, this.period());
    const missHint = hintFor(this.state, t, this.period());
    this.state = tap(this.state, t, this.miniInit.difficulty, this.period());
    this.showProgress();
    this.sizeRing();
    if (this.state.status === 'escaped') {
      this.flash();
      this.say(WIN_LINE);
      const far = ovalPoint(FAR_PHASE);
      winSparkle(this, far.x, far.y, this.miniInit.reducedMotion);
      this.win();
      return;
    }
    if (hit) {
      // Notes count from 0; the winning tap returned above, so only the win cue is heard there.
      this.game.events.emit(SOUND_CUE_EVENT, progressNoteId(this.state.onTime - 1));
      this.say(timingOnTimeLine(this.state.onTime, TAPS_TO_ESCAPE));
      return;
    }
    this.say(missHint);
    if (!this.freeTryUsed) {
      // Free warm-up: hint only; progress and the widened window stay, nothing is reported.
      this.freeTryUsed = true;
      return;
    }
    this.waitingOnPanel = true;
    this.missed();
  }

  protected override playFocus(): HTMLElement | null {
    return this.gameArea;
  }

  protected resetAttempt(): void {
    // Space taps here: keep focus off the Hint button, which a browser would click on Space release.
    this.playFocus()?.focus();
    this.waitingOnPanel = false;
    this.freeTryUsed = false;
    // Progress and the widened window stay; only the orbit restarts.
    this.setElapsed(0);
    this.sizeRing();
    this.say(this.miniInit.spec.howToPlay);
  }

  protected override onReducedMotionChange(on: boolean): void {
    // Keep Tachyon's phase across the period change: re-anchor the start time (still time-based).
    // Re-anchor only when the period really changed (the hook can fire with an unchanged value).
    const next = lapMs(on);
    if (next !== this.lastPeriod) {
      this.setElapsed(phaseAt(this.elapsed(), this.lastPeriod) * next);
      this.lastPeriod = next;
      this.sizeRing();
    }
    if (!on || !this.ring || !this.flashed) return;
    // Snap a running fade to its reduced-motion end state; OFF restarts nothing.
    this.tweens.killTweensOf(this.ring);
    this.ring.setAlpha(0.4);
  }

  /** The menu has the game paused, so the pictures are painted again here and now. */
  protected override onHighContrastChange(on: boolean): void {
    this.highContrast = on;
    this.backdropArt?.repaint(this.paintBackdrop);
    this.zoneArt?.repaint(this.paintLit);
    this.ringArt?.repaint(this.paintTimingRing);
    this.tachyonArt?.repaint(this.paintHero);
  }

  /** A soft fade, never a hard flash; with reduced motion the change is instant. */
  private flash(): void {
    if (!this.ring) return;
    this.flashed = true;
    if (this.miniInit.reducedMotion) {
      this.ring.setAlpha(0.4);
      return;
    }
    this.tweens.add({
      targets: this.ring,
      alpha: 0.2,
      duration: 900,
      onComplete: () => {
        this.flashed = false;
      },
    });
  }

  private buildDom(): void {
    const root = this.trackDom(document.createElement('div'));
    root.setAttribute('data-timing-ui', '');
    root.style.cssText = `position:absolute;left:0;right:0;bottom:12px;text-align:center;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:none;`;
    introLine(this.miniInit.spec, root);
    const progress = document.createElement('p');
    progress.setAttribute('data-timing-progress', '');
    progress.style.cssText = 'margin:0 auto 4px;max-width:640px;font-weight:bold;';
    root.append(progress);
    this.progress = progress;
    const msg = document.createElement('p');
    msg.setAttribute('aria-live', 'polite');
    msg.style.cssText = `margin:0 auto 8px;max-width:${LINE_MAX}px;`;
    root.append(msg);
    this.mountOverlay(root);
    this.msg = msg;
    // A focusable group: the game's keys already work, so focus here changes nothing in play.
    root.setAttribute('tabindex', '0');
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', 'Timing game. Press the space bar or tap at the right moment.');
    root.focus();
    this.gameArea = root;
    // The box takes the pointer only while it scrolls; a press on its words is still a tap.
    root.addEventListener('pointerdown', (e) => {
      // Not one on its scroll bar.
      if (e.target === root && e.offsetX >= root.clientWidth) return;
      this.onTap();
    });
    this.onTeardown(() => {
      this.gameArea = null;
      this.missionHome = null;
      this.msg = null;
      this.progress = null;
      // The pictures take themselves away (stillArt).
      this.backdrop = this.tachyon = this.ring = null;
      this.backdropArt = this.zoneArt = this.ringArt = this.tachyonArt = null;
    });
  }

  private showProgress(): void {
    if (this.progress) {
      this.progress.textContent = timingProgressLine(this.state.onTime, TAPS_TO_ESCAPE);
    }
  }

  private say(text: string): void {
    if (this.msg) this.msg.textContent = text;
    this.fit();
    this.shade();
  }

  /**
   * Words that would rise into the mission line (large text in a small window) get a scrolling
   * box from under that line down to the top of the Privacy link. The box then stays until the
   * window or the text size changes, so it does not jump about as the lines change.
   */
  private fit(): void {
    const root = this.gameArea;
    if (!root) return;
    if (!this.boxed) {
      // Before measuring: a narrower message is a taller block.
      this.setMessageWidth(this.widthBesideLink(root));
      const mission = root.parentElement?.querySelectorAll<HTMLElement>('[data-mission]')[0];
      if (!mission) return;
      const top = mission.offsetTop + mission.offsetHeight;
      if (!(this.roomyTop(root) < top)) return;
      const bottom = this.privacyClearance(root);
      this.layOut(
        this.tooLow(root, top, bottom)
          ? this.dropMission(root, mission)
          : { top, bottom, left: 0, right: 0 },
      );
    }
    // The newest line is first in the box.
    root.scrollTop = 0;
  }

  /** Whether a box from `top` down to `bottom` px off the frame's edge would hold under 2 lines. */
  private tooLow(root: HTMLElement, top: number, bottom: number): boolean {
    const frame = root.parentElement?.getBoundingClientRect();
    if (!frame) return false;
    const font =
      typeof getComputedStyle === 'function' ? parseFloat(getComputedStyle(root).fontSize) : NaN;
    return frame.height - top - bottom < 2 * 1.2 * (font || 16);
  }

  /**
   * No room under the mission line (the largest text in a tiny window): it drops below the corner
   * buttons, where it can use the whole width and so is much shorter, and the words' box runs down
   * to the bottom edge, ending left of the Privacy link.
   */
  private dropMission(root: HTMLElement, mission: HTMLElement): Room {
    const frame = root.parentElement!.getBoundingClientRect();
    const corners = [
      ...root.parentElement!.querySelectorAll<HTMLElement>('[data-hint-button], [data-keep-going]'),
      document.querySelector?.<HTMLElement>(MENU_SELECTOR),
    ];
    const under = Math.max(
      mission.offsetTop,
      ...corners.map((button) => {
        const r = button?.getBoundingClientRect();
        return r ? r.top + r.height - frame.top : 0;
      }),
    );
    const { top, padding } = mission.style;
    this.missionHome = { line: mission, top, padding };
    mission.style.top = `${Math.ceil(under)}px`;
    mission.style.padding = `0 ${DROPPED_SIDE}px`;
    const link = document.getElementById?.('privacy-link')?.getBoundingClientRect();
    const inTheWay = !!link && link.top < frame.top + frame.height - 12;
    return {
      top: mission.offsetTop + mission.offsetHeight,
      bottom: 12,
      left: DROPPED_SIDE,
      right: inTheWay ? Math.ceil(frame.left + frame.width - link.left) + LINK_GAP : 0,
    };
  }

  /**
   * White words must stay easy to read: the bright picture fades back when large text reaches
   * over the black hole, from the mission line above or the game's own words below. The words also
   * get a dark edge there, and where they cross the lit stretch, whose ends can reach further.
   */
  private shade(): void {
    const root = this.gameArea;
    const mission = root?.parentElement?.querySelectorAll<HTMLElement>('[data-mission]')[0];
    const stage = this.game.canvas?.getBoundingClientRect?.();
    if (!root || !mission || !stage) return;
    /** A height in the game's 720 px picture, on screen. */
    const onScreen = (y: number): number => stage.top + (stage.height * y) / 720;
    const above = mission.getBoundingClientRect();
    const wordsTop = root.getBoundingClientRect().top;
    const reaches = ({ top, bottom }: { top: number; bottom: number }): boolean =>
      above.top + above.height > onScreen(top) || wordsTop < onScreen(bottom);
    const covered = reaches({ top: HOLE.y - GAS_R, bottom: HOLE.y + GAS_R });
    this.backdrop?.setAlpha(covered ? BEHIND_WORDS : 1);
    const onLit = this.zonePainted > 0 && reaches(zoneReach(this.zonePainted / ORBIT_MS));
    const halo = covered || onLit ? TEXT_HALO : '';
    root.style.textShadow = halo;
    mission.style.textShadow = halo;
  }

  /**
   * Where the usual block starts with a three-line message, so a short line is judged like a long
   * one: after a resize it must not settle back on the bottom edge and run under the Privacy link.
   */
  private roomyTop(root: HTMLElement): number {
    const msg = this.msg;
    if (!msg) return root.offsetTop;
    msg.style.minHeight = '3lh';
    const top = root.offsetTop;
    msg.style.minHeight = '';
    return top;
  }

  /** The scrolling box between `room`'s edges, or (null) the usual block on the bottom edge. */
  private layOut(room: Room | null): void {
    const { gameArea: root, msg, progress, missionHome } = this;
    if (!root || !msg || !progress) return;
    if (!room && missionHome) {
      const { line, top, padding } = missionHome;
      Object.assign(line.style, { top, padding });
      this.missionHome = null;
    }
    this.boxed = room !== null;
    // The box ends above the Privacy link, so it needs no room beside it.
    if (room) this.setMessageWidth(LINE_MAX);
    Object.assign(root.style, {
      top: room ? `${room.top}px` : '',
      bottom: room ? `${room.bottom}px` : '12px',
      left: room ? `${room.left}px` : '0',
      right: room ? `${room.right}px` : '0',
      display: room ? 'flex' : '',
      flexDirection: room ? 'column' : '',
      overflowY: room ? 'auto' : '',
      pointerEvents: room ? 'auto' : 'none',
      userSelect: room ? 'none' : '',
    });
    // On screen only: the line to act on, then the count, then the fact to scroll down to.
    msg.style.order = room ? '-2' : '';
    progress.style.order = room ? '-1' : '';
  }

  private setMessageWidth(px: number): void {
    if (this.msg) this.msg.style.maxWidth = `${px}px`;
  }

  /**
   * The widest the centred message can be on the bottom edge without running under the fixed
   * Privacy link: as far each side of the middle as the link's left edge.
   */
  private widthBesideLink(root: HTMLElement): number {
    if (typeof document.getElementById !== 'function') return LINE_MAX;
    const link = document.getElementById('privacy-link')?.getBoundingClientRect();
    const frame = root.parentElement?.getBoundingClientRect();
    // A link wholly below the frame (a tall window) is out of the words' way.
    if (!link || !frame || link.top >= frame.top + frame.height) return LINE_MAX;
    const beside = 2 * (link.left - LINK_GAP - frame.left) - frame.width;
    return Math.min(LINE_MAX, Math.floor(beside));
  }

  /** How far off the frame's bottom edge the box must end to stay above the fixed Privacy link. */
  private privacyClearance(root: HTMLElement): number {
    if (typeof document.getElementById !== 'function') return 12;
    const link = document.getElementById('privacy-link')?.getBoundingClientRect();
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
      this.shade();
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
    const stage = this.gameArea?.parentElement;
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
