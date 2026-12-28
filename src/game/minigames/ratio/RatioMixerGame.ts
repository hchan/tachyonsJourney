import { uiFont } from '../../../core/uiScale';
import Phaser from 'phaser';
import {
  adjust,
  EINSTEIN_LINES,
  einsteinMood,
  hintFor,
  judge,
  lean,
  MAX_TOKENS,
  ROUNDS,
  type EinsteinMood,
  type Mix,
} from '../../../core/ratio';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../../core/design';
import type { MiniGameInit } from '../../../story/types';
import { RATIO_LINES, ratioBalancesLine, ratioCountsLine } from '../../../story/miniGameLines';
import { winSparkle } from '../winSparkle';
import { introLine } from '../introLine';
import { stillArt, type StillArt, type StillBox, type StillPaint } from '../stillArt';
import { MiniGameScene, MISSION_CLEAR, type MiniGameSceneData } from '../MiniGameScene';

export const RATIO_SCENE_KEY = 'minigame-ratio';

/** Used when the scene is opened on its own. */
export const STANDALONE_INIT: MiniGameInit = {
  chapterId: 'ch09-smartest-man',
  spec: {
    id: 'ch09.game',
    family: 'ratio-mixer',
    mission:
      'Mix pull and push to match the real universe: 2 parts dark matter for every 5 parts dark energy.',
    howToPlay:
      'Add 2 dark matter for every 5 dark energy, then tap Mix it. Keys: M adds dark matter and N takes one away, E adds dark energy and R takes one away, Enter mixes.',
    hint: 'Add a little at a time and watch the balance. You can try again as often as you like.',
  },
  difficulty: 'normal',
  reducedMotion: false,
  seed: 1,
};

/** Where the middle of the model universe is drawn while there is room for it (design units). */
const CENTRE = { x: DESIGN_WIDTH / 2, y: 410 };
/** The model universe's radius at balance. */
const UNIVERSE_R = 88;
/** How much of its size the universe loses, or gains, at a full lean. */
const SQUEEZE = 0.36;
/** Half the drawing's height: the widest universe, its arrows and the trays stay inside. */
const PICTURE_HALF = 128;
/** The drawing shrinks to fit the free room, but no further than this. */
const MIN_PICTURE_SCALE = 0.6;
/** Space (CSS px) kept between the words, the drawing and the controls. */
const PICTURE_GAP = 8;
/** Where words leave no free room, the drawing is a dim backdrop they can be read over. */
const BACKDROP_ALPHA = 0.25;
/** The scientist and the two token trays, from the middle of the universe. */
const FACE_X = -470;
const TRAY_X = 290;
/** Where the pull or push arrows sit around the universe, and how far off its edge. */
const ARROW_ANGLES = [-38, 0, 38, 142, 180, 218].map((deg) => (deg * Math.PI) / 180);
const ARROW_GAP = 30;
const TWEEN_MS = 250;

const INK = 0x10163a;
const WHITE = 0xffffff;
const MATTER = 0x8aa6ff;
const ENERGY = 0xffb24a;

/** Which way the mix goes: shown by arrows or a tick, so never by colour alone. */
type Side = 'pull' | 'push' | 'balanced' | 'none';

const BALL: Readonly<Record<Side, number>> = {
  pull: 0x4f6fe0,
  push: 0xd98a3c,
  balanced: 0x3fa980,
  none: 0x6a62c8,
};
/** High contrast: the universe's fill, ringed in white. */
const PLAIN_BALL: Readonly<Record<Side, number>> = {
  pull: 0x5577dd,
  push: 0xdd9944,
  balanced: 0x66cc88,
  none: 0xdd9944,
};

type Graphics = Phaser.GameObjects.Graphics;

/** Graphics only reads x and y, though its types ask for Vector2. */
const vectors = (points: { x: number; y: number }[]): Phaser.Math.Vector2[] =>
  points as Phaser.Math.Vector2[];

function darker(colour: number, k: number): number {
  const part = (shift: number): number => Math.round(((colour >> shift) & 0xff) * k) << shift;
  return part(16) | part(8) | part(0);
}

/** A stubby arrow about (x, y) that points along `angle`. */
function arrowPoints(x: number, y: number, angle: number, size = 1): { x: number; y: number }[] {
  const cos = Math.cos(angle) * size;
  const sin = Math.sin(angle) * size;
  return (
    [
      [-18, -6],
      [0, -6],
      [0, -15],
      [19, 0],
      [0, 15],
      [0, 6],
      [-18, 6],
    ] as const
  ).map(([px, py]) => ({ x: x + px * cos - py * sin, y: y + px * sin + py * cos }));
}

/**
 * An arrow is painted already turned: under WebGL, rotating its picture instead showed it with
 * parts cut off.
 */
function paintArrow(g: Graphics, colour: number, angle: number, plain: boolean): void {
  const points = vectors(arrowPoints(0, 0, angle));
  g.fillStyle(plain ? WHITE : colour, 1);
  g.fillPoints(points, true);
  // A dark edge keeps the arrow apart from the dashes under it.
  g.lineStyle(plain ? 4 : 3, plain ? 0x000000 : INK, plain ? 1 : 0.9);
  g.strokePoints(points, true, true);
}

/** High contrast: one flat colour with a white edge. */
function paintPlainBall(g: Graphics, colour: number): void {
  g.fillStyle(colour, 1);
  g.fillCircle(0, 0, UNIVERSE_R);
  g.lineStyle(3, WHITE, 1);
  g.strokeCircle(0, 0, UNIVERSE_R);
}

