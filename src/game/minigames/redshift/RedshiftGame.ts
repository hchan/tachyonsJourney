import { redshiftRoundLine } from '../../../story/miniGameLines';
import Phaser from 'phaser';
import {
  hintFor,
  judgeOrder,
  makeRound,
  MAX_VISIBLE_NM,
  MIN_VISIBLE_NM,
  type Marker,
  type RedshiftGalaxy,
} from '../../../core/redshift';
import { HIT_CSS, uiFont } from '../../../core/uiScale';
import { tagLabel } from '../../ui/FactCardView';
import { winSparkle } from '../winSparkle';
import { introLine } from '../introLine';
import { SceneKey } from '../../scenes/keys';
import { MiniGameScene, MISSION_CLEAR } from '../MiniGameScene';
import { spectrumColour } from '../barcode/StarBarcodeGame';
import { stillArt, type StillArt, type StillBox } from '../stillArt';

const WIDTH = 1280;
const HEIGHT = 720;
/** Card width: five cards are a little narrower so the row fits the stage. */
const cardW = (count: number): number => (count >= 5 ? 232 : 260);
/** A card's width in its row, in the normal layout and the column. */
const cardWidth = (count: number): string => `${(cardW(count) / WIDTH) * 100}%`;
const CARD_GAP = 20;
/** Between cards in a very short window, in px. */
const SHORT_GAP = 4;
/** Above and below a card's content in the column, in px. */
const CARD_PAD = 4;
const CARD_Y = 250;
const STRIP_H = 24;
const STRIP_Y = CARD_Y + 120;
const STRIP_R = 8;
const INK = 0x15101f;
/** A soft night blue, so that the cards read as toys and not as grey boxes. */
const CARD_FILL = '#1e2859';
/** The page colour, behind the pinned buttons and the scrollbar; black in high contrast. */
const PAGE = '#0b0e2a';
/** The thickest card border: thick and dashed, on the two cards a miss hint names. */
const MARK_PX = 6;
const MARKED_BORDER = `${MARK_PX}px dashed #ffd23f`;

/** What high contrast changes in the DOM, for new cards and for a switch while they are up. */
const domLook = (plain: boolean) => {
  const edge = plain ? '#000' : '#15101f';
  return {
    backing: plain ? '#000' : PAGE,
    cardFill: plain ? '#000' : CARD_FILL,
    stripBorder: plain ? '3px solid #fff' : '',
    stripRadius: plain ? '' : '6px',
    tickShadow: `0 0 0 ${plain ? '3px #000' : '2px #15101f'}`,
    restEnd: plain ? '-7px' : '-5px',
    restFilter: `drop-shadow(1px 0 0 ${edge}) drop-shadow(-1px 0 0 ${edge})`,
  };
};

/**
 * A mark is `important`, so that it also holds against the page's high-contrast border on every
 * button, however that is switched. Writing any other border drops the `important` again.
 */
function setBorder(card: HTMLElement, border: string, marked: boolean): void {
  card.style.border = border;
  if (marked) card.style.setProperty?.('border', border, 'important');
}

/** Shapes as text, so the marker is readable and never only a colour. */
const GLYPH: Record<Marker, string> = {
  circle: '●',
  square: '■',
  triangle: '▲',
  diamond: '◆',
  star: '★',
};

// Draft for owner: the intro comes from spec.howToPlay (Ingrid's guide line in the chapter data)
// and the win fact from spec.tip; WIN_FACT is only the fallback when the spec has no tip.
const CAPTION =
  'Each strip goes from violet on the left to red on the right. Numbers are in nanometres (nm), a billionth of a metre.';
/** What the dashed lines are. An established fact, tagged as the win line is. */
const DASH_CAPTION = 'Dashes show where the line was before space stretched its light.';
/** The win line states an established fact (content-science rule), so it carries that tag. */
const WIN_FACT = 'A line that has moved further towards red usually means a galaxy further away.';
const COPY = {
  mapKeys: 'Choose a card, then use the arrow keys to move it. Press Enter to check.',
  // Draft for owner: shown when round 1 is solved.
  roundTwo: 'Well done! Round 2 has one more galaxy. Put them in order again.',
  // Draft for owner: added to the accessible name of the two cards a miss hint names.
  lookHere: ', look at this one',
  miss: "Not yet, and that's fine! Try again when you're ready.",
} as const;

/** Index of the slot under a pointer x (px inside the row), clamped to the row. */
export function slotAtX(x: number, count: number): number {
  const slot = Math.floor((x - rowLeft(count)) / (cardW(count) + CARD_GAP));
  return Math.max(0, Math.min(count - 1, slot));
}

const rowLeft = (count: number): number =>
  (WIDTH - (count * cardW(count) + (count - 1) * CARD_GAP)) / 2;

const pct = (x: number): number => (x / WIDTH) * 100;

/** Where the white tick sits on a strip: 0 at violet, 1 at red. */
const stripPos = (nm: number): number => (nm - MIN_VISIBLE_NM) / (MAX_VISIBLE_NM - MIN_VISIBLE_NM);

