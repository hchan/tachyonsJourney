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
import { HIT_CSS, uiFont } from '../../../core/uiScale';
import { MiniGameScene, MISSION_CLEAR } from '../MiniGameScene';
import { winSparkle } from '../winSparkle';
import { introLine } from '../introLine';

export const BARCODE_SCENE_KEY = 'minigame-barcode';

const WIDTH = 1280;
const HEIGHT = 720;
const NM_MIN = 380;
const NM_MAX = 700;
const X0 = 160;
const PX_PER_NM = 3;
// Starts low enough that the round line (MISSION_CLEAR) sits clear above the star.
const STAR_Y = 180;
const STAR_H = 60;
const ROW_Y = 280;
const ROW_STEP = 40;
const ROW_H = 30;
/** Lines closer than this (nm) are one doublet: sodium's 589.0 and 589.6 are 0.6 nm apart. */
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

/** Groups lines into marks: lines under 1.5 nm apart become one doublet drawn with a clear gap. */
export function layoutLines(nms: readonly number[]): LineMark[] {
  const sorted = [...nms].sort((a, b) => a - b);
  const marks: LineMark[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i]!;
    const b = sorted[i + 1];
    if (b !== undefined && b - a < DOUBLET_NM) {
      const cx = xOf((a + b) / 2);
      marks.push({ nm: [a, b], xs: [cx - DOUBLET_GAP_PX / 2, cx + DOUBLET_GAP_PX / 2] });
      i++;
    } else {
      marks.push({ nm: [a], xs: [xOf(a)] });
    }
  }
  return marks;
}

const pct = (v: number, of: number): string => `${((v / of) * 100).toFixed(2)}%`;