/** The soft, toy-like model universe, with a few stars and little galaxies inside. */
function paintUniverse(g: Graphics, colour: number): void {
  const r = UNIVERSE_R;
  g.fillStyle(colour, 0.1);
  g.fillCircle(0, 0, r + 7);
  g.fillStyle(colour, 0.2);
  g.fillCircle(0, 0, r + 3);
  g.fillStyle(darker(colour, 0.55), 1);
  g.fillCircle(0, 0, r);
  // Smaller and lighter circles towards the upper left round it off.
  const steps = 10;
  for (let i = 1; i <= steps; i++) {
    g.fillStyle(darker(colour, 0.55 + 0.45 * Math.sin((i / steps) * (Math.PI / 2))), 1);
    g.fillCircle(-1.8 * i, -2 * i, r - 2 - 3.5 * i);
  }
  g.fillStyle(WHITE, 0.045);
  for (let size = 34; size >= 9; size -= 5) g.fillCircle(-30, -36, size);
  for (const [x, y, size, turn] of [
    [28, -30, 26, 0],
    [-34, 26, 20, 1],
    [30, 40, 18, 0],
  ] as const) {
    g.fillStyle(WHITE, 0.22);
    g.fillEllipse(x, y, turn ? size * 0.5 : size, turn ? size : size * 0.45);
    g.fillStyle(WHITE, 0.9);
    g.fillCircle(x, y, 3.5);
  }
  g.fillStyle(WHITE, 0.85);
  for (const [x, y, size] of [
    [-52, -8, 2.5],
    [-12, -58, 2],
    [52, 4, 2],
    [6, 12, 2.5],
    [-6, 58, 2],
    [58, -44, 1.5],
    [-58, 40, 1.5],
    [2, -24, 1.5],
  ] as const)
    g.fillCircle(x, y, size);
  g.lineStyle(3, 0xdde4ff, 0.6);
  g.strokeCircle(0, 0, r - 1.5);
}

/** The dashed ring at the balanced size: the universe shrinks inside it or swells past it. */
function paintSizeRing(g: Graphics, plain: boolean): void {
  const parts = 24;
  if (plain) g.lineStyle(4, WHITE, 1);
  else g.lineStyle(3, 0xdde4ff, 0.75);
  for (let i = 0; i < parts; i++) {
    const from = (i / parts) * Math.PI * 2;
    g.beginPath();
    g.arc(0, 0, UNIVERSE_R, from, from + 0.16, false);
    g.strokePath();
  }
}

/** Balance: a whole ring round the universe and a tick. */
function paintBalanceMark(g: Graphics, plain: boolean): void {
  const r = UNIVERSE_R + 18;
  g.lineStyle(plain ? 5 : 8, plain ? WHITE : 0x9df5cb, 1);
  g.strokeCircle(0, 0, r);
  const x = r * Math.SQRT1_2;
  const y = -x;
  g.fillStyle(plain ? INK : 0x2b8a5e, 1);
  g.fillCircle(x, y, 21);
  g.lineStyle(3, WHITE, 1);
  g.strokeCircle(x, y, 21);
  g.lineStyle(6, WHITE, 1);
  g.beginPath();
  g.moveTo(x - 10, y);
  g.lineTo(x - 3, y + 8);
  g.lineTo(x + 11, y - 8);
  g.strokePath();
}

/**
 * A tray of up to 30 tokens, five to a row, under a sign: arrows pushing in for dark matter's
 * pull, or out for dark energy's push. Matter is a solid bead, energy a hollow ring.
 */
function paintTray(g: Graphics, x: number, kind: keyof Mix, n: number, plain: boolean): void {
  const matter = kind === 'matter';
  const colour = plain ? WHITE : matter ? MATTER : ENERGY;
  if (!plain) {
    g.fillStyle(0x222b5c, 0.92);
    g.fillRoundedRect(x - 75, -108, 150, 216, 22);
  }
  g.lineStyle(3, colour, plain ? 1 : 0.75);
  g.strokeRoundedRect(x - 75, -108, 150, 216, 22);
  g.fillStyle(plain ? WHITE : 0xdde4ff, 1);
  g.fillCircle(x, -80, 8);
  g.fillStyle(colour, 1);
  for (const side of [-1, 1]) {
    const inward = side < 0 ? 0 : Math.PI;
    g.fillPoints(
      vectors(arrowPoints(x + side * 30, -80, matter ? inward : Math.PI - inward, 0.8)),
      true,
    );
  }
  for (let i = 0; i < MAX_TOKENS; i++) {
    const cx = x - 52 + (i % 5) * 26;
    const cy = -46 + Math.floor(i / 5) * 26;
    if (i >= n) {
      g.fillStyle(colour, 0.3);
      g.fillCircle(cx, cy, 3);
    } else if (!matter) {
      g.lineStyle(plain ? 3 : 5, colour, 1);
      g.strokeCircle(cx, cy, 8);
    } else {
      g.fillStyle(colour, 1);
      g.fillCircle(cx, cy, plain ? 9 : 10);
      if (plain) continue;
      g.fillStyle(WHITE, 0.6);
      g.fillCircle(cx - 3, cy - 3, 3);
    }
  }
}

/**
 * A friendly round scientist in round glasses (nobody in particular). The eyes, brows and mouth
 * all change shape with the mood, and a question mark or two sparkles float beside the head.
 */
