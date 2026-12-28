import { BARCODE_LINES, barcodeRoundTwoLine } from '../../../story/miniGameLines';
import Phaser from 'phaser';
import {
  ELEMENT_IDS,
  ELEMENT_LINES_NM,
  ROUND_COUNT,
  judgePick,
  hintFor,
  makeRound,
  mysteryLines,
  type BarcodeRound,
  type Difficulty,
  type ElementId,
} from '../../../core/spectralLines';
import { uiFont } from '../../../core/uiScale';
import { MiniGameScene, MISSION_CLEAR, MISSION_TOP } from '../MiniGameScene';
import { winSparkle } from '../winSparkle';
import { CAPTION_CLEAR } from '../../ui/SoundCaption';
import { introLine } from '../introLine';
import { stillArt, type StillArt, type StillBox } from '../stillArt';
import { spectrumColour } from '../spectrum';

export const BARCODE_SCENE_KEY = 'minigame-barcode';

const WIDTH = 1280;
const HEIGHT = 720;
const NM_MIN = 380;
const NM_MAX = 700;
const X0 = 160;
const PX_PER_NM = 3;
// The round line sits above the star: at MISSION_CLEAR, or higher when large text needs it.
const STAR_Y = 180;
const STAR_H = 60;
const ROW_Y = 280;
const ROW_STEP = 40;
const ROW_H = 30;
/** Design y of the last strip's lower edge: the bottom text stays under it. */
const ROWS_END = ROW_Y + (ELEMENT_IDS.length - 1) * ROW_STEP + ROW_H;
/** `design` px of the 720px high stage, as CSS. */
const ofStageH = (design: number): string => `calc(var(--stage-h,720px) * ${design} / 720)`;
/** `design` px of the 1280px wide stage, as CSS. */
const ofStageW = (design: number): string => `calc(var(--stage-w,1280px) * ${design} / 1280)`;
// The sound caption's top and bottom edges: CAPTION_CLEAR adds a gap of 0.25rem to the bottom.
const CAPTION_TOP = 'max(0.75rem, env(safe-area-inset-top))';
const CAPTION_END = `calc(${CAPTION_CLEAR} - 0.25rem)`;
/**
 * In a small window at the largest text (a stage under 344px tall) the sound caption and the corner
 * buttons reach down over the star, so the text round it moves to the sides (T-2011) and the strips
 * narrow to pass between the buttons (T-2019). CSS has no "if": each product below is hugely
 * positive or negative, so one side of the min() wins.
 */
const CROWDED_FROM = ofStageH(144);
/** `past` where the CSS length `over` is above 0, else `usual`. */
const orPast = (over: string, usual: string, past: string): string =>
  `min(max(${usual}, calc((${over}) * 9999)), max(${past}, calc((${over}) * -9999)))`;
/** `tight` when crowded, else `usual`. */
const orTight = (usual: string, tight: string): string =>
  orPast(`${CAPTION_END} - ${CROWDED_FROM}`, usual, tight);
/**
 * Keep going's right and bottom edges where it wraps to two lines: .5rem in and down, then
 * MiniGameScene's max width across, and two lines of its font with 8px of padding and border down.
 */
const KEEP_RIGHT = 'max(calc(2.5rem + 43px), calc(3rem * var(--ui-scale,1) + 1rem - 5px))';
const KEEP_END = `calc(.5rem + max(44px, calc(${uiFont(2.34)} + 8px)))`;
/**
 * Caps for text squeezed between the canvas art. --ui-scale stops shrinking under 960px wide while
 * the art does not, so each cap also follows the canvas itself; none bites from 960px up, except
 * that strip names never follow the text size past their row. The second value in a max() is the
 * normal text size, which is never made smaller.
 */
const TEXT_CAPS = [
  // Two lines of a strip name fit one row, and the widest fits the column beside the strips.
  `--barcode-name-cap:min(calc(17px * var(--ui-scale,1)), ${ofStageW(18)})`,
  // The round line fits under the mission.
  `--barcode-round-cap:min(calc(32px * var(--ui-scale,1)), max(${ofStageH(36)}, calc(20px * var(--ui-scale,1))))`,
  // The ruler numbers stay off the first strip.
  `--barcode-ruler-cap:${ofStageW(28)}`,
  // The bottom text and buttons: 30px at 960x540 (the largest size there), 16px at 640x360.
  `--barcode-text-cap:max(calc(var(--stage-h,720px) * 56 / 720 - 12px), calc(20px * var(--ui-scale,1)))`,
  '',
].join(';');
/** Buttons keep their usual size, but in a small window never grow past the space there. */
const HIT_CAPPED_CSS = `max(44px, min(calc(2.75rem * var(--ui-scale,1)), ${ofStageH(88)}))`;
/**
 * A button's side padding and margin. Each next, tighter pair is used only when the row would wrap:
 * a second row leaves no room between the strips and the buttons at 480x270 (T-1990).
 */
