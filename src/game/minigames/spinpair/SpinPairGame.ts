import Phaser from 'phaser';
import {
  ROUND_COUNT,
  advanceRound,
  answerSpin,
  beginInput,
  createSpinPair,
  playbackTiming,
  retryRound,
  roundRule,
  type Spin,
  type SpinDifficulty,
  type SpinPairState,
} from '../../../core/spinPair';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../../core/design';
import { HIT_CSS, uiFont } from '../../../core/uiScale';
import {
  SPIN_LINES,
  spinGoodLine,
  spinMoveLine,
  spinRoundLine,
  spinYourTurnLine,
} from '../../../story/miniGameLines';
import { CAST_GLYPHS, drawCastGlyph } from '../castGlyph';
import { introLine } from '../introLine';
import { MiniGameScene } from '../MiniGameScene';
import { stillArt, type StillArt, type StillBox, type StillPaint } from '../stillArt';
import { winSparkle } from '../winSparkle';

export const SPIN_SCENE_KEY = 'minigame-spin';

const CX = 640;
const REACH_PX = 110;
/**
 * Where her ring is drawn (game px), at what size, and where Tachyon sits (tx, ty). At normal
 * text in a roomy window the ring sits high, so the lit "down" dot ends above the words and the
 * "up" dot starts below the mission line.
 */
const MIDDLE = { x: CX, y: 230, k: 1, tx: CX + 270, ty: 230 };
/**
 * Large text, or any text in a small window, fills the middle of the stage, so the ring moves, a
 * little smaller, to the left.
 */
const SIDE = { x: 120, y: 320, k: 0.8, tx: 120, ty: 508 };
/** The radius of the Girl Tachyon (in the ring) and of Tachyon, at ring size 1. */
const HER_R = 44;
const YOUR_R = 34;
/** The lit dot's radius at ring size 1, and how much it swells at the height of the pulse. */
const DOT_PX = 22;
const DOT_SWELL = 0.3;
/** The lowest a middle ring draws (game px): its lit "down" dot, swollen. */
const MIDDLE_FOOT = MIDDLE.y + REACH_PX + DOT_PX * (1 + DOT_SWELL);
/** How far a spinner leans towards its spin, and how far it tips for a sideways one. */
const LEAN_PX = 14;
const TILT_DEG = 18;
/** The two curved arrows that hug a spinner: their circle, stroke and head. */
const ARC_R = 62;
const ARC_PX = 9;
const HEAD_LONG = 19;
const HEAD_WIDE = 26;
/** Width of the ring's column in game px; the words and buttons start after it. */
const SIDE_COLUMN = 240;
/** The gap under each line of words (CSS px). */
const LINE_GAP = 6;
/** Kept between the Hint button and the side ring's lit "up" dot (CSS px): a focus ring reaches 5px. */
const HINT_GAP = 6;
/**
 * The arrow buttons' looks, and the tighter ones for a row that would otherwise wrap left of the
 * Privacy link: first less space between them, then narrower ones (44px, never less).
 */
const ROOMY = { margin: '4px', side: 4, padding: '10px 16px', minWidth: HIT_CSS };
const TIGHT = { ...ROOMY, margin: '4px 1px', side: 1 };
const BUTTON_FITS = [ROOMY, TIGHT, { ...TIGHT, padding: '10px 4px', minWidth: '44px' }];
/** A focus ring reaches this far out of a button (CSS px); it stays off the Privacy link. */
const RING_PX = 5;
/** Pause after a finished round. */
const ROUND_PAUSE_MS = 900;
/** Where this game's text may start: clears its one-line mission, even wrapped to two. */
const SPIN_TOP = 'calc(6rem * var(--ui-scale,1))';
/** 720px at normal text; wider at larger sizes, so the lines do not stack so high. */
const LINE_WIDTH = 'max(720px,45rem)';