function paintScientist(g: Graphics, x: number, mood: EinsteinMood, plain: boolean): void {
  const r = 62;
  const ink = plain ? WHITE : INK;
  const line = (width: number, points: (readonly [number, number])[], colour = ink): void => {
    g.lineStyle(width, colour, 1);
    g.beginPath();
    points.forEach(([px, py], i) => (i ? g.lineTo(x + px, py) : g.moveTo(x + px, py)));
    g.strokePath();
  };
  const curve = (
    width: number,
    cx: number,
    cy: number,
    radius: number,
    from: number,
    to: number,
  ) => {
    g.lineStyle(width, ink, 1);
    g.beginPath();
    g.arc(x + cx, cy, radius, from * Math.PI, to * Math.PI, false);
    g.strokePath();
  };
  if (plain) {
    g.lineStyle(3, WHITE, 1);
    g.strokeCircle(x, 0, r);
  } else {
    g.fillStyle(0x8d79c4, 1);
    g.fillCircle(x, 0, r);
    g.fillStyle(0xc6b4f2, 1);
    g.fillCircle(x - 4, -5, r - 6);
    g.fillStyle(WHITE, 0.3);
    g.fillEllipse(x - 24, -38, 28, 16);
  }
  // One neat curl on top.
  g.lineStyle(7, plain ? WHITE : 0x6a5aa8, 1);
  g.beginPath();
  g.arc(x + 4, -r - 5, 9, 0.6 * Math.PI, 2.1 * Math.PI, false);
  g.strokePath();

  for (const side of [-1, 1]) {
    const ex = side * 23;
    if (!plain) {
      g.fillStyle(0xf3f4e0, 1);
      g.fillCircle(x + ex, -8, 18);
    }
    g.lineStyle(4, ink, 1);
    g.strokeCircle(x + ex, -8, 18);
    line(4, [
      [side * 41, -10],
      [side * 58, -18],
    ]);
    if (mood === 'content') {
      curve(5, ex, -3, 10, 1.15, 1.85);
      continue;
    }
    // Puzzled eyes look up and away; closer ones look across at the universe.
    const px = x + ex + (mood === 'closer' ? 5 : 3);
    const py = mood === 'closer' ? -8 : -13;
    g.fillStyle(ink, 1);
    g.fillCircle(px, py, 7);
    if (plain) continue;
    g.fillStyle(WHITE, 1);
    g.fillCircle(px - 2, py - 2, 2.5);
  }
  line(4, [
    [-6, -11],
    [6, -11],
  ]);

  if (mood === 'puzzled') {
    line(5, [
      [-40, -33],
      [-14, -43],
    ]);
    line(5, [
      [12, -31],
      [38, -31],
    ]);
    line(
      5,
      Array.from({ length: 17 }, (_, i) => [i * 2.75 - 22, 30 + 4 * Math.sin((i * Math.PI) / 4)]),
    );
    // A question mark: hmm.
    const marks = plain ? WHITE : 0xffe08a;
    g.lineStyle(6, marks, 1);
    g.beginPath();
    g.arc(x + 64, -60, 11, Math.PI, 2.5 * Math.PI, false);
    g.lineTo(x + 64, -40);
    g.strokePath();
    g.fillStyle(marks, 1);
    g.fillCircle(x + 64, -29, 4);
    return;
  }
  curve(4, -23, -18, 22, 1.32, 1.68);
  curve(4, 23, -18, 22, 1.32, 1.68);
  if (mood === 'closer') {
    curve(5, 0, 12, 22, 0.25, 0.75);
    return;
  }
  // A big open smile, rosy cheeks and two sparkles.
  g.fillStyle(ink, 1);
  g.beginPath();
  g.slice(x, 21, 21, 0, Math.PI, false);
  g.fillPath();
  if (!plain) {
    g.fillStyle(0xff8fa3, 0.85);
    for (const side of [-1, 1]) g.fillEllipse(x + side * 40, 21, 18, 11);
  }
  g.fillStyle(plain ? WHITE : 0xffe08a, 1);
  for (const [sx, sy, size] of [
    [64, -48, 15],
    [-66, -36, 10],
  ] as const) {
    const waist = size / 4;
    g.fillPoints(
      vectors(
        (
          [
            [0, -size],
            [waist, -waist],
            [size, 0],
            [waist, waist],
            [0, size],
            [-waist, waist],
            [-size, 0],
            [-waist, -waist],
          ] as const
        ).map(([dx, dy]) => ({ x: x + sx + dx, y: sy + dy })),
      ),
      true,
    );
  }
}

/** The baked pictures, and what each now shows. */
interface Pictures {
  readonly face: StillArt;
  readonly matter: StillArt;
  readonly energy: StillArt;
  readonly ball: StillArt;
  readonly ring: StillArt;
  readonly mark: StillArt;
  readonly arrows: readonly StillArt[];
  shown: { plain: boolean; mood: EinsteinMood; matter: number; energy: number; side: Side };
}

const FACE_BOX = { x: -86, y: -86, width: 172, height: 160 };
const TRAY_BOX = { x: -78, y: -111, width: 156, height: 222 };
const BALL_BOX = { x: -96, y: -96, width: 192, height: 192 };
const MARK_BOX = { x: -112, y: -112, width: 224, height: 224 };
const ARROW_BOX = { x: -23, y: -23, width: 46, height: 46 };
/** With less room than this for the message, the keys and rule notes give way. */
const MESSAGE_LINES = 3;
/** With less room than this, the controls squeeze up too (a short window at the largest text). */
const SQUEEZE_LINES = 2;

