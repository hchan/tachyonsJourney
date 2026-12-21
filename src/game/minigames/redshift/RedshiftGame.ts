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

const WIDTH = 1280;
const HEIGHT = 720;
/** Card width: five cards are a little narrower so the row fits the stage. */
const cardW = (count: number): number => (count >= 5 ? 232 : 260);
const CARD_GAP = 20;
const CARD_Y = 250;
const STRIP_H = 24;
const STRIP_Y = CARD_Y + 120;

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
  /** html[data-high-contrast="true"], read once at build. */
  private highContrast = false;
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
  private status: HTMLElement | null = null;
  private row: HTMLElement | null = null;
  private cards: HTMLButtonElement[] = [];
  private controls: HTMLButtonElement[] = [];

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
    this.newRound();
    this.gfx = this.add.graphics();
    this.buildDom();
    this.bindInput();
    this.onTeardown(() => {
      if (this.gfx?.scene) this.gfx.destroy();
      this.gfx = null;
      this.marked = [];
      this.status = this.row = this.roundLine = null;
      this.cards = [];
      this.controls = [];
    });
    this.say(this.miniInit.spec.howToPlay);
    this.refresh();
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
    this.say(this.miniInit.spec.howToPlay);
    this.refresh();
    this.cards[0]?.focus();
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
  }

  private check(): void {
    if (!this.canPlay()) return;
    if (judgeOrder(this.order).ok) {
      if (this.round === 1) {
        this.round = 2;
        this.newRound();
        this.buildCards();
        this.selected = 0;
        this.say(COPY.roundTwo);
        this.refresh();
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
    this.say(`${COPY.miss} ${hintFor(this.order)}`);
    const wrong = judgeOrder(this.order).firstWrong;
    this.marked = wrong >= 0 ? [wrong, wrong + 1] : [];
    if (!this.freeMissUsed) {
      // The first miss in each attempt is free: hint and marks, progress kept, no panel.
      this.freeMissUsed = true;
      this.refresh();
      return;
    }
    this.awaitingRetry = true;
    this.setEnabled(false);
    this.refresh();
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
      b.style.border = this.marked.includes(i)
        ? '6px dashed #ffd23f'
        : i === this.selected
          ? '4px solid #fff'
          : '2px solid #888';
    });
    this.draw();
  }

  private cardText(g: RedshiftGalaxy, chosen: boolean): string {
    return `${chosen ? 'Chosen\n' : ''}${GLYPH[g.marker]} ${g.marker}\nLine at ${g.observedNm.toFixed(0)} nm`;
  }

  private cardLabel(g: RedshiftGalaxy, i: number): string {
    const look = this.marked.includes(i) ? COPY.lookHere : '';
    return `Position ${i + 1} of ${this.order.length}: ${g.marker} galaxy, line at ${g.observedNm.toFixed(0)} nanometres${look}`;
  }

  /** Per card: a dark strip for the visible spectrum with one bright tick at the observed line. */
  private draw(): void {
    const g = this.gfx;
    if (!g) return;
    g.clear();
    const n = this.order.length;
    const left = rowLeft(n);
    this.order.forEach((gal, i) => {
      const x = left + i * (cardW(n) + CARD_GAP) + 10;
      const w = cardW(n) - 20;
      g.fillStyle(0x202020, 1);
      g.fillRect(x, STRIP_Y, w, STRIP_H);
      if (this.highContrast) {
        g.lineStyle(3, 0xffffff, 1);
        g.strokeRect(x, STRIP_Y, w, STRIP_H);
      }
      const f = (gal.observedNm - MIN_VISIBLE_NM) / (MAX_VISIBLE_NM - MIN_VISIBLE_NM);
      g.lineStyle(4, 0xffffff, 1);
      g.lineBetween(x + f * w, STRIP_Y, x + f * w, STRIP_Y + STRIP_H);
    });
  }

  private setEnabled(on: boolean): void {
    for (const b of [...this.cards, ...this.controls]) b.disabled = !on;
  }

  private say(text: string): void {
    if (this.status) this.status.textContent = text;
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
    root.setAttribute('data-redshift-ui', '');
    root.style.cssText = `position:absolute;left:0;right:0;top:0;bottom:0;color:#fff;font:${uiFont(1.1)} sans-serif;pointer-events:none;`;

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
    root.append(roundLine);

    const caption = document.createElement('p');
    caption.style.cssText = `position:absolute;left:0;right:0;top:${((STRIP_Y + STRIP_H + 12) / HEIGHT) * 100}%;margin:0;text-align:center;`;
    caption.textContent = CAPTION;
    root.append(caption);

    const controls = document.createElement('div');
    controls.style.cssText = `position:absolute;left:0;right:0;bottom:12px;text-align:center;`;
    // The concept line sits in the bottom block, clear of the mission line at the top.
    introLine(this.miniInit.spec, controls);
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
    controls.append(this.status, hintKeys, left, right, check);
    root.append(controls);
    this.mountOverlay(root);
  }

  /** (Re)creates one card button per galaxy in the row. */
  private buildCards(): void {
    const row = this.row;
    if (!row) return;
    for (const old of this.cards) old.remove();
    this.cards = [];
    const n = this.order.length;
    for (let i = 0; i < n; i++) {
      const b = this.makeButton(
        '',
        `position:absolute;left:${((rowLeft(n) + i * (cardW(n) + CARD_GAP)) / WIDTH) * 100}%;width:${(cardW(n) / WIDTH) * 100}%;height:100%;${this.highContrast ? 'background:#000;border:3px solid #fff;' : 'background:#303030;'}color:#fff;touch-action:none;margin:0;`,
        () => this.select(i),
      );
      const text = document.createElement('span');
      text.style.cssText = 'white-space:pre-line;pointer-events:none;';
      b.append(text);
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
    const to = slotAtX(x, this.order.length);
    if (to === from) return; // a tap: the click that follows selects the card
    this.suppressClick = true;
    this.marked = [];
    this.order = moveCard(this.order, from, to);
    this.selected = to;
    this.refresh();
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