export const SPIN_GLYPH: Record<Spin, string> = { up: '↑', down: '↓', left: '←', right: '→' };
const OFFSET: Record<Spin, readonly [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};
const KEYS: readonly [string, Spin][] = [
  ['UP', 'up'],
  ['DOWN', 'down'],
  ['LEFT', 'left'],
  ['RIGHT', 'right'],
];

/** Degrees clockwise that turn a picture that points up towards each spin. */
const TURN: Record<Spin, number> = { up: 0, right: 90, down: 180, left: -90 };

const around = (r: number): StillBox => ({ x: -r, y: -r, width: 2 * r, height: 2 * r });
/** Holds both arrows of paintArrows: they sit at the sides, from a little above to below. */
const ARROWS_BOX: StillBox = { x: -78, y: -33, width: 156, height: 92 };

/**
 * Two curved arrows, one each side of a spinner at (0, 0), sweeping upwards. Turned by TURN,
 * they show any spin by their shape alone.
 */
function paintArrows(colour: number): StillPaint {
  return (g) => {
    g.fillStyle(colour, 1);
    for (const side of [1, -1]) {
      // Angles clockwise from the right: from low on the side up to just past the middle.
      const at = (a: number, r: number): { x: number; y: number } => ({
        x: side * r * Math.cos(a),
        y: r * Math.sin(a),
      });
      const from = Math.PI * 0.33;
      const to = -Math.PI * 0.03;
      const outer: { x: number; y: number }[] = [];
      const inner: { x: number; y: number }[] = [];
      for (let i = 0; i <= 16; i += 1) {
        const t = i / 16;
        const a = from + (to - from) * t;
        // Thin at the tail, full at the head.
        const half = (ARC_PX * (0.35 + 0.65 * t)) / 2;
        outer.push(at(a, ARC_R + half));
        inner.push(at(a, ARC_R - half));
      }
      g.fillPoints([...outer, ...inner.reverse()] as Phaser.Math.Vector2[], true);
      const base = at(to, ARC_R);
      const tip = {
        x: base.x + side * Math.sin(to) * HEAD_LONG,
        y: base.y - Math.cos(to) * HEAD_LONG,
      };
      const head = [at(to, ARC_R + HEAD_WIDE / 2), tip, at(to, ARC_R - HEAD_WIDE / 2)];
      g.fillPoints(head as Phaser.Math.Vector2[], true);
    }
  };
}

/** A block arrow pointing `dir`, inside a circle of radius r at (x, y). */
function blockArrow(x: number, y: number, r: number, dir: Spin): Phaser.Math.Vector2[] {
  const [dx, dy] = OFFSET[dir];
  // (across, along) with `along` towards dir.
  const shape: readonly (readonly [number, number])[] = [
    [0, 0.68],
    [0.6, 0.02],
    [0.23, 0.02],
    [0.23, -0.6],
    [-0.23, -0.6],
    [-0.23, 0.02],
    [-0.6, 0.02],
  ];
  return shape.map(([across, along]) => ({
    x: x + r * (along * dx - across * dy),
    y: y + r * (along * dy + across * dx),
  })) as Phaser.Math.Vector2[];
}

/** A character and the arrows round it. */
interface Spinner {
  readonly face: Phaser.GameObjects.Image;
  readonly arrows: Phaser.GameObjects.Image;
}

const ARROW_NAME: Record<Spin, string> = {
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
};

/** Mirror wording: the answer is "found" in the linked direction, never "you answer her". */
export function ruleLine(round: number): string {
  return roundRule(round) === 'copy' ? SPIN_LINES.ruleCopy : SPIN_LINES.ruleOpposite;
}

/**
 * Ch01 spin-pair: watch her spin (arrow glyph, position and a DOM line, never colour alone),
 * then give the linked spin with the arrow keys or four buttons. One wrong move gives a free
 * replay; a second miss uses the shared kind panel. Three rounds end in win().
 */