const BUTTON_FITS = [
  ['16px', '4px'],
  ['8px', '2px 4px'],
  ['6px', '2px'],
  ['4px', '2px 1px'], // the largest text, where the Privacy link is wider
] as const;
const [BUTTON_PAD, BUTTON_MARGIN] = BUTTON_FITS[0];
/** Accessible name of the text block while it scrolls (draft for owner). */
const TEXT_BLOCK_LABEL = 'Instructions and messages';
/** 720px at normal text; wider at larger sizes, so the bottom lines do not stack so high. */
const LINE_WIDTH = 'max(720px,45rem)';
/** One element's lines closer than this (nm) are a doublet: sodium's 589.0 and 589.6 (0.6 apart). */
const DOUBLET_NM = 1.5;
/** Pixels between the two strokes of a doublet, so the pair never merges into one blur. */
export const DOUBLET_GAP_PX = 10;
const FADE_MS = 220;

const NAMES: Record<ElementId, string> = {
  hydrogen: 'Hydrogen',
  helium: 'Helium',
  sodium: 'Sodium',
  calcium: 'Calcium',
};
const KEY_EVENTS = ['ONE', 'TWO', 'THREE', 'FOUR'] as const;
const RULER_NM = [400, 450, 500, 550, 600, 650, 700];

export interface LineMark {
  /** Wavelengths drawn in this mark: one line, or two for a doublet. */
  readonly nm: readonly number[];
  /** Stroke x positions (canvas px), one per wavelength. */
  readonly xs: readonly number[];
}

const xOf = (nm: number): number => X0 + (nm - NM_MIN) * PX_PER_NM;
/** Width of every strip, in design px. */
const SPAN = (NM_MAX - NM_MIN) * PX_PER_NM;

/** Where the strips run. All of them and the nm scale share it, so the lines stay level. */
interface Strip {
  readonly x: number;
  readonly w: number;
}
const WIDE: Strip = { x: X0, w: SPAN };
/** Crowded: right of Keep going and left of Menu, which reach x 328 and 1035 at 480x270. */
const NARROW: Strip = { x: 350, w: 660 };
/** An x on the wide strips, moved to the same wavelength on `s`. */
const xOn = (s: Strip, x: number): number => x + (s.x - X0) + (x - X0) * (s.w / SPAN - 1);

/** Both lines are one element's own: helium's 587.6 is near sodium's 589.0 but is not its pair. */
const oneElement = (a: number, b: number): boolean =>
  ELEMENT_IDS.some((e) => ELEMENT_LINES_NM[e].includes(a) && ELEMENT_LINES_NM[e].includes(b));

/**
 * Groups lines into marks: two lines of one element under 1.5 nm apart become one doublet drawn with
 * a clear gap. So a line sits at the same place in the star as in its element row.
 */
export function layoutLines(nms: readonly number[]): LineMark[] {
  const sorted = [...nms].sort((a, b) => a - b);
  const marks: LineMark[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i]!;
    const b = sorted[i + 1];
    if (b !== undefined && b - a < DOUBLET_NM && oneElement(a, b)) {
      const cx = xOf((a + b) / 2);
      marks.push({ nm: [a, b], xs: [cx - DOUBLET_GAP_PX / 2, cx + DOUBLET_GAP_PX / 2] });
      i++;
    } else {
      marks.push({ nm: [a], xs: [xOf(a)] });
    }
  }
  return marks;
}

type Gfx = Phaser.GameObjects.Graphics;

/** The dark lines, and near black rather than pure black on the rainbow. */
export const INK = 0x0b0714;
/** Lines on the rainbow stop this far above its lower edge, leaving room for a doublet's bracket. */
const BRACKET_ROOM = 6;
const PALE_RIM = 0xcfd8ff;

function strokeMarks(g: Gfx, s: Strip, y: number, h: number, nms: readonly number[]): void {
  for (const m of layoutLines(nms)) {
    // The mark moves whole: a doublet keeps its gap on a narrow strip.
    const mid = (m.xs[0]! + m.xs.at(-1)!) / 2;
    const xs = m.xs.map((x) => x + (xOn(s, mid) - mid));
    for (const x of xs) g.lineBetween(x, y, x, y + h);
    if (xs.length === 2) {
      // Bracket under a doublet: two lines, one pair.
      g.lineBetween(xs[0]!, y + h + 3, xs[1]!, y + h + 3);
    }
  }
}

