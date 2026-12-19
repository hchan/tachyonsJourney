import Phaser from 'phaser';
import {
  LAYER_FACT,
  dealFossils,
  judgeStack,
  type Fossil,
  type FossilId,
  type FossilMode,
} from '../../../core/fossilLayers';
import { HIT_CSS, uiFont } from '../../../core/uiScale';
import { tagLabel } from '../../ui/FactCardView';
import { MiniGameScene } from '../MiniGameScene';
import { winSparkle } from '../winSparkle';

export const FOSSIL_SCENE_KEY = 'minigame-fossils';

const CX = 640;
const TOP = 70;
const LAYER_H = 56;
const LAYER_W = 520;
/** Time each rock layer takes to be uncovered during the dig. */
const DIG_STEP_MS = 700;

/** A simple picture for each fossil; the name is always shown too, so the picture is a bonus. */
const PICTURE: Record<FossilId, string> = {
  trilobite: '🦐',
  dimetrodon: '🦴',
  stegosaurus: '🦴',
  trex: '🦖',
  mammoth: '🐘',
};
const LAYER_FILL = [0x6b4f3a, 0x7d6048, 0x8f7357, 0xa0866a, 0xb39a7e];

const KEYS: readonly [string, number][] = [
  ['UP', -1],
  ['LEFT', -1],
  ['DOWN', 1],
  ['RIGHT', 1],
];

export const LAYER_NOTE = 'Rock layers are stacked like a sandwich.';

export const LIFT_HINT = 'Pick a layer to lift its fossil back to the cards.';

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
    this.say('Pick a fossil to start.');
    this.draw();
    this.focusFirstCard();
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
    this.say('Fresh start. Pick a fossil, then a layer.');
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
    if (this.status) this.status.textContent = text;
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
    this.say(
      this.selected ? `${this.nameOf(id)} picked. Now pick its layer.` : 'Pick a fossil to start.',
    );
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
        this.say(`${this.nameOf(here)} is back with the cards.`);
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
    this.say(`${lead}${this.nameOf(id)} is in layer ${slot + 1}. Pick the next fossil.`);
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
    const hint = `Not quite. Lower rock layers are usually older, so ${n === 1 ? 'one fossil needs' : `${n} fossils need`} a new layer.`;
    if (!this.freeTryUsed) {
      // Free first miss: hint only; the stack stays (lift a fossil to change it), nothing is reported.
      this.freeTryUsed = true;
      this.say(`${hint} ${LIFT_HINT}`);
      this.focusFirstCard();
      return;
    }
    this.awaitingRetry = true;
    this.say(`${hint} Pick Try again, or ask for an easier one.`);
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
    this.say('You got it! Digging down through the layers...');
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
    this.say('You stacked them right! Here, the oldest fossils lie deepest.');
    if (this.factEl) {
      this.factEl.textContent = `${LAYER_FACT.text} (${tagLabel(LAYER_FACT.tag).toLowerCase()} science)`;
      this.factEl.hidden = false;
    }
    this.draw();
    winSparkle(this, CX, TOP + (this.stack.length * LAYER_H) / 2, !!this.miniInit.reducedMotion);
    this.win();
  }

  // --- drawing and DOM ----------------------------------------------------------------------

  private draw(): void {
    const g = this.gfx;
    if (!g) return;
    g.clear();
    const n = this.stack.length;
    const k = this.miniInit.reducedMotion ? (this.digging ? 1 : 0) : this.dig.k;
    for (let slot = 0; slot < n; slot++) {
      const y = TOP + (n - 1 - slot) * LAYER_H;
      const opened = this.digging && k * n > n - 1 - slot;
      g.fillStyle(LAYER_FILL[slot % LAYER_FILL.length]!, 1);
      g.fillRect(CX - LAYER_W / 2, y, LAYER_W, LAYER_H - 4);
      if (this.highContrast) {
        g.lineStyle(3, 0xffffff, 1);
        g.strokeRect(CX - LAYER_W / 2, y, LAYER_W, LAYER_H - 4);
      }
      if (opened) {
        g.fillStyle(0xf2e6c8, 1);
        g.fillRect(CX - LAYER_W / 2 + 8, y + 8, LAYER_W - 16, LAYER_H - 20);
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
      b.style.opacity = used ? '0.4' : '1';
      b.style.border = on ? '4px solid #ffee88' : '2px solid #fff';
      const note = used ? ' (placed)' : on ? ' (picked)' : '';
      const label = b.querySelectorAll('[data-fossil-name]')[0];
      if (label) label.textContent = `${f.name}${note}`;
    }
    this.layerBtns.forEach((b, i) => {
      const slot = n - 1 - i;
      const id = this.stack[slot];
      const where = slot === 0 ? ', bottom' : slot === n - 1 ? ', top' : '';
      const what = id ? this.nameOf(id) : 'empty';
      if (!this.digging) b.textContent = `Layer ${slot + 1}${where}: ${what}`;
      b.setAttribute('aria-label', `Layer ${slot + 1} of ${n}${where}: ${what}`);
    });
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
    b.style.cssText = `font:inherit;margin:4px;padding:10px 16px;min-width:${HIT_CSS};min-height:${HIT_CSS};color:#fff;background:#1b1b3a;border:2px solid #fff;pointer-events:auto;`;
    return b;
  }

  private root: HTMLElement | null = null;
  private deckBox: HTMLElement | null = null;
  private layerBox: HTMLElement | null = null;

  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-fossil-ui', '');
    root.style.cssText = `position:absolute;left:0;right:0;bottom:12px;text-align:center;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:none;`;
    const para = (attr: string, extra = ''): HTMLElement => {
      const p = document.createElement('p');
      p.setAttribute(attr, '');
      p.style.cssText = `margin:0 auto 6px;max-width:720px;${extra}`;
      return p;
    };
    const intro = para('data-fossil-intro', `font-size:${uiFont(1)};`);
    intro.textContent = this.miniInit.spec.intro ?? '';
    const how = para('data-fossil-howto', `font-size:${uiFont(1)};`);
    how.textContent = this.miniInit.spec.howToPlay;
    this.status = para('data-fossil-status');
    this.status.setAttribute('aria-live', 'polite');
    this.factEl = para('data-fossil-fact', `font-size:${uiFont(1)};`);
    this.factEl.hidden = true;
    this.layerBox = document.createElement('div');
    this.layerBox.setAttribute('role', 'group');
    this.layerBox.setAttribute('aria-label', 'Rock layers');
    this.deckBox = document.createElement('div');
    this.deckBox.setAttribute('role', 'group');
    this.deckBox.setAttribute('aria-label', 'Fossil cards');
    const note = para('data-fossil-layer-note', `font-size:${uiFont(1)};`);
    note.textContent = LAYER_NOTE;
    root.append(intro, how, this.status, this.factEl, this.layerBox, note, this.deckBox);
    this.root = root;
    this.fillControls();
    this.mountOverlay(root);
    this.onTeardown(() => {
      this.root = this.deckBox = this.layerBox = null;
    });
  }

  private fillControls(): void {
    const n = this.deck.length;
    this.cards = new Map();
    this.layerBtns = [];
    this.deckBox?.replaceChildren();
    this.layerBox?.replaceChildren();
    // Layers listed top first, like the ground.
    for (let slot = n - 1; slot >= 0; slot--) {
      const b = this.makeButton();
      b.setAttribute('data-fossil-layer', String(slot));
      b.style.display = 'block';
      b.style.margin = '2px auto';
      b.style.width = `${LAYER_W}px`;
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
      pic.style.cssText = `display:block;font-size:${uiFont(2)};`;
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