export class SpinPairGame extends MiniGameScene {
  private state!: SpinPairState;
  private awaitingRetry = false;
  private lit: Spin | null = null;
  private pulse = { k: 0 };
  private pending: Phaser.Time.TimerEvent[] = [];
  private gfx: Phaser.GameObjects.Graphics | null = null;
  private her: Spinner | null = null;
  private you: Spinner | null = null;
  /** The last right spin the player gave: Tachyon holds it until her next turn. */
  private found: Spin | null = null;
  private ring = MIDDLE;
  /** The words and buttons together; it starts to the right of a ring at the side. */
  private rootEl: HTMLElement | null = null;
  /** html[data-high-contrast="true"]: read at build and on a live switch. */
  private highContrast = false;
  /** Both spinners' arrows are one picture, painted again when high contrast changes. */
  private arrowsArt: StillArt | null = null;
  private moveLine: HTMLElement | null = null;
  private glyph: HTMLElement | null = null;
  private ruleEl: HTMLElement | null = null;
  private status: HTMLElement | null = null;
  /** The text block above the buttons; it scrolls only when the window cannot hold it. */
  private textEl: HTMLElement | null = null;
  private buttons: HTMLButtonElement[] = [];

  constructor() {
    super(SPIN_SCENE_KEY);
  }

  private get difficulty(): SpinDifficulty {
    return this.miniInit.difficulty === 'gentle' ? 'gentle' : 'normal';
  }

  protected build(): void {
    this.lit = null;
    this.found = null;
    this.pulse = { k: 0 };
    this.awaitingRetry = false;
    this.state = createSpinPair(this.miniInit.seed, this.difficulty);
    this.highContrast =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
    this.gfx = this.add.graphics();
    this.paintSpinners();
    this.buildDom();
    // Buttons are off while her spin plays, so the rule line holds focus until they wake.
    this.ruleEl?.focus();
    this.bindInput();
    this.placeRing();
    this.watchLayout();
    this.onTeardown(() => {
      this.clearPending();
      if (this.gfx?.scene) this.gfx.destroy();
      this.gfx = null;
      // The pictures take themselves away (stillArt).
      this.her = this.you = null;
      this.arrowsArt = null;
      this.moveLine = this.glyph = this.ruleEl = this.status = this.textEl = this.rootEl = null;
      this.buttons = [];
    });
    this.startPlayback();
  }

  /** The Girl Tachyon in the ring and Tachyon beside it, painted once. */
  private paintSpinners(): void {
    const arrows = stillArt(this, 'spin-arrows', ARROWS_BOX, this.arrowPaint());
    this.arrowsArt = arrows;
    const face = (name: string, r: number, id: 'tera' | 'tachyon'): Phaser.GameObjects.Image =>
      stillArt(this, name, around(r + 2), (g) => drawCastGlyph(g, 0, 0, r, CAST_GLYPHS[id])).image;
    this.her = { face: face('spin-her', HER_R, 'tera'), arrows: arrows.image };
    this.you = { face: face('spin-you', YOUR_R, 'tachyon'), arrows: arrows.copy() };
  }

  private arrowPaint(): StillPaint {
    return paintArrows(this.highContrast ? 0xffffff : 0xfff1a8);
  }

  /** The menu has the game paused, so the arrows and the ring are drawn again here and now. */
  protected override onHighContrastChange(on: boolean): void {
    this.highContrast = on;
    this.arrowsArt?.repaint(this.arrowPaint());
    this.draw();
  }

  protected resetAttempt(): void {
    this.awaitingRetry = false;
    // "Try it easier" changes the round lengths, so rebuild the current round at the new level.
    if (this.state.difficulty !== this.difficulty) {
      let s = createSpinPair(this.state.seed, this.difficulty);
      while (s.round < this.state.round) s = advanceRound({ ...s, phase: 'roundWon' });
      this.state = s;
    } else {
      this.state = retryRound(this.state);
    }
    this.startPlayback();
  }

  protected override onReducedMotionChange(on: boolean): void {
    if (on) {
      this.tweens.killTweensOf(this.pulse);
      this.pulse.k = 0;
    }
    this.draw();
  }