/** A strip of starlight with round corners and its dark lines. */
function paintSpectrum(
  g: Gfx,
  s: Strip,
  y: number,
  h: number,
  r: number,
  nms: readonly number[],
): void {
  // One px columns: generateTexture leaves out gradient fills.
  for (let i = 0; i < s.w; i++) {
    const fromEnd = Math.min(i + 0.5, s.w - i - 0.5);
    const inset = fromEnd < r ? r - Math.sqrt(r * r - (r - fromEnd) ** 2) : 0;
    g.fillStyle(spectrumColour(NM_MIN + (i + 0.5) / (s.w / (NM_MAX - NM_MIN))), 1);
    g.fillRect(s.x + i, y + inset, 1, h - 2 * inset);
  }
  // One soft light from above and one soft shade below, as on a rounded toy.
  g.fillStyle(0xffffff, 0.28).fillRoundedRect(s.x + 5, y + 2, s.w - 10, h * 0.2, h * 0.1);
  g.fillStyle(INK, 0.1).fillRoundedRect(s.x + 5, y + h * 0.8, s.w - 10, h * 0.16, h * 0.08);
  g.lineStyle(3, INK, 1);
  strokeMarks(g, s, y, h - BRACKET_ROOM, nms);
}

/** Pixels of frame round the mystery star's light. */
const STAR_PAD = 6;
/** The star's strip, its glow and the four empty element rows never move apart: one picture. */
const stageBox = (s: Strip): StillBox => ({
  x: s.x - 14,
  y: STAR_Y - 14,
  width: s.w + 28,
  height: ROWS_END + 4 - (STAR_Y - 14),
});
/** A picked row and its bright rim, round y 0 at the row's top. */
const rowBox = (s: Strip): StillBox => ({ x: s.x - 6, y: -5, width: s.w + 12, height: ROW_H + 10 });

function paintStage(g: Gfx, s: Strip, mystery: readonly number[]): void {
  const frame = (pad: number): [number, number, number, number] => [
    s.x - pad,
    STAR_Y - pad,
    s.w + 2 * pad,
    STAR_H + 2 * pad,
  ];
  // A faint glow: this strip is the light of a star.
  for (const pad of [13, 11, 9]) {
    g.fillStyle(0xbcd0ff, 0.06).fillRoundedRect(...frame(pad), pad + 10);
  }
  g.fillStyle(0x15101f, 1).fillRoundedRect(...frame(STAR_PAD), 15);
  g.lineStyle(2, PALE_RIM, 1).strokeRoundedRect(...frame(STAR_PAD), 15);
  paintSpectrum(g, s, STAR_Y, STAR_H, 10, mystery);
  // The scale: a tick over each ruler number.
  g.fillStyle(PALE_RIM, 1);
  for (const nm of RULER_NM) g.fillRect(xOn(s, xOf(nm)) - 1, STAR_Y + STAR_H, 2, STAR_PAD + 2);
  // Empty framed rows, one for each element; a picked element's light fills its row.
  ELEMENT_IDS.forEach((_, i) => {
    const y = ROW_Y + i * ROW_STEP - 3;
    g.fillStyle(0x222747, 1).fillRoundedRect(s.x - 4, y, s.w + 8, ROW_H + 6, 11);
    g.fillStyle(INK, 0.35).fillRoundedRect(s.x, y + 3, s.w, 7, 3.5);
    g.lineStyle(2, 0x6d77ae, 1).strokeRoundedRect(s.x - 4, y, s.w + 8, ROW_H + 6, 11);
  });
}

/** A picked element: its own dark lines in the same light, inside a bright rim. */
function paintRow(g: Gfx, s: Strip, e: ElementId): void {
  paintSpectrum(g, s, 0, ROW_H, 8, ELEMENT_LINES_NM[e]);
  g.lineStyle(3, 0xffe9a8, 1).strokeRoundedRect(s.x - 2.5, -2.5, s.w + 5, ROW_H + 5, 10);
}

/** The baked pictures. None in high contrast, which is drawn plainly. */
interface Art {
  readonly stage: StillArt;
  /** One picked row for each of ELEMENT_IDS, shown only while picked. */
  readonly rows: readonly StillArt[];
  /** The mystery lines the stage was last painted with. */
  lines: string;
  /** Where the strips were last painted. */
  strip: Strip;
}

const pct = (v: number, of: number): string => `${((v / of) * 100).toFixed(2)}%`;
/** A font size that follows the text size only up to one of the TEXT_CAPS. */
const capped = (rem: number, cap: string): string => `min(${uiFont(rem)}, var(${cap}))`;

/**
 * Ch04 Starlight Barcode: the star's dark lines say what it is made of. The strips are still
 * pictures of the rainbow with those lines (black and white in high contrast); the ruler numbers,
 * row labels and buttons are DOM text. Each element has its own row, so position and a label
 * (never colour) tell the elements apart. Keys 1-4 toggle,
 * Enter checks. A wrong answer is a kind miss with a hint; nobody loses for good.
 */
