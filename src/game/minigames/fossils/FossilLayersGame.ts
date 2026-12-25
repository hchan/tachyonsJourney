import Phaser from 'phaser';
import {
  LAYER_FACT,
  dealFossils,
  judgeStack,
  type Fossil,
  type FossilId,
  type FossilMode,
} from '../../../core/fossilLayers';
import { DESIGN_HEIGHT } from '../../../core/design';
import { HIT_CSS, uiFont } from '../../../core/uiScale';
import { tagLabel } from '../../ui/FactCardView';
import {
  FOSSIL_LINES,
  fossilBackLine,
  fossilFactLine,
  fossilLayerLabel,
  fossilMissHint,
  fossilPickedLine,
  fossilPlacedLine,
} from '../../../story/miniGameLines';
import { introLine } from '../introLine';
import { MiniGameScene } from '../MiniGameScene';
import { winSparkle } from '../winSparkle';

export const FOSSIL_SCENE_KEY = 'minigame-fossils';
const FACT_ID = 'fossil-fact';

const CX = 640;
const TOP = 70;
const LAYER_H = 56;
const LAYER_W = 520;
/** Unpainted strip under each layer, so the layers read as separate. */
const LAYER_SEAM = 4;
/** Room, in screen pixels, between the painted layers and the mission line or the words. */
const PAINT_CLEAR_PX = 4;
/** A painted layer thinner than this on screen is not worth showing. */
export const MIN_LAYER_PX = 8;

/** Where the painted stack starts and how tall each layer is, in design units. */
export interface PaintedLayers {
  readonly top: number;
  readonly layerH: number;
}
const FULL_SIZE: PaintedLayers = { top: TOP, layerH: LAYER_H };

/**
 * Fits `count` painted layers between the mission line and the first words. Both are measured in
 * screen pixels from the top of the canvas; `pxPerUnit` is the canvas scale. The stack keeps its
 * usual size and place when there is room. Null when the layers would be too thin to show.
 */
export function fitPaintedLayers(
  count: number,
  missionBottom: number,
  wordsTop: number,
  pxPerUnit: number,
): PaintedLayers | null {
  const from = (missionBottom + PAINT_CLEAR_PX) / pxPerUnit;
  const to = (wordsTop - PAINT_CLEAR_PX) / pxPerUnit;
  const layerH = Math.min(LAYER_H, (to - from) / count);
  if (layerH * pxPerUnit < MIN_LAYER_PX) return null;
  return { top: Math.max(from, Math.min(TOP, to - count * layerH)), layerH };
}
/** Time each rock layer takes to be uncovered during the dig. */
const DIG_STEP_MS = 700;

/** How far the focus ring reaches past a button (index.html: 2px offset, 3px outline). */
const RING_PX = 5;
/**
 * Two columns: a box scrolled to one of its buttons stops short enough to show the ring, with a
 * pixel to spare because scrolling lands on whole pixels.
 */
const RING_SCROLL = `scroll-padding:${RING_PX + 1}px 0;`;
/** Room on the right of the two-column layout for the Menu and Hint buttons and the Privacy link. */
const COMPACT_SIDE = 'max(2.5rem + 48px, 3rem * var(--ui-scale,1) + 1rem)';
const BUTTON_LOOK = 'color:#fff;background:#1b1b3a;border:2px solid #fff;pointer-events:auto;';
/** Buttons in the one-column layout. */
const ROOMY = `font:inherit;margin:4px;padding:10px 16px;min-width:${HIT_CSS};min-height:${HIT_CSS};${BUTTON_LOOK}`;
/** Buttons in the two-column layout: the story text size and the smallest touch target. */
const TIGHT = `font:inherit;font-size:${uiFont(1)};line-height:1.15;margin:2px;padding:4px 8px;min-width:44px;min-height:44px;${BUTTON_LOOK}`;

/** A simple picture for each fossil; the name is always shown too, so the picture is a bonus. */
const PICTURE: Record<FossilId, string> = {
  trilobite: '🦐',
  dimetrodon: '🦴',
  stegosaurus: '🦴',
  trex: '🦖',
  mammoth: '🐘',
};
/**
 * Strength of a placed card's contents and colours. Never the button's own opacity, which would
 * fade its focus ring too. High contrast forces the colours back, so there only the contents fade.
 */