  // --- playback -----------------------------------------------------------------------------

  private clearPending(): void {
    for (const t of this.pending) t.remove();
    this.pending = [];
    this.tweens.killTweensOf(this.pulse);
    this.lit = null;
  }

  private later(ms: number, fn: () => void): void {
    const timer: Phaser.Time.TimerEvent = this.time.delayedCall(ms, () => {
      this.pending = this.pending.filter((t) => t !== timer);
      fn();
    });
    this.pending.push(timer);
  }

  /** Her spin plays back on timers (never per-frame counting). */
  private startPlayback(lead: string = SPIN_LINES.watchHer): void {
    this.clearPending();
    this.found = null;
    this.setButtonsEnabled(false);
    const { moveMs, onMs } = playbackTiming(this.state.difficulty);
    const seq = this.state.sequence;
    if (this.ruleEl)
      this.ruleEl.textContent = spinRoundLine(
        this.state.round,
        ROUND_COUNT,
        ruleLine(this.state.round),
      );
    this.say(lead);
    // A new round shows its rule first; a replay keeps "not quite" in view.
    if (lead === SPIN_LINES.watchHer) this.reveal(this.ruleEl);
    seq.forEach((dir, i) => {
      this.later((i + 1) * moveMs, () => this.showMove(i, dir));
      this.later((i + 1) * moveMs + onMs, () => this.hideMove());
    });
    this.later((seq.length + 1) * moveMs, () => {
      this.state = beginInput(this.state);
      this.setButtonsEnabled(true);
      this.buttons[0]?.focus();
      this.say(spinYourTurnLine(seq.length));
      this.draw();
    });
    this.draw();
  }

  private showMove(i: number, dir: Spin): void {
    this.tweens.killTweensOf(this.pulse);
    this.lit = dir;
    const total = this.state.sequence.length;
    if (this.moveLine) this.moveLine.textContent = spinMoveLine(i + 1, total, dir.toUpperCase());
    if (this.glyph) this.glyph.textContent = SPIN_GLYPH[dir];
    this.reveal(this.moveLine);
    // Reduced motion: only the highlight, no spin tween.
    if (!this.miniInit.reducedMotion) {
      this.pulse.k = 0;
      this.tweens.add({
        targets: this.pulse,
        k: 1,
        duration: playbackTiming(this.state.difficulty).onMs,
        onUpdate: () => this.draw(),
      });
    }
    this.draw();
  }

  private hideMove(): void {
    this.tweens.killTweensOf(this.pulse);
    this.lit = null;
    this.pulse.k = 0;
    if (this.glyph) this.glyph.textContent = '';
    this.draw();
  }

  // --- answering ----------------------------------------------------------------------------

  /** One path for keys and buttons. */
  private answer(dir: Spin): void {
    if (this.isFinished || this.awaitingRetry || this.state.phase !== 'input') return;
    const { state, result } = answerSpin(this.state, dir);
    this.state = state;
    switch (result) {
      case 'ok':
        this.showFound(dir);
        this.say(spinGoodLine(this.state.progress, this.state.sequence.length));
        break;
      case 'replay':
        this.startPlayback(SPIN_LINES.notQuiteReplay);
        break;
      case 'missed':
        this.showFound(null);
        this.awaitingRetry = true;
        this.setButtonsEnabled(false);
        this.say(SPIN_LINES.notQuiteRetry);
        this.missed();
        break;
      case 'roundWon':
        this.showFound(dir);
        this.roundDone();
        break;
      case 'won':
        this.showFound(dir);
        this.setButtonsEnabled(false);
        this.say(SPIN_LINES.matchedAll);
        winSparkle(this, this.ring.x, this.ring.y, this.miniInit.reducedMotion);
        this.win();
        break;
    }
  }

  private showFound(dir: Spin | null): void {
    this.found = dir;
    this.draw();
  }

  private roundDone(): void {
    this.setButtonsEnabled(false);
    this.say(SPIN_LINES.roundComplete);
    this.later(ROUND_PAUSE_MS, () => this.nextRound());
  }