const COUNTS_CSS = 'margin:0 auto 6px;max-width:640px;';
/** Squeezed: the counts are set as small as the notes. */
const COUNTS_SQUEEZED_CSS = `margin:0 auto;max-width:640px;line-height:1.15;font-size:${uiFont(0.875)};`;
/** The usual button. */
const BUTTON_CSS =
  'font:inherit;margin:4px;padding:10px 16px;min-width:44px;min-height:44px;pointer-events:auto;';
/** Squeezed: one row, the same text size, each label wrapping onto two lines. Still at least 44px. */
const BUTTON_SQUEEZED_CSS =
  'font:inherit;line-height:1;margin:1px 2px;padding:0 2px;flex:1 1 0;min-width:min-content;min-height:44px;pointer-events:auto;';
/** Smaller text and gaps, so that the five stay in one row where even that row covers the mission. */
const BUTTON_TIGHT_CSS = `${BUTTON_SQUEEZED_CSS}margin:1px;font-size:${uiFont(0.875)};`;
/** Space (CSS px) under Hint or Keep going for its focus ring, above the scrolling block. */
const BUTTON_RING = 6;

interface KeyBinding {
  readonly key: string;
  readonly run: (event?: KeyboardEvent) => void;
}

/** True for a real button (false where the DOM has no HTMLButtonElement). */
function isButton(el: unknown): boolean {
  return typeof HTMLButtonElement !== 'undefined' && el instanceof HTMLButtonElement;
}

/**
 * Chapter 9 mini-game: add and remove dark-matter and dark-energy tokens until the
 * mix is about 2 : 5. The mini-universe on screen leans live. The 2 : 5 mix is measured
 * (`ch09.fact.ratio-real`); that it balances is the game rule.
 * Wrong mixes never end the game (retry, hint, skip after 2).
 */
export class RatioMixerGame extends MiniGameScene {
  private mix: Mix = { matter: 0, energy: 0 };
  /** Index into ROUNDS: round 1 is 2 : 5, round 2 is 4 : 10. */
  private round = 0;
  private art: Pictures | null = null;
  /** Where the drawing is now: the universe's middle, its size and how strong it is. */
  private at = { ...CENTRE, scale: 1, alpha: 1 };
  /** html[data-high-contrast="true"], read at build and kept up by onHighContrastChange. */
  private highContrast = false;
  /** Currently drawn lean (-1..1), tweened unless reduced motion. */
  private shown = { lean: 0 };
  private root: HTMLElement | null = null;
  /** The scrolling block above the controls: concept line and message. */
  private topBlock: HTMLElement | null = null;
  private msg: HTMLElement | null = null;
  /** Counts, then the keys and rule notes: the part of the controls above the buttons. */
  private head: HTMLElement | null = null;
  private notes: HTMLElement | null = null;
  private counts: HTMLElement | null = null;
  /** The five buttons. */
  private row: HTMLElement | null = null;
  /** The mission line's place in the scrolling block, for a window with no room above it. */
  private missionSlot: HTMLElement | null = null;
  /** The mission line while it is in that place, with what puts it back. */
  private moved: {
    line: HTMLElement;
    home: HTMLElement;
    next: ChildNode | null;
    css: string;
  } | null = null;
  /** Visually hidden copy of the counts inside the live region, so changes are heard. */
  private countsSaid: HTMLElement | null = null;
  /** Last mood posted: the mood line only changes when this does. */
  private mood: EinsteinMood | null = null;
  /** True while the shared miss panel is open: keys are ignored then. */
  private panelOpen = false;
  /** True once this attempt's free first miss has been spent (reset on retry and restart). */
  private freeTryUsed = false;
  private mixBtn: HTMLButtonElement | null = null;
  private firstControl: HTMLButtonElement | null = null;
  /** Counts, keys note and buttons: hidden while the shared miss panel covers the bottom. */
  private controls: HTMLElement | null = null;

  constructor() {
    super(RATIO_SCENE_KEY);
  }

  override init(data?: Partial<MiniGameSceneData>): void {
    super.init({ init: data?.init ?? STANDALONE_INIT, onFinish: data?.onFinish });
    this.mix = { matter: 0, energy: 0 };
    this.round = 0;
    this.shown = { lean: 0 };
    this.panelOpen = false;
    this.freeTryUsed = false;
    this.mood = null;
  }

  protected build(): void {
    this.highContrast =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
    this.at = { ...CENTRE, scale: 1, alpha: 1 };
    this.art = this.paintStills();
    this.buildDom();
    this.say(this.miniInit.spec.howToPlay);
    this.refresh(true);
    this.firstControl?.focus();

    const keys: KeyBinding[] = [
      { key: 'keydown-M', run: () => this.change('matter', 1) },
      { key: 'keydown-N', run: () => this.change('matter', -1) },
      { key: 'keydown-E', run: () => this.change('energy', 1) },
      { key: 'keydown-R', run: () => this.change('energy', -1) },
      {
        key: 'keydown-ENTER',
        run: (event) => {
          // A held Enter mixes once per press.
          if (event?.repeat) return;
          // Enter on a focused button already clicks it; do not also mix.
          if (isButton(event?.target) || isButton(document.activeElement)) return;
          this.check();
        },
      },
    ];
    const kb = this.input.keyboard;
    for (const { key, run } of keys) kb?.on(key, run);
    this.onTeardown(() => {
      for (const { key, run } of keys) kb?.off(key, run);
      // The baked pictures remove themselves on shutdown (stillArt).
      this.art = null;
    });
  }