/**
 * Ch04 Starlight Barcode: the star's dark lines say what it is made of. Phaser draws the lines
 * in black and white; the ruler numbers, row labels and buttons are DOM text. Each element has
 * its own row, so position and a label (never colour) tell the elements apart. Keys 1-4 toggle,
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
  private gfx: Phaser.GameObjects.Graphics | null = null;
  /** html[data-high-contrast="true"], read at build. */
  private highContrast = false;
  private status: HTMLElement | null = null;
  private buttons = new Map<ElementId, HTMLButtonElement>();
  private checkButton: HTMLButtonElement | null = null;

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
    this.roundLine = null;
    this.round = makeRound(this.miniInit.seed, this.difficulty, this.roundNo);
    this.highContrast =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
    this.gfx = this.add.graphics();
    this.buildDom();
    this.bindInput();
    this.buttons.get(ELEMENT_IDS[0]!)?.focus();
    this.onTeardown(() => {
      this.tweens.killTweensOf(this.fade);
      if (this.gfx?.scene) this.gfx.destroy();
      this.gfx = null;
      this.status = this.checkButton = this.roundLine = null;
      this.buttons = new Map();
    });
    this.say(this.roundIntroText());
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
      this.say('Pick at least one element first, then press Check.');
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
      this.say(
        `Well done! Round 2 has a busier star, made of ${this.round.elements.length} elements. Pick its matches, then press Check.`,
      );
      this.draw();
      this.buttons.get(ELEMENT_IDS[0]!)?.focus();
      return;
    }
    if (verdict.correct) {
      this.say(
        'Yes! Those elements make the barcode. Starlight told you some of what the star is made of.',
      );
      this.setEnabled(false);
      winSparkle(this, WIDTH / 2, STAR_Y + STAR_H / 2, this.miniInit.reducedMotion);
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

  private strokeMarks(g: Phaser.GameObjects.Graphics, y: number, h: number, nms: number[]): void {
    for (const m of layoutLines(nms)) {
      for (const x of m.xs) g.lineBetween(x, y, x, y + h);
      if (m.xs.length === 2) {
        // Bracket under a doublet: two lines, one pair.
        g.lineBetween(m.xs[0]!, y + h + 3, m.xs[1]!, y + h + 3);
      }
    }
  }

  private draw(): void {
    if (this.roundLine) this.roundLine.textContent = this.roundText();
    const g = this.gfx;
    if (!g) return;
    g.clear();
    const span = (NM_MAX - NM_MIN) * PX_PER_NM;
    // The mystery star: white band, black lines.
    g.fillStyle(0xffffff, 1);
    g.fillRect(X0, STAR_Y, span, STAR_H);
    g.lineStyle(3, 0x000000, 1);
    this.strokeMarks(g, STAR_Y, STAR_H, mysteryLines(this.round));
    // One row per element: the row is the label, so colour is never the only cue.
    ELEMENT_IDS.forEach((e, i) => {
      const y = ROW_Y + i * ROW_STEP;
      const on = this.picked.includes(e);
      g.fillStyle(on ? 0xffffff : 0x303030, 1);
      g.fillRect(X0, y, span, ROW_H);
      if (!on) {
        if (this.highContrast) {
          g.lineStyle(2, 0xffffff, 1);
          g.strokeRect(X0, y, span, ROW_H);
        }
        return;
      }
      const a = this.lastToggled === e && !this.miniInit.reducedMotion ? this.fade.k : 1;
      g.lineStyle(3, 0x000000, a);
      this.strokeMarks(g, y, ROW_H - 6, [...ELEMENT_LINES_NM[e]]);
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
    if (this.status) this.status.textContent = text;
  }

  private makeButton(label: string, fn: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = `font:inherit;margin:4px;padding:10px 16px;min-width:${HIT_CSS};min-height:${HIT_CSS};pointer-events:auto;`;
    // A held Enter or Space repeats the click on a focused button; swallow the repeats.
    // Registered before click: some test fakes keep only the last listener.
    b.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
    });
    b.addEventListener('click', fn);
    return b;
  }

  private label(text: string, css: string): HTMLElement {
    const el = document.createElement('div');
    el.style.cssText = `position:absolute;color:#fff;font-size:${uiFont(0.85)};line-height:1.1;${css}`;
    el.textContent = text;
    return el;
  }

  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-barcode-ui', '');
    root.style.cssText = `position:absolute;left:0;right:0;top:0;bottom:0;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:none;`;

    const roundLine = document.createElement('p');
    roundLine.setAttribute('data-barcode-round', '');
    roundLine.style.cssText = `position:absolute;left:0;right:0;top:${MISSION_CLEAR};margin:0;text-align:center;`;
    this.roundLine = roundLine;
    root.append(roundLine);

    // Ruler numbers in nanometres, under the star band.
    const ruler = document.createElement('div');
    ruler.setAttribute('data-barcode-ruler', '');
    for (const nm of RULER_NM) {
      const t = this.label(
        String(nm),
        `left:${pct(xOf(nm), WIDTH)};top:${pct(STAR_Y + STAR_H + 8, HEIGHT)};transform:translateX(-50%);`,
      );
      ruler.append(t);
    }
    ruler.append(
      this.label('nanometres (nm)', `left:${pct(X0, WIDTH)};top:${pct(STAR_Y - 28, HEIGHT)};`),
    );
    ruler.append(
      this.label(
        'The mystery star',
        `left:0;width:${pct(X0 - 10, WIDTH)};top:${pct(STAR_Y + 18, HEIGHT)};text-align:right;`,
      ),
    );
    root.append(ruler);

    // Row labels: name, key, and the doublet written out for sodium.
    ELEMENT_IDS.forEach((e, i) => {
      const doublet = e === 'sodium' ? '\n589.0 + 589.6 pair' : '';
      const row = this.label(
        `${NAMES[e]} (key ${i + 1})${doublet}`,
        `left:0;width:${pct(X0 - 10, WIDTH)};top:${pct(ROW_Y + i * ROW_STEP, HEIGHT)};text-align:right;white-space:pre-line;`,
      );
      row.setAttribute('data-barcode-row', e);
      root.append(row);
    });

    const controls = document.createElement('div');
    controls.style.cssText = 'position:absolute;left:0;right:0;bottom:12px;text-align:center;';
    // The concept line sits in the bottom block, clear of the mission line at the top.
    introLine(this.miniInit.spec, controls);
    const how = document.createElement('p');
    how.setAttribute('data-barcode-how', '');
    how.style.cssText = `margin:0 auto 6px;max-width:720px;font:${uiFont(1)} sans-serif;`;
    how.textContent = this.miniInit.spec.howToPlay;
    this.status = document.createElement('p');
    this.status.setAttribute('data-barcode-status', '');
    this.status.setAttribute('aria-live', 'polite');
    this.status.style.cssText = 'margin:0 auto 8px;max-width:720px;';
    const pad = document.createElement('div');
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
    controls.append(how, this.status, pad);
    root.append(controls);
    this.mountOverlay(root);
  }

  /**
   * Enter on a focused button is that button's own click (toggle or Check). Handling it here too
   * would check before the toggle lands, so only a bare Enter checks.
   */
  private onEnter(ev?: KeyboardEvent): void {
    if (ev?.repeat) return;
    const own: unknown[] = [...this.buttons.values(), this.checkButton];
    // The real keydown carries its target; the focused button is not consulted, because the first
    // element button holds focus from build() and a bare Enter must still check.
    if (own.includes(ev?.target)) return;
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