  private nextRound(): void {
    this.state = advanceRound(this.state);
    this.startPlayback();
  }

  // --- drawing and DOM ----------------------------------------------------------------------

  private draw(): void {
    const g = this.gfx;
    if (!g) return;
    g.clear();
    // Her ring and Tachyon, linked. Position and arrow shapes carry the meaning.
    const hc = this.highContrast;
    const { x, y, k, tx, ty } = this.ring;
    const reach = REACH_PX * k;
    // High contrast: an opaque white ring on the dark background, not the dim grey one.
    g.lineStyle(4, hc ? 0xffffff : 0x8a8aa8, 1);
    g.strokeCircle(x, y, reach);
    this.drawLink(g, reach);
    const grow = this.miniInit.reducedMotion ? 1 : 0.6 + 0.4 * Math.sin(this.pulse.k * Math.PI);
    this.placeSpinner(this.her, x, y, k, this.lit, grow);
    this.placeSpinner(this.you, tx, ty, k, this.found, 1, YOUR_R / HER_R);
    if (this.lit) {
      const [dx, dy] = OFFSET[this.lit];
      g.fillStyle(0xffee88, 1);
      const r = DOT_PX * (1 + DOT_SWELL * grow) * k;
      g.fillCircle(x + dx * reach, y + dy * reach, r);
      if (hc) {
        g.lineStyle(4, 0xffffff, 1);
        g.strokeCircle(x + dx * reach, y + dy * reach, r);
      }
      g.fillStyle(0x10163a, 1);
      g.fillPoints(blockArrow(x + dx * reach, y + dy * reach, r, this.lit), true);
    }
  }

  /** A row of dots from her ring to Tachyon: the two are linked. */
  private drawLink(g: Phaser.GameObjects.Graphics, reach: number): void {
    const { x, y, k, tx, ty } = this.ring;
    const length = Math.hypot(tx - x, ty - y);
    const ux = (tx - x) / length;
    const uy = (ty - y) / length;
    g.fillStyle(0xffffff, this.highContrast ? 1 : 0.4);
    for (let d = reach + 36 * k; d <= length - 58 * k; d += 17 * k) {
      g.fillCircle(x + ux * d, y + uy * d, 3 * k);
    }
  }

  /** Upright and bare while it has no spin; leaning, tipped and arrowed while it has one. */
  private placeSpinner(
    who: Spinner | null,
    x: number,
    y: number,
    k: number,
    dir: Spin | null,
    grow: number,
    size = 1,
  ): void {
    if (!who) return;
    const [dx, dy] = dir ? OFFSET[dir] : [0, 0];
    const lean = LEAN_PX * grow * k * size;
    who.face
      .setPosition(x + dx * lean, y + dy * lean)
      .setScale(k)
      .setAngle(dx * TILT_DEG * grow);
    who.arrows
      .setPosition(x, y)
      .setScale(k * size)
      .setAngle(dir ? TURN[dir] : 0)
      .setVisible(dir !== null);
  }

  /**
   * The words are drawn over the canvas, so where they would reach the ring (from large text up,
   * or in a small window) the ring gets its own column.
   */
  private placeRing(): void {
    const root = this.rootEl;
    if (!root) return;
    const size = document.documentElement?.getAttribute?.('data-text-size');
    const large = size === 'large' || size === 'huge' || size === 'max';
    const side = large || this.wordsReachRing(root);
    this.ring = side ? this.sideRing(root.parentElement) : MIDDLE;
    root.style.left = side ? `${(SIDE_COLUMN / DESIGN_WIDTH) * 100}%` : '0';
    this.clearPrivacyLink();
  }