  protected resetAttempt(): void {
    this.mix = { matter: 0, energy: 0 };
    this.panelOpen = false;
    this.freeTryUsed = false;
    this.mood = null;
    if (this.controls) this.controls.hidden = false;
    this.say(this.round > 0 ? this.roundPrompt() : this.miniInit.spec.howToPlay);
    this.refresh(false);
    this.firstControl?.focus();
  }

  /** The round-2 prompt, shown after the first balance and again after a retry. */
  private roundPrompt(afterWin = false): string {
    const t = this.target();
    return `${afterWin ? 'Now try' : 'Try'} ${t.matter} dark matter and ${t.energy} dark energy.`;
  }

  private target(): Mix {
    return ROUNDS[this.round] ?? ROUNDS[0]!;
  }

  private change(kind: keyof Mix, delta: number): void {
    if (this.isFinished || this.panelOpen) return;
    this.mix = adjust(this.mix, kind, delta);
    this.refresh(false);
  }

  private check(): void {
    if (this.isFinished || this.panelOpen) return;
    const verdict = judge(this.mix, this.miniInit.difficulty, this.target());
    if (verdict === 'balanced' && this.round < ROUNDS.length - 1) {
      // Round 1 is not the win: the same balance again at a bigger size comes next.
      this.round += 1;
      this.mix = { matter: 0, energy: 0 };
      this.mood = null;
      this.refresh(false);
      const t = this.target();
      this.say(ratioBalancesLine(t.matter, t.energy));
      return;
    }
    if (verdict === 'balanced') {
      this.say(RATIO_LINES.twiceStillBalances);
      this.win();
      // The win closes an open hint and puts Keep going where Hint was: lay out again, which
      // also places the drawing first, so the sparkle lands on it.
      this.fit();
      winSparkle(this, this.at.x, this.at.y, this.miniInit.reducedMotion);
      this.setDisabled(true);
      return;
    }
    if (verdict === 'empty') {
      this.say(hintFor(verdict, this.target()));
      return;
    }
    this.say(hintFor(verdict, this.target()));
    if (!this.freeTryUsed) {
      // Free first miss: hint only; the mix and round stay, nothing is reported.
      this.freeTryUsed = true;
      return;
    }
    if (this.controls) this.controls.hidden = true;
    this.panelOpen = true;
    this.missed();
  }

  /** The Menu pauses the scene while this changes, so paint now. */
  protected override onHighContrastChange(on: boolean): void {
    this.highContrast = on;
    this.draw();
  }

  protected override onReducedMotionChange(on: boolean): void {
    if (!on) return; // OFF does not restart a tween.
    this.tweens.killTweensOf(this.shown);
    this.shown.lean = lean(this.mix);
    this.draw();
  }

  /**
   * Redraw the mini-universe and counts. Tweens the lean unless reduced motion. New counts are
   * also announced, except on the first draw, where the how-to-play line is heard instead.
   */
  private refresh(immediate: boolean): void {
    if (this.counts) {
      const text = ratioCountsLine(
        this.mix.matter,
        this.mix.energy,
        MAX_TOKENS,
        this.round + 1,
        ROUNDS.length,
      );
      // An unchanged line is not written again, so it is never read out twice.
      if (this.counts.textContent !== text) {
        this.counts.textContent = text;
        if (!immediate && this.countsSaid) this.countsSaid.textContent = text;
      }
    }
    this.updateMood();
    const target = lean(this.mix);
    this.tweens.killTweensOf(this.shown);
    if (immediate || this.miniInit.reducedMotion) {
      this.shown.lean = target;
      this.draw();
      return;
    }
    this.tweens.add({
      targets: this.shown,
      lean: target,
      duration: TWEEN_MS,
      onUpdate: () => this.draw(),
      onComplete: () => this.draw(),
    });
  }

  /** Posts Einstein's line only when his mood changes, not every frame. */
  private updateMood(): void {
    const mood = einsteinMood(this.mix, this.miniInit.difficulty, this.target());
    if (mood === this.mood) return;
    const first = this.mood === null;
    this.mood = mood;
    if (first) return; // the how-to-play line stays on screen until the mood changes
    this.say(EINSTEIN_LINES[mood]);
  }

  private paintStills(): Pictures {
    const mk = (name: string, box: StillBox, paint: StillPaint): StillArt =>
      stillArt(this, `ratio-${name}`, box, paint);
    const plain = this.highContrast;
    // In draw order: the ring lies over the universe, the arrows over everything.
    const face = mk('face', FACE_BOX, (g) => paintScientist(g, 0, 'puzzled', plain));
    const matter = mk('matter', TRAY_BOX, (g) => paintTray(g, 0, 'matter', 0, plain));
    const energy = mk('energy', TRAY_BOX, (g) => paintTray(g, 0, 'energy', 0, plain));
    const ball = mk('universe', BALL_BOX, (g) => this.paintBall(g, 'none'));
    const ring = mk('ring', BALL_BOX, (g) => paintSizeRing(g, plain));
    const mark = mk('balance', MARK_BOX, (g) => paintBalanceMark(g, plain));
    const arrows = ARROW_ANGLES.map((a, i) =>
      mk(`arrow-${i}`, ARROW_BOX, (g) => paintArrow(g, MATTER, a, plain)),
    );
    const mood: EinsteinMood = 'puzzled';
    const shown = { plain, mood, matter: 0, energy: 0, side: 'none' as Side };
    return { face, matter, energy, ball, ring, mark, arrows, shown };
  }