const PLACED_FADE = 0.4;
const LAYER_FILL = [0x6b4f3a, 0x7d6048, 0x8f7357, 0xa0866a, 0xb39a7e];

const KEYS: readonly [string, number][] = [
  ['UP', -1],
  ['LEFT', -1],
  ['DOWN', 1],
  ['RIGHT', 1],
];

export const LAYER_NOTE = FOSSIL_LINES.layerNote;

export const LIFT_HINT = FOSSIL_LINES.liftHint;

/**
 * Ch08 fossil layers: pick a fossil, then a layer (cards and layer buttons, arrow keys move the
 * focus and Enter or a click chooses). Filling every layer judges the stack: a wrong stack gives a
 * kind hint through missed(); a right one digs the layers open and reveals each age, then wins.
 */
export class FossilLayersGame extends MiniGameScene {
  private deck: Fossil[] = [];
  /** Index 0 is the bottom layer. */
  private stack: (FossilId | null)[] = [];
  private selected: FossilId | null = null;
  private awaitingRetry = false;
  /** True once this attempt's free first miss has been spent (reset on retry and restart). */
  private freeTryUsed = false;
  private digging = false;
  private dig = { k: 0 };
  private pending: Phaser.Time.TimerEvent[] = [];
  private gfx: Phaser.GameObjects.Graphics | null = null;
  /** Size and place of the painted layers, fitted to the room above the words. */
  private painted = FULL_SIZE;
  /** html[data-high-contrast="true"], read at build. */
  private highContrast = false;
  private status: HTMLElement | null = null;
  private factEl: HTMLElement | null = null;
  private cards = new Map<FossilId, HTMLButtonElement>();
  private layerBtns: HTMLButtonElement[] = [];

  constructor() {
    super(FOSSIL_SCENE_KEY);
  }

  private get mode(): FossilMode {
    return this.miniInit.difficulty === 'gentle' ? 'gentle' : 'full';
  }

  protected build(): void {
    this.selected = null;
    this.awaitingRetry = false;
    this.freeTryUsed = false;
    this.digging = false;
    this.dig = { k: 0 };
    this.pending = [];
    this.cards = new Map();
    this.layerBtns = [];
    this.painted = FULL_SIZE;
    this.deal();
    this.highContrast =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
    this.gfx = this.add.graphics();
    this.buildDom();
    this.bindInput();
    this.onTeardown(() => {
      this.clearPending();
      if (this.gfx?.scene) this.gfx.destroy();
      this.gfx = null;
      this.status = this.factEl = null;
      this.cards = new Map();
      this.layerBtns = [];
    });
    this.refresh();
    this.say(FOSSIL_LINES.pickToStart);
    this.draw();
    this.focusFirstCard();
    this.watchLayout();
  }

  protected resetAttempt(): void {
    this.clearPending();
    this.awaitingRetry = false;
    this.freeTryUsed = false;
    this.digging = false;
    this.selected = null;
    this.dig.k = 0;
    // "Try it easier" changes the fossil count, so rebuild the cards and layers.
    if (this.deck.length !== dealFossils(this.miniInit.seed, this.mode).length) {
      this.deal();
      this.rebuildDom();
    } else {
      this.stack = this.deck.map(() => null);
    }
    this.refresh();
    this.say(FOSSIL_LINES.freshStart);
    this.draw();
    this.focusFirstCard();
  }

  protected override onReducedMotionChange(on: boolean): void {
    if (on) {
      this.tweens.killTweensOf(this.dig);
      if (this.digging && !this.isFinished) {
        // Finish the dig now: no more motion, same reveal and win.
        this.clearPending();
        this.dig.k = 1;
        this.revealAll();
        this.finishDig();
        return;
      }
      if (this.digging) this.dig.k = 1;
    }
    this.draw();
  }

  /** The science fact sits outside the live line: Keep going reads it too. */
  protected override winDetailId(): string | null {
    return this.factEl?.hidden === false ? FACT_ID : null;
  }

  // --- helpers ------------------------------------------------------------------------------

  private deal(): void {
    this.deck = dealFossils(this.miniInit.seed, this.mode);
    this.stack = this.deck.map(() => null);
  }