export class StarBarcodeGame extends MiniGameScene {
  private round!: BarcodeRound;
  private picked: ElementId[] = [];
  private awaitingRetry = false;
  /** 1 or 2. Only the last round of the difficulty wins. */
  private roundNo = 1;
  private roundLine: HTMLElement | null = null;
  private lastToggled: ElementId | null = null;
  private fade = { k: 1 };
  /** High contrast only: the plain strips. */
  private gfx: Gfx | null = null;
  private art: Art | null = null;
  private strip = WIDE;
  /** An empty box with a width only while the window is crowded, so the art can follow the CSS. */
  private probe: HTMLElement | null = null;
  /** html[data-high-contrast="true"], read at build and kept up to date while running. */
  private highContrast = false;
  private status: HTMLElement | null = null;
  /** The text block above the buttons; it scrolls only when the space under the strips is short. */
  private textEl: HTMLElement | null = null;
  /** True while the text block scrolls and so is a named Tab stop. */
  private textTabStop = false;
  private buttons = new Map<ElementId, HTMLButtonElement>();
  private checkButton: HTMLButtonElement | null = null;
  private padEl: HTMLElement | null = null;

  constructor() {
    super(BARCODE_SCENE_KEY);
  }

  private get difficulty(): Difficulty {
    return this.miniInit.difficulty === 'gentle' ? 'gentle' : 'normal';
  }

  protected build(): void {
    this.picked = [];
    this.awaitingRetry = false;
    this.roundNo = 1;
    this.lastToggled = null;
    this.fade = { k: 1 };
    this.buttons = new Map();
    this.checkButton = null;
    this.status = null;
    this.textEl = null;
    this.padEl = null;
    this.textTabStop = false;
    this.roundLine = null;
    this.strip = WIDE;
    this.round = makeRound(this.miniInit.seed, this.difficulty, this.roundNo);
    this.highContrast =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
    this.paintLook();
    this.buildDom();
    this.bindInput();
    this.buttons.get(ELEMENT_IDS[0]!)?.focus();
    this.onTeardown(() => {
      this.tweens.killTweensOf(this.fade);
      this.dropLook();
      this.status = this.textEl = this.padEl = this.checkButton = this.roundLine = null;
      this.probe = null;
      this.buttons = new Map();
    });
    this.say(this.roundIntroText());
    this.syncStrip();
    this.draw();
  }

  protected resetAttempt(): void {
    this.awaitingRetry = false;
    this.picked = [];
    this.lastToggled = null;
    this.tweens.killTweensOf(this.fade);
    this.fade.k = 1;
    // "Try it easier" means a simpler star (one element, one round). Otherwise the round stays.
    if (this.round.difficulty !== this.difficulty) {
      this.roundNo = 1;
      this.round = makeRound(this.miniInit.seed, this.difficulty, this.roundNo);
    }
    this.syncButtons();
    this.say(this.roundIntroText());
    this.draw();
    // The retry panel held focus; hand it back to the first element button.
    this.buttons.get(ELEMENT_IDS[0]!)?.focus();
  }

  protected override onReducedMotionChange(on: boolean): void {
    if (on) {
      this.tweens.killTweensOf(this.fade);
      this.fade.k = 1;
    }
    this.draw();
  }

  /** The Menu pauses the scene, so the look is changed and drawn here and now. */
  protected override onHighContrastChange(on: boolean): void {
    this.highContrast = on;
    this.dropLook();
    this.paintLook();
    this.draw();
  }

  private get totalRounds(): number {
    return ROUND_COUNT[this.difficulty];
  }

  /** Draft for owner. Gentle has one round, so it shows no round line. */
  private roundText(): string {
    if (this.totalRounds < 2) return '';
    return this.roundNo === 1 ? 'Round 1 of 2' : 'Round 2 of 2: a busier star';
  }

  private roundIntroText(): string {
    const n = this.round.elements.length;
    return `This star's dark lines come from ${n} ${n === 1 ? 'element' : 'elements'}. Its dark lines are its barcode. Pick the matches, then press Check.`;
  }

  // --- play ---------------------------------------------------------------------------------

  private toggle(e: ElementId): void {
    if (this.isFinished || this.awaitingRetry) return;
    this.picked = this.picked.includes(e)
      ? this.picked.filter((p) => p !== e)
      : [...this.picked, e];
    this.lastToggled = e;
    this.syncButtons();
    // Live read: reduced motion may have changed since build().
    this.tweens.killTweensOf(this.fade);
    if (this.miniInit.reducedMotion) {
      this.fade.k = 1;
    } else {
      this.fade.k = 0;
      this.tweens.add({
        targets: this.fade,
        k: 1,
        duration: FADE_MS,
        onUpdate: () => this.draw(),
      });
    }
    this.draw();
  }