  /**
   * Keeps the buttons left of the fixed Privacy link (index.html), bottom right above the game.
   * They get tighter only where that is needed to keep them in one row: a second row would end
   * below a small window.
   */
  private clearPrivacyLink(): void {
    const pad = this.buttons[0]?.parentElement;
    if (!pad) return;
    const dress = ({ margin, padding, minWidth }: (typeof BUTTON_FITS)[number]): void => {
      for (const b of this.buttons) Object.assign(b.style, { margin, padding, minWidth });
    };
    // Measured as if nothing had moved, so the answer cannot flip between two calls.
    pad.style.paddingRight = '';
    dress(ROOMY);
    const link = document.getElementById?.('privacy-link')?.getBoundingClientRect();
    if (!link) return;
    const under = this.buttons.some((b) => {
      const r = b.getBoundingClientRect();
      return (
        r.right + RING_PX > link.left &&
        r.left < link.right &&
        r.bottom > link.top &&
        r.top < link.bottom
      );
    });
    if (!under) return;
    const reach = pad.getBoundingClientRect().right - link.left + RING_PX;
    for (const fit of BUTTON_FITS) {
      dress(fit);
      // The button's own side margin is part of the gap.
      pad.style.paddingRight = `${Math.ceil(reach - fit.side)}px`;
      if (this.buttons.every((b) => b.offsetTop === this.buttons[0]!.offsetTop)) return;
    }
    // No fit keeps one row: a second would end below the window, so the link gets no room.
    pad.style.paddingRight = '';
  }

  /** Whether the words, spread across the stage, would start above the foot of a middle ring. */
  private wordsReachRing(root: HTMLElement): boolean {
    const overlay = root.parentElement;
    const text = this.textEl;
    if (!overlay || !text) return false;
    const { left } = root.style;
    const scrolled = text.scrollTop;
    // Always measured across the stage: measured in the column, the two layouts could take turns.
    root.style.left = '0';
    // The move line is empty until her first move: leave room for it and the gap under it (an
    // empty line has neither), so the ring stays put then.
    const spare = this.moveLine?.textContent ? 0 : (this.status?.offsetHeight ?? 0) + LINE_GAP;
    const top = root.offsetTop - spare;
    root.style.left = left;
    text.scrollTop = scrolled;
    // The overlay covers the canvas exactly. Nothing measured (no layout) counts as room enough.
    return top < (MIDDLE_FOOT * overlay.clientHeight) / DESIGN_HEIGHT;
  }

  /**
   * The ring at the side, with Tachyon under it: set lower where a small window's Hint button, in
   * the top left corner, would reach down over the lit "up" dot.
   */
  private sideRing(overlay: HTMLElement | null): typeof SIDE {
    const hint = overlay?.querySelectorAll<HTMLElement>('[data-hint-button]')[0];
    if (!overlay || !hint) return SIDE;
    // Hidden at a miss and at the win: measured as if shown, so the ring stays put then.
    const { hidden } = hint;
    hint.hidden = false;
    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = hint;
    hint.hidden = hidden;
    // CSS px in one game px.
    const px = overlay.clientHeight / DESIGN_HEIGHT;
    const dot = DOT_PX * (1 + DOT_SWELL) * SIDE.k;
    const across =
      offsetLeft < (SIDE.x + dot) * px && offsetLeft + offsetWidth > (SIDE.x - dot) * px;
    if (!across) return SIDE;
    const down = (offsetTop + offsetHeight + HINT_GAP) / px - (SIDE.y - REACH_PX * SIDE.k - dot);
    return down > 0 ? { ...SIDE, y: SIDE.y + down, ty: SIDE.ty + down } : SIDE;
  }