/** The same run of colours, violet to red, for the strips that are in the cards. */
const STRIP_GRADIENT = `linear-gradient(90deg,${Array.from({ length: 17 }, (_, i) => {
  const nm = MIN_VISIBLE_NM + (i / 16) * (MAX_VISIBLE_NM - MIN_VISIBLE_NM);
  return `#${spectrumColour(nm).toString(16).padStart(6, '0')} ${Math.round(stripPos(nm) * 100)}%`;
}).join(',')})`;

/** What the picture of the strips covers: all of them, and the shadow under them. */
const stripBox = (count: number): StillBox => ({
  x: rowLeft(count) + 10,
  y: STRIP_Y,
  width: count * cardW(count) + (count - 1) * CARD_GAP - 20,
  height: STRIP_H + 4,
});

/**
 * The canvas strips, violet on the left to red on the right, placed by wavelength as the ticks are.
 * `plain` is high contrast: square ends for the white outline, and no shadow or shine.
 */
function paintStrips(g: Phaser.GameObjects.Graphics, count: number, plain: boolean): void {
  const r = plain ? 0 : STRIP_R;
  const w = cardW(count) - 20;
  for (let i = 0; i < count; i++) {
    const x = rowLeft(count) + i * (cardW(count) + CARD_GAP) + 10;
    const colourAt = (at: number): number =>
      spectrumColour(MIN_VISIBLE_NM + (at / w) * (MAX_VISIBLE_NM - MIN_VISIBLE_NM));
    if (r) {
      g.fillStyle(INK, 0.5);
      g.fillRoundedRect(x, STRIP_Y + 4, w, STRIP_H, r);
      g.fillStyle(colourAt(0), 1);
      g.fillRoundedRect(x, STRIP_Y, 2 * r, STRIP_H, r);
      g.fillStyle(colourAt(w), 1);
      g.fillRoundedRect(x + w - 2 * r, STRIP_Y, 2 * r, STRIP_H, r);
    }
    for (let at = r; at < w - r; at++) {
      g.fillStyle(colourAt(at + 0.5), 1);
      g.fillRect(x + at, STRIP_Y, 1, STRIP_H);
    }
    if (r) {
      // Warm light from the upper left, one soft shadow step below.
      g.fillStyle(0xfff4d6, 0.3);
      g.fillRoundedRect(x + 4, STRIP_Y + 3, w - 8, 5, 2.5);
      g.fillStyle(INK, 0.14);
      g.fillRoundedRect(x + 3, STRIP_Y + STRIP_H - 7, w - 6, 5, 2.5);
    }
  }
}

/**
 * The dashes where the line began, on the canvas: from just under a card to just over the caption,
 * so that they show past both ends of the marker even when the shift is smaller than its width.
 */
function paintRestLine(g: Phaser.GameObjects.Graphics, at: number, plain: boolean): void {
  for (let y = STRIP_Y - 18; y < STRIP_Y + STRIP_H + 12; y += 8) {
    g.fillStyle(plain ? 0x000000 : INK, 1);
    g.fillRect(at - 2, y - 1, 4, 7);
    g.fillStyle(0xffffff, 1);
    g.fillRect(at - 1, y, 2, 5);
  }
}

/**
 * As wide as the card leaves free beside its first line. Under 18px it would be only a speck, so
 * the large factor takes it away altogether.
 */
const CORNER_W = 'clamp(0px,min(calc(50% - 2.7em),calc((50% - 2.7em - 18px) * 999)),2.6em)';
/**
 * Where a card's galaxy sits. In the fixed places it is left of the words, which are about 6.6em
 * wide. In the column it is in the top corner, beside the short first line, and gives back its
 * height as a margin: either way the cards and their words stay as they are without it.
 */
const GALAXY = {
  beside:
    'position:absolute;left:6px;top:50%;transform:translateY(-50%);width:clamp(0px,calc(50% - 4.1em),3.4em);pointer-events:none;',
  above: `order:-1;flex:none;align-self:flex-start;width:${CORNER_W};margin:0 0 calc(${CORNER_W} * -0.68) 3px;pointer-events:none;`,
} as const;

/**
 * A small spiral galaxy, drawn in place. It is the same on every card, so it says nothing about how
 * far away a galaxy is. High contrast has white lines and no haze. No ids: five share a document.
 */
function makeGalaxy(plain: boolean): SVGSVGElement {
  const shape = <K extends keyof SVGElementTagNameMap>(
    tag: K,
    attrs: Record<string, string>,
  ): SVGElementTagNameMap[K] => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
    return el;
  };
  const svg = shape('svg', {
    'data-redshift-galaxy': '',
    'aria-hidden': 'true',
    focusable: 'false',
    viewBox: '-22 -15 44 30',
  });
  svg.style.cssText = GALAXY.beside;
  // The disc and its arms are tilted; the core is not, so its light stays at the upper left.
  const disc = shape('g', { transform: 'rotate(-20)' });
  disc.append(
    shape('ellipse', {
      rx: '20',
      ry: '11.5',
      ...(plain
        ? { fill: 'none', stroke: '#fff', 'stroke-width': '1.5' }
        : { fill: '#8f86dd', 'fill-opacity': '0.35' }),
    }),
  );
  if (!plain) {
    disc.append(shape('ellipse', { rx: '13', ry: '7.5', fill: '#a89ff0', 'fill-opacity': '0.45' }));
  }
  for (const d of ['M3-1C7 6-6 10-17 3', 'M-3 1C-7-6 6-10 17-3']) {
    disc.append(
      shape('path', {
        d,
        fill: 'none',
        stroke: plain ? '#fff' : '#d9d4ff',
        'stroke-width': '3.2',
        'stroke-linecap': 'round',
      }),
    );
  }
  svg.append(disc);
  svg.append(shape('circle', { r: '5.8', fill: plain ? '#fff' : '#e3b877' }));
  if (!plain) {
    svg.append(
      shape('circle', { cx: '-0.8', cy: '-0.8', r: '4.6', fill: '#ffe7b0' }),
      shape('circle', { cx: '-2.2', cy: '-2.2', r: '1.7', fill: '#fffaf0' }),
    );
  }
  return svg;
}

type Rect = { left: number; top: number; width: number; height: number };
const bottomOf = (r: Rect): number => r.top + r.height;
const hits = (a: Rect, b: Rect): boolean =>
  a.left < b.left + b.width &&
  b.left < a.left + a.width &&
  a.top < bottomOf(b) &&
  b.top < bottomOf(a);

/**
 * The stacked layout: one scrolling column in this order, for words too big for the fixed places.
 * Appended to each part's own style; the DOM order (what a screen reader reads) does not change.
 */
const STACK = {
  scroll: `position:absolute;left:0;right:0;top:${MISSION_CLEAR};bottom:0;display:flex;flex-direction:column;overflow:hidden auto;pointer-events:auto;scrollbar-color:#888 var(--redshift-backing);`,
  round: 'position:static;order:1;flex:none;',
  row: `position:static;order:2;flex:none;height:auto;display:flex;justify-content:center;gap:${pct(CARD_GAP)}%;margin-bottom:6px;`,
  status: 'order:3;flex:none;max-width:none;margin:0 8px 8px;',
  intro: 'order:4;flex:none;align-self:center;',
  caption: 'position:static;order:5;flex:none;margin:0 8px 8px;',
  keys: 'order:6;flex:none;margin:0 8px 8px;',
  // Held at the foot of the column, over whatever scrolls behind it (see pinBar() for short screens).
  bar: 'position:sticky;bottom:0;order:7;flex:none;margin-top:auto;padding-bottom:4px;background:var(--redshift-backing);',
} as const;