  private clearPending(): void {
    for (const t of this.pending) t.remove();
    this.pending = [];
    this.tweens.killTweensOf(this.dig);
  }

  private later(ms: number, fn: () => void): void {
    const timer: Phaser.Time.TimerEvent = this.time.delayedCall(ms, () => {
      this.pending = this.pending.filter((t) => t !== timer);
      fn();
    });
    this.pending.push(timer);
  }

  private say(text: string): void {
    if (!this.status) return;
    this.status.textContent = text;
    if (this.textBox) this.textBox.scrollTop = 0;
    this.fit();
  }

  private nameOf(id: FossilId): string {
    return this.deck.find((f) => f.id === id)?.name ?? id;
  }

  private placed(id: FossilId): boolean {
    return this.stack.includes(id);
  }

  // --- choosing -----------------------------------------------------------------------------

  private pick(id: FossilId): void {
    if (this.isFinished || this.awaitingRetry || this.digging || this.placed(id)) return;
    this.selected = this.selected === id ? null : id;
    this.refresh();
    this.say(this.selected ? fossilPickedLine(this.nameOf(id)) : FOSSIL_LINES.pickToStart);
    if (this.selected) this.layerBtns[this.layerBtns.length - 1]?.focus();
  }

  private chooseLayer(slot: number): void {
    if (this.isFinished || this.awaitingRetry || this.digging) return;
    const here = this.stack[slot] ?? null;
    if (!this.selected) {
      // No fossil in hand: lift the one in this layer back to the cards.
      if (here) {
        this.stack[slot] = null;
        this.refresh();
        this.say(fossilBackLine(this.nameOf(here)));
        this.focusFirstCard();
      }
      return;
    }
    const id = this.selected;
    const lead = here ? `${this.nameOf(here)} is back with the cards. ` : '';
    this.stack[slot] = id;
    this.selected = null;
    this.refresh();
    if (this.stack.every((s) => s !== null)) {
      this.judge();
      return;
    }
    this.say(fossilPlacedLine(lead, this.nameOf(id), slot + 1));
    this.focusFirstCard();
  }

  private judge(): void {
    const full = this.stack as FossilId[];
    const { solved, misplaced } = judgeStack(full);
    if (solved) {
      this.startDig();
      return;
    }
    const n = misplaced.length;
    const hint = fossilMissHint(n);
    if (!this.freeTryUsed) {
      // Free first miss: hint only; the stack stays (lift a fossil to change it), nothing is reported.
      this.freeTryUsed = true;
      this.say(`${hint} ${LIFT_HINT}`);
      this.focusFirstCard();
      return;
    }
    this.awaitingRetry = true;
    this.say(`${hint} ${FOSSIL_LINES.tryAgainTail}`);
    this.missed();
  }

  // --- the dig and reveal -------------------------------------------------------------------

  private startDig(): void {
    this.digging = true;
    this.refresh();
    const n = this.stack.length;
    if (this.miniInit.reducedMotion) {
      this.dig.k = 1;
      this.revealAll();
      this.finishDig();
      return;
    }
    this.say(FOSSIL_LINES.gotIt);
    this.dig.k = 0;
    this.tweens.add({
      targets: this.dig,
      k: 1,
      duration: n * DIG_STEP_MS,
      onUpdate: () => this.draw(),
    });
    // Top layer first: the dig goes down. Slot n-1 is the top.
    for (let i = 0; i < n; i++) {
      this.later((i + 1) * DIG_STEP_MS, () => {
        this.revealSlot(n - 1 - i);
        if (i === n - 1) this.finishDig();
      });
    }
  }

  private revealSlot(slot: number): void {
    const id = this.stack[slot];
    const btn = this.layerBtns[this.layerBtns.length - 1 - slot];
    const fossil = this.deck.find((f) => f.id === id);
    if (btn && fossil) btn.textContent = `${fossil.name}: ${fossil.ageText}`;
  }

  private revealAll(): void {
    for (let s = 0; s < this.stack.length; s++) this.revealSlot(s);
  }