  private paintBall(g: Graphics, side: Side): void {
    if (this.highContrast) paintPlainBall(g, PLAIN_BALL[side]);
    else paintUniverse(g, BALL[side]);
  }

  private side(): Side {
    const verdict = judge(this.mix, this.miniInit.difficulty, this.target());
    if (verdict === 'balanced') return 'balanced';
    // The right mix in too small an amount goes neither way.
    const to = verdict === 'too-small' ? 0 : lean(this.mix);
    return to > 0 ? 'pull' : to < 0 ? 'push' : 'none';
  }

  /** Positive lean squeezes the universe in; negative stretches it out. */
  private draw(): void {
    const art = this.art;
    if (!art) return;
    const side = this.side();
    const radius = UNIVERSE_R * (1 - SQUEEZE * this.shown.lean);
    const plain = this.highContrast;
    const was = art.shown;
    const mood = this.mood ?? 'puzzled';
    const { matter, energy } = this.mix;
    // A picture is painted again only when what it shows has changed, or high contrast has.
    const restyle = plain !== was.plain;
    if (restyle) {
      art.ring.repaint((g) => paintSizeRing(g, plain));
      art.mark.repaint((g) => paintBalanceMark(g, plain));
    }
    if (restyle || mood !== was.mood) art.face.repaint((g) => paintScientist(g, 0, mood, plain));
    if (restyle || matter !== was.matter)
      art.matter.repaint((g) => paintTray(g, 0, 'matter', matter, plain));
    if (restyle || energy !== was.energy)
      art.energy.repaint((g) => paintTray(g, 0, 'energy', energy, plain));
    if (restyle || side !== was.side) art.ball.repaint((g) => this.paintBall(g, side));
    art.shown = { plain, mood, matter, energy, side };

    const { x, y, scale, alpha } = this.at;
    const put = (image: Phaser.GameObjects.Image, dx: number, dy: number, size = 1): void => {
      image.setPosition(x + dx * scale, y + dy * scale);
      image.setScale(scale * size);
      image.setAlpha(alpha);
    };
    put(art.face.image, FACE_X, 0);
    put(art.matter.image, -TRAY_X, 0);
    put(art.energy.image, TRAY_X, 0);
    put(art.ball.image, 0, 0, radius / UNIVERSE_R);
    put(art.ring.image, 0, 0);
    put(art.mark.image, 0, 0);
    art.mark.image.setVisible(side === 'balanced');
    // Arrows point in while the pull wins, out while the push wins.
    const pointing = side === 'pull' || side === 'push';
    const turn = side === 'pull' ? Math.PI : 0;
    const colour = side === 'push' ? ENERGY : MATTER;
    art.arrows.forEach((arrow, i) => {
      const a = ARROW_ANGLES[i]!;
      // A hidden arrow is restyled too, so no picture keeps the old look.
      if (restyle || (pointing && side !== was.side))
        arrow.repaint((g) => paintArrow(g, colour, a + turn, plain));
      arrow.image.setVisible(pointing);
      if (!pointing) return;
      put(arrow.image, Math.cos(a) * (radius + ARROW_GAP), Math.sin(a) * (radius + ARROW_GAP));
    });
  }

  /**
   * Puts the drawing in the free room between the words and the controls (or the miss panel),
   * shrinking it a little if need be. Where large text or a short window leaves no room, it stays
   * in its usual place, dim.
   */
  private place(): void {
    this.at = this.spot();
    this.draw();
  }

  private spot(): { x: number; y: number; scale: number; alpha: number } {
    const usual = { ...CENTRE, scale: 1, alpha: 1 };
    const { root, topBlock, msg, notes, controls } = this;
    const stage = root?.parentElement?.getBoundingClientRect?.();
    if (!topBlock || !msg || !notes || !controls || !stage || !(stage.height > 0)) return usual;
    // Design units to CSS px.
    const k = stage.height / DESIGN_HEIGHT;
    const last = (notes.parentElement === topBlock ? notes : msg).getBoundingClientRect();
    const block = topBlock.getBoundingClientRect();
    const words = Math.min(last.top + last.height, block.top + block.height);
    const panel = root?.parentElement
      ?.querySelectorAll<HTMLElement>('[data-attempt-panel]')[0]
      ?.getBoundingClientRect();
    const floor = Math.min(
      controls.hidden ? stage.top + stage.height : controls.getBoundingClientRect().top,
      panel && panel.height > 0 ? panel.top : Infinity,
    );
    const top = (words - stage.top + PICTURE_GAP) / k;
    const bottom = (floor - stage.top - PICTURE_GAP) / k;
    const fits = (bottom - top) / (2 * PICTURE_HALF);
    if (!(fits >= MIN_PICTURE_SCALE)) return { ...usual, alpha: BACKDROP_ALPHA };
    const scale = Math.min(1, fits);
    const half = PICTURE_HALF * scale;
    const y = Math.min(bottom - half, Math.max(top + half, CENTRE.y));
    return { x: CENTRE.x, y, scale, alpha: 1 };
  }