  /** A text size change resizes the overlay; the scale manager reports moves it cannot see. */
  private watchLayout(): void {
    let frame = 0;
    const place = (): void => {
      this.placeRing();
      this.draw();
    };
    const schedule = (): void => {
      // A frame later: resizing what is observed inside an observer raises a window error.
      if (typeof requestAnimationFrame !== 'function') return place();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    };
    this.game.scale.on('resize', schedule);
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined' && this.rootEl) {
      observer = new ResizeObserver(schedule);
      // The buttons grow with every text size step, even when the block is at its full height.
      observer.observe(this.rootEl);
      const pad = this.buttons[0]?.parentElement;
      if (pad) observer.observe(pad);
    }
    this.onTeardown(() => {
      this.game.scale.off('resize', schedule);
      observer?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    });
  }

  private setButtonsEnabled(on: boolean): void {
    for (const b of this.buttons) b.disabled = !on;
  }

  private say(text: string): void {
    if (this.status) this.status.textContent = text;
    this.reveal(this.status);
  }

  /** Scrolls the text block to a line; does nothing while it all fits. */
  private reveal(el: HTMLElement | null): void {
    if (this.textEl && el) this.textEl.scrollTop = el.offsetTop ?? 0;
  }

  private makeButton(label: string, fn: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = `font:inherit;margin:${ROOMY.margin};padding:${ROOMY.padding};min-width:${ROOMY.minWidth};min-height:${HIT_CSS};pointer-events:auto;`;
    b.addEventListener('click', fn);
    return b;
  }

  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-spin-ui', '');
    root.style.cssText = `position:absolute;left:0;right:0;bottom:12px;max-height:calc(100% - 12px - ${SPIN_TOP});display:flex;flex-direction:column;text-align:center;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:none;`;
    const para = (attr: string, extra = ''): HTMLElement => {
      const p = document.createElement('p');
      p.setAttribute(attr, '');
      p.style.cssText = `margin:0 auto ${LINE_GAP}px;max-width:${LINE_WIDTH};${extra}`;
      return p;
    };
    const how = para('data-spin-how');
    how.style.font = `${uiFont(1)} sans-serif`;
    how.textContent = this.miniInit.spec.howToPlay;
    this.ruleEl = para('data-spin-rule');
    this.ruleEl.setAttribute('tabindex', '-1');
    this.moveLine = para('data-spin-move');
    // Grows with the window but not with the text size: it is already three times body text.
    const glyphSize = `min(${uiFont(3)}, calc(48px * var(--ui-scale,1)))`;
    this.glyph = para('data-spin-glyph', `font-size:${glyphSize};min-height:1.2em;`);
    this.glyph.setAttribute('aria-hidden', 'true');
    this.status = para('data-spin-status');
    // One polite region wraps the move line and the status so each is still announced.
    const live = document.createElement('div');
    live.setAttribute('aria-live', 'polite');
    live.append(this.moveLine, this.glyph, this.status);

    const pad = document.createElement('div');
    pad.style.cssText = 'flex:none;';
    this.buttons = KEYS.map(([, dir]) => {
      const b = this.makeButton(SPIN_GLYPH[dir], () => this.answer(dir));
      b.setAttribute('aria-label', `Spin ${dir}`);
      b.setAttribute('aria-keyshortcuts', ARROW_NAME[dir]);
      return b;
    });
    pad.append(...this.buttons);
    this.textEl = document.createElement('div');
    this.textEl.setAttribute('data-spin-text', '');
    this.textEl.style.cssText =
      'flex:0 1 auto;min-height:0;overflow-y:auto;position:relative;padding:0 calc(1rem - 16px);pointer-events:auto;';
    const intro = introLine(this.miniInit.spec, this.textEl, 'data-spin-intro');
    if (intro) intro.style.maxWidth = LINE_WIDTH;
    this.textEl.append(how, this.ruleEl, live);
    root.append(this.textEl, pad);
    this.rootEl = root;
    this.mountOverlay(root);
  }

  private bindInput(): void {
    const kb = this.input.keyboard;
    const handlers: [string, (e?: KeyboardEvent) => void][] = KEYS.map(([name, dir]) => [
      `keydown-${name}`,
      (e?: KeyboardEvent) => {
        if (e?.repeat) return; // a held arrow is one answer
        this.answer(dir);
      },
    ]);
    for (const [ev, fn] of handlers) kb?.on(ev, fn);
    this.onTeardown(() => {
      for (const [ev, fn] of handlers) kb?.off(ev, fn);
    });
  }
}