  private finishDig(): void {
    this.say(FOSSIL_LINES.stackedRight);
    if (this.factEl) {
      this.factEl.textContent = fossilFactLine(
        LAYER_FACT.text,
        tagLabel(LAYER_FACT.tag).toLowerCase(),
      );
      this.factEl.hidden = false;
      this.fit();
    }
    this.draw();
    const middle = this.painted.top + (this.stack.length * this.painted.layerH) / 2;
    winSparkle(this, CX, middle, !!this.miniInit.reducedMotion);
    this.win();
  }

  // --- drawing and DOM ----------------------------------------------------------------------

  private draw(): void {
    const g = this.gfx;
    if (!g) return;
    g.clear();
    const n = this.stack.length;
    const k = this.miniInit.reducedMotion ? (this.digging ? 1 : 0) : this.dig.k;
    const { top, layerH } = this.painted;
    const height = layerH - LAYER_SEAM;
    const inset = (8 * layerH) / LAYER_H;
    for (let slot = 0; slot < n; slot++) {
      const y = top + (n - 1 - slot) * layerH;
      const opened = this.digging && k * n > n - 1 - slot;
      g.fillStyle(LAYER_FILL[slot % LAYER_FILL.length]!, 1);
      g.fillRect(CX - LAYER_W / 2, y, LAYER_W, height);
      if (this.highContrast) {
        g.lineStyle(3, 0xffffff, 1);
        g.strokeRect(CX - LAYER_W / 2, y, LAYER_W, height);
      }
      if (opened) {
        g.fillStyle(0xf2e6c8, 1);
        g.fillRect(CX - LAYER_W / 2 + 8, y + inset, LAYER_W - 16, height - 2 * inset);
      }
    }
  }

  /** Re-labels every card and layer from the state. Text and ARIA carry the state, not colour. */
  private refresh(): void {
    const n = this.stack.length;
    for (const f of this.deck) {
      const b = this.cards.get(f.id);
      if (!b) continue;
      const on = this.selected === f.id;
      const used = this.placed(f.id);
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-disabled', String(used));
      this.markCard(f.id, b);
      const note = used ? ' (placed)' : on ? ' (picked)' : '';
      const label = b.querySelectorAll('[data-fossil-name]')[0];
      if (label) label.textContent = `${f.name}${note}`;
    }
    this.layerBtns.forEach((b, i) => {
      const slot = n - 1 - i;
      const id = this.stack[slot];
      const where = slot === 0 ? ', bottom' : slot === n - 1 ? ', top' : '';
      const what = id ? this.nameOf(id) : 'empty';
      if (!this.digging) b.textContent = fossilLayerLabel(slot + 1, where, what);
      b.setAttribute('aria-label', `Layer ${slot + 1} of ${n}${where}: ${what}`);
    });
  }

  /** Fade and border of a card. Set again after a layout change, which rewrites the style. */
  private markCard(id: FossilId, b: HTMLButtonElement): void {
    const used = this.placed(id);
    const edge = used ? `rgba(255,255,255,${PLACED_FADE})` : '#fff';
    b.style.border = this.selected === id ? '4px solid #ffee88' : `2px solid ${edge}`;
    b.style.background = used ? `rgba(27,27,58,${PLACED_FADE})` : '#1b1b3a';
    for (const part of Array.from(b.children)) {
      (part as HTMLElement).style.opacity = used ? String(PLACED_FADE) : '1';
    }
  }

  private focusFirstCard(): void {
    const next = this.deck.find((f) => !this.placed(f.id));
    if (next) this.cards.get(next.id)?.focus();
    else this.layerBtns[0]?.focus();
  }