  /** Readable text is DOM text (screen readers, zoom), not canvas text. */
  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-ratio-ui', '');
    // A column below the mission line. Controls taller than it run off its top, not off screen.
    root.style.cssText = `position:absolute;left:0;right:0;top:${MISSION_CLEAR};bottom:12px;display:flex;flex-direction:column;justify-content:flex-end;text-align:center;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:none;`;
    // The message sits at the top so the shared miss panel (bottom) never covers it.
    // One polite region holds the message and a hidden copy of the counts, written separately.
    const live = document.createElement('div');
    live.setAttribute('aria-live', 'polite');
    const msg = document.createElement('p');
    msg.style.cssText = 'margin:0 auto;max-width:640px;';
    const countsSaid = document.createElement('div');
    countsSaid.style.cssText =
      'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);';
    live.append(msg, countsSaid);
    // The top block takes the room the controls leave and scrolls inside it.
    const topBlock = document.createElement('div');
    topBlock.style.cssText =
      'position:relative;flex:1 1 0;min-height:0;overflow:hidden auto;pointer-events:auto;';
    const controls = document.createElement('div');
    controls.setAttribute('data-ratio-controls', '');
    controls.style.cssText = 'flex:none;';
    const counts = document.createElement('p');
    counts.style.cssText = COUNTS_CSS;
    const keysNote = document.createElement('p');
    keysNote.style.cssText = `margin:0 auto 6px;font-size:${uiFont(0.875)};`;
    keysNote.textContent = RATIO_LINES.keysNote;

    const ruleNote = document.createElement('p');
    ruleNote.setAttribute('data-ratio-rule', '');
    ruleNote.style.cssText = `margin:0 auto 6px;font-size:${uiFont(0.875)};`;
    ruleNote.textContent = RATIO_LINES.ruleNote;