type Part = keyof typeof STACK | 'controls';

/** Returns a new array with the item at `from` moved to `to` (others shift). Out of range: same order. */
export function moveCard<T>(order: readonly T[], from: number, to: number): T[] {
  if (from < 0 || from >= order.length || to < 0 || to >= order.length) return [...order];
  const next = [...order];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

/**
 * The Redshift Ruler. Galaxy cards are DOM buttons: drag one, or pick it
 * and press Left or Right, to put the nearest galaxy first. Each card shows a shape, the observed
 * line in nanometres and a position strip, so colour is never the only cue. A wrong order is a
 * kind miss with a hint; nobody loses for good.
 */
export class RedshiftGame extends MiniGameScene {
  private order: RedshiftGalaxy[] = [];
  private initial: RedshiftGalaxy[] = [];
  private selected = 0;
  /** html[data-high-contrast="true"], read at build and set by onHighContrastChange. */
  private highContrast = false;
  private root: HTMLElement | null = null;
  private awaitingRetry = false;
  /** The first miss in each attempt is free: hint, keep the order, no panel. Reset on retry. */
  private freeMissUsed = false;
  /** Card slots named by the last miss hint; cleared on the next move or retry. */
  private marked: number[] = [];
  /** 1 or 2. Only a solved round 2 wins. */
  private round = 1;
  private roundLine: HTMLElement | null = null;
  private dragFrom = -1;
  /** Set after a real drag so the click that follows it does not re-select the start card. */
  private suppressClick = false;
  private gfx: Phaser.GameObjects.Graphics | null = null;
  /** The baked strips under the ticks, and how many it shows. */
  private strips: StillArt | null = null;
  private stripCount = 0;
  private status: HTMLElement | null = null;
  private row: HTMLElement | null = null;
  private cards: HTMLButtonElement[] = [];
  private controls: HTMLButtonElement[] = [];
  /** The wrappers and text blocks that fit() restyles, each with its normal style. */
  private parts: { name: Part; el: HTMLElement; base: string }[] = [];
  /** True while the stacked layout is up: the strips are then in the cards, not on the canvas. */
  private stacked = false;
  /** True while the stacked column is stretched for a very short window. */
  private short = false;
  /** The tallest a card gets in the stacked column, in px. */
  private cardHeight = 0;

  constructor() {
    super(SceneKey.Redshift);
  }

  protected build(): void {
    this.highContrast =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
    this.selected = 0;
    this.awaitingRetry = false;
    this.freeMissUsed = false;
    this.marked = [];
    this.round = 1;
    this.dragFrom = -1;
    this.suppressClick = false;
    this.stacked = false;
    this.short = false;
    this.newRound();
    // Made before the Graphics, which draws the ticks over it.
    const count = this.order.length;
    this.stripCount = count;
    this.strips = stillArt(this, 'strips', stripBox(count), (g) =>
      paintStrips(g, count, this.highContrast),
    );
    this.gfx = this.add.graphics();
    this.buildDom();
    this.bindInput();
    this.onTeardown(() => {
      if (this.gfx?.scene) this.gfx.destroy();
      this.gfx = null;
      // The picture removes itself on shutdown.
      this.strips = null;
      this.marked = [];
      this.root = this.status = this.row = this.roundLine = null;
      this.cards = [];
      this.controls = [];
      this.parts = [];
    });
    this.refresh();
    this.say(this.miniInit.spec.howToPlay);
    this.cards[0]?.focus();
  }

  /** Cards in the current round: 3 or 4 in round 1, one more in round 2. */
  private wantCount(): number {
    return (this.miniInit.difficulty === 'gentle' ? 3 : 4) + (this.round - 1);
  }

  /** Round 1 uses the seed, round 2 seed+1; never starts already solved. */
  private newRound(): void {
    const round = makeRound(this.miniInit.seed + (this.round - 1), this.wantCount());
    this.initial = judgeOrder(round).ok ? [...round].reverse() : round;
    this.order = [...this.initial];
  }

  protected resetAttempt(): void {
    this.awaitingRetry = false;
    this.freeMissUsed = false;
    this.marked = [];
    this.dragFrom = -1;
    this.suppressClick = false;
    // "Try it easier" means fewer cards: rebuild the current round and the card buttons.
    if (this.order.length !== this.wantCount()) {
      this.newRound();
      this.buildCards();
    }
    this.order = [...this.initial];
    this.selected = 0;
    this.setEnabled(true);
    this.refresh();
    this.say(this.miniInit.spec.howToPlay);
    this.cards[0]?.focus();
  }

  /** Restyles in place: the cards stay, with their order, focus and any drag. */
  protected onHighContrastChange(on: boolean): void {
    this.highContrast = on;
    const look = domLook(on);
    this.root?.style.setProperty?.('--redshift-backing', look.backing);
    for (const card of this.cards) {
      card.style.background = look.cardFill;
      const [, strip, galaxy] = card.children as unknown as HTMLElement[];
      if (strip) {
        strip.style.border = look.stripBorder;
        strip.style.borderRadius = look.stripRadius;
        const [tick, rest] = strip.children as unknown as HTMLElement[];
        if (tick) tick.style.boxShadow = look.tickShadow;
        if (rest) {
          rest.style.top = rest.style.bottom = look.restEnd;
          rest.style.filter = look.restFilter;
        }
      }
      galaxy?.remove();
      card.append(makeGalaxy(on));
    }
    this.strips?.repaint((art) => paintStrips(art, this.stripCount, on));
    // The page's high-contrast borders change sizes: lay out again, which also redraws.
    this.fit();
  }

  // --- play ---------------------------------------------------------------------------------

  private canPlay(): boolean {
    return !this.isFinished && !this.awaitingRetry;
  }

  private select(i: number): void {
    if (this.suppressClick) {
      this.suppressClick = false;
      return;
    }
    if (!this.canPlay()) return;
    this.selected = i;
    this.refresh();
  }

  private moveSelected(by: number): void {
    if (!this.canPlay()) return;
    const to = this.selected + by;
    if (to < 0 || to >= this.order.length) return;
    this.marked = [];
    this.order = moveCard(this.order, this.selected, to);
    this.selected = to;
    this.refresh();
    this.cards[to]?.focus();
    // focus() leaves a card that is partly cut off where it is. No focus change, no scroll at all.
    if (this.stacked) this.cards[to]?.scrollIntoView?.({ block: 'nearest' });
  }

  private check(): void {
    if (!this.canPlay()) return;
    if (judgeOrder(this.order).ok) {
      if (this.round === 1) {
        this.round = 2;
        this.newRound();
        this.buildCards();
        this.selected = 0;
        this.refresh();
        this.say(COPY.roundTwo);
        this.cards[0]?.focus();
        return;
      }
      this.say(this.winLine());
      this.setEnabled(false);
      const size = this.scale as { width?: number; height?: number } | undefined;
      winSparkle(
        this,
        (size?.width ?? WIDTH) / 2,
        (size?.height ?? HEIGHT) / 2,
        this.miniInit.reducedMotion,
      );
      this.win();
      return;
    }
    const wrong = judgeOrder(this.order).firstWrong;
    this.marked = wrong >= 0 ? [wrong, wrong + 1] : [];
    this.refresh();
    this.say(`${COPY.miss} ${hintFor(this.order)}`);
    if (!this.freeMissUsed) {
      // The first miss in each attempt is free: hint and marks, progress kept, no panel.
      this.freeMissUsed = true;
      return;
    }
    this.awaitingRetry = true;
    this.setEnabled(false);
    this.missed();
  }

  /** The win line: the spec's tip body and its tag label, or the built-in fact when there is no tip. */
  private winLine(): string {
    const tip = this.miniInit.spec.tip;
    const fact = tip ? tip.body : WIN_FACT;
    const tag = tip ? tip.tag : 'established';
    return `Yes! ${fact} (${tagLabel(tag).toLowerCase()} science)`;
  }

  // --- drawing and DOM ----------------------------------------------------------------------

  private refresh(): void {
    if (this.roundLine) this.roundLine.textContent = redshiftRoundLine(this.round);
    this.order.forEach((g, i) => {
      const b = this.cards[i];
      if (!b) return;
      b.setAttribute('data-card', String(g.id));
      b.setAttribute('aria-pressed', String(i === this.selected));
      b.setAttribute('aria-label', this.cardLabel(g, i));
      const text = b.firstElementChild;
      if (text) text.textContent = this.cardText(g, i === this.selected);
      // A marked card is thick and dashed, so the cue is never colour alone.
      const marked = this.marked.includes(i);
      const plain = i === this.selected ? '4px solid #fff' : '2px solid #888';
      setBorder(b, marked ? MARKED_BORDER : plain, marked);
      const [tick, rest] = (b.children[1]?.children ?? []) as unknown as HTMLElement[];
      if (tick) tick.style.left = `${stripPos(g.observedNm) * 100}%`;
      if (rest) rest.style.left = `${stripPos(g.restNm) * 100}%`;
    });
    this.fit();
  }

  // --- layout -------------------------------------------------------------------------------

  private part(name: Part): HTMLElement | undefined {
    return this.parts.find((p) => p.name === name)?.el;
  }

  /**
   * The normal layout has fixed places that line up with the canvas strips. When words do not fit
   * them, everything stacks in one scrolling column: at a larger text size for any run-in, at the
   * normal size only for words that run past their card (a small or zoomed window).
   * Everything measured is the normal layout, so the choice cannot change what it was made from.
   */
  private fit(): void {
    const scroll = this.part('scroll');
    // Read first: the column loses its box, and so its position, while the normal layout is measured.
    const top = this.stacked ? (scroll?.scrollTop ?? 0) : 0;
    this.setStacked(false);
    const size = document.documentElement?.getAttribute('data-text-size');
    if (size === 'large' || size === 'max' ? this.collides() : this.cardsTooSmall()) {
      this.setStacked(true);
      this.clearPrivacyLink();
      this.holdWholeCard();
      this.pinBar();
      if (scroll) scroll.scrollTop = top;
    }
    this.draw();
  }

  /** True when, in the normal layout, some text runs into the next thing down. */
  private collides(): boolean {
    const [round, row, caption, controls] = (['round', 'row', 'caption', 'controls'] as const).map(
      (name) => this.part(name)?.getBoundingClientRect(),
    );
    if (!round || !row || !caption || !controls) return false;
    // 1 px of slack for rounding.
    if (bottomOf(round) > row.top + 1 || bottomOf(caption) > controls.top + 1) return true;
    return this.cards.some((card) => this.spills(card));
  }

  /** True when a card's words run past its bottom. */
  private spills(card: HTMLElement): boolean {
    const text = card.firstElementChild?.getBoundingClientRect();
    return !!text && bottomOf(text) > bottomOf(card.getBoundingClientRect()) + 1;
  }

  /**
   * Stacked only: a mark's thicker border moves neither a card's words nor the cards beside it.
   * The column's cards give up padding for it. A short window's cards have none to give, so there
   * each card keeps the difference free around itself.
   */
  private keepRoom(card: HTMLElement, i: number, marked: boolean, chosen: boolean): void {
    if (!this.stacked) return;
    // The page's high-contrast rule draws every unmarked card's border 2px.
    const unmarked = chosen && !this.highContrast ? 4 : 2;
    if (this.short) card.style.margin = `${marked ? 0 : MARK_PX - unmarked}px`;
    else card.style.padding = `${marked ? CARD_PAD + unmarked - MARK_PX : CARD_PAD}px 0`;
  }

  /**
   * Measures a card as chosen and marked, its fullest, then puts it back: choosing, moving or a
   * miss must not switch the layout.
   */
  private asFullest<T>(card: HTMLElement, i: number, measure: () => T, chosen = true): T {
    const text = card.firstElementChild;
    const galaxy = this.order[i];
    if (!text || !galaxy) return measure();
    const words = text.textContent;
    const border = card.style.border;
    text.textContent = this.cardText(galaxy, chosen);
    setBorder(card, MARKED_BORDER, true);
    this.keepRoom(card, i, true, chosen);
    const result = measure();
    text.textContent = words;
    setBorder(card, border, this.marked.includes(i));
    this.keepRoom(card, i, this.marked.includes(i), i === this.selected);
    return result;
  }

  /** True when some card could not hold its words. */
  private cardsTooSmall(): boolean {
    return this.cards.some((card, i) => this.asFullest(card, i, () => this.spills(card)));
  }

  private tallestCard(): number {
    const heights = this.cards.map((card, i) =>
      this.asFullest(card, i, () => card.getBoundingClientRect().height),
    );
    return Math.max(0, ...heights);
  }

  private setStacked(on: boolean): void {
    // Leave a normal layout alone: writing a style back rounds its percentages.
    if (!on && !this.stacked) return;
    this.stacked = on;
    this.short = false;
    for (const { name, el, base } of this.parts) {
      // The controls block gives up its own box so its lines can take their places in the column.
      const extra = name === 'controls' ? 'display:contents;' : STACK[name];
      el.style.cssText = on ? base + extra : base;
    }
    // Property by property: a whole cssText would wipe the border that refresh() sets.
    this.cards.forEach((card, i) => {
      Object.assign(card.style, {
        position: on ? 'static' : 'absolute',
        width: cardWidth(this.cards.length),
        margin: '0',
        height: on ? 'auto' : '100%',
        padding: on ? `${CARD_PAD}px 0` : '10px 16px',
        display: on ? 'flex' : '',
        flexDirection: on ? 'column' : '',
        justifyContent: on ? 'space-between' : '',
        flex: '',
        minWidth: HIT_CSS,
      });
      const strip = card.children[1] as HTMLElement | undefined;
      if (strip) strip.style.display = on ? 'block' : 'none';
      // The room the column has to spare goes under the words, not between them and the galaxy.
      const text = card.firstElementChild as HTMLElement | null;
      if (text) text.style.marginBottom = on ? 'auto' : '';
      const galaxy = card.children[2] as SVGElement | undefined;
      if (galaxy) galaxy.style.cssText = on ? GALAXY.above : GALAXY.beside;
      this.keepRoom(card, i, this.marked.includes(i), i === this.selected);
    });
  }

  /** The fixed Privacy link sits bottom right, above the game: end the column above it if a button would be under it. */
  private clearPrivacyLink(): void {
    const scroll = this.part('scroll');
    const link = document.getElementById?.('privacy-link')?.getBoundingClientRect();
    if (!scroll || !link) return;
    if (!this.controls.some((b) => hits(b.getBoundingClientRect(), link))) return;
    const under = bottomOf(scroll.getBoundingClientRect()) - link.top;
    scroll.style.bottom = `${Math.ceil(under) + 4}px`;
  }

  /**
   * In a very short window the column can be lower than a card, so that no scrolling shows one
   * whole. Then it runs from just under the mission line to the foot of the window, all of it left
   * of the Privacy link. The cards share that width, none narrower than its longest word, on more
   * than one line if need be.
   */
  private holdWholeCard(): void {
    const scroll = this.part('scroll');
    const row = this.part('row');
    this.cardHeight = this.tallestCard();
    if (!scroll || !row) return;
    const view = scroll.getBoundingClientRect();
    if (this.cardHeight <= view.height) return;
    this.short = true;
    const mission = document.querySelector?.('[data-mission]')?.getBoundingClientRect();
    const spare = mission ? Math.floor(view.top - bottomOf(mission)) - 2 : 0;
    if (spare > 0) scroll.style.top = `calc(${MISSION_CLEAR} - ${spare}px)`;
    scroll.style.bottom = '0px';
    this.cards.forEach((card, i) => {
      const style = { flex: '1 1 0', padding: '0', minWidth: 'min-content', width: 'auto' };
      Object.assign(card.style, style);
      this.keepRoom(card, i, this.marked.includes(i), i === this.selected);
    });
    row.style.gap = `${SHORT_GAP}px`;
    const link = document.getElementById?.('privacy-link')?.getBoundingClientRect();
    if (link) {
      const across = row.getBoundingClientRect();
      scroll.style.paddingRight = `${Math.ceil(across.left + across.width - link.left) + 4}px`;
    }
    this.setColumns(row);
    // Narrower cards can be taller.
    this.cardHeight = this.tallestCard();
  }

  /**
   * One line of cards if their words allow it, else two lines, else more. All lines share the same
   * columns, so the cards read in order, left to right and line after line.
   */
  private setColumns(row: HTMLElement): void {
    const n = this.cards.length;
    const columns = (count: number, width: string): void => {
      row.style.gridTemplateColumns = `repeat(${count},${width})`;
    };
    row.style.display = 'grid';
    row.style.gridAutoRows = '1fr';
    columns(n, 'min-content');
    const widths = (chosen: boolean): number[] =>
      this.cards.map((card, i) =>
        this.asFullest(card, i, () => card.getBoundingClientRect().width, chosen),
      );
    const plain = widths(false);
    const full = widths(true);
    const room = row.getBoundingClientRect().width;
    const gaps = (count: number): number => SHORT_GAP * (count - 1);
    // Only one card is chosen at a time: one line has to hold the widest "Chosen", not all.
    const extra = Math.max(0, ...full.map((w, i) => w - plain[i]!));
    let count = n;
    if (plain.reduce((sum, w) => sum + w, extra + gaps(n)) > room) {
      const widest = Math.max(0, ...full);
      count = Math.ceil(n / 2);
      while (count > 1 && count * widest + gaps(count) > room) count--;
    }
    columns(count, 'minmax(min-content,1fr)');
  }

  /**
   * Pins the buttons at the foot of the column. On a very short screen they would leave little to
   * read, or hide part of a card, so there they scroll too. Returns where the readable part of the
   * column ends.
   */
  private pinBar(): number {
    const scroll = this.part('scroll');
    const bar = this.part('bar');
    if (!scroll || !bar) return 0;
    const view = scroll.getBoundingClientRect();
    const buttons = bar.getBoundingClientRect();
    const pinned =
      buttons.height <= view.height / 2 && view.height - buttons.height >= this.cardHeight;
    if (!pinned) bar.style.position = 'static';
    // So the browser does not leave a focused card behind pinned buttons.
    scroll.style.scrollPaddingBottom = pinned ? `${Math.ceil(buttons.height)}px` : '0px';
    return pinned ? buttons.top : bottomOf(view);
  }

  /**
   * For a new message, in the stacked column only: scrolls so the status line shows above the
   * buttons, but never past the top of the cards, as the galaxies it talks about stay in view.
   * Instant, and moves no focus.
   */
  private reveal(): void {
    const scroll = this.part('scroll');
    const row = this.part('row');
    const status = this.part('status');
    if (!this.stacked || !scroll || !row || !status) return;
    scroll.scrollTop = 0;
    const hidden = bottomOf(status.getBoundingClientRect()) - this.pinBar();
    const most = row.getBoundingClientRect().top - scroll.getBoundingClientRect().top;
    scroll.scrollTop = Math.max(0, Math.min(hidden, most));
  }

  private cardText(g: RedshiftGalaxy, chosen: boolean): string {
    return `${chosen ? 'Chosen\n' : ''}${GLYPH[g.marker]} ${g.marker}\nLine at ${g.observedNm.toFixed(0)} nm`;
  }

  private cardLabel(g: RedshiftGalaxy, i: number): string {
    const look = this.marked.includes(i) ? COPY.lookHere : '';
    return `Position ${i + 1} of ${this.order.length}: ${g.marker} galaxy, line at ${g.observedNm.toFixed(0)} nanometres${look}`;
  }

  /** Per card: the strip of the visible spectrum with one bright tick at the observed line. */
  private draw(): void {
    const g = this.gfx;
    if (!g) return;
    g.clear();
    this.strips?.image.setVisible(!this.stacked);
    if (this.stacked) return;
    const n = this.order.length;
    if (n !== this.stripCount) {
      this.stripCount = n;
      this.strips?.repaint((art) => paintStrips(art, n, this.highContrast), stripBox(n));
    }
    const left = rowLeft(n);
    this.order.forEach((gal, i) => {
      const x = left + i * (cardW(n) + CARD_GAP) + 10;
      const w = cardW(n) - 20;
      if (this.highContrast) {
        g.lineStyle(3, 0xffffff, 1);
        g.strokeRect(x, STRIP_Y, w, STRIP_H);
      }
      // Drawn first: the marker lies over the dashes.
      paintRestLine(g, x + stripPos(gal.restNm) * w, this.highContrast);
      // White between dark edges, so that the line reads on every colour of the strip.
      const at = x + stripPos(gal.observedNm) * w;
      const edge = this.highContrast ? 3 : 2;
      g.fillStyle(this.highContrast ? 0x000000 : INK, 1);
      g.fillRect(at - 2 - edge, STRIP_Y - 4, 4 + 2 * edge, STRIP_H + 8);
      g.fillStyle(0xffffff, 1);
      g.fillRect(at - 2, STRIP_Y - 2, 4, STRIP_H + 4);
    });
  }

  private setEnabled(on: boolean): void {
    for (const b of [...this.cards, ...this.controls]) b.disabled = !on;
  }

  /** A new message: lay out again and bring it into view. Call it once the cards are drawn. */
  private say(text: string): void {
    if (this.status) this.status.textContent = text;
    this.fit();
    this.reveal();
  }

  private makeButton(label: string, css: string, fn: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = `font:inherit;margin:4px;padding:10px 16px;min-width:${HIT_CSS};min-height:${HIT_CSS};pointer-events:auto;${css}`;
    b.addEventListener('click', fn);
    return b;
  }

  /** A control button: aria-label is the plain name; the visible "key label" text is aria-hidden. */
  private makeKeyButton(key: string, label: string, fn: () => void): HTMLButtonElement {
    const b = this.makeButton('', '', fn);
    b.setAttribute('aria-label', label);
    const visible = document.createElement('span');
    visible.setAttribute('aria-hidden', 'true');
    visible.textContent = `${key} ${label}`;
    b.append(visible);
    return b;
  }

  private buildDom(): void {
    const root = document.createElement('div');
    this.root = root;
    root.setAttribute('data-redshift-ui', '');
    root.style.cssText = `position:absolute;left:0;right:0;top:0;bottom:0;color:#fff;font:${uiFont(1.1)} sans-serif;pointer-events:none;--redshift-backing:${domLook(this.highContrast).backing};`;

    const row = document.createElement('div');
    row.setAttribute('data-redshift-row', '');
    row.style.cssText = `position:absolute;left:0;right:0;top:${(CARD_Y / HEIGHT) * 100}%;height:${(100 / HEIGHT) * 100}%;`;
    this.row = row;
    this.buildCards();
    root.append(row);

    const roundLine = document.createElement('p');
    roundLine.setAttribute('data-redshift-round', '');
    roundLine.style.cssText = `position:absolute;left:0;right:0;top:${MISSION_CLEAR};margin:0;text-align:center;`;
    this.roundLine = roundLine;

    const caption = document.createElement('p');
    caption.style.cssText = `position:absolute;left:0;right:0;top:${((STRIP_Y + STRIP_H + 12) / HEIGHT) * 100}%;margin:0;text-align:center;`;
    caption.textContent = `${CAPTION} ${DASH_CAPTION} (${tagLabel('established').toLowerCase()} science)`;

    const controls = document.createElement('div');
    controls.style.cssText = `position:absolute;left:0;right:0;bottom:12px;text-align:center;`;
    // The concept line sits in the bottom block, clear of the mission line at the top.
    const intro = introLine(this.miniInit.spec, controls);
    this.status = document.createElement('p');
    this.status.setAttribute('data-redshift-status', '');
    this.status.setAttribute('aria-live', 'polite');
    this.status.style.cssText = `margin:0 auto 8px;max-width:720px;`;
    const hintKeys = document.createElement('p');
    hintKeys.style.cssText = 'margin:0 auto 8px;';
    hintKeys.textContent = COPY.mapKeys;
    const left = this.makeKeyButton('←', 'Move left', () => this.moveSelected(-1));
    const right = this.makeKeyButton('→', 'Move right', () => this.moveSelected(1));
    const check = this.makeKeyButton('Enter', 'Check', () => this.check());
    left.setAttribute('aria-keyshortcuts', 'ArrowLeft');
    right.setAttribute('aria-keyshortcuts', 'ArrowRight');
    check.setAttribute('aria-keyshortcuts', 'Enter');
    this.controls = [left, right, check];
    const bar = document.createElement('div');
    bar.append(left, right, check);
    controls.append(this.status, hintKeys, bar);
    // No box of its own until fit() stacks the layout: the parts are placed against the root.
    const scroll = document.createElement('div');
    scroll.setAttribute('data-redshift-scroll', '');
    scroll.style.cssText = 'display:contents;';
    scroll.append(row, roundLine, caption, controls);
    root.append(scroll);
    const parts: [Part, HTMLElement | null][] = [
      ['scroll', scroll],
      ['row', row],
      ['round', roundLine],
      ['caption', caption],
      ['controls', controls],
      ['intro', intro],
      ['status', this.status],
      ['keys', hintKeys],
      ['bar', bar],
    ];
    this.parts = parts.flatMap(([name, el]) =>
      el ? [{ name, el, base: el.style.cssText ?? '' }] : [],
    );
    this.mountOverlay(root);
    this.watchLayout([root, roundLine]);
  }

  /**
   * Fits again when the canvas or the text size changes. The root follows the canvas and the round
   * line the text size; a move without a resize (the Privacy link) comes from the scale manager.
   */
  private watchLayout(nodes: HTMLElement[]): void {
    const onResize = (): void => this.fit();
    this.game.scale.on('resize', onResize);
    this.onTeardown(() => {
      this.game.scale.off('resize', onResize);
    });
    if (typeof ResizeObserver === 'undefined') return;
    let frame = 0;
    const watch = new ResizeObserver(() => {
      // A frame later: resizing what is observed inside the callback raises a window error.
      if (typeof requestAnimationFrame !== 'function') return this.fit();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => this.fit());
    });
    for (const node of nodes) watch.observe(node);
    this.onTeardown(() => {
      watch.disconnect();
      if (frame) cancelAnimationFrame(frame);
    });
  }

  /** (Re)creates one card button per galaxy in the row. */
  private buildCards(): void {
    const row = this.row;
    if (!row) return;
    for (const old of this.cards) old.remove();
    this.cards = [];
    const n = this.order.length;
    const look = domLook(this.highContrast);
    for (let i = 0; i < n; i++) {
      const b = this.makeButton(
        '',
        `position:absolute;left:${((rowLeft(n) + i * (cardW(n) + CARD_GAP)) / WIDTH) * 100}%;width:${cardWidth(n)};height:100%;background:${look.cardFill};${this.highContrast ? 'border:3px solid #fff;' : ''}color:#fff;touch-action:none;margin:0;`,
        () => this.select(i),
      );
      const text = document.createElement('span');
      text.style.cssText = 'white-space:pre-line;pointer-events:none;';
      // The card's own strip, shown only in the stacked layout (the canvas draws it otherwise).
      const strip = document.createElement('span');
      strip.setAttribute('data-redshift-strip', '');
      strip.setAttribute('aria-hidden', 'true');
      strip.style.cssText = `display:none;position:relative;height:calc(${STRIP_H}px * var(--ui-scale,1));margin:4px 4px 0;background:${STRIP_GRADIENT};${this.highContrast ? `border:${look.stripBorder};` : `border-radius:${look.stripRadius};`}`;
      const tick = document.createElement('span');
      // Short of the strip's edges, and over the dashes, which run past them.
      tick.style.cssText = `position:absolute;top:calc(5px * var(--ui-scale,1));bottom:calc(5px * var(--ui-scale,1));z-index:1;width:4px;margin-left:-2px;background:#fff;box-shadow:${look.tickShadow};`;
      const rest = document.createElement('span');
      rest.style.cssText = `position:absolute;top:${look.restEnd};bottom:${look.restEnd};width:2px;margin-left:-1px;background:repeating-linear-gradient(180deg,#fff 0 4px,transparent 4px 7px);filter:${look.restFilter};`;
      strip.append(tick, rest);
      b.append(text, strip, makeGalaxy(this.highContrast));
      b.addEventListener('pointerdown', (ev) => {
        // A fresh press clears any click flag a drag left behind.
        this.suppressClick = false;
        this.dragFrom = this.canPlay() ? i : -1;
        // Keep the release on this card even if the pointer leaves it.
        if (ev) b.setPointerCapture?.((ev as PointerEvent).pointerId);
      });
      b.addEventListener('pointerup', (ev) => this.drop(ev as PointerEvent));
      b.addEventListener('pointercancel', () => {
        this.dragFrom = -1;
      });
      this.cards.push(b);
      row.append(b);
    }
  }

  /** Pointer drop: move the dragged card to the slot under the pointer. */
  private drop(ev: PointerEvent): void {
    const from = this.dragFrom;
    this.dragFrom = -1;
    if (from < 0 || !this.canPlay() || !this.row) return;
    const r = this.row.getBoundingClientRect();
    // Released above or below the row: a cancelled drag, nothing moves.
    if (ev.clientY < r.top || ev.clientY > r.top + r.height) return;
    const x = ((ev.clientX - r.left) / (r.width || 1)) * WIDTH;
    const to = this.short ? this.cardAt(ev.clientX, ev.clientY) : slotAtX(x, this.order.length);
    if (to === from) return; // a tap: the click that follows selects the card
    this.suppressClick = true;
    this.marked = [];
    this.order = moveCard(this.order, from, to);
    this.selected = to;
    this.refresh();
  }

  /** In a short window the cards do not sit at the design's slots: ask the cards themselves. */
  private cardAt(clientX: number, clientY: number): number {
    const boxes = this.cards.map((card) => card.getBoundingClientRect());
    // Margins differ, so the cards of one line need not share a top. They do overlap in height,
    // and no two lines do: a card that starts below a whole line starts the next one.
    const lines: { bottom: number; slots: number[] }[] = [];
    boxes.forEach((b, i) => {
      const last = lines.at(-1);
      if (last && b.top < last.bottom) {
        last.slots.push(i);
        last.bottom = Math.max(last.bottom, bottomOf(b));
      } else lines.push({ bottom: bottomOf(b), slots: [i] });
    });
    // The line under the pointer: the first that ends below it.
    const slots = (lines.find((l) => clientY < l.bottom) ?? lines.at(-1))?.slots ?? [];
    const at = slots.find((i) => clientX < boxes[i]!.left + boxes[i]!.width);
    return at ?? slots.at(-1) ?? 0;
  }

  private bindInput(): void {
    const kb = this.input.keyboard;
    const onEnter = (ev?: KeyboardEvent): void => {
      // A held Enter answers once per press.
      if (ev?.repeat) return;
      // Enter on a focused button is that button's own click.
      // That covers the shared Hint and Close buttons too, which are not in cards or controls.
      if (ev?.target && [...this.cards, ...this.controls].includes(ev.target as HTMLButtonElement))
        return;
      if (typeof HTMLButtonElement !== 'undefined' && ev?.target instanceof HTMLButtonElement)
        return;
      this.check();
    };
    const handlers: [string, (ev?: KeyboardEvent) => void][] = [
      ['keydown-LEFT', () => this.moveSelected(-1)],
      ['keydown-RIGHT', () => this.moveSelected(1)],
      ['keydown-ENTER', onEnter],
    ];
    for (const [ev, fn] of handlers) kb?.on(ev, fn);
    this.onTeardown(() => {
      for (const [ev, fn] of handlers) kb?.off(ev, fn);
    });
  }
}