  private check(): void {
    if (this.isFinished || this.awaitingRetry) return;
    if (this.picked.length === 0) {
      this.say(BARCODE_LINES.pickFirst);
      return;
    }
    const verdict = judgePick(this.round, this.picked);
    if (verdict.correct && this.roundNo < this.totalRounds) {
      // Round 1 won: on to a busier star. Held Enter never reaches here (repeat is ignored).
      this.roundNo += 1;
      this.round = makeRound(this.miniInit.seed, this.difficulty, this.roundNo);
      this.picked = [];
      this.lastToggled = null;
      this.tweens.killTweensOf(this.fade);
      this.fade.k = 1;
      this.syncButtons();
      this.say(barcodeRoundTwoLine(this.round.elements.length));
      this.draw();
      this.buttons.get(ELEMENT_IDS[0]!)?.focus();
      return;
    }
    if (verdict.correct) {
      this.say(BARCODE_LINES.won);
      this.setEnabled(false);
      winSparkle(
        this,
        this.strip.x + this.strip.w / 2,
        STAR_Y + STAR_H / 2,
        this.miniInit.reducedMotion,
      );
      this.win();
      return;
    }
    this.awaitingRetry = true;
    this.setEnabled(false);
    this.say(this.missLine(verdict.extra.length > 0));
    this.missed();
  }

  /** A kind hint: where the unexplained lines sit, or a nudge that one pick adds too much. */
  private missLine(hasExtra: boolean): string {
    const { unmatchedNm } = hintFor(this.round, this.picked);
    const near =
      unmatchedNm.length > 0
        ? ` Look near ${Math.round(unmatchedNm[0]!)} nm (nanometres: the length of a light wave, which sets its colour).`
        : '';
    const extra = hasExtra ? ' One of your picks adds a line the star does not have.' : '';
    return `Not quite, and that is fine.${extra}${near} Try again when you are ready.`;
  }

  // --- drawing and DOM ----------------------------------------------------------------------

  /** The strips for the current look: plain Graphics in high contrast, else baked pictures. */
  private paintLook(): void {
    if (this.highContrast) this.gfx = this.add.graphics();
    else this.art = this.paintArt();
  }

  private dropLook(): void {
    if (this.gfx?.scene) this.gfx.destroy();
    this.gfx = null;
    for (const art of this.art ? [this.art.stage, ...this.art.rows] : []) art.destroy();
    this.art = null;
  }

  private paintArt(): Art {
    const lines = mysteryLines(this.round);
    const strip = this.strip;
    const stage = stillArt(this, 'barcode-stage', stageBox(strip), (g) =>
      paintStage(g, strip, lines),
    );
    stage.image.setDepth(-2);
    const rows = ELEMENT_IDS.map((e, i) => {
      const row = stillArt(this, `barcode-row-${e}`, rowBox(strip), (g) => paintRow(g, strip, e));
      row.image
        .setPosition(0, ROW_Y + i * ROW_STEP)
        .setDepth(-1)
        .setVisible(false);
      return row;
    });
    return { stage, rows, lines: lines.join(), strip };
  }

  /** How solid a picked row is: the one just picked fades in. */
  private rowAlpha(e: ElementId): number {
    return this.lastToggled === e && !this.miniInit.reducedMotion ? this.fade.k : 1;
  }

  private draw(): void {
    if (this.roundLine) this.roundLine.textContent = this.roundText();
    if (this.gfx) this.drawPlain(this.gfx);
    const art = this.art;
    if (!art) return;
    // Pictures are painted again only for a new round's star, or where the window moves the strips.
    const lines = mysteryLines(this.round);
    const strip = this.strip;
    const moved = art.strip !== strip;
    if (moved) {
      ELEMENT_IDS.forEach((e, i) =>
        art.rows[i]!.repaint((g) => paintRow(g, strip, e), rowBox(strip)),
      );
    }
    if (moved || art.lines !== lines.join()) {
      art.lines = lines.join();
      art.strip = strip;
      art.stage.repaint((g) => paintStage(g, strip, lines), stageBox(strip));
    }
    ELEMENT_IDS.forEach((e, i) => {
      art.rows[i]!.image.setVisible(this.picked.includes(e)).setAlpha(this.rowAlpha(e));
    });
  }

  /** High contrast: white bands, black lines and white outlines. */
  private drawPlain(g: Gfx): void {
    g.clear();
    const s = this.strip;
    // The mystery star: white band, black lines.
    g.fillStyle(0xffffff, 1);
    g.fillRect(s.x, STAR_Y, s.w, STAR_H);
    g.lineStyle(3, 0x000000, 1);
    // Room under the lines, so a pair's bracket shows on the white band.
    strokeMarks(g, s, STAR_Y, STAR_H - BRACKET_ROOM, mysteryLines(this.round));
    // One row per element: the row is the label, so colour is never the only cue.
    ELEMENT_IDS.forEach((e, i) => {
      const y = ROW_Y + i * ROW_STEP;
      const on = this.picked.includes(e);
      g.fillStyle(on ? 0xffffff : 0x303030, 1);
      g.fillRect(s.x, y, s.w, ROW_H);
      if (!on) {
        g.lineStyle(2, 0xffffff, 1);
        g.strokeRect(s.x, y, s.w, ROW_H);
        return;
      }
      g.lineStyle(3, 0x000000, this.rowAlpha(e));
      strokeMarks(g, s, y, ROW_H - BRACKET_ROOM, ELEMENT_LINES_NM[e]);
    });
  }