    const mk = (label: string, keys: string, fn: () => void): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-keyshortcuts', keys);
      b.textContent = label;
      b.style.cssText = BUTTON_CSS;
      // At least 44px: touch friendly. Both button styles keep it.
      b.style.minHeight = '44px';
      // A held Enter or Space (also one held over from the last fact card) must not repeat the
      // click: swallow the auto-repeats. Registered before click: some test fakes keep only the
      // last listener.
      b.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
      });
      b.addEventListener('click', fn);
      return b;
    };
    const buttons = [
      mk('+ Dark matter', 'M', () => this.change('matter', 1)),
      mk('- Dark matter', 'N', () => this.change('matter', -1)),
      mk('+ Dark energy', 'E', () => this.change('energy', 1)),
      mk('- Dark energy', 'R', () => this.change('energy', -1)),
    ];
    this.firstControl = buttons[0] ?? null;
    this.mixBtn = mk('Mix it', 'Enter', () => this.check());
    const notes = document.createElement('div');
    notes.append(keysNote, ruleNote);
    const head = document.createElement('div');
    head.append(counts, notes);
    const row = document.createElement('div');
    row.append(...buttons, this.mixBtn);
    controls.append(head, row);
    const missionSlot = document.createElement('div');
    topBlock.append(missionSlot);
    introLine(this.miniInit.spec, topBlock);
    topBlock.append(live);
    root.append(topBlock, controls);
    this.controls = controls;
    this.mountOverlay(root);
    this.root = root;
    this.topBlock = topBlock;
    this.head = head;
    this.notes = notes;
    this.row = row;
    this.missionSlot = missionSlot;
    this.msg = msg;
    this.counts = counts;
    this.countsSaid = countsSaid;
    // A resize is laid out one frame later, once the canvas and the page have settled.
    let frame = 0;
    const later = (): void => {
      if (typeof requestAnimationFrame !== 'function') {
        this.fit();
        return;
      }
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => this.fit());
    };
    const scale = this.game.scale;
    scale.on('resize', later);
    this.onTeardown(() => {
      scale.off('resize', later);
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
    });
    // The root follows the canvas and text size, the page the window, and the counts the miss panel
    // hiding the controls. fit() ends every call with the same sizes for the same room, so it
    // settles.
    if (typeof ResizeObserver === 'function') {
      const watch = new ResizeObserver(later);
      watch.observe(root);
      watch.observe(counts);
      watch.observe(document.body);
      this.onTeardown(() => watch.disconnect());
    }
    // The hint panel opens and closes without resizing any of those, so watch the stage for it.
    const stage = root.parentElement;
    if (typeof MutationObserver === 'function' && stage) {
      const hint = new MutationObserver(() => this.place());
      hint.observe(stage, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['hidden'],
      });
      this.onTeardown(() => hint.disconnect());
    }
    this.onTeardown(() => {
      this.root = this.msg = this.counts = this.countsSaid = this.controls = null;
      this.topBlock = this.head = this.notes = this.row = this.missionSlot = null;
      this.moved = null;
      this.mixBtn = null;
      this.firstControl = null;
    });
  }

  private setDisabled(disabled: boolean): void {
    this.root?.querySelectorAll('button').forEach((b) => {
      b.disabled = disabled;
    });
  }

  private say(text: string): void {
    if (this.msg) this.msg.textContent = text;
    this.fit();
  }

  /**
   * The fixed Privacy link (index.html) sits bottom right, above the game: lift the controls when
   * the last button would be under it, so a tap on Mix it never leaves the game.
   */
  private clearPrivacyLink(): void {
    if (!this.controls || !this.mixBtn) return;
    this.controls.style.paddingBottom = '0px';
    if (typeof document.getElementById !== 'function') return;
    const link = document.getElementById('privacy-link')?.getBoundingClientRect();
    if (!link) return;
    const mix = this.mixBtn.getBoundingClientRect();
    const under = mix.top + mix.height - link.top;
    if (under <= 0 || mix.left + mix.width <= link.left || mix.left >= link.left + link.width)
      return;
    this.controls.style.paddingBottom = `${Math.ceil(under) + 4}px`;
  }

  /**
   * The last resort for room: the column starts right under the mission line and ends nearer the
   * bottom edge, the counts shrink and the buttons make one row left of the Privacy link.
   * Turning it off restores the usual layout.
   */
  private squeeze(on: boolean): void {
    const { root, topBlock, controls, counts, row } = this;
    if (!root || !topBlock || !controls || !counts || !row) return;
    // The mission line's real bottom edge: it may end above or below MISSION_CLEAR.
    const mission = on
      ? root.parentElement?.querySelectorAll<HTMLElement>('[data-mission]')[0]
      : undefined;
    topBlock.style.marginTop = mission
      ? `${mission.offsetTop + mission.offsetHeight - root.offsetTop}px`
      : '';
    controls.style.marginBottom = on ? '-8px' : '';
    counts.style.cssText = on ? COUNTS_SQUEEZED_CSS : COUNTS_CSS;
    for (const b of Array.from(row.children) as HTMLElement[]) {
      b.style.cssText = on ? BUTTON_SQUEEZED_CSS : BUTTON_CSS;
    }
    row.style.paddingRight = '';
    // The side padding keeps the end buttons' focus ring on screen.
    row.style.cssText = on
      ? 'display:flex;flex-wrap:wrap;justify-content:center;padding:0 5px;'
      : '';
    if (!on || typeof document.getElementById !== 'function') return;
    const link = document.getElementById('privacy-link')?.getBoundingClientRect();
    if (!link) return;
    const box = row.getBoundingClientRect();
    const over = box.left + box.width - link.left;
    if (over > 0) row.style.paddingRight = `${Math.ceil(over) + 4}px`;
  }

  /** The mission line, in its own place or in the scrolling block. */
  private missionText(): HTMLElement | undefined {
    return this.root?.parentElement?.querySelectorAll<HTMLElement>('[data-mission]')[0];
  }

  /**
   * Shorter still (480 by 270 at the largest text): even the squeezed controls run up over the
   * mission line. The mission joins the message in the scrolling block, which starts under the Hint
   * or Keep going button, and the buttons take smaller text so that they stay in one row.
   */
  private tighten(): void {
    const { root, topBlock, missionSlot, row } = this;
    const line = this.missionText();
    const home = line?.parentElement;
    if (!root || !topBlock || !missionSlot || !row || !line || !home) return;
    let below = line.offsetTop;
    const buttons = home.querySelectorAll<HTMLElement>('[data-hint-button], [data-keep-going]');
    for (const b of Array.from(buttons)) {
      if (!b.hidden) below = Math.max(below, b.offsetTop + b.offsetHeight || 0);
    }
    const css = line.style.cssText;
    this.moved = { line, home, next: line.nextSibling, css };
    missionSlot.append(line);
    line.style.cssText = `${css};position:static;padding:0 8px;`;
    root.style.top = `${below + BUTTON_RING}px`;
    topBlock.style.marginTop = '';
    // The browser lets Tab land on a scrolling block: keep the sides of its ring on screen.
    topBlock.style.marginLeft = topBlock.style.marginRight = `${BUTTON_RING}px`;
    for (const b of Array.from(row.children) as HTMLElement[]) b.style.cssText = BUTTON_TIGHT_CSS;
  }

  /** Puts the mission line and the column back; squeeze() restores the buttons. */
  private loosen(): void {
    const { root, topBlock, moved } = this;
    if (!root || !topBlock || !moved) return;
    this.moved = null;
    const { line, home, next, css } = moved;
    line.style.cssText = css;
    if (typeof home.insertBefore === 'function') {
      home.insertBefore(line, next?.parentNode === home ? next : null);
    } else {
      home.append(line);
    }
    root.style.top = MISSION_CLEAR;
    topBlock.style.marginLeft = topBlock.style.marginRight = '';
  }

  /**
   * Keeps the message readable: the notes move into the scrolling top block when it is too short,
   * the controls squeeze up if two lines still do not fit, and the mission line moves into the block
   * if they still cover it. Then the block is scrolled to the start of the message, or to the
   * mission while the how-to-play line is up. Scrolling is instant and moves no focus.
   */
  private fit(): void {
    const { root, topBlock, msg, head, notes, controls } = this;
    if (!root || !topBlock || !msg || !head || !notes || !controls) return;
    // Moving the mission line must not cost it the focus (it takes it after a finish).
    const mission = this.missionText();
    const held = !!mission && document.activeElement === mission;
    // Measure with everything in its usual place: the notes under the counts, no squeeze.
    head.append(notes);
    this.loosen();
    this.squeeze(false);
    this.clearPrivacyLink();
    const line =
      typeof getComputedStyle === 'function' ? parseFloat(getComputedStyle(msg).fontSize) * 1.2 : 0;
    const short = (lines: number): boolean =>
      !controls.hidden && topBlock.clientHeight < line * lines;
    if (short(MESSAGE_LINES)) topBlock.append(notes);
    if (short(SQUEEZE_LINES)) {
      this.squeeze(true);
      this.clearPrivacyLink();
    }
    // Less than a message line between the mission and the controls.
    if (
      !controls.hidden &&
      mission &&
      root.offsetTop + controls.offsetTop - (mission.offsetTop + mission.offsetHeight) < line
    ) {
      this.tighten();
      this.clearPrivacyLink();
    }
    if (held) mission.focus({ preventScroll: true });
    topBlock.scrollTop =
      this.moved && msg.textContent === this.miniInit.spec.howToPlay ? 0 : msg.offsetTop;
    this.place();
  }
}