  private makeButton(): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    // A held Enter or Space must choose once: swallow the auto-repeats so no extra click follows.
    b.addEventListener('keydown', (e) => {
      if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
    });
    b.style.cssText = ROOMY;
    b.style.minHeight = HIT_CSS;
    // In a scrolling box focus() leaves a button that is partly cut off where it is; keyboard
    // players must see it all, with its ring. A mouse click must not move it from under them.
    b.addEventListener('focus', () => {
      if (this.compactFor !== null && b.matches?.(':focus-visible')) {
        b.scrollIntoView?.({ block: 'nearest' });
      }
    });
    return b;
  }

  private root: HTMLElement | null = null;
  private textBox: HTMLElement | null = null;
  private noteEl: HTMLElement | null = null;
  private deckBox: HTMLElement | null = null;
  private layerBox: HTMLElement | null = null;
  /** Screen the two-column layout was chosen for; null while the one-column layout is in use. */
  private compactFor: string | null = null;
  /** Two columns only: the cards' box would be lower than a card, so the layer note makes room. */
  private lowDeck = false;

  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-fossil-ui', '');
    const para = (attr: string, extra = ''): HTMLElement => {
      const p = document.createElement('p');
      p.setAttribute(attr, '');
      p.style.cssText = `margin:0 auto 6px;max-width:720px;${extra}`;
      return p;
    };
    const how = para('data-fossil-howto', `font-size:${uiFont(1)};`);
    how.textContent = this.miniInit.spec.howToPlay;
    this.status = para('data-fossil-status');
    this.status.setAttribute('aria-live', 'polite');
    this.factEl = para('data-fossil-fact', `font-size:${uiFont(1)};`);
    this.factEl.hidden = true;
    this.factEl.setAttribute('id', FACT_ID);
    // Seen first when the text box is a scrolling column (no effect in the one-column layout).
    this.status.style.order = '-2';
    this.factEl.style.order = '-1';
    this.textBox = document.createElement('div');
    this.layerBox = document.createElement('div');
    this.layerBox.setAttribute('role', 'group');
    this.layerBox.setAttribute('aria-label', 'Rock layers');
    this.deckBox = document.createElement('div');
    this.deckBox.setAttribute('role', 'group');
    this.deckBox.setAttribute('aria-label', 'Fossil cards');
    this.noteEl = para('data-fossil-layer-note');
    this.noteEl.textContent = LAYER_NOTE;
    introLine(this.miniInit.spec, this.textBox, 'data-fossil-intro');
    this.textBox.append(how, this.status, this.factEl);
    root.append(this.textBox, this.layerBox, this.noteEl, this.deckBox);
    this.root = root;
    this.compactFor = null;
    this.lowDeck = false;
    this.fillControls();
    this.applyLayout(null);
    this.mountOverlay(root);
    this.onTeardown(() => {
      this.root = this.textBox = this.noteEl = this.deckBox = this.layerBox = null;
    });
  }

  /**
   * The one-column layout sits on the bottom and grows upwards. When it would reach the mission
   * line (large text, zoom), use two columns between the mission line and the bottom edge. That
   * choice then holds until the screen or the mission line changes, so play does not jump about.
   */
  private fit(): void {
    const root = this.root;
    const stage = root?.parentElement;
    const mission = stage?.querySelectorAll('[data-mission]')[0];
    if (!root || !stage || !mission) return;
    const box = stage.getBoundingClientRect();
    const missionBottom = mission.getBoundingClientRect().bottom;
    const screen = `${box.width}x${box.height}:${missionBottom - box.top}`;
    const top = Math.ceil(missionBottom - box.top) + 4;
    if (this.compactFor === screen) return this.applyLayout(top);
    this.lowDeck = false;
    this.applyLayout(null);
    this.clearPrivacyLink();
    const covers = root.getBoundingClientRect().top < missionBottom;
    this.compactFor = covers ? screen : null;
    if (!covers) return this.fitPainted(box, missionBottom);
    this.applyLayout(top);
    this.holdWholeCard(top);
    // The focused button may now be out of sight.
    const buttons = [...this.cards.values(), ...this.layerBtns];
    buttons.find((b) => b === document.activeElement)?.scrollIntoView?.({ block: 'nearest' });
  }

  /**
   * In a very short window the layer note leaves the cards' box lower than a card, so no scrolling
   * shows one whole. There the note joins the scrolling words and the cards get its room. Cards are
   * measured at their fullest, so picking or placing one does not switch the layout.
   */
  private holdWholeCard(top: number): void {
    const deck = this.deckBox;
    if (!deck) return;
    let tallest = 0;
    for (const f of this.deck) {
      const b = this.cards.get(f.id);
      const label = b?.querySelectorAll('[data-fossil-name]')[0];
      if (!b || !label) continue;
      label.textContent = `${f.name} (placed)`;
      b.style.border = '4px solid #ffee88';
      tallest = Math.max(tallest, b.getBoundingClientRect().height);
    }
    this.lowDeck = deck.clientHeight < tallest + 2 * RING_PX;
    this.refresh();
    if (this.lowDeck) this.applyLayout(top);
  }

  /**
   * One-column layout: the painted layers go in the room between the mission line and the words.
   * They are on the canvas and move no DOM, so this cannot change what it measures.
   */
  private fitPainted(box: DOMRect, missionBottom: number): void {
    const { root, gfx } = this;
    if (!root || !gfx) return;
    const pxPerUnit = box.height / DESIGN_HEIGHT;
    const wordsTop = root.getBoundingClientRect().top;
    // Nothing measurable (not laid out): leave the layers as they are.
    if (!(pxPerUnit > 0) || !Number.isFinite(missionBottom + wordsTop)) return;
    const n = this.stack.length;
    const fit = fitPaintedLayers(n, missionBottom - box.top, wordsTop - box.top, pxPerUnit);
    gfx.setVisible(fit !== null);
    this.setPainted(fit ?? FULL_SIZE);
  }

  private setPainted(next: PaintedLayers): void {
    if (next.top === this.painted.top && next.layerH === this.painted.layerH) return;
    this.painted = next;
    this.draw();
  }

  /**
   * The fixed Privacy link (index.html) sits bottom right, above the game. When a card of the
   * one-column layout would be under it (a full stack on a small window), narrow the cards, then
   * if need be move their row left. Sideways only, so nothing jumps up or down during play.
   * applyLayout undoes both. The two-column layout already keeps room for the link.
   */
  private clearPrivacyLink(): void {
    const deck = this.deckBox;
    const link = document.getElementById?.('privacy-link')?.getBoundingClientRect();
    if (!deck || !link) return;
    const cards = [...this.cards.values()];
    const under = (): boolean =>
      cards.some((b) => {
        const r = b.getBoundingClientRect();
        return (
          r.right > link.left && r.left < link.right && r.bottom > link.top && r.top < link.bottom
        );
      });
    if (!under()) return;
    for (const b of cards) b.style.cssText += 'padding-left:8px;padding-right:8px;';
    if (under()) {
      const room = Math.ceil(deck.getBoundingClientRect().right - link.left);
      deck.style.cssText += `padding-right:${room}px;`;
    }
  }

  /** `top` null: one column on the bottom edge. A number: two columns starting that far down. */
  private applyLayout(top: number | null): void {
    const { root, textBox, noteEl, layerBox, deckBox } = this;
    if (!root || !textBox || !noteEl || !layerBox || !deckBox) return;
    const two = top !== null;
    // Two columns hide the painted layers; the win sparkle then keeps its usual place.
    if (two) this.setPainted(FULL_SIZE);
    const text = `text-align:center;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:none;`;
    root.style.cssText = two
      ? `position:absolute;left:12px;right:${COMPACT_SIDE};top:${top}px;bottom:12px;display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);grid-template-rows:minmax(2.5em,1fr) auto auto;gap:8px 12px;${text}`
      : `position:absolute;left:0;right:0;bottom:12px;${text}`;
    const scroll = 'min-height:0;overflow:hidden auto;pointer-events:auto;';
    textBox.style.cssText = two
      ? `grid-column:2;grid-row:1;display:flex;flex-direction:column;${scroll}`
      : '';
    // The boxes clip at their padding edge, so each pads out to the ring and takes the same back
    // as negative margin: the buttons stay where they were. Cards add their own 2px margin, so
    // their 4px leaves the same spare pixel at the two ends of the scroll.
    layerBox.style.cssText = two
      ? `grid-column:1;grid-row:1 / span 3;${scroll}padding:${RING_PX}px;margin:-1px;${RING_SCROLL}`
      : '';
    noteEl.style.cssText = `margin:0 auto 6px;max-width:720px;font-size:${uiFont(1)};${two ? 'grid-column:2;grid-row:2;' : ''}`;
    deckBox.style.cssText = two
      ? `grid-column:2;grid-row:3;${scroll}padding:4px;margin:-4px;${RING_SCROLL}`
      : '';
    // The note is a child of the game, or in a very short window the last of the words.
    if (two && this.lowDeck) {
      if (noteEl.parentElement !== textBox) textBox.append(noteEl);
    } else if (noteEl.parentElement !== root) {
      root.insertBefore(noteEl, deckBox);
    }
    const base = two ? TIGHT : ROOMY;
    for (const b of this.layerBtns) {
      b.style.cssText = `${base}display:block;margin:2px auto;width:${two ? '100%' : `${LAYER_W}px`};max-width:${LAYER_W}px;`;
    }
    for (const [id, b] of this.cards) {
      b.style.cssText = base;
      const pic = b.firstElementChild as HTMLElement | null;
      if (pic) {
        pic.style.cssText = two
          ? 'display:inline;margin-right:8px;'
          : `display:block;font-size:${uiFont(2)};`;
      }
      this.markCard(id, b);
    }
    // The painted rock layers would lie behind the text in two columns.
    this.gfx?.setVisible(!two);
  }

  /** Text size, zoom and window changes resize the stage, the mission line or the game's own box. */
  private watchLayout(): void {
    const root = this.root;
    const stage = root?.parentElement;
    if (!root || !stage) return;
    let frame = 0;
    const later = (): void => {
      // A frame later: resizing what is observed inside the callback raises a window error.
      if (typeof requestAnimationFrame !== 'function') return this.fit();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => this.fit());
    };
    // The canvas can move or rescale with no observed box changing size.
    const scale = this.game.scale;
    scale.on('resize', later);
    let watch: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      watch = new ResizeObserver(later);
      for (const node of [root, stage, ...stage.querySelectorAll('[data-mission]')]) {
        watch.observe(node);
      }
    }
    this.onTeardown(() => {
      scale.off('resize', later);
      watch?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    });
  }

  private fillControls(): void {
    const n = this.deck.length;
    this.cards = new Map();
    this.layerBtns = [];
    this.compactFor = null;
    this.deckBox?.replaceChildren();
    this.layerBox?.replaceChildren();
    // Layers listed top first, like the ground.
    for (let slot = n - 1; slot >= 0; slot--) {
      const b = this.makeButton();
      b.setAttribute('data-fossil-layer', String(slot));
      b.addEventListener('click', () => this.chooseLayer(slot));
      this.layerBtns.push(b);
      this.layerBox?.append(b);
    }
    for (const f of this.deck) {
      const b = this.makeButton();
      b.setAttribute('aria-label', `Fossil: ${f.name}`);
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-disabled', 'false');
      const pic = document.createElement('span');
      pic.setAttribute('aria-hidden', 'true');
      pic.textContent = PICTURE[f.id];
      const name = document.createElement('span');
      name.setAttribute('data-fossil-name', '');
      name.textContent = f.name;
      b.append(pic, name);
      b.addEventListener('click', () => this.pick(f.id));
      this.cards.set(f.id, b);
      this.deckBox?.append(b);
    }
  }

  private rebuildDom(): void {
    this.fillControls();
    this.applyLayout(null);
  }

  private bindInput(): void {
    const kb = this.input.keyboard;
    // Arrows only move focus. Enter and Space are left to the focused button, so they never double.
    const handlers: [string, (e?: KeyboardEvent) => void][] = KEYS.map(([name, step]) => [
      `keydown-${name}`,
      (e) => {
        // Arrows move focus here, so the page must not scroll.
        e?.preventDefault?.();
        this.moveFocus(step);
      },
    ]);
    for (const [ev, fn] of handlers) kb?.on(ev, fn);
    this.onTeardown(() => {
      for (const [ev, fn] of handlers) kb?.off(ev, fn);
    });
  }

  private moveFocus(step: number): void {
    if (this.isFinished || this.awaitingRetry || this.digging) return;
    const allPlaced = this.deck.every((f) => this.placed(f.id));
    const group: HTMLButtonElement[] =
      this.selected || allPlaced
        ? this.layerBtns
        : this.deck.filter((f) => !this.placed(f.id)).map((f) => this.cards.get(f.id)!);
    if (group.length === 0) return;
    const cur = group.indexOf(document.activeElement as HTMLButtonElement);
    const next =
      cur < 0 ? (step > 0 ? 0 : group.length - 1) : (cur + step + group.length) % group.length;
    group[next]?.focus();
  }
}