  private setEnabled(on: boolean): void {
    for (const b of this.buttons.values()) b.disabled = !on;
    if (this.checkButton) this.checkButton.disabled = !on;
  }

  private syncButtons(): void {
    for (const [e, b] of this.buttons)
      b.setAttribute('aria-pressed', String(this.picked.includes(e)));
    this.setEnabled(true);
  }

  private say(text: string): void {
    if (!this.status) return;
    this.status.textContent = text;
    this.showMessage();
  }

  private showMessage(): void {
    if (!this.status || !this.textEl) return;
    // Scrolls just far enough to show the whole message (or its start, if it is taller than the
    // block), so as much of the how-to-play above it as possible stays on screen.
    const { offsetTop = 0, offsetHeight = 0 } = this.status;
    const below = offsetTop + offsetHeight - (this.textEl.clientHeight ?? 0);
    this.textEl.scrollTop = Math.min(offsetTop, Math.max(0, below));
  }

  private makeButton(label: string, fn: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = `font:inherit;margin:${BUTTON_MARGIN};padding:10px ${BUTTON_PAD};min-width:${HIT_CAPPED_CSS};min-height:${HIT_CAPPED_CSS};pointer-events:auto;`;
    // A held Enter or Space repeats the click on a focused button; swallow the repeats.
    // Registered before click: some test fakes keep only the last listener.
    b.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
    });
    b.addEventListener('click', fn);
    return b;
  }

  private label(text: string, css: string, size = uiFont(0.85)): HTMLElement {
    const el = document.createElement('div');
    el.style.cssText = `position:absolute;color:#fff;font-size:${size};line-height:1.1;${css}`;
    el.textContent = text;
    return el;
  }

  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-barcode-ui', '');
    root.style.cssText = `position:absolute;left:0;right:0;top:0;bottom:0;color:#fff;font:${capped(1.25, '--barcode-text-cap')} sans-serif;pointer-events:none;${TEXT_CAPS}`;

    const roundLine = document.createElement('p');
    roundLine.setAttribute('data-barcode-round', '');
    // Crowded, how far down the line moves: under Menu.
    const below = `calc(${ofStageH(60)} + 1.25em)`;
    // 1.25em is the line's own height, so large text ends above the star, clear of the ruler.
    // Crowded, it wraps in the column right of the star and rows, under Menu.
    roundLine.style.cssText = `position:absolute;left:${orTight('0px', pct(NARROW.x + NARROW.w + STAR_PAD, WIDTH))};right:0;top:min(${MISSION_CLEAR}, calc(${pct(STAR_Y, HEIGHT)} - 1.25em));margin:0;margin-top:${orTight('0px', below)};text-align:center;font-size:${capped(1.25, '--barcode-round-cap')};`;
    this.roundLine = roundLine;
    root.append(roundLine);

    // Ruler numbers in nanometres, under the star band.
    const ruler = document.createElement('div');
    ruler.setAttribute('data-barcode-ruler', '');
    for (const nm of RULER_NM) {
      const t = this.label(
        String(nm),
        // Crowded, 700 ends at its tick, clear of the round line beside the star.
        `left:${orTight(pct(xOf(nm), WIDTH), pct(xOn(NARROW, xOf(nm)), WIDTH))};top:${pct(STAR_Y + STAR_H + 8, HEIGHT)};transform:translateX(${nm === 700 ? orTight('-50%', '-100%') : '-50%'});`,
        capped(0.85, '--barcode-ruler-cap'),
      );
      ruler.append(t);
    }
    const nameSize = capped(0.85, '--barcode-name-cap');
    const unitLeft = `max(${pct(X0, WIDTH)}, 4rem)`;
    // Above 0 only if Keep going reaches the unit label both across and down: huge text in a window
    // about 480x270 (T-2023). The unit then ends left of the strips, level with the ruler numbers.
    const covered = `min(${KEEP_RIGHT} - max(${ofStageW(X0)}, 4rem), ${KEEP_END} - ${ofStageH(STAR_Y - 28)})`;
    const offButton = (usual: string, moved: string): string => orPast(covered, usual, moved);
    // The column left of the strips, where their names end.
    const beside = orTight(pct(X0 - 10, WIDTH), pct(NARROW.x - 10, WIDTH));
    ruler.append(
      this.label(
        'nanometres (nm)',
        // At least 4rem in, clear of Hint and, but for `covered`, Keep going (T-1864).
        // Crowded, it ends left of the ruler numbers, under the star's label.
        `left:${orTight(offButton(unitLeft, pct(X0 - 10, WIDTH)), pct(NARROW.x - 10, WIDTH))};top:${orTight(offButton(pct(STAR_Y - 28, HEIGHT), pct(STAR_Y + 76, HEIGHT)), pct(STAR_Y + 76, HEIGHT))};transform:translateX(${orTight(offButton('0%', '-100%'), '-100%')});`,
        nameSize,
      ),
    );
    ruler.append(
      this.label(
        'The mystery star',
        `left:0;width:${beside};top:${orTight(pct(STAR_Y + 18, HEIGHT), pct(STAR_Y + 54, HEIGHT))};text-align:right;`,
        nameSize,
      ),
    );
    root.append(ruler);
    const probe = document.createElement('div');
    probe.setAttribute('data-barcode-crowded', '');
    probe.style.cssText = `position:absolute;width:${orTight('0px', '2px')};height:0;`;
    this.probe = probe;
    root.append(probe);

    // Row labels: name, key, and the doublet written out for sodium.
    ELEMENT_IDS.forEach((e, i) => {
      const doublet = e === 'sodium' ? '\n589.0 + 589.6 pair' : '';
      const row = this.label(
        `${NAMES[e]} (key ${i + 1})${doublet}`,
        `left:0;width:${beside};top:${pct(ROW_Y + i * ROW_STEP, HEIGHT)};text-align:right;white-space:pre-line;`,
        nameSize,
      );
      row.setAttribute('data-barcode-row', e);
      root.append(row);
    });

    const controls = document.createElement('div');
    // Bottom anchored, under the strips; in a tiny window the text overflows upward, not the buttons.
    controls.style.cssText = `position:absolute;left:0;right:0;bottom:12px;max-height:calc(${pct(HEIGHT - ROWS_END, HEIGHT)} - 14px);display:flex;flex-direction:column;justify-content:flex-end;text-align:center;`;
    this.textEl = document.createElement('div');
    this.textEl.setAttribute('data-barcode-text', '');
    this.textEl.style.cssText =
      'flex:0 1 auto;min-height:3em;overflow-y:auto;position:relative;pointer-events:auto;';
    // A press on the block's empty sides must not take focus off a button. The scrollbar, past
    // clientWidth, still drags, and the lines themselves can still be selected.
    const block = this.textEl;
    block.addEventListener('pointerdown', (e: PointerEvent) => {
      if (e.target === block && e.offsetX < block.clientWidth) e.preventDefault();
    });
    // The concept line sits in the bottom block, clear of the mission line at the top.
    const textSize = capped(1, '--barcode-text-cap');
    const intro = introLine(this.miniInit.spec, this.textEl);
    if (intro) {
      intro.style.maxWidth = LINE_WIDTH;
      intro.style.fontSize = textSize;
    }
    const how = document.createElement('p');
    how.setAttribute('data-barcode-how', '');
    how.style.cssText = `margin:0 auto 6px;max-width:${LINE_WIDTH};font:${textSize} sans-serif;`;
    how.textContent = this.miniInit.spec.howToPlay;
    this.status = document.createElement('p');
    this.status.setAttribute('data-barcode-status', '');
    this.status.setAttribute('aria-live', 'polite');
    this.status.style.cssText = `margin:0 auto 8px;max-width:${LINE_WIDTH};`;
    const pad = document.createElement('div');
    pad.style.cssText = 'flex:none;';
    ELEMENT_IDS.forEach((e, i) => {
      const b = this.makeButton(`${i + 1} ${NAMES[e]}`, () => this.toggle(e));
      b.setAttribute('data-element', e);
      b.setAttribute('aria-keyshortcuts', String(i + 1));
      b.setAttribute('aria-pressed', 'false');
      this.buttons.set(e, b);
      pad.append(b);
    });
    this.checkButton = this.makeButton('Check', () => this.check());
    this.checkButton.setAttribute('aria-keyshortcuts', 'Enter');
    pad.append(this.checkButton);
    this.textEl.append(how, this.status);
    controls.append(this.textEl, pad);
    root.append(controls);
    this.mountOverlay(root);
    this.padEl = pad;
    this.capMission(root);
    this.watchSizes([root, probe, this.textEl, how, this.status]);
  }

  /**
   * In a small window the largest mission text would cover the round line and the star: it starts
   * higher and grows less there. It also keeps off the sound caption: just under it, or above it
   * where the stage has no room under it. At normal text, and from 960px wide up, nothing changes.
   */
  private capMission(root: HTMLElement): void {
    const mission = root.parentElement?.querySelectorAll<HTMLElement>('[data-mission]')[0];
    if (!mission) return;
    // CSS has no "if": the middle of the clamp is hugely positive where the caption ends by
    // 4px below the low line (the upper bound wins) and hugely negative elsewhere (the lower).
    const low = ofStageH(96);
    const above = `max(0px, calc(${CAPTION_TOP} - 1.2em))`;
    const under = `min(${MISSION_TOP}, max(${low}, ${CAPTION_END}))`;
    mission.style.top = `clamp(${above}, calc((${low} + 4px - ${CAPTION_END}) * 1000), ${under})`;
    mission.style.fontSize = `min(${uiFont(1.1)}, max(${ofStageH(35.2)}, calc(17.6px * var(--ui-scale,1))))`;
  }

  /** Window, zoom, text size and message changes all resize the canvas or one of these. */
  private watchSizes(nodes: HTMLElement[]): void {
    let frame = 0;
    // A frame later: the overlay has moved by then, and resizing what is observed inside the
    // observer's callback raises a window error.
    const later = (): void => {
      if (typeof requestAnimationFrame !== 'function') return this.fit();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = 0;
        this.fit();
      });
    };
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later);
    for (const node of nodes) watch?.observe(node);
    this.game.scale.on('resize', later);
    this.onTeardown(() => {
      watch?.disconnect();
      this.game.scale.off('resize', later);
      if (frame) cancelAnimationFrame(frame);
    });
  }

  /** Moves the art to the strips the CSS has made room for. */
  private syncStrip(): void {
    const strip = (this.probe?.offsetWidth ?? 0) > 0 ? NARROW : WIDE;
    if (strip === this.strip) return;
    this.strip = strip;
    this.draw();
  }

  private fit(): void {
    this.syncStrip();
    this.fitButtons();
    this.syncTextTabStop();
    this.showMessage();
  }

  /**
   * Keeps the buttons left of the fixed Privacy link (index.html), bottom right above the game.
   * Tighter buttons are used only if that keeps them in one row.
   */
  private fitButtons(): void {
    const pad = this.padEl;
    if (!pad) return;
    const buttons = [...this.buttons.values(), ...(this.checkButton ? [this.checkButton] : [])];
    /** Lays the row out; true when it wraps. */
    const wraps = ([side, margin]: (typeof BUTTON_FITS)[number]): boolean => {
      pad.style.paddingRight = '';
      for (const b of buttons) {
        b.style.paddingLeft = b.style.paddingRight = side;
        b.style.margin = margin;
      }
      const link = document.getElementById?.('privacy-link')?.getBoundingClientRect();
      const under =
        link &&
        buttons.some((b) => {
          const r = b.getBoundingClientRect();
          return (
            r.right > link.left && r.left < link.right && r.bottom > link.top && r.top < link.bottom
          );
        });
      // 4px more, so the two do not touch.
      if (under)
        pad.style.paddingRight = `${Math.ceil(pad.getBoundingClientRect().right - link.left) + 4}px`;
      return buttons.some((b) => b.offsetTop !== buttons[0]!.offsetTop);
    };
    // every() stops at the first pair that fits; if none does, the usual buttons come back.
    if (BUTTON_FITS.every(wraps)) wraps(BUTTON_FITS[0]);
  }

  /**
   * A block that scrolls can be a Tab stop (some browsers make it one anyway), so it gets a name
   * and stays reachable for keyboard scrolling. Focus is never pulled off it.
   */
  private syncTextTabStop(): void {
    const el = this.textEl;
    if (!el) return;
    const over = el.scrollHeight > el.clientHeight + 1;
    if (over === this.textTabStop || (!over && document.activeElement === el)) return;
    this.textTabStop = over;
    const attrs = { tabindex: '0', role: 'group', 'aria-label': TEXT_BLOCK_LABEL };
    for (const [name, value] of Object.entries(attrs)) {
      if (over) el.setAttribute(name, value);
      else el.removeAttribute(name);
    }
  }

  /**
   * Enter on a focused button is that button's own click (toggle, Check, or the shared Hint and
   * Close). Handling it here too would check as well, so only a bare Enter checks. On the
   * focused text block Enter does nothing.
   */
  private onEnter(ev?: KeyboardEvent): void {
    if (ev?.repeat) return;
    // The real keydown carries its target; the focused button is not consulted, because the first
    // element button holds focus from build() and a bare Enter must still check.
    if (typeof HTMLButtonElement !== 'undefined' && ev?.target instanceof HTMLButtonElement) return;
    if (ev && ev.target === this.textEl) return;
    this.check();
  }

  private bindInput(): void {
    const kb = this.input.keyboard;
    const handlers: [string, (ev?: KeyboardEvent) => void][] = [
      ...ELEMENT_IDS.map((e, i): [string, (ev?: KeyboardEvent) => void] => [
        `keydown-${KEY_EVENTS[i]}`,
        (ev) => {
          if (ev?.repeat) return;
          this.toggle(e);
        },
      ]),
      ['keydown-ENTER', (ev) => this.onEnter(ev)],
    ];
    for (const [ev, fn] of handlers) kb?.on(ev, fn);
    this.onTeardown(() => {
      for (const [ev, fn] of handlers) kb?.off(ev, fn);
    });
  }
}
